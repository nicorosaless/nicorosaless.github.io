// Markdown (Obsidian flavour) → HTML for blog posts.
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join, basename, extname } from "node:path";
import matter from "gray-matter";
import MarkdownIt from "markdown-it";
import markdownItFootnote from "markdown-it-footnote";
import markdownItKatexModule from "@vscode/markdown-it-katex";
import { createHighlighter, createCssVariablesTheme } from "shiki";
import {
  transformerMetaHighlight,
  transformerNotationDiff,
  transformerNotationHighlight,
  transformerNotationFocus,
} from "@shikijs/transformers";
import { parse as parseYaml } from "yaml";
import { renderChart } from "./charts.js";
import { renderDiagram } from "./diagram.js";

export const POSTS_DIR = "content/posts";
export const MEDIA_DIR = "public/posts-media";
export const MEDIA_URL = "/posts-media/";
const LANGS = ["es", "en"];
const AUDIO_EXT = new Set([".mp3", ".m4a", ".aac", ".wav", ".ogg", ".oga", ".opus", ".flac", ".webm"]);
const markdownItKatex = markdownItKatexModule.default ?? markdownItKatexModule;

const theme = createCssVariablesTheme({ name: "blog-code", variablePrefix: "--code-", fontStyle: true });
const CODE_LANGS = [
  "bash", "shell", "python", "javascript", "typescript", "jsx", "tsx", "json", "yaml", "toml",
  "html", "css", "sql", "rust", "go", "c", "cpp", "java", "diff", "markdown", "dockerfile", "r", "latex",
];
let highlighterPromise;
const getHighlighter = () => (highlighterPromise ??= createHighlighter({ themes: [theme], langs: CODE_LANGS }));

