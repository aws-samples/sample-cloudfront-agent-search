// Key and hash shapes shared with edge/content-response.js. Change one, change both:
// test/keys.test.mjs checks that the two agree.
import { createHash } from 'node:crypto';

const KEY_PREFIX = 'p:';
const KEY_HASH_LENGTH = 32;
const VALIDATOR_HASH_LENGTH = 12;

const sha256 = (text) => createHash('sha256').update(text).digest('hex');

/** The page's id: its skip-list key, and the prefix of its vector keys. */
export const pageKey = (path) => KEY_PREFIX + sha256(path).slice(0, KEY_HASH_LENGTH);

/**
 * Skip-list value: "<re-index time, epoch seconds>|<validator hash>[,<validator hash>...]".
 * Several validators mean the same content: a Content-Length differs per encoding.
 */
export const skipValue = (reindexAtSeconds, validators) =>
  `${reindexAtSeconds}|${[validators].flat().map((v) => sha256(v).slice(0, VALIDATOR_HASH_LENGTH)).join(',')}`;

export const vectorKey = (path, chunkNumber) => `${pageKey(path)}#${chunkNumber}`;

// Cache tags on search answers. An answer carries the tag of every page it quotes, and the
// index tag. Invalidating a page's tag purges the answers that quoted it; invalidating the
// index tag purges them all.
export const INDEX_TAG = 'agent-search-index';
export const pageTag = (path) => `agent-search-${sha256(path).slice(0, KEY_HASH_LENGTH)}`;
