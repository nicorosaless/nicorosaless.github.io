// Runs from the repo root (npm test), because posts and media paths are relative to it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { loadPosts, parseEndLinks, parseLinks, renderMarkdown } from "../scripts/blog/render.js";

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

  for (const type of ["line", "bar", "hbar", "scatter", "rows"]) assert.match(html, new RegExp(`chart chart--${type}`), type);
  assert.match(html, /class="chart__err"/);
  assert.match(html, /log scale on x and y/);
  assert.equal(count(html, /class="panel panel--dgm/g), 3, "the three example diagrams");

  assert.match(html, /<mark>resaltar texto<\/mark>/);
  assert.doesNotMatch(html, /comentarios que no se publican/);
});

// The markdown plugin renders with its own KaTeX; the page loads katex.min.css from ours. If the two
// drift apart (0.19 CSS against 0.16 HTML), layout classes like .base and .strut lose their rules.
test("every layout class KaTeX emits has a rule in the CSS the site imports", async () => {
  const require = createRequire(import.meta.url);
  const pluginRequire = createRequire(require.resolve("@vscode/markdown-it-katex"));
  assert.equal(
    pluginRequire("katex/package.json").version,
    require("katex/package.json").version,
    "markdown-it-katex and the site must resolve the same katex",
  );

  const css = readFileSync(require.resolve("katex/dist/katex.min.css"), "utf8");
  const html = await renderMarkdown(
    "Inline $x_i^2 + \\frac{a}{b}$, $t_{\\text{gen}}$ and $\\sqrt{x}$.\n\n$$\n\\sum_{k=1}^n \\binom{n}{k} \\qquad \\text{MFU}\n$$\n",
  );
  const classes = new Set();
  for (const [, list] of html.replace(/<math[\s\S]*?<\/math>/g, "").matchAll(/class="([^"]+)"/g)) {
    for (const c of list.split(/\s+/)) classes.add(c);
  }
  // Atom classes KaTeX emits for spacing logic and that carry no CSS of their own.
  const semanticOnly = new Set(["mord", "mbin", "mrel", "mop", "mopen", "mclose", "mpunct", "minner", "mtight", "text", "katex-block"]);
  const hasRule = (c) => new RegExp(`\\.${c.replace(/[^\w-]/g, "\\$&")}(?![\\w-])`).test(css);
  for (const c of ["base", "strut", "vlist", "msupsub", "sizing", "mfrac", "katex-display"]) {
    assert.ok(classes.has(c), `sample should emit .${c}`);
  }
  const missing = [...classes].filter((c) => !semanticOnly.has(c) && !hasRule(c));
  assert.deepEqual(missing, [], `KaTeX classes without CSS: ${missing.join(", ")}`);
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

test("a slides block embeds the deck with a fullscreen button and a link to open it", async () => {
  const src = "```slides\nsrc: /maps/slides/\ntitle: Diapositivas de MAPS\nratio: 16/10\n```";
  const html = await renderMarkdown(src, { lang: "es" });
  assert.match(html, /<figure class="slides" style="--slides-ratio:16\/10">/);
  assert.match(html, /<iframe src="\/maps\/slides\/" title="Diapositivas de MAPS" loading="lazy" allow="fullscreen" allowfullscreen><\/iframe>/);
  assert.match(html, /<button type="button" class="slides__full" data-fullscreen aria-label="Pantalla completa"/);
  assert.match(html, /<a class="slides__open" href="\/maps\/slides\/" target="_blank" rel="noreferrer"/);
  assert.match(await renderMarkdown(src, { lang: "en" }), /aria-label="Full screen"/);
  assert.match(await renderMarkdown("```slides\nsrc: /maps/slides/\ntitle: MAPS\n```"), /--slides-ratio:16\/9/, "16/9 by default");
});

test("a slides block that points at a missing deck fails the build", async () => {
  await assert.rejects(() => renderMarkdown("```slides\nsrc: /no-such-deck/\ntitle: x\n```"), /slides deck not found: public\/no-such-deck\/index\.html/);
  await assert.rejects(() => renderMarkdown("```slides\nsrc: https://example.com/deck/\ntitle: x\n```"), /slides `src` must be a path on this site/);
  await assert.rejects(() => renderMarkdown("```slides\nsrc: /maps/slides/\n```"), /slides block needs a `title`/);
});

test("the hackathon write-ups embed their slides", async () => {
  const posts = await loadPosts();
  for (const [slug, deck] of [["maps", "/maps/slides/"], ["diuclar", "/diuclar/slides/"]]) {
    const post = posts.find((p) => p.slug === slug);
    assert.ok(post, `${slug} should be published`);
    for (const [lang, text] of Object.entries(post.translations)) {
      assert.match(text.html, new RegExp(`<iframe src="${deck}"`), `${slug} (${lang})`);
    }
    assert.deepEqual(Object.keys(post.translations).sort(), ["en", "es"], `${slug} has both languages`);
  }
});

test("Obsidian syntax inside math is left alone", async () => {
  const html = await renderMarkdown("$a == b$ and ==marked==");
  assert.match(html, /<mark>marked<\/mark>/);
  assert.equal(count(html, /<mark>/g), 1);
});

test("a callout without a title is labelled in the post's language", async () => {
  const src = "> [!warning]\n> Cuidado.\n\n> [!note] Mi título\n> Texto.";
  assert.match(await renderMarkdown(src, { lang: "es" }), /callout__title">Aviso</);
  assert.match(await renderMarkdown(src, { lang: "en" }), /callout__title">Warning</);
  assert.match(await renderMarkdown(src, { lang: "es" }), /callout__title">Mi título</);
  assert.match(await renderMarkdown("> [!custom]\n> x", { lang: "es" }), /callout__title">Custom</);
});

test("h2 and h3 headings become the post's contents, with the ids the HTML uses", async () => {
  const posts = await loadPosts();
  const halo = posts.find((p) => p.slug === "halo-scout").translations.en;
  assert.ok(halo.toc.length >= 8);
  assert.ok(halo.toc.every((h) => [2, 3].includes(h.level) && h.text && halo.html.includes(`id="${h.id}"`)));
  assert.deepEqual(halo.toc.find((h) => h.level === 3), { id: "learning-from-a-group", level: 3, text: "Learning from a group" });
  assert.deepEqual(posts.find((p) => p.slug === "maps").translations.en.toc, [], "a post without headings has no contents");
});

test("the frontmatter links only GitHub and Hugging Face, with real URLs", () => {
  assert.deepEqual(parseLinks({ github: "https://github.com/someone/repo", title: "x" }), { github: "https://github.com/someone/repo" });
  assert.deepEqual(parseLinks({}), {});
  assert.throws(() => parseLinks({ github: "https://gitlab.com/x/y" }), /`github` must be a https:\/\/github\.com\/ URL/);
  assert.throws(() => parseLinks({ huggingface: "huggingface.co/x" }), /`huggingface` must be/);
});

test("every published post links its code", async () => {
  for (const post of await loadPosts()) {
    for (const [lang, t] of Object.entries(post.translations)) {
      assert.ok(t.links.github, `${post.slug} (${lang})`);
    }
  }
});

test("the links for the end of a post are checked", () => {
  assert.deepEqual(parseEndLinks({}), []);
  assert.deepEqual(
    parseEndLinks({ links: [{ label: "Try it", url: "https://x.dev/", main: true }, { label: "Deck", url: "/maps/slides/" }, { label: "Paper", soon: true }] }),
    [{ label: "Try it", url: "https://x.dev/", main: true }, { label: "Deck", url: "/maps/slides/", main: false }, { label: "Paper", soon: true }],
  );
  assert.throws(() => parseEndLinks({ links: "https://x.dev" }), /must be a list/);
  assert.throws(() => parseEndLinks({ links: [{ url: "https://x.dev" }] }), /needs a `label`/);
  assert.throws(() => parseEndLinks({ links: [{ label: "Paper" }] }), /"Paper" needs an https/);
  assert.throws(() => parseEndLinks({ links: [{ label: "Bad", url: "javascript:alert(1)" }] }), /"Bad" needs an https/);
  assert.throws(() => parseEndLinks({ links: [{ label: "Paper", url: "https://x.dev", soon: true }] }), /no URL yet/);
});

test("a published post hides nothing behind a <details>", async () => {
  for (const post of await loadPosts()) {
    for (const [lang, t] of Object.entries(post.translations)) assert.doesNotMatch(t.html, /<details/, `${post.slug} (${lang})`);
  }
});

test("a broken diagram fails the build and shows its source", async () => {
  await assert.rejects(() => renderMarkdown("```diagram\nnodes:\n  a: { label: A }\n```"), /needs a cell[\s\S]*in diagram block/);
});
