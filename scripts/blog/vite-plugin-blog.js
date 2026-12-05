// Exposes content/posts/*.md as `virtual:blog` and, on build, writes one HTML shell per page and post
// (GitHub Pages has no rewrites), each with its own <title>, description, canonical and OpenGraph tags,
// plus feed.xml, sitemap.xml and robots.txt. scripts/prerender.mjs then fills each shell's body.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { loadPosts, POSTS_DIR } from "./render.js";
import { PAGES, RESERVED_SLUGS, SITE } from "./site.js";

const VIRTUAL_ID = "virtual:blog";
const RESOLVED_ID = "\0" + VIRTUAL_ID;

const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const xml = attr;
const absolute = (path) => SITE.url + path;

// The English translation is the page's face; the site is in English.
export const primary = (post) => post.translations.en ?? Object.values(post.translations)[0];

function headTags({ title, ogTitle = title, description, path, type = "website", image, date }) {
  const tags = [
    `<link rel="canonical" href="${attr(absolute(path))}" />`,
    `<meta property="og:site_name" content="${attr(SITE.name)}" />`,
    `<meta property="og:title" content="${attr(ogTitle)}" />`,
    `<meta property="og:description" content="${attr(description)}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:url" content="${attr(absolute(path))}" />`,
    `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}" />`,
  ];
  if (image) tags.push(`<meta property="og:image" content="${attr(absolute(image))}" />`);
  if (date) tags.push(`<meta property="article:published_time" content="${attr(date)}" />`);
  return tags.map((t) => `    ${t}`).join("\n");
}

// Function replacers everywhere: titles and descriptions may contain `$`, which String.replace would expand.
function page(shell, meta) {
  return shell
    .replace(/<title>[^<]*<\/title>/, () => `<title>${attr(meta.title)}</title>`)
    .replace(/<meta\s+name="description"[^>]*>/, () => `<meta name="description" content="${attr(meta.description)}" />`)
    .replace(/\n\s*<\/head>/, () => `\n${headTags(meta)}\n  </head>`);
}

const rfc822 = (iso) => new Date(`${iso}T00:00:00Z`).toUTCString();

function feed(posts) {
  const items = posts.map((post) => {
    const t = primary(post);
    const url = absolute(`/${post.slug}/`);
    return `    <item>
      <title>${xml(t.title)}</title>
      <link>${xml(url)}</link>
      <guid isPermaLink="true">${xml(url)}</guid>
      <pubDate>${rfc822(post.date)}</pubDate>
      <description>${xml(t.description)}</description>
    </item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(SITE.name)}</title>
    <link>${xml(absolute("/"))}</link>
    <description>${xml(PAGES.find((p) => p.path === "/blog/").description)}</description>
    <language>${SITE.lang}</language>
    <atom:link href="${xml(absolute("/feed.xml"))}" rel="self" type="application/rss+xml" />
${posts.length ? `    <lastBuildDate>${rfc822(posts[0].date)}</lastBuildDate>\n` : ""}${items.join("\n")}
  </channel>
</rss>
`;
}

function sitemap(posts) {
  const urls = [...PAGES.map((p) => ({ path: p.path })), ...posts.map((p) => ({ path: `/${p.slug}/`, lastmod: p.date }))];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${xml(absolute(u.path))}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`;
}

// `drafts` overrides the default (drafts in dev, none in build). BLOG_DRAFTS=1 npm run build
// builds them too, to check a draft end to end; never deploy that build.
export default function blog({ drafts } = {}) {
  let isBuild = false;
  let posts = [];

  return {
    name: "blog",
    enforce: "post",
    configResolved(config) {
      isBuild = config.command === "build";
    },
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
    },
    async load(id) {
      if (id !== RESOLVED_ID) return;
      posts = await loadPosts({ includeDrafts: drafts ?? !isBuild });
      for (const p of posts) {
        if (RESERVED_SLUGS.has(p.slug)) throw new Error(`blog: slug "${p.slug}" is reserved for a page`);
        if (existsSync(resolve("public", p.slug, "index.html"))) {
          throw new Error(`blog: slug "${p.slug}" collides with public/${p.slug}/index.html`);
        }
      }
      return `export const posts = ${JSON.stringify(posts)};`;
    },
    configureServer(server) {
      const dir = resolve(POSTS_DIR);
      server.watcher.add(dir);
      const reload = (file) => {
        if (!file.startsWith(dir)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.on("change", reload).on("add", reload).on("unlink", reload);
    },
    generateBundle(_, bundle) {
      const index = bundle["index.html"];
      const shell = index?.source;
      if (typeof shell !== "string") return;

      for (const meta of PAGES) {
        const html = page(shell, meta);
        if (meta.path === "/") index.source = html;
        else this.emitFile({ type: "asset", fileName: `${meta.path.slice(1)}index.html`, source: html });
      }
      for (const post of posts) {
        const t = primary(post);
        const html = page(shell, {
          title: `${t.title} · ${SITE.name}`,
          ogTitle: t.title,
          description: t.description || t.title,
          path: `/${post.slug}/`,
          type: "article",
          image: t.image,
          date: post.date,
        }).replace(/<html lang="[^"]*"/, () => `<html lang="${post.translations.en ? "en" : Object.keys(post.translations)[0]}"`);
        this.emitFile({ type: "asset", fileName: `${post.slug}/index.html`, source: html });
      }
      this.emitFile({ type: "asset", fileName: "feed.xml", source: feed(posts) });
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap(posts) });
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nAllow: /\n\nSitemap: ${absolute("/sitemap.xml")}\n` });
    },
  };
}
