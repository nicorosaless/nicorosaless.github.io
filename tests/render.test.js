// Runs from the repo root (npm test), because posts and media paths are relative to it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadPosts, renderMarkdown } from "../scripts/blog/render.js";

const count = (html, re) => (html.match(re) ?? []).length;

test("the style guide renders KaTeX, Shiki, audio, footnotes and every chart type", async () => {
  const posts = await loadPosts({ includeDrafts: true });
  const guide = posts.find((p) => p.slug === "guia-de-estilo");
  assert.ok(guide, "guia-de-estilo.md should load as a draft");
  const html = guide.translations.es.html;

  assert.ok(count(html, /class="katex"/g) >= 2, "inline math");
  assert.equal(count(html, /class="katex-display"/g), 1, "one display block");
  assert.match(html, /<math/, "MathML for screen readers and feed readers");
  assert.match(html, /cuesta 5 \$/, "a lone dollar stays text");

  assert.match(html, /class="shiki/, "Shiki highlighting");
  assert.match(html, /diff add/);

  assert.equal(count(html, /<audio controls preload="none" src="\/posts-media\/tono-(440|660)\.mp3"><\/audio>/g), 2);
  assert.match(html, /audio__label">Sistema A · la 440 Hz</);
  assert.match(html, /audio__label">Sistema B · mi 660 Hz</);

  assert.match(html, /class="footnotes"/);
  assert.equal(count(html, /class="footnote-ref"/g), 2);

  for (const type of ["line", "bar", "hbar", "scatter"]) assert.match(html, new RegExp(`chart chart--${type}`), type);
  assert.match(html, /class="chart__err"/);
  assert.match(html, /log scale on x and y/);

  assert.match(html, /<mark>resaltar texto<\/mark>/);
  assert.doesNotMatch(html, /comentarios que no se publican/);
});

test("published posts load in production mode", async () => {
  const posts = await loadPosts();
  assert.ok(posts.length >= 1);
  assert.ok(posts.every((p) => Object.values(p.translations).every((t) => !t.draft && t.description)));
});

test("bad LaTeX fails instead of shipping raw markup", async () => {
  await assert.rejects(() => renderMarkdown("Broken: $\\frac{1}{$ here."), /KaTeX|ParseError|parse/i);
});

test("a missing media file fails the build", async () => {
  await assert.rejects(() => renderMarkdown("![[no-such-clip.mp3|x]]"), /media file not found: public\/posts-media\/no-such-clip\.mp3/);
  await assert.rejects(() => renderMarkdown("![x](no-such-image.png)"), /media file not found/);
});

test("Obsidian syntax inside math is left alone", async () => {
  const html = await renderMarkdown("$a == b$ and ==marked==");
  assert.match(html, /<mark>marked<\/mark>/);
  assert.equal(count(html, /<mark>/g), 1);
});
