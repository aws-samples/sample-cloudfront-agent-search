import * as fs from 'node:fs';
import * as path from 'node:path';
import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { SqsEventSource } from 'aws-cdk-lib/aws-lambda-event-sources';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as s3vectors from 'aws-cdk-lib/aws-s3vectors';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import * as wafv2 from 'aws-cdk-lib/aws-wafv2';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import { Construct } from 'constructs';
import { bundle, NOT_SOURCE, WebFunctionOrigin } from './web-function-origin';

const SERVICE_DIR = path.resolve(__dirname, '..', '..', 'service');
const EDGE_FUNCTION = path.resolve(__dirname, '..', '..', 'edge', 'content-response.js');
const EMBEDDING_DIMENSIONS = 1024;

/** The function's source, with the stack's settings written into it. */
function edgeFunctionCode(apiPrefixes: string[], queryConfig: { behavior: string; names: string[] }): string {
  for (const prefix of apiPrefixes) {
    if (!prefix.startsWith('/')) throw new Error(`apiPrefixes: "${prefix}" must start with /`);
  }
  let source = fs.readFileSync(EDGE_FUNCTION, 'utf8');
  const settings: Record<string, string> = {
    'const API_PREFIXES = [];': `const API_PREFIXES = ${JSON.stringify(apiPrefixes)};`,
    "const QUERY = { behavior: 'none', names: [] };": `const QUERY = ${JSON.stringify(queryConfig)};`,
  };
  for (const [placeholder, value] of Object.entries(settings)) {
    if (!source.includes(placeholder)) throw new Error(`${EDGE_FUNCTION}: expected the line "${placeholder}"`);
    source = source.replace(placeholder, value);
  }
  return source;
}

/** The path agents call. It is fixed: the CloudFront Function advertises it. */
export const SEARCH_PATH = '/.well-known/search';
/** The search origin's id. */
export const ORIGIN_ID = 'agent-search';
/** The origin id and path the CloudFront Function names in its network call. Fixed: the function's code has them. */
export const INGEST_ORIGIN_ID = 'agent-search-ingest';
const INGEST_STAGE = 'agent-search'; // the function calls /agent-search/ingest
/** The header the worker sends on its own page fetches. The CloudFront Function looks for it too. */
export const INDEXER_HEADER = 'x-agent-search-indexer';
/** The AWS WAF label `indexerLabelRule()` puts on the worker's requests. */
export const INDEXER_LABEL = 'agent-search:indexer';

export interface AgentSearchProps {
  /** How long a page stays indexed before its next view re-checks it. @default 1 day */
  readonly reindexAfter?: cdk.Duration;
  /**
   * The longest CloudFront keeps a search answer. Answers are dropped earlier, by cache tag, when
   * a page they quote changes or leaves the index or a new page joins it.
   * @default 1 hour
   */
  readonly searchCacheTtl?: cdk.Duration;
  /**
   * The response header that carries cache tags. A distribution has one such header;
   * `attach()` sets it. If your site already tags its own responses, name its header here.
   * @default x-amz-meta-cache-tag
   */
  readonly cacheTagHeader?: string;
  /** A page not viewed for this long after its re-index time is removed from the index. @default 7 days */
  readonly removeAfterIdle?: cdk.Duration;
  /**
   * Path prefixes of JSON routes to index, for content that pages render in the browser, for
   * example `['/api/']`. Only responses to requests without cookies or an Authorization header
   * are indexed, and results point at the page that fetched the data. List only routes whose
   * answer is the same for every visitor.
   * @default none: only HTML pages are indexed
   */
  readonly apiPrefixes?: string[];
  /**
   * Which query parameters select content. Pass the same value you give the `queryStringBehavior`
   * of the cache policy on the behaviors that serve pages: both say which parameters change the
   * response. Parameters that are not kept are dropped, so `/a?utm_source=x` counts as `/a`.
   * @default CacheQueryStringBehavior.none(): a page is its path
   */
  readonly queryStrings?: cloudfront.CacheQueryStringBehavior;
  /**
   * How many addresses that differ only in their query string one path may have in the index.
   * @default 1000
   */
  readonly maxQueryVariantsPerPath?: number;
  /** Amazon Bedrock embeddings model. @default amazon.titan-embed-text-v2:0 */
  readonly embeddingModelId?: string;
}

