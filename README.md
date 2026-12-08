# Agent search for a site behind Amazon CloudFront

> **Sample code, not for production use.** Review, test and harden it (authentication, logging, limits, cost)
> before you use any part of it in production.

Make an existing website searchable by AI agents without changing the site. An agent asks one question at a
well-known path and gets ranked Markdown excerpts back, instead of crawling the site page by page:

```sh
curl --get "https://<distribution domain>/.well-known/search" --data-urlencode "q=how many trips is the dry-boil guard rated for"
```

```markdown
# Search results for "how many trips is the dry-boil guard rated for"

## /journal/how-the-dry-boil-guard-works (score: 0.838)

**How the dry-boil guard works | The Steep | Kettlebird**

#### Why the guard is not set lower

A trip point closer to 100 °C would cut the power sooner. We tried 110 °C in early firmware and withdrew it. ...
```

The origin has no such route and no search index. Both are added at the edge, and the index fills itself from
the pages people and agents already request.

It is built on two features: [network calls in CloudFront Functions](https://aws.amazon.com/blogs/networking-and-content-delivery/introducing-network-calls-in-amazon-cloudfront-functions/)
(`cf.beacon`) and [Lambda Web Functions](https://aws.amazon.com/about-aws/whats-new/2026/10/aws-lambda-web-functions/).

## How it works

![Architecture: what exists and what this solution adds](docs/architecture.png)

The flowchart below is the same system as text.

```mermaid
flowchart LR
  V["Viewer or agent"] --> D["CloudFront distribution<br/>with an AWS WAF web ACL"]
  D -- "content behaviors" --> O["Existing origin"]
  D -. "viewer response" .-> F["CloudFront Function"]
  F -- "1. this version indexed already?" --> K[("KeyValueStore<br/>skip list")]
  F -- "2. if not: cf.beacon" --> A["API Gateway"]
  A -- "SendMessage" --> Q["SQS FIFO<br/>deduplicates"] --> X["Worker Lambda"]
  D -- "/.well-known/search (cached)" --> W["Lambda Web Function"]
  X -- "check, record" --> S[("DynamoDB<br/>page state")]
  X -- "GET page, secret header" --> D
  X -- "embed" --> B["Amazon Bedrock"]
  X -- "write chunks" --> I[("S3 Vectors<br/>index")]
  X -- "mark indexed" --> K
  X -- "invalidate cache tags" --> D
  W -- "embed query" --> B
  W -- "query index" --> I
```

Three things are added to a distribution. Nothing else changes.

| Addition | What it does |
|---|---|
| **A CloudFront Function** on viewer response of the behaviors that serve pages (`edge/content-response.js`) | Adds a `Link` header that advertises the search route. Looks the page up in a KeyValueStore skip list. If the page is new, has a different version or is due for a re-check, it sends one ping: a network call (`cf.beacon`) with the page path and version. The response is never delayed and never fails because of the ping. |
| **An origin with no cache behavior**: the ingest API, an Amazon API Gateway API in front of an Amazon SQS FIFO queue | Receives the ping and writes it to the queue, with no Lambda in between. The queue's message group is the page and its deduplication id is the page version, so pings that arrive together index the page once. |
| **One cache behavior**, `/.well-known/search`, to the search function, a Lambda Web Function (`service/`) | `GET` and `HEAD` only. The function embeds the query, queries the vector index and returns Markdown. The `q` parameter is the whole cache key, so a repeated question is answered from the edge. Each answer carries cache tags, so it is dropped when the index changes under it. |

A worker Lambda takes pages off the queue. For each page it does this:

1. Skips the page if its recorded state says the same version is already indexed and not due. The queue
   only remembers a version for 5 minutes, so this check is what stops repeats after that.
2. Fetches the page through the distribution, so any origin works, private ones included. The request
   carries a header whose secret value lets the web ACL recognize the worker.
3. Converts the main content to Markdown and splits it into chunks.
4. Embeds the chunks with Amazon Titan Text Embeddings V2 and writes them to an Amazon S3 Vectors index.
5. Writes the page's skip-list entry. Later views of that page stop pinging.

A CloudFront Function cannot read a response body. That is why the ping carries only the path and the page version (the `ETag`, or `Last-Modified` or
`Content-Length` when the page has none), and the worker fetches the page itself.

### Request sequence: a page is viewed and indexed

```mermaid
sequenceDiagram
  autonumber
  participant V as Viewer
  participant CF as CloudFront
  participant F as CloudFront Function
  participant K as KeyValueStore
  participant O as Origin
  participant A as API Gateway
  participant Q as SQS FIFO
  participant W as Worker
  participant I as Index and state
  V->>CF: GET /docs/descaling
  CF->>O: GET, on a cache miss
  O-->>CF: 200 text/html
  CF->>F: viewer response
  F->>K: read the page's skip-list entry
  K-->>F: none, out of date, or another version (ETag, Last-Modified or Content-Length)
  F-)A: ping (cf.beacon) with the page address and version
  F-->>CF: response with a Link header
  CF-->>V: 200
  A->>Q: SendMessage, group = page, deduplication = version
  Q->>W: message
  W->>CF: GET the page, with the secret indexer header
  Note over CF: AWS WAF labels the request, so bot and rate rules can leave it out
  CF-->>W: 200 text/html
  W->>I: if the content changed, embed chunks and write vectors, then record state
  W->>K: write the skip-list entry
  W->>CF: invalidate cache tags of answers that are now stale
  Note over V,K: Next view of the same page, the entry is current and no ping is sent
```

### Request sequence: an agent searches

```mermaid
sequenceDiagram
  autonumber
  participant G as AI agent
  participant CF as CloudFront
  participant S as Search function
  participant B as Amazon Bedrock
  participant X as S3 Vectors
  G->>CF: GET any page
  CF-->>G: 200 with a Link header naming the search route
  G->>CF: GET /.well-known/search?q=...
  Note over CF: AWS WAF rate limit per IP address
  alt the answer is cached
    CF-->>G: 200 text/markdown, x-cache Hit
  else it is not
    CF->>S: GET, signed by origin access control
    S->>B: embed the question
    B-->>S: vector
    S->>X: query the nearest chunks
    X-->>S: chunks with path, title and text
    S-->>CF: Markdown, Cache-Control and cache tags
    CF-->>G: 200 text/markdown, x-cache Miss
  end
  Note over CF,S: The answer stays cached until its TTL ends or the worker invalidates one of its tags
```

### What keeps cached answers current

CloudFront keeps an answer for up to an hour, and drops it sooner by
[cache tag](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/invalidation-by-tags.html).
Every answer carries one tag per page it quotes, and one tag for the whole index:

```
x-amz-meta-cache-tag: agent-search-index, agent-search-c7eb8929b695be1f816259d5b8d7868a, ...
```

| The index changes | The worker invalidates | What is dropped |
|---|---|---|
| A page's content changed, or the page left the index | That page's tag | Only the answers that quote the page |
| A new page was indexed | The index tag | Every answer, because the new page may belong in any of them |
| A page was re-checked and is unchanged | Nothing | Nothing |

The worker sends one invalidation per batch of pages. A client (an agent, a browser) may keep an answer
for 60 seconds.

### What keeps the index current

| Event | What happens |
|---|---|
| A page is viewed for the first time | Ping, index, skip-list entry |
| An indexed page is viewed again | Nothing: one KeyValueStore read at the edge |
| A page with an `ETag` changes at the origin | Its `ETag` no longer matches the skip-list entry: the next view pings and the page is re-indexed |
| The re-check time passes (1 day by default) | The next view pings. The worker compares a hash of the extracted content: an unchanged page keeps its vectors and gets a new re-check time |
| A page with no `ETag` changes, and it has a `Last-Modified` or a `Content-Length` | The function uses that header as the page's version, in that order of preference. A different value on the next view pings, and the worker re-indexes only if the content really changed |
| A page with none of the three changes (a streamed, server-rendered page) | It is picked up when its re-check time passes. Lower `reindexAfter` for a site that changes often |
| A page starts redirecting | The function pings it as moved, and the worker removes it from the index |
| A page is deleted at the origin | It gets no more views, so no more pings. A daily sweep removes pages not viewed for 7 days after their re-check time |

## Deploy

You need Node.js 22 or later and AWS credentials. Everything deploys to `us-east-1`.

```sh
npm ci
(cd service && npm ci)
npx cdk bootstrap aws://<account-id>/us-east-1   # once per account
npm run deploy
```

This deploys the stack `AgentSearchDemo`: a distribution in front of the sample site in `site/`, with agent
search attached. The sample site is a server-rendered [Astro](https://astro.build) site for a made-up kettle
maker, running on a Lambda Web Function: documentation, recipes, a shop, and a journal with
articles, tags, categories, authors and pagination. The deploy builds it (`npm ci` and `npm run build` in
`site/`).

To put it in front of your own site instead, name the site's host:

```sh
npx cdk deploy -c siteOrigin=docs.example.com
```

If you change the origin of a distribution that is already deployed, invalidate its cache afterwards
(`aws cloudfront create-invalidation --distribution-id <id> --paths '/*'`). Otherwise CloudFront keeps
serving the old site's cached pages, and those are what gets indexed.

## Try it

```sh
DOMAIN=https://<DistributionDomain output>

# 1. View a page. The response advertises the search route, and the page is indexed a few seconds later.
curl -s -o /dev/null -D - $DOMAIN/docs/descaling | grep -i '^link'

# 2. Or view every page in the sitemap once.
npm run seed -- $DOMAIN        # reads /sitemap.xml

# 3. Ask.
curl --get "$DOMAIN/.well-known/search" --data-urlencode "q=what does error E07 mean"

# 4. Ask again: the answer comes from the CloudFront cache, until a page it quotes changes.
curl -s -o /dev/null -D - --get "$DOMAIN/.well-known/search" --data-urlencode "q=what does error E07 mean" | grep -i x-cache
```

## What a real site needs, and how the sample handles it

The sample site includes the things real sites do. Each row was checked on a deployed stack.

| The site does this | The sample does this |
|---|---|
| Renders pages on the server, with no `ETag` | Indexes on first view, then re-checks on a timer and compares a hash of the extracted content |
| Sends different HTML bytes on every request (a timestamp, a nonce) | Hashes the extracted content, not the bytes, so nothing is embedded again |
| Serves one page at several addresses (`/k2`, `/k2/`) | Indexes it once, under its `<link rel="canonical">` path, and records the other address as an alias |
| Marks a page `noindex` (meta tag or `X-Robots-Tag`) | Does not index it, and stops pinging for it |
| Turns a page into a redirect | Removes it from the index on its next view |
| Puts tracking and session parameters on its URLs (`?utm_source=…`) | Drops every parameter that is not in the cache key, so the URL counts as a view of the plain page |
| Selects content with a query parameter (`/support/answer?id=7`) | Treats the parameters in the cache key as part of the page's address, sorted, so each answer is its own page and parameter order does not matter |
| Has feeds, error pages, and JSON routes that were not opted in | Ignores them: only a `GET` of a `200 text/html` page counts |
| Wraps content in `<main>` with navigation, header and footer around it | Indexes `<main>` only (then `<article>`, then `<body>`), without scripts, styles, forms and inline SVG |
| Has long articles | Splits them at blank lines into chunks of up to 1,500 characters, each carrying its nearest heading |
| Has tag, category, author and archive pages that repeat titles and summaries | Detects them by the share of link text and scores them below the pages they link to |
| Uses part numbers, error codes and figures | Gives a match extra score for the query's exact words. This is a correction on top of vector search, not a keyword index |
| Renders some content in the browser from a JSON route | Indexes that route's data when you opt its path prefix in (`apiPrefixes`), and points the result at the page that fetched it. Without the opt-in, only server-rendered HTML is indexed |

The score in an answer is the vector similarity after these corrections. Compare scores within one answer,
not across answers.

## Use it in your own CDK app

`AgentSearch` (`infra/lib/agent-search.ts`) gives you the pieces to put on a distribution:

```ts
const agentSearch = new AgentSearch(this, 'AgentSearch');

const distribution = new cloudfront.Distribution(this, 'Distribution', {
  defaultBehavior: {
    origin: yourOrigin,
    functionAssociations: agentSearch.contentFunctionAssociations, // on every behavior that serves pages
  },
  additionalBehaviors: { [SEARCH_PATH]: agentSearch.searchBehavior },
});
agentSearch.attach(distribution);
```

| Option | What it sets | Default |
|---|---|---|
| `reindexAfter` | How long a page stays indexed before its next view re-checks it | 1 day |
| `removeAfterIdle` | How long after its re-check time a page that is not viewed stays in the index | 7 days |
| `searchCacheTtl` | The longest CloudFront keeps a search answer | 1 hour |
| `cacheTagHeader` | The response header that carries cache tags | `x-amz-meta-cache-tag` |
| `queryStrings` | Which query parameters select content (see [Query strings](#query-strings)) | `none()` |
| `maxQueryVariantsPerPath` | How many addresses that differ only in their query string one path may have in the index | 1,000 |
| `apiPrefixes` | Path prefixes of JSON routes to index (see [Content a page renders in the browser](#content-a-page-renders-in-the-browser)) | None |
| `embeddingModelId` | The Amazon Bedrock embeddings model | `amazon.titan-embed-text-v2:0` |

### Letting the indexer through AWS WAF

The worker fetches pages through CloudFront like any viewer, from an AWS address and with no browser behind
it. A web ACL with Bot Control, a challenge or CAPTCHA action, an IP reputation list or a rate limit will
stop it, and a stopped page is never indexed.

The worker sends a header, `x-agent-search-indexer`, whose value is a random string generated at deploy.
`AgentSearch` gives you a rule that recognizes it and a statement that excludes it:

```ts
rules: [
  agentSearch.indexerLabelRule(0),          // first: label the worker's requests, with a Count action
  {
    name: 'rate-limit',
    priority: 1,
    action: { block: {} },
    statement: {
      rateBasedStatement: {
        limit: 2000,
        aggregateKeyType: 'IP',
        scopeDownStatement: agentSearch.notIndexerStatement(),   // everyone except the worker
      },
    },
    // ...
  },
]
```

The rule labels and counts; it does not allow. An Allow action would end evaluation, and the worker's
requests would then also skip rules you want applied to everything, such as the core rule set. Add
`notIndexerStatement()` only to the rules the worker cannot pass. The demo stack's web ACL does this for
its content rate limit (`infra/lib/demo-stack.ts`).

If the web ACL still refuses the worker (a 403, a 429, or a challenge), the worker fails that page:
the message is retried and then moves to the dead-letter queue, so the problem is visible there and in the
worker's log as `the indexer was refused`.

### Query strings

Which query parameters make a different page? Your cache policy already says: the parameters in the cache
key. Give `AgentSearch` the same setting and the two cannot disagree:

```ts
const queryStrings = cloudfront.CacheQueryStringBehavior.allowList('id', 'sort');

const agentSearch = new AgentSearch(this, 'AgentSearch', { queryStrings });
const cachePolicy = new cloudfront.CachePolicy(this, 'SiteCachePolicy', { queryStringBehavior: queryStrings });
```

| Request | With `allowList('id', 'sort')` |
|---|---|
| `/support/answer?id=7&utm_source=mail` and `/support/answer?utm_campaign=x&id=7` | One page, `/support/answer?id=7` |
| `/docs/descaling?utm_source=mail&gclid=abc` | A view of `/docs/descaling` |
| `/journal?sort=oldest`, whose canonical link is `/journal` | An alias of `/journal` |

The default is `none()`: a page is its path. `denyList()` and `all()` work too. Because a parameter that
selects content can take any value, one path may have at most `maxQueryVariantsPerPath` addresses in the
index (1,000 by default), and a kept query string longer than 512 characters is not indexed.

### Content a page renders in the browser

A page that fetches its content from a JSON route has little in its HTML. Opt the route's prefix in, and
its data is indexed too:

```ts
new AgentSearch(this, 'AgentSearch', { apiPrefixes: ['/api/'] });
```

When a browser fetches `/api/status.json` from `/status`, the function pings with both paths. The worker
turns the JSON into labeled lines, indexes it, and search results show it under `/status`, marked
"Data this page loads from `/api/status.json`". The sample site's status page works this way.

## Security

- The search function's endpoint uses IAM authentication. Only this distribution may invoke it, through origin
  access control.
- The ingest API requires an API key, which CloudFront adds as a custom origin header. A direct call without
  the key gets a 403. The key is generated in AWS Secrets Manager and resolved by CloudFormation at deploy
  time: it is not in the template, but anyone who can read the distribution's origin settings can read it.
- The indexer's header value is generated and resolved the same way, into the worker's environment and the
  web ACL rule. Anyone who learns it can skip the rules you excluded the indexer from, and no others.
  Rotate it like a credential: change the secret and deploy.
- No cache behavior routes to the ingest API, so a viewer cannot reach it through the distribution; only the
  CloudFront Function's network call can.
- A ping names a path, never a URL. The worker rejects anything else and fetches that path from this
  distribution only.
- AWS WAF rate-based rules limit each IP address: 300 requests per 5 minutes on the search route and 2,000 on
  the rest of the site, the indexer excepted.
- JSON routes are indexed only under the prefixes you list, and only from requests that carry no cookie and
  no `Authorization` header. List only routes whose answer is the same for every visitor: whatever the
  worker can fetch from them anonymously becomes searchable.
- The search route is public, like the pages it indexes. Do not attach the content function to behaviors that
  serve private or per-user pages: what the worker can fetch anonymously is what gets indexed.

## Limits and trade-offs

- **Coverage follows traffic.** A page nobody requested is not indexed. Use `npm run seed` for a site that
  should be searchable before traffic arrives.
- **A changed page purges only the answers that quoted it.** If its new content makes it relevant to a question
  whose cached answer did not quote it, that answer stays until its TTL ends (1 hour by default).
- **Tag invalidations are billed like paths**: each tag in an invalidation counts as one path. A crawl of a
  large site invalidates the index tag once per batch of pages.
- **A distribution has one cache-tag header.** `attach()` sets it to `x-amz-meta-cache-tag`; if your site already
  tags its own responses under another header, pass `cacheTagHeader`.
- **`GET` only.** A `GET` answer can be cached; a query in a request body cannot.
- **Discovery is a response header.** Advertising the route inside the HTML would mean rewriting the response
  body, which a CloudFront Function cannot do.
- **Responses that are not `200` are not indexed**, and a query parameter counts only if `queryStrings`
  keeps it.
- **An alias can overwrite its canonical page.** If two addresses share a canonical link but return different
  content (a sorted listing, for example), whichever was checked last is what the index holds.
- **A JSON route is indexed when a browser fetches it**, so the page that uses it must be viewed in a browser
  once; the seed script, which does not run scripts, does not trigger it.
- **Vector search with a word boost is not hybrid search.** A query that is only a code can rank a page that
  mentions the code above the page that defines it.
- **`Content-Length` is a partial signal.** When CloudFront compresses a response itself, the viewer's
  response has no `Content-Length`, so only uncompressed views (and responses the origin compressed) carry
  one. A change to such a page is noticed on the first uncompressed view, or when the re-check time passes.
- **A deleted page leaves slowly.** A viewer-response function does not run on an error status, so a 404
  cannot ping; the daily sweep removes the page later.
- **One viewer-response function per behavior.** If a behavior already has one, merge the two functions.
- **The skip list is a KeyValueStore**, which has a size limit. When it is full or a write fails, pages still
  get indexed; they just ping on every view, and the queue and the worker's state check drop the duplicates.
- **Network-call limits**: one call per function invocation, a 10 KB body, and a target that is an origin on
  the same distribution.
- **A skip-list change takes a few seconds to reach every edge location.** Views in that window ping again;
  the queue drops them.

## Cost

You pay for:

- CloudFront requests, function invocations and network calls
- API Gateway requests and SQS messages
- Lambda: the search function and the worker
- Amazon Bedrock embeddings: one call per chunk when a page is indexed, and one per uncached search
- S3 Vectors storage and queries
- DynamoDB on-demand requests
- Two Secrets Manager secrets
- One AWS WAF web ACL with three rules

## Tests

```sh
npm test        # the CloudFront Function with a fake runtime, and the service without AWS
npm run build   # type-check the CDK code
```

## Clean up

```sh
npx cdk destroy
```

## Reporting security issues

See [CONTRIBUTING](CONTRIBUTING.md#security-issue-notifications) for more information.

## License

This library is licensed under the MIT-0 License. See the [LICENSE](LICENSE) file.

Although this repository is released under the MIT-0 license, the build tooling of its sample site (Astro, through Vite) uses the third party Lightning CSS project. The Lightning CSS project's licensing includes the MPL-2.0 license.
