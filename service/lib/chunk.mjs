// Markdown -> chunks of at most `maxChars`, cut at blank lines. Each chunk after the
// first starts with the nearest heading above it, so an excerpt keeps its context.

const HEADING = /^#{1,6}\s/;

function splitLongBlock(block, maxChars) {
  const pieces = [];
  for (let start = 0; start < block.length; start += maxChars) pieces.push(block.slice(start, start + maxChars));
  return pieces;
}

export function chunk(markdown, maxChars = 1500, maxChunks = 50) {
  const blocks = markdown.split(/\n{2,}/).map((b) => b.replace(/^\n+|\s+$/g, '')).filter((b) => b.trim())
    .flatMap((b) => (b.length > maxChars ? splitLongBlock(b, maxChars) : [b]));

  const chunks = [];
  let current = '';
  let heading = '';
  for (const block of blocks) {
    if (current && current.length + block.length + 2 > maxChars) {
      chunks.push(current);
      current = heading && !HEADING.test(block) ? heading : '';
    }
    current = current ? `${current}\n\n${block}` : block;
    if (HEADING.test(block)) heading = block;
  }
  if (current) chunks.push(current);
  return chunks.slice(0, maxChunks);
}