/**
 * Agent search for a site behind CloudFront. It adds three things to a distribution:
 *
 * 1. `contentFunctionAssociations`: a viewer-response CloudFront Function for the behaviors that
 *    serve pages. It advertises the search route and pings pages that are not indexed yet.
 * 2. An origin with no cache behavior, for those pings: an API Gateway API that writes each
 *    ping into an SQS FIFO queue. `attach(distribution)` adds it.
 * 3. `searchBehavior`: one cache behavior, for `SEARCH_PATH`, to a Lambda Web Function.
 *
 * Use the two properties when you create the distribution, then call `attach(distribution)`.
 */
export class AgentSearch extends Construct {
  /** Put on every behavior that serves pages. A behavior takes one function per event type. */
  readonly contentFunctionAssociations: cloudfront.FunctionAssociation[];
  /** Add as `additionalBehaviors[SEARCH_PATH]`. */
  readonly searchBehavior: cloudfront.BehaviorOptions;
  readonly skipList: cloudfront.KeyValueStore;
  private readonly worker: lambda.Function;
  private readonly indexerHeaderValue: secretsmanager.Secret;
  private readonly cacheTagHeader: string;
  private readonly ingestOrigin: cloudfront.IOrigin;

  constructor(scope: Construct, id: string, props: AgentSearchProps = {}) {
    super(scope, id);
    const stack = cdk.Stack.of(this);
    const embeddingModelId = props.embeddingModelId ?? 'amazon.titan-embed-text-v2:0';
    const searchCacheTtl = props.searchCacheTtl ?? cdk.Duration.hours(1);
    this.cacheTagHeader = props.cacheTagHeader ?? 'x-amz-meta-cache-tag';
    const queryStrings = props.queryStrings ?? cloudfront.CacheQueryStringBehavior.none();
    const queryConfig = { behavior: queryStrings.behavior, names: queryStrings.queryStrings ?? [] };

    // ---- stores ----
    const vectorBucket = new s3vectors.CfnVectorBucket(this, 'VectorBucket');
    const index = new s3vectors.CfnIndex(this, 'Index', {
      vectorBucketArn: vectorBucket.attrVectorBucketArn,
      indexName: 'pages',
      dataType: 'float32',
      dimension: EMBEDDING_DIMENSIONS,
      distanceMetric: 'cosine',
      // The excerpt and title are returned, never filtered on.
      metadataConfiguration: { nonFilterableMetadataKeys: ['text', 'title'] },
    });

    const state = new dynamodb.Table(this, 'PageState', {
      partitionKey: { name: 'path', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    this.skipList = new cloudfront.KeyValueStore(this, 'SkipList', {
      keyValueStoreName: `${stack.stackName}-skip-list`,
      comment: 'Agent search: pages that are indexed and when to re-check them',
    });

    // FIFO: the message group is the page, so one page is never indexed twice at once, and the
    // deduplication id is the page version, so repeats within 5 minutes are dropped.
    const deadLetters = new sqs.Queue(this, 'DeadLetters', { fifo: true, retentionPeriod: cdk.Duration.days(3), enforceSSL: true });
    const queue = new sqs.Queue(this, 'Queue', {
      fifo: true,
      contentBasedDeduplication: false,
      visibilityTimeout: cdk.Duration.minutes(6),
      retentionPeriod: cdk.Duration.days(1),
      enforceSSL: true,
      deadLetterQueue: { queue: deadLetters, maxReceiveCount: 3 },
    });

    const environment = {
      VECTOR_BUCKET: cdk.Fn.select(1, cdk.Fn.split('bucket/', vectorBucket.attrVectorBucketArn)),
      VECTOR_INDEX: 'pages',
      EMBEDDING_MODEL_ID: embeddingModelId,
      EMBEDDING_DIMENSIONS: String(EMBEDDING_DIMENSIONS),
      STATE_TABLE: state.tableName,
    };
    const invokeEmbeddings = new iam.PolicyStatement({
      actions: ['bedrock:InvokeModel'],
      resources: [`arn:${stack.partition}:bedrock:${stack.region}::foundation-model/${embeddingModelId}`],
    });

    this.ingestOrigin = this.ingestApi(queue);

    // ---- the web function: search ----
    const server = new WebFunctionOrigin(this, 'Server', {
      codeDir: SERVICE_DIR,
      originId: ORIGIN_ID,
      environment: {
        ...environment,
        SEARCH_CACHE_SECONDS: String(searchCacheTtl.toSeconds()),
        CACHE_TAG_HEADER: this.cacheTagHeader,
      },
    });
    server.webFunction.grantPrincipal.addToPrincipalPolicy(invokeEmbeddings);
    server.webFunction.grantPrincipal.addToPrincipalPolicy(new iam.PolicyStatement({
      actions: ['s3vectors:QueryVectors', 's3vectors:GetVectors'],
      resources: [index.attrIndexArn],
    }));

    // What the worker sends in its marker header. CloudFormation resolves it at deploy time into
    // the two places that need it, the worker's environment and the web ACL rule: it is in neither
    // the template nor the code.
    this.indexerHeaderValue = new secretsmanager.Secret(this, 'IndexerHeaderValue', {
      description: 'Agent search: the header value that identifies the indexer to AWS WAF',
      generateSecretString: { excludePunctuation: true, passwordLength: 40 },
    });

    // ---- the worker: fetch, embed, index, sweep ----
    this.worker = new lambda.Function(this, 'Worker', {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: 'worker.handler',
      code: lambda.Code.fromAsset(SERVICE_DIR, {
        exclude: NOT_SOURCE,
        bundling: {
          image: cdk.DockerImage.fromRegistry('public.ecr.aws/docker/library/node:22'),
          local: { tryBundle: (outputDir) => bundle(SERVICE_DIR, outputDir) },
        },
      }),
      timeout: cdk.Duration.minutes(5),
      memorySize: 512,
      environment: {
        ...environment,
        KVS_ARN: this.skipList.keyValueStoreArn,
        REINDEX_SECONDS: String((props.reindexAfter ?? cdk.Duration.days(1)).toSeconds()),
        SWEEP_AFTER_SECONDS: String((props.removeAfterIdle ?? cdk.Duration.days(7)).toSeconds()),
        API_PREFIXES: JSON.stringify(props.apiPrefixes ?? []),
        QUERY_CONFIG: JSON.stringify(queryConfig),
        MAX_QUERY_VARIANTS: String(props.maxQueryVariantsPerPath ?? 1000),
      },
      logGroup: new logs.LogGroup(this, 'WorkerLogs', { retention: logs.RetentionDays.ONE_WEEK, removalPolicy: cdk.RemovalPolicy.DESTROY }),
    });
    this.worker.addEnvironment('INDEXER_HEADER_VALUE', this.indexerHeaderValue.secretValue.unsafeUnwrap());
    // Two at a time: every skip-list write needs the store's current ETag, so writers contend.
    this.worker.addEventSource(new SqsEventSource(queue, { batchSize: 5, maxConcurrency: 2, reportBatchItemFailures: true }));
    state.grantReadWriteData(this.worker);
    this.worker.addToRolePolicy(invokeEmbeddings);
    this.worker.addToRolePolicy(new iam.PolicyStatement({
      actions: ['s3vectors:PutVectors', 's3vectors:DeleteVectors'],
      resources: [index.attrIndexArn],
    }));
    this.worker.addToRolePolicy(new iam.PolicyStatement({
      actions: ['cloudfront-keyvaluestore:DescribeKeyValueStore', 'cloudfront-keyvaluestore:UpdateKeys'],
      resources: [this.skipList.keyValueStoreArn],
    }));
    new events.Rule(this, 'DailySweep', {
      schedule: events.Schedule.rate(cdk.Duration.days(1)),
      targets: [new targets.LambdaFunction(this.worker)],
    });

    // ---- the edge function and the new route ----
    const contentFunction = new cloudfront.Function(this, 'ContentFunction', {
      functionName: `${stack.stackName}-content-response`,
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      code: cloudfront.FunctionCode.fromInline(edgeFunctionCode(props.apiPrefixes ?? [], queryConfig)),
      comment: 'Agent search: advertise the search route, ping pages that are not indexed',
      keyValueStore: this.skipList,
    });
    this.contentFunctionAssociations = [
      { function: contentFunction, eventType: cloudfront.FunctionEventType.VIEWER_RESPONSE },
    ];

    this.searchBehavior = {
      origin: server.origin,
      allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
      viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.HTTPS_ONLY,
      compress: true,
      // The answer depends on `q` and nothing else, so `q` is the whole cache key.
      // The web function sets the TTL with Cache-Control, up to maxTtl.
      cachePolicy: new cloudfront.CachePolicy(this, 'SearchCachePolicy', {
        comment: 'Agent search: cache each query',
        queryStringBehavior: cloudfront.CacheQueryStringBehavior.allowList('q'),
        headerBehavior: cloudfront.CacheHeaderBehavior.none(),
        cookieBehavior: cloudfront.CacheCookieBehavior.none(),
        minTtl: cdk.Duration.seconds(0),
        defaultTtl: searchCacheTtl,
        maxTtl: searchCacheTtl,
        enableAcceptEncodingGzip: true,
        enableAcceptEncodingBrotli: true,
      }),
      // No origin request policy: the endpoint answers 404 to the distribution's Host header,
      // and the cache key's `q` is forwarded to the origin already.
    };
  }

  /**
   * Adds the ping origin to the distribution, turns on cache tags, and tells the worker where to
   * fetch pages from: through this distribution, so any origin works.
   */
  attach(distribution: cloudfront.Distribution): void {
    // An origin with no cache behavior: only the CloudFront Function's network call reaches it.
    // Distribution.addOrigin is not public API, so fail loudly if a CDK upgrade removes it.
    const d = distribution as unknown as { addOrigin?: (origin: cloudfront.IOrigin) => string };
    if (typeof d.addOrigin !== 'function') throw new Error('cloudfront.Distribution no longer has addOrigin(); update AgentSearch.attach');
    const originId = d.addOrigin(this.ingestOrigin);
    if (originId !== INGEST_ORIGIN_ID) throw new Error(`the ping origin must keep the id ${INGEST_ORIGIN_ID}, got ${originId}`);
    this.worker.addEnvironment('SITE_HOST', distribution.distributionDomainName);

    // Cache tags: the distribution reads them from the search answers, and the worker
    // invalidates by tag when the index changes.
    const cfnDistribution = distribution.node.defaultChild as cloudfront.CfnDistribution;
    cfnDistribution.addPropertyOverride('DistributionConfig.CacheTagConfig', { HeaderName: this.cacheTagHeader });
    this.worker.addEnvironment('DISTRIBUTION_ID', distribution.distributionId);
    this.worker.addToRolePolicy(new iam.PolicyStatement({
      actions: ['cloudfront:CreateInvalidation'],
      resources: [cdk.Stack.of(this).formatArn({
        service: 'cloudfront', region: '', resource: 'distribution', resourceName: distribution.distributionId,
      })],
    }));
  }

  /**
   * An AWS WAF rule that recognizes the worker's page fetches and labels them `INDEXER_LABEL`.
   * It counts and does not allow, so every rule after it is still evaluated. Put it first in the
   * web ACL on the distribution, then add `notIndexerStatement()` to the rules the worker cannot
   * pass: Bot Control, challenges, IP reputation lists, rate limits.
   */
  indexerLabelRule(priority: number): wafv2.CfnWebACL.RuleProperty {
    return {
      name: 'agent-search-indexer',
      priority,
      action: { count: {} },
      ruleLabels: [{ name: INDEXER_LABEL }],
      visibilityConfig: { cloudWatchMetricsEnabled: true, sampledRequestsEnabled: false, metricName: 'agent-search-indexer' },
      statement: {
        byteMatchStatement: {
          searchString: this.indexerHeaderValue.secretValue.unsafeUnwrap(),
          fieldToMatch: { singleHeader: { Name: INDEXER_HEADER } },
          positionalConstraint: 'EXACTLY',
          textTransformations: [{ priority: 0, type: 'NONE' }],
        },
      },
    };
  }

  /** A statement that is true for every request except the worker's. AND it into a blocking rule. */
  notIndexerStatement(): wafv2.CfnWebACL.StatementProperty {
    return { notStatement: { statement: { labelMatchStatement: { scope: 'LABEL', key: INDEXER_LABEL } } } };
  }

  /**
   * POST /agent-search/ingest -> SQS SendMessage, with no Lambda in between. A REST API, because
   * only REST APIs can require an API key: the key in a CloudFront custom origin header is what
   * locks the API to this distribution.
   *
   * Residual risk: an API key is a shared secret, not an identity. Anyone who can read the
   * distribution's origin settings can read it and post pings directly. A ping can only name a
   * path on this site, which the worker then fetches through the distribution, and the queue
   * drops repeats. For production, authenticate the caller instead: IAM authorization on the
   * method with requests that CloudFront signs, or an authorizer.
   */
  private ingestApi(queue: sqs.Queue): cloudfront.IOrigin {
    const apiKeySecret = new secretsmanager.Secret(this, 'IngestApiKey', {
      description: 'API key CloudFront sends to the agent search ingest API',
      generateSecretString: { excludePunctuation: true, passwordLength: 40 },
    });
    const api = new apigateway.RestApi(this, 'IngestApi', {
      restApiName: `${cdk.Stack.of(this).stackName}-agent-search-ingest`,
      endpointTypes: [apigateway.EndpointType.REGIONAL],
      deployOptions: { stageName: INGEST_STAGE },
      defaultMethodOptions: { apiKeyRequired: true },
      cloudWatchRole: false,
    });
    const key = api.addApiKey('Key', { value: apiKeySecret.secretValue.unsafeUnwrap() });
    api.addUsagePlan('Plan', { apiStages: [{ api, stage: api.deploymentStage }] }).addApiKey(key);

    const role = new iam.Role(this, 'IngestApiRole', { assumedBy: new iam.ServicePrincipal('apigateway.amazonaws.com') });
    queue.grantSendMessages(role);
    const sendMessage = new apigateway.AwsIntegration({
      service: 'sqs',
      path: `${cdk.Aws.ACCOUNT_ID}/${queue.queueName}`,
      integrationHttpMethod: 'POST',
      options: {
        credentialsRole: role,
        passthroughBehavior: apigateway.PassthroughBehavior.NEVER,
        requestParameters: { 'integration.request.header.Content-Type': "'application/x-www-form-urlencoded'" },
        requestTemplates: {
          'application/json': [
            'Action=SendMessage',
            "MessageGroupId=$util.urlEncode($input.path('$.page'))",
            "MessageDeduplicationId=$util.urlEncode($input.path('$.version'))",
            'MessageBody=$util.urlEncode($input.body)',
          ].join('&'),
        },
        integrationResponses: [
          { statusCode: '202', selectionPattern: '2\\d{2}', responseTemplates: { 'application/json': '{"queued": true}' } },
          { statusCode: '400', selectionPattern: '4\\d{2}', responseTemplates: { 'application/json': '{"queued": false}' } },
          { statusCode: '500', selectionPattern: '5\\d{2}', responseTemplates: { 'application/json': '{"queued": false}' } },
        ],
      },
    });
    api.root.addResource('ingest').addMethod('POST', sendMessage, {
      methodResponses: [{ statusCode: '202' }, { statusCode: '400' }, { statusCode: '500' }],
    });

    // No origin path: the stage name is the first path segment of the function's call.
    return new origins.HttpOrigin(cdk.Fn.select(2, cdk.Fn.split('/', api.url)), {
      originId: INGEST_ORIGIN_ID,
      customHeaders: { 'x-api-key': apiKeySecret.secretValue.unsafeUnwrap() },
    });
  }
}