const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const slugify = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Local media lives in public/posts-media/ and is referenced by file name only.
// A missing file fails the build instead of shipping a broken link.
const mediaUrl = (file) => {
  const name = basename(file.trim());
  if (!existsSync(join(MEDIA_DIR, name))) throw new Error(`media file not found: ${MEDIA_DIR}/${name}`);
  return MEDIA_URL + encodeURIComponent(name);
};
const isAudio = (file) => AUDIO_EXT.has(extname(file.trim().split(/[?#]/)[0]).toLowerCase());

// Inline <audio> player. A <span> so it stays valid inside a paragraph; consecutive players stack.
const audioPlayer = (src, label) =>
  `<span class="audio">${label ? `<span class="audio__label">${escapeHtml(label)}</span>` : ""}<audio controls preload="none" src="${escapeHtml(src)}"></audio></span>`;

// ```slides block: a deck that lives under public/ (its own index.html), embedded in the post with
// a fullscreen button and a link to open it. YAML keys: `src` (site path), `title`, `ratio` (16/9).
const SLIDES_LABELS = {
  es: { full: "Pantalla completa", open: "Abrir en otra pestaña" },
  en: { full: "Full screen", open: "Open in a new tab" },
};
function renderSlides(code, lang) {
  const { src, title, ratio = "16/9" } = parseYaml(code) ?? {};
  if (!title) throw new Error("slides block needs a `title`");
  if (typeof src !== "string" || !/^\/[\w./-]*\/$/.test(src)) {
    throw new Error("slides `src` must be a path on this site that ends in a slash, like /maps/slides/");
  }
  const index = join("public", src, "index.html");
  if (!existsSync(index)) throw new Error(`slides deck not found: ${index}`);
  if (!/^\d+\/\d+$/.test(String(ratio))) throw new Error("slides `ratio` must look like 16/9");
  const t = SLIDES_LABELS[lang] ?? SLIDES_LABELS.en;
  const name = escapeHtml(String(title));
  return (
    `<figure class="slides" style="--slides-ratio:${ratio}">` +
    `<div class="slides__frame"><iframe src="${src}" title="${name}" loading="lazy" allow="fullscreen" allowfullscreen></iframe></div>` +
    `<figcaption class="slides__bar"><span class="slides__title">${name}</span>` +
    `<a class="slides__open" href="${src}" target="_blank" rel="noreferrer" aria-label="${t.open}" title="${t.open}">` +
    `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>` +
    `<button type="button" class="slides__full" data-fullscreen aria-label="${t.full}" title="${t.full}">` +
    `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5M4 4l6 6M20 4l-6 6M4 20l6-6M20 20l-6-6"/></svg></button>` +
    `</figcaption></figure>\n`
  );
}

// Plain text of a heading for the contents list: code spans keep their text, markup is dropped.
const headingText = (inline) =>
  (inline.children ?? [])
    .filter((c) => c.type === "text" || c.type === "code_inline")
    .map((c) => c.content)
    .join("")
    .trim();

// `github:` and `huggingface:` in the frontmatter: the post's repo and its Hugging Face page (model,
// dataset or Space), shown as buttons under the title and again at the end of the post.
const LINK_HOSTS = { github: "github.com", huggingface: "huggingface.co" };

export function parseLinks(data) {
  const links = {};
  for (const [key, host] of Object.entries(LINK_HOSTS)) {
    const url = data[key];
    if (url == null) continue;
    if (typeof url !== "string" || !url.startsWith(`https://${host}/`)) throw new Error(`\`${key}\` must be a https://${host}/ URL`);
    links[key] = url;
  }
  return links;
}

// `links:` in the frontmatter: more buttons for the end of the post. `main: true` fills the button (the
// thing to try); `soon: true` marks something that is not out yet, so it has no URL.
export function parseEndLinks(data) {
  if (data.links == null) return [];
  if (!Array.isArray(data.links)) throw new Error("`links` must be a list of { label, url }");
  return data.links.map((l) => {
    if (!l?.label) throw new Error("every entry in `links` needs a `label`");
    if (l.soon) {
      if (l.url) throw new Error(`link "${l.label}": \`soon\` means there is no URL yet`);
      return { label: String(l.label), soon: true };
    }
    if (!/^(https:\/\/|\/)/.test(l.url ?? "")) throw new Error(`link "${l.label}" needs an https:// URL or a path on this site`);
    return { label: String(l.label), url: l.url, main: Boolean(l.main) };
  });
}

// Obsidian-only syntax that markdown-it doesn't know. Code spans, fences and math are left untouched.
function preprocess(src, resolveLink) {
  return src
    .split(/(```[\s\S]*?```|`[^`\n]+`|\$\$[\s\S]+?\$\$|\$[^\s$](?:[^$\n]*[^\s$\\])?\$)/g)
    .map((chunk, i) => {
      if (i % 2) return chunk;
      return chunk
        .replace(/%%[\s\S]*?%%/g, "")
        .replace(/!\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g, (_, file, opt = "") => {
          if (isAudio(file)) return audioPlayer(mediaUrl(file), opt.trim());
          const w = opt.match(/^(\d+)(?:x\d+)?$/)?.[1];
          return `<img src="${mediaUrl(file)}" alt=""${w ? ` width="${w}"` : ""} loading="lazy">`;
        })
        .replace(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g, (_, target, label) => {
          const href = resolveLink(target.trim());
          const text = escapeHtml(label ?? target.trim());
          return href ? `<a href="${href}">${text}</a>` : text;
        })
        .replace(/==([^=\n]+)==/g, "<mark>$1</mark>");
    })
    .join("");
}

// Label for a callout written without a title (`> [!warning]`), in the post's language.
// Types missing here fall back to the type name, capitalised.
const CALLOUT_LABELS = {
  es: { note: "Nota", info: "Info", tip: "Consejo", warning: "Aviso", caution: "Cuidado", important: "Importante", danger: "Peligro", example: "Ejemplo", quote: "Cita" },
};

function calloutLabel(kind, lang) {
  return CALLOUT_LABELS[lang]?.[kind] ?? kind[0].toUpperCase() + kind.slice(1);
}

function calloutPlugin(md) {
  md.core.ruler.after("block", "callouts", (state) => {
    const tokens = state.tokens;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].type !== "blockquote_open") continue;
      const inline = tokens[i + 2];
      if (tokens[i + 1]?.type !== "paragraph_open" || inline?.type !== "inline") continue;
      const m = inline.content.match(/^\[!(\w+)\][+-]?[ \t]*([^\n]*)\n?/);
      if (!m) continue;
      const kind = m[1].toLowerCase();
      tokens[i].attrSet("class", `callout callout--${kind}`);
      const title = new state.Token("html_block", "", 0);
      title.content = `<p class="callout__title">${escapeHtml(m[2] || calloutLabel(kind, state.env.lang))}</p>\n`;
      tokens.splice(i + 1, 0, title);
      inline.content = inline.content.slice(m[0].length);
      if (!inline.content.trim()) {
        // Title-only first paragraph: drop the now empty <p></p>.
        tokens.splice(i + 2, 3);
      }
    }
  });
}

function createMarkdown(highlighter) {
  const md = new MarkdownIt({ html: true, linkify: true, typographer: true });
  md.use(calloutPlugin);
  // $…$ inline and $$…$$ display, rendered to HTML + MathML at build time. Bad LaTeX fails the build
  // (see renderChecked: the plugin swallows KaTeX errors into a .katex-error element).
  md.use(markdownItKatex, { throwOnError: false, output: "htmlAndMathml" });
  md.use(markdownItFootnote);

  md.renderer.rules.fence = (tokens, idx, _opts, env) => {
    const token = tokens[idx];
    const [rawLang = "", ...rest] = token.info.trim().split(/\s+/);
    const meta = rest.join(" ");
    const code = token.content.replace(/\n$/, "");

    if (rawLang === "slides") return renderSlides(code, env?.lang);

    const draw = { chart: renderChart, diagram: renderDiagram }[rawLang];
    if (draw) {
      try {
        return draw(code);
      } catch (err) {
        throw new Error(`${err.message}\n--- in ${rawLang} block:\n${code}`);
      }
    }

    const loaded = highlighter.getLoadedLanguages();
    const lang = loaded.includes(rawLang) ? rawLang : "text";
    const title = meta.match(/title="([^"]+)"/)?.[1];
    const html = highlighter.codeToHtml(code, {
      lang,
      theme: "blog-code",
      meta: { __raw: meta },
      transformers: [
        transformerMetaHighlight(),
        transformerNotationHighlight({ matchAlgorithm: "v3" }),
        transformerNotationDiff({ matchAlgorithm: "v3" }),
        transformerNotationFocus({ matchAlgorithm: "v3" }),
      ],
    });
    const label = title ?? (rawLang && rawLang !== "text" ? rawLang : "");
    return `<figure class="code"><figcaption class="code__bar"><span class="code__label">${escapeHtml(label)}</span><button type="button" class="code__copy" data-copy>Copy</button></figcaption>${html}</figure>\n`;
  };

  // Every heading gets an id; h2 and h3 also go to env.toc, which feeds the post's contents and side rail.
  const ids = new Map();
  md.core.ruler.push("heading_ids", (state) => {
    ids.clear();
    const toc = [];
    state.tokens.forEach((t, i) => {
      if (t.type !== "heading_open") return;
      const inline = state.tokens[i + 1];
      const base = slugify(inline.content) || "section";
      const n = ids.get(base) ?? 0;
      ids.set(base, n + 1);
      const id = n ? `${base}-${n}` : base;
      t.attrSet("id", id);
      const level = Number(t.tag.slice(1));
      if (level === 2 || level === 3) toc.push({ id, level, text: headingText(inline) });
    });
    state.env.toc = toc;
  });

  // ![alt](file) for images; the same syntax with an audio file gives a player labelled with the alt text.
  const defaultImage = md.renderer.rules.image;
  md.renderer.rules.image = (tokens, idx, opts, env, self) => {
    const token = tokens[idx];
    let src = token.attrGet("src");
    if (src && !/^(https?:|\/|data:)/.test(src)) src = mediaUrl(decodeURIComponent(src));
    if (src && isAudio(src)) return audioPlayer(src, self.renderInlineAsText(token.children ?? [], opts, env));
    token.attrSet("src", src);
    token.attrSet("loading", "lazy");
    return defaultImage(tokens, idx, opts, env, self);
  };

  const defaultLink = md.renderer.rules.link_open ?? ((t, i, o, e, s) => s.renderToken(t, i, o));
  md.renderer.rules.link_open = (tokens, idx, opts, env, self) => {
    if (/^https?:/.test(tokens[idx].attrGet("href") ?? "")) {
      tokens[idx].attrSet("target", "_blank");
      tokens[idx].attrSet("rel", "noreferrer");
    }
    return defaultLink(tokens, idx, opts, env, self);
  };

  return md;
}

function renderChecked(md, src, resolveLink, env = {}) {
  const html = md.render(preprocess(src, resolveLink), env);
  const bad = html.match(/class="[^"]*katex-error[^"]*"[^>]*title="([^"]*)"/);
  if (bad) throw new Error(`KaTeX could not parse: ${bad[1].replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&")}`);
  return html;
}

function toDateString(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? "");
}

// Reads every post. Files: `<name>.md` (default lang) and optional `<name>.en.md` / `<name>.es.md` translations.
export async function loadPosts({ includeDrafts = false } = {}) {
  let files;
  try {
    files = (await readdir(POSTS_DIR)).filter((f) => f.endsWith(".md") && !f.startsWith("_") && f !== "README.md");
  } catch {
    return [];
  }

  const raw = await Promise.all(
    files.map(async (file) => {
      const { data, content } = matter(await readFile(join(POSTS_DIR, file), "utf8"));
      const stem = file.slice(0, -3);
      const langSuffix = LANGS.find((l) => stem.endsWith(`.${l}`));
      const baseName = langSuffix ? stem.slice(0, -langSuffix.length - 1) : stem;
      return { file, data, content, baseName, lang: data.lang ?? langSuffix ?? "es" };
    }),
  );

  // A post's slug is shared by all its translations; the untranslated file wins.
  const slugByBase = new Map();
  for (const r of raw.sort((a, b) => a.file.length - b.file.length)) {
    if (!slugByBase.has(r.baseName)) slugByBase.set(r.baseName, r.data.slug ? String(r.data.slug) : slugify(r.baseName));
  }
  const resolveLink = (target) => {
    const slug = slugByBase.get(target) ?? [...slugByBase.values()].find((s) => s === slugify(target));
    return slug ? `/${slug}/` : null;
  };

  const md = createMarkdown(await getHighlighter());
  const bySlug = new Map();

  for (const r of raw) {
    if (r.data.draft && !includeDrafts) continue;
    if (!r.data.title) throw new Error(`${r.file}: frontmatter needs a \`title\``);
    if (!r.data.date) throw new Error(`${r.file}: frontmatter needs a \`date\` (YYYY-MM-DD)`);
    if (!r.data.draft && !r.data.description) {
      throw new Error(`${r.file}: frontmatter needs a \`description\` (one sentence, used for search results and link previews)`);
    }
    const slug = slugByBase.get(r.baseName);
    let html;
    let image = "";
    let links;
    let endLinks;
    const env = { lang: r.lang };
    try {
      html = renderChecked(md, r.content, resolveLink, env);
      if (r.data.image) image = mediaUrl(String(r.data.image));
      links = parseLinks(r.data);
      endLinks = parseEndLinks(r.data);
    } catch (err) {
      throw new Error(`${r.file}: ${err.message}`);
    }
    const post = bySlug.get(slug) ?? { slug, date: toDateString(r.data.date), translations: {} };
    post.translations[r.lang] = {
      title: String(r.data.title),
      description: r.data.description ? String(r.data.description) : "",
      date: toDateString(r.data.date),
      draft: Boolean(r.data.draft),
      image,
      links,
      endLinks,
      toc: env.toc,
      html,
    };
    if (!r.file.match(/\.(es|en)\.md$/)) post.date = toDateString(r.data.date);
    bySlug.set(slug, post);
  }

  return [...bySlug.values()].sort((a, b) => b.date.localeCompare(a.date));
}

// One-off render of a Markdown string with the same pipeline as posts (wikilinks unresolved).
// `env.lang` sets the language of default callout labels.
export async function renderMarkdown(src, env = {}) {
  return renderChecked(createMarkdown(await getHighlighter()), src, () => null, env);
}
