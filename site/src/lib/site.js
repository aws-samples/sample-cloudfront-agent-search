import { getCollection } from 'astro:content';
import { recipes } from '../data/recipes.js';
import { products } from '../data/products.js';
import { authors } from '../data/authors.js';
import { faq } from '../data/faq.js';

// The public origin of the site. Read from the environment on every call so the
// same build can run behind any host name. Never derived from the request:
// behind a CDN the server sees an internal host name.
export function siteOrigin() {
  return (process.env.SITE_ORIGIN || 'https://example.com').replace(/\/+$/, '');
}

// One canonical path per page: no trailing slash, except the home page.
export function canonicalPath(pathname) {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

export function canonicalUrl(pathname) {
  return siteOrigin() + canonicalPath(pathname);
}

export const CATEGORIES = ['Tea', 'Coffee', 'Water', 'Engineering', 'Release notes'];

export const GROUPS = ['Set up', 'Daily use', 'Care', 'Reference', 'Policies'];

export async function sortedDocs() {
  const docs = await getCollection('docs');
  return docs.sort(
    (a, b) =>
      GROUPS.indexOf(a.data.group) - GROUPS.indexOf(b.data.group) || a.data.order - b.data.order,
  );
}

export const PAGE_SIZE = 6;

export const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Journal articles, newest first.
export async function sortedArticles() {
  const articles = await getCollection('journal');
  return articles.sort((a, b) => b.data.date - a.data.date || a.id.localeCompare(b.id));
}

export function readingMinutes(article) {
  const words = (article.body || '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function categoriesOf(articles) {
  return CATEGORIES.filter((name) => articles.some((a) => a.data.category === name)).map((name) => ({
    name,
    slug: slugify(name),
  }));
}

export function tagsOf(articles) {
  return [...new Set(articles.flatMap((a) => a.data.tags))].sort();
}

export function pageCount(articles) {
  return Math.max(1, Math.ceil(articles.length / PAGE_SIZE));
}

// Up to three other articles, ranked by shared tags, then same category, then date.
export function relatedTo(article, articles) {
  const score = (other) =>
    other.data.tags.filter((t) => article.data.tags.includes(t)).length * 2 +
    (other.data.category === article.data.category ? 1 : 0);
  return articles
    .filter((other) => other.id !== article.id)
    .map((other) => ({ other, points: score(other) }))
    .filter((entry) => entry.points > 0)
    .sort((a, b) => b.points - a.points || b.other.data.date - a.other.data.date)
    .slice(0, 3)
    .map((entry) => entry.other);
}

// Every indexable HTML page. /styleguide (noindex), the 404 page, the /docs
// redirect, /journal/page/1 (a redirect), the feed and the JSON routes are
// deliberately absent.
export async function indexablePaths() {
  const docs = await sortedDocs();
  const articles = await sortedArticles();
  const pages = pageCount(articles);
  return [
    '/',
    '/k2',
    '/about',
    '/support',
    // One page per answer, selected by a query parameter.
    ...faq.flatMap((group) => group.items).map((_, i) => `/support/answer?id=${i + 1}`),
    '/status',
    ...docs.map((d) => `/docs/${d.id}`),
    '/recipes',
    ...recipes.map((r) => `/recipes/${r.slug}`),
    '/shop',
    ...products.map((p) => `/shop/${p.slug}`),
    '/journal',
    ...Array.from({ length: pages - 1 }, (_, i) => `/journal/page/${i + 2}`),
    ...articles.map((a) => `/journal/${a.id}`),
    ...categoriesOf(articles).map((c) => `/journal/category/${c.slug}`),
    ...tagsOf(articles).map((t) => `/journal/tag/${t}`),
    ...authors.map((a) => `/journal/authors/${a.slug}`),
  ];
}

export function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

export function formatDate(date) {
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

// Colour for a temperature on the 40–100 °C scale: cool water blue, through
// yolk yellow, to element red.
export function tempColor(t) {
  const stops = [
    [40, [46, 127, 154]],
    [72, [238, 176, 52]],
    [100, [196, 62, 38]],
  ];
  const c = Math.max(40, Math.min(100, t));
  const i = c <= 72 ? 0 : 1;
  const [t0, a] = stops[i];
  const [t1, b] = stops[i + 1];
  const k = (c - t0) / (t1 - t0);
  const mix = a.map((v, n) => Math.round(v + (b[n] - v) * k));
  return `rgb(${mix.join(' ')})`;
}

export function tempPercent(t) {
  return ((Math.max(40, Math.min(100, t)) - 40) / 60) * 100;
}
