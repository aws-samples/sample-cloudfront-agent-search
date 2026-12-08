// Vector matches -> the Markdown an agent reads: one section per page, best first.

const RELATIVE_CUTOFF = 0.5; // a match scoring under half of the best one is noise

// Headings inside an excerpt move two levels down, so the only `##` lines in an answer are
// the result headings: an agent can split the answer on them.
const demoteHeadings = (markdown) => markdown.replace(/^(#{1,6})(?=\s)/gm, (hashes) => '#'.repeat(Math.min(6, hashes.length + 2)));

/** The pages an answer shows, best first: [{ path, title, score, excerpts }]. */
export function topPages(matches, maxPages = 5) {
  const pages = new Map();
  const sorted = [...matches].sort((a, b) => b.score - a.score);
  const floor = sorted.length > 0 ? sorted[0].score * RELATIVE_CUTOFF : 0;
  for (const match of sorted.filter((m) => m.score >= floor)) {
    const page = pages.get(match.path) ?? { path: match.path, title: match.title, score: match.score, excerpts: [] };
    const text = demoteHeadings(match.text);
    // Data a page renders in the browser: say where it came from.
    page.excerpts.push(match.kind === 'api' && match.source ? `Data this page loads from \`${match.source}\`:\n\n${text}` : text);
    pages.set(match.path, page);
  }
  return [...pages.values()].slice(0, maxPages);
}

/** matches: [{ path, title, text, score }], any order. */
export function formatResults(query, matches, maxPages = 5) {
  const top = topPages(matches, maxPages);
  if (top.length === 0) return `# No results for "${query}"\n`;

  const sections = top.map((page) => [
    `## ${page.path} (score: ${page.score.toFixed(3)})`,
    page.title ? `**${page.title}**` : '',
    page.excerpts.join('\n\n'),
  ].filter(Boolean).join('\n\n'));
  return `# Search results for "${query}"\n\n${sections.join('\n\n---\n\n')}\n`;
}
