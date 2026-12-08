// Response headers for everything the Astro app renders.
// HTML pages: short browser cache, slightly longer shared cache.
// Hashed build assets under /_astro/: immutable for a year. The Node adapter
// serves those files itself and sets the same header; this branch covers the
// case where a request for /_astro/ reaches the app (for example in dev).
const HTML_CACHE = 'public, max-age=60, s-maxage=300';
const ASSET_CACHE = 'public, max-age=31536000, immutable';

export async function onRequest(context, next) {
  const response = await next();
  const type = response.headers.get('content-type') || '';

  if (context.url.pathname.startsWith('/_astro/')) {
    if (response.status === 200) response.headers.set('Cache-Control', ASSET_CACHE);
    return response;
  }

  if (type.startsWith('text/html')) {
    if (!type.includes('charset')) response.headers.set('Content-Type', 'text/html; charset=utf-8');
    if (response.status === 200) {
      response.headers.set('Cache-Control', HTML_CACHE);
      // The shop pages are sent whole, with a Content-Length, as many sites send theirs. Every
      // other page is streamed and has none.
      if (context.url.pathname.startsWith('/shop')) {
        const body = await response.arrayBuffer();
        const headers = new Headers(response.headers);
        headers.set('Content-Length', String(body.byteLength));
        return new Response(body, { status: 200, headers });
      }
    } else if (response.status >= 400) {
      response.headers.set('Cache-Control', 'no-store');
    }
  }
  return response;
}
