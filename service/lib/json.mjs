// JSON -> Markdown an embedding model and an agent can both read: one line per value, keys
// kept as labels, a blank line between the items of a list of objects so they chunk apart.

const label = (key) => String(key).replace(/[_-]+/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
const isScalar = (value) => value === null || typeof value !== 'object';
const scalar = (value) => (value === null ? 'none' : String(value));

function lines(value, indent) {
  const pad = '  '.repeat(indent);
  if (isScalar(value)) return [`${pad}${scalar(value)}`];
  if (Array.isArray(value)) {
    if (value.every(isScalar)) return [`${pad}${value.map(scalar).join(', ')}`];
    return value.flatMap((item, i) => [...(i > 0 ? [''] : []), ...lines(item, indent)]);
  }
  return Object.entries(value).flatMap(([key, item]) => {
    if (isScalar(item)) return [`${pad}- ${label(key)}: ${scalar(item)}`];
    if (Array.isArray(item) && item.every(isScalar)) return [`${pad}- ${label(key)}: ${item.map(scalar).join(', ')}`];
    return [...(indent === 0 ? [''] : []), `${pad}- ${label(key)}:`, ...lines(item, indent + 1)];
  });
}

export function jsonToMarkdown(value) {
  return lines(value, 0).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
