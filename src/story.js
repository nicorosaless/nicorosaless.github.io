// A project's `story` is plain text with markdown-style links: [words](href).
// Returns strings and { text, href } pieces in order.
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

export function storyParts(story) {
  const parts = [];
  let last = 0;
  for (const m of story.matchAll(LINK)) {
    if (m.index > last) parts.push(story.slice(last, m.index));
    parts.push({ text: m[1], href: m[2] });
    last = m.index + m[0].length;
  }
  if (last < story.length) parts.push(story.slice(last));
  return parts;
}
