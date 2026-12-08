import { products, KETTLE } from '../../data/products.js';
import { canonicalUrl } from '../../lib/site.js';

export function GET() {
  const body = {
    currency: 'USD',
    kettle: { ...KETTLE, url: canonicalUrl('/k2') },
    products: products.map((p) => ({
      partNumber: p.partNumber,
      name: p.name,
      kind: p.kind,
      price: p.price,
      url: canonicalUrl(`/shop/${p.slug}`),
    })),
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=300',
    },
  });
}
