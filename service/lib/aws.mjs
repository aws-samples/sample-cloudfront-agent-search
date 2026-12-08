// Every AWS call the service makes: embeddings, the vector index, page state and the
// skip list. Names come from the environment the stack sets.
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { CloudFrontClient, CreateInvalidationCommand } from '@aws-sdk/client-cloudfront';
import '@aws-sdk/signature-v4a'; // registers the SigV4a signer the KeyValueStore data plane requires
import {
  CloudFrontKeyValueStoreClient, DescribeKeyValueStoreCommand, UpdateKeysCommand,
} from '@aws-sdk/client-cloudfront-keyvaluestore';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DeleteVectorsCommand, PutVectorsCommand, QueryVectorsCommand, S3VectorsClient } from '@aws-sdk/client-s3vectors';
import { DeleteCommand, DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { pageKey, skipValue, vectorKey } from './keys.mjs';

const env = process.env;
const EMBEDDING_DIMENSIONS = Number(env.EMBEDDING_DIMENSIONS ?? 1024);

const bedrock = new BedrockRuntimeClient({});
const vectors = new S3VectorsClient({});
const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const kvs = new CloudFrontKeyValueStoreClient({});

const index = { vectorBucketName: env.VECTOR_BUCKET, indexName: env.VECTOR_INDEX };
const nowSeconds = () => Math.floor(Date.now() / 1000);

// ---- embeddings -------------------------------------------------------------

export async function embed(text) {
  const response = await bedrock.send(new InvokeModelCommand({
    modelId: env.EMBEDDING_MODEL_ID,
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify({ inputText: text, dimensions: EMBEDDING_DIMENSIONS, normalize: true }),
  }));
  return JSON.parse(new TextDecoder().decode(response.body)).embedding;
}

// ---- vector index -----------------------------------------------------------

/**
 * Writes the page's chunks, and deletes what an earlier, longer version left behind.
 * `resultPath` is the path search results show: the page itself, or for a JSON route the page
 * that renders its data.
 */
export async function putPage(path, title, chunks, embeddings, previousChunkCount = 0, kind = 'page', resultPath = path) {
  if (chunks.length > 0) {
    await vectors.send(new PutVectorsCommand({
      ...index,
      vectors: chunks.map((text, i) => ({
        key: vectorKey(path, i),
        data: { float32: embeddings[i] },
        metadata: { path: resultPath, source: path, title, text, kind },
      })),
    }));
  }
  await deleteChunks(path, chunks.length, previousChunkCount);
}

async function deleteChunks(path, from, to) {
  const keys = [];
  for (let i = from; i < to; i++) keys.push(vectorKey(path, i));
  if (keys.length > 0) await vectors.send(new DeleteVectorsCommand({ ...index, keys }));
}

export const deletePageVectors = (path, chunkCount) => deleteChunks(path, 0, chunkCount);

/** The nearest chunks as [{ path, title, text, kind, score }]; score is 1 - cosine distance. */
export async function queryIndex(queryEmbedding, topK = 30) {
  const response = await vectors.send(new QueryVectorsCommand({
    ...index, topK, queryVector: { float32: queryEmbedding }, returnMetadata: true, returnDistance: true,
  }));
  return (response.vectors ?? []).map((v) => ({
    path: v.metadata.path, source: v.metadata.source, title: v.metadata.title, text: v.metadata.text,
    kind: v.metadata.kind, score: 1 - v.distance,
  }));
}

// ---- page state (the authority on what is indexed) ---------------------------

export async function getPage(path) {
  const { Item } = await dynamo.send(new GetCommand({ TableName: env.STATE_TABLE, Key: { path } }));
  return Item;
}

/**
 * Records a finished index run and returns the page's next re-index time. The whole item is
 * replaced: `state` is what is true about the page now.
 */
export async function completePage(path, { validator = '', validators, title = '', chunkCount = 0, contentHash, aliasOf, apiFor, noindex }) {
  const now = nowSeconds();
  const reindexAt = now + Number(env.REINDEX_SECONDS);
  await dynamo.send(new PutCommand({
    TableName: env.STATE_TABLE,
    Item: {
      path, validator, validators: validators ?? [validator], title, chunkCount, indexedAt: now, reindexAt,
      ...(contentHash && { contentHash }), ...(aliasOf && { aliasOf }), ...(apiFor && { apiFor }),
      ...(noindex && { noindex }),
    },
  }));
  return reindexAt;
}

/**
 * Takes one of a path's query-variant slots. False when the path already has as many variants
 * as allowed. The count is kept in an item of its own, keyed so it cannot collide with a page.
 */
export async function reserveVariant(base) {
  try {
    await dynamo.send(new UpdateCommand({
      TableName: env.STATE_TABLE,
      Key: { path: `#variants#${base}` },
      UpdateExpression: 'ADD variants :one',
      ConditionExpression: 'attribute_not_exists(variants) OR variants < :max',
      ExpressionAttributeValues: { ':one': 1, ':max': Number(env.MAX_QUERY_VARIANTS ?? 1000) },
    }));
    return true;
  } catch (error) {
    if (error.name === 'ConditionalCheckFailedException') return false;
    throw error;
  }
}

/** Gives a slot back when a page with a query string leaves the index. */
export async function releaseVariant(base) {
  try {
    await dynamo.send(new UpdateCommand({
      TableName: env.STATE_TABLE,
      Key: { path: `#variants#${base}` },
      UpdateExpression: 'ADD variants :minus',
      ConditionExpression: 'variants > :zero',
      ExpressionAttributeValues: { ':minus': -1, ':zero': 0 },
    }));
  } catch (error) {
    if (error.name !== 'ConditionalCheckFailedException') throw error;
  }
}

export const deletePageState = (path) => dynamo.send(new DeleteCommand({ TableName: env.STATE_TABLE, Key: { path } }));

/** Pages whose re-index time passed `seconds` ago and that nobody has viewed since. */
export async function pagesIdleFor(seconds) {
  const pages = [];
  let ExclusiveStartKey;
  do {
    const response = await dynamo.send(new ScanCommand({
      TableName: env.STATE_TABLE,
      FilterExpression: 'reindexAt < :cutoff',
      ExpressionAttributeValues: { ':cutoff': nowSeconds() - seconds },
      ExclusiveStartKey,
    }));
    pages.push(...(response.Items ?? []));
    ExclusiveStartKey = response.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return pages;
}

// ---- cached search answers -----------------------------------------------------

const cloudfront = new CloudFrontClient({});

/** Invalidates every cached object that carries one of the tags. A tag is written `#tag`. */
export async function invalidateTags(tags) {
  if (tags.length === 0 || !env.DISTRIBUTION_ID) return;
  await cloudfront.send(new CreateInvalidationCommand({
    DistributionId: env.DISTRIBUTION_ID,
    InvalidationBatch: {
      CallerReference: `agent-search-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      Paths: { Quantity: tags.length, Items: tags.map((tag) => `#${tag}`) },
    },
  }));
}

// ---- skip list (the edge copy of the page state) ------------------------------

// Every write carries the store's current ETag and a stale one is rejected, so
// concurrent writers re-read and retry.
async function updateSkipList(change) {
  for (let attempt = 0; ; attempt++) {
    const { ETag } = await kvs.send(new DescribeKeyValueStoreCommand({ KvsARN: env.KVS_ARN }));
    try {
      await kvs.send(new UpdateKeysCommand({ KvsARN: env.KVS_ARN, IfMatch: ETag, ...change }));
      return;
    } catch (error) {
      if (attempt >= 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, 100 + Math.random() * 400));
    }
  }
}

export const markIndexed = (path, reindexAt, validators) =>
  updateSkipList({ Puts: [{ Key: pageKey(path), Value: skipValue(reindexAt, validators) }] });

export async function unmarkIndexed(path) {
  try {
    await updateSkipList({ Deletes: [{ Key: pageKey(path) }] });
  } catch (error) {
    if (error.name !== 'ResourceNotFoundException') throw error; // already gone
  }
}
