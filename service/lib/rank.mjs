// Re-ranks the vector matches for one query. Vector similarity alone has two weaknesses on a
// real site, and each gets one correction:
//   - exact words (a part number, an error code, a figure) pull no weight in an embedding,
//     so a match gains score for the query words its text contains;
//   - listing pages repeat the titles and summaries of the pages they link to, so they are
//     scored below the pages themselves.

const LISTING_FACTOR = 0.7;
const WORD_BOOST = 0.6; // a match containing every query word scores 1.6 times its similarity
const STOP_WORDS = new Set(('a an and are as at be by can do does for from how i in is it its many much my of on or '
  + 'should than that the their there this to was what when where which who why will with you your').split(' '));

const words = (text) => text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}.,-]*[\p{L}\p{N}]|[\p{L}\p{N}]/gu) ?? [];

export function rank(query, matches) {
  const queryWords = [...new Set(words(query).filter((word) => !STOP_WORDS.has(word)))];
  return matches.map((match) => {
    const text = ` ${words(`${match.title} ${match.text}`).join(' ')} `;
    const found = queryWords.filter((word) => text.includes(` ${word} `)).length;
    const wordShare = queryWords.length > 0 ? found / queryWords.length : 0;
    const score = match.score * (1 + WORD_BOOST * wordShare) * (match.kind === 'listing' ? LISTING_FACTOR : 1);
    return { ...match, score };
  }).sort((a, b) => b.score - a.score);
}
