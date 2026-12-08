import { components, incidents } from '../../data/status.js';

// JSON, not HTML: the /status page fetches this in the browser.
export function GET() {
  const body = {
    generatedAt: new Date().toISOString(),
    overall: components.some((c) => c.status !== 'operational') ? 'degraded' : 'operational',
    components,
    incidents,
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
