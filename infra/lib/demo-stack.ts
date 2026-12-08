import * as path from 'node:path';
import * as cdk from 'aws-cdk-lib';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as wafv2 from 'aws-cdk-lib/aws-wafv2';
import { Construct } from 'constructs';
import { AgentSearch, SEARCH_PATH } from './agent-search';
import { bundleAstroSite, WebFunctionOrigin } from './web-function-origin';

export interface DemoStackProps extends cdk.StackProps {
  /**
   * The existing site's host name, for example `docs.example.com`. CloudFront uses it as the
   * origin. Leave it out to deploy the sample site in `site/` instead: a server-rendered Astro
   * site on a Lambda Web Function.
   */
  readonly siteOrigin?: string;
  /** Requests per 5 minutes one IP address may send to the search route. @default 300 */
  readonly searchRateLimit?: number;
  /** Requests per 5 minutes one IP address may send to the rest of the site. @default 2000 */
  readonly contentRateLimit?: number;
}

/**
 * One distribution in front of a site, with agent search attached: the content function on the
 * default behavior, and the search route as one more behavior. Deploy in us-east-1 (CloudFront
 * Functions, KeyValueStore and the CloudFront web ACL live there).
 */
export class DemoStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: DemoStackProps = {}) {
    super(scope, id, props);

    // The sample site's query parameters: `id` selects a support answer, `sort` reorders the
    // journal. One setting for the cache key and for the index, so the two cannot disagree.
    const queryStrings = props.siteOrigin
      ? cloudfront.CacheQueryStringBehavior.none()
      : cloudfront.CacheQueryStringBehavior.allowList('id', 'sort');
    // The sample site renders its status page in the browser from /api/status.json.
    const agentSearch = new AgentSearch(this, 'AgentSearch', {
      queryStrings,
      apiPrefixes: props.siteOrigin ? [] : ['/api/'],
    });
    const site = props.siteOrigin
      ? new origins.HttpOrigin(props.siteOrigin, { protocolPolicy: cloudfront.OriginProtocolPolicy.HTTPS_ONLY })
      : this.sampleSite();

    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      comment: 'Agent search sample',
      webAclId: this.webAcl(agentSearch, props.searchRateLimit ?? 300, props.contentRateLimit ?? 2000).attrArn,
      defaultBehavior: {
        origin: site,
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        // The site sets Cache-Control; CloudFront follows it.
        cachePolicy: new cloudfront.CachePolicy(this, 'SiteCachePolicy', {
          comment: 'Agent search sample site: the query parameters that select content are in the cache key',
          queryStringBehavior: queryStrings,
          enableAcceptEncodingGzip: true,
          enableAcceptEncodingBrotli: true,
        }),
        // Without the viewer's Host header: a web function endpoint answers 404 to any other host.
        originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
        compress: true,
        functionAssociations: agentSearch.contentFunctionAssociations,
      },
      additionalBehaviors: { [SEARCH_PATH]: agentSearch.searchBehavior },
    });
    agentSearch.attach(distribution);

    new cdk.CfnOutput(this, 'DistributionDomain', { value: distribution.distributionDomainName });
    new cdk.CfnOutput(this, 'DistributionId', { value: distribution.distributionId });
    new cdk.CfnOutput(this, 'SearchUrl', { value: `https://${distribution.distributionDomainName}${SEARCH_PATH}?q=` });
  }

  /**
   * The sample site: a server-rendered Astro site on a Lambda Web Function, behind origin access
   * control. Its pages have no ETag, and each one answers with and without a trailing slash.
   */
  private sampleSite(): cloudfront.IOrigin {
    return new WebFunctionOrigin(this, 'SampleSite', {
      codeDir: path.resolve(__dirname, '..', '..', 'site'),
      originId: 'site',
      bundler: bundleAstroSite,
    }).origin;
  }

  /**
   * The web ACL. It labels the indexer, rate limits the search route, and rate limits everything
   * else except the indexer, which fetches many pages from one address when a site is first
   * crawled. A site's own bot, challenge and reputation rules take the same exclusion.
   */
  private webAcl(agentSearch: AgentSearch, searchLimit: number, contentLimit: number): wafv2.CfnWebACL {
    const metrics = (metricName: string) => ({ cloudWatchMetricsEnabled: true, sampledRequestsEnabled: true, metricName });
    const onSearchRoute: wafv2.CfnWebACL.StatementProperty = {
      byteMatchStatement: {
        searchString: SEARCH_PATH,
        fieldToMatch: { uriPath: {} },
        positionalConstraint: 'STARTS_WITH',
        textTransformations: [{ priority: 0, type: 'NONE' }],
      },
    };
    const rateLimit = (limit: number, scopeDownStatement: wafv2.CfnWebACL.StatementProperty) => ({
      rateBasedStatement: { limit, aggregateKeyType: 'IP', evaluationWindowSec: 300, scopeDownStatement },
    });
    return new wafv2.CfnWebACL(this, 'WebAcl', {
      scope: 'CLOUDFRONT',
      defaultAction: { allow: {} },
      visibilityConfig: metrics('agent-search'),
      rules: [
        agentSearch.indexerLabelRule(0),
        {
          name: 'search-rate-limit',
          priority: 1,
          action: { block: {} },
          visibilityConfig: metrics('agent-search-rate-limit'),
          statement: rateLimit(searchLimit, onSearchRoute),
        },
        {
          name: 'content-rate-limit',
          priority: 2,
          action: { block: {} },
          visibilityConfig: metrics('agent-search-content-rate-limit'),
          statement: rateLimit(contentLimit, {
            andStatement: { statements: [{ notStatement: { statement: onSearchRoute } }, agentSearch.notIndexerStatement()] },
          }),
        },
      ],
    });
  }
}
