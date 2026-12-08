// HTML page -> what the indexer needs from it: title, main content as Markdown, the page's
// canonical path, whether the page asks not to be indexed, and whether it is a listing page.
import * as cheerio from 'cheerio';
import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';
import { pageAddress } from './query.mjs';

const NOT_CONTENT = 'script, style, noscript, template, svg, iframe, nav, header, footer, aside, form';
const turndown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-' });
turndown.use(gfm); // tables stay tables

/**
 * The address of the page's <link rel="canonical">: its path plus the query parameters that
 * select content. `path` when there is no canonical link or it cannot be used.
 */
function canonicalPathOf($, path, queryConfig) {
  const href = $('link[rel="canonical"]').first().attr('href');
  if (!href) return path;
  const [beforeQuery, search = ''] = href.split('#')[0].split('?');
  try {
    const pathname = new URL(beforeQuery, 'https://site.invalid').pathname;
    return pageAddress(pathname, search, queryConfig) ?? path;
  } catch {
    return path;
  }
}

const LISTING_LINK_SHARE = 0.1;
const LISTING_MIN_LINKS = 3;
const textLength = (element) => element.text().replace(/\s+/g, ' ').trim().length;

/**
 * A listing page (an index, a tag, a category, page 2 of an archive) points at content more
 * than it is content: a tenth or more of its text is link text. Article and documentation
 * pages measure far below that.
 */
function isListing($, main) {
  const links = main.find('a');
  let linkText = 0;
  links.each((_, link) => { linkText += textLength($(link)); });
  const total = textLength(main);
  return links.length >= LISTING_MIN_LINKS && total > 0 && linkText / total >= LISTING_LINK_SHARE;
}

export function extract(html, path = '/', queryConfig = { behavior: 'none', names: [] }) {
  const $ = cheerio.load(html);
  const title = ($('title').first().text() || $('h1').first().text()).replace(/\s+/g, ' ').trim();
  const noindex = /\bnoindex\b/i.test($('meta[name="robots"]').attr('content') ?? '');
  const canonicalPath = canonicalPathOf($, path, queryConfig);
  $(NOT_CONTENT).remove();
  const main = [$('main').first(), $('article').first(), $('body')].find((element) => element.length > 0);
  const markdown = turndown.turndown(main?.html() ?? '').replace(/\n{3,}/g, '\n\n').trim();
  return { title, markdown, canonicalPath, noindex, listing: main ? isListing($, main) : false };
}
