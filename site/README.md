# Kettlebird demo site

A fictional product site (the "Kettlebird K2" smart kettle) used as the origin for the agent-search sample. It is a server-rendered Astro site that runs as a plain Node HTTP server on port 3000.

## Commands

| Task | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Run | `npm start` (listens on `0.0.0.0:3000`) |
| Develop | `npm run dev` |

Set `SITE_ORIGIN` (for example `https://d111111abcdef8.cloudfront.net`) so canonical links, the sitemap and `robots.txt` carry the public host name. Without it they use `https://example.com`. The origin is never taken from the request.

The build bundles every server dependency into `dist/server`, so the deployed function needs only `index.js`, `package.json` and `dist/`. `dependencies` is empty on purpose.

## What is in it

- `src/content/docs`: the product documentation, rendered at `/docs/[slug]`.
- `src/content/journal`: "The Steep", an editorial section at `/journal/[slug]`, with paginated listings (`/journal`, `/journal/page/N`), category, tag and author pages, and an RSS feed at `/journal/rss.xml`.
- `src/data`: recipes, parts, authors, FAQ and service status, rendered through dynamic routes.
- `src/middleware.js`: `Cache-Control` for HTML pages.
- `src/lib/site.js`: the canonical origin and the list of indexable pages behind `/sitemap.xml`.

## Deliberate edge cases

| Path | Behavior |
|---|---|
| `/styleguide` | `noindex`, not in the sitemap |
| `/status` | Main data rendered in the browser from `/api/status.json` |
| `/api/status.json`, `/api/products.json` | JSON routes |
| `/docs` | 302 to `/docs/getting-started` |
| `/journal/page/1` | 301 to `/journal` |
| `/journal?sort=oldest` | Same page in reverse order, canonical `/journal` |
| `/journal/rss.xml` | RSS (XML), not HTML |
| `/blog`, `/blog/[slug]` | 301 to the journal |
| Unknown paths | Custom 404 page with status 404 |
| Trailing slash | `/docs/descaling` and `/docs/descaling/` are the same page with one canonical URL |
| `/shop`, `/shop/*` | Sent whole with a `Content-Length` (no `ETag`); every other page is streamed without one |
| Footer | "Rendered at" timestamp changes the HTML bytes on every request; `<main>` does not change |
| `/k2`, `/recipes/*`, `/journal/[slug]` | JSON-LD script inside `<main>` |
| `/`, `/k2`, `/docs/descaling`, `/journal/[slug]` | Inline SVG inside `<main>` |

## Image processing

The site sends images as they are (`passthroughImageService` in `astro.config.mjs`). Astro's optional
`sharp` dependency is replaced by the empty package in `stubs/sharp` (see `overrides` in
`package.json`), so the LGPL-licensed `libvips` binaries are never installed. To use Astro's image
optimization, remove the override and the `sharp` entry in `devDependencies`.
