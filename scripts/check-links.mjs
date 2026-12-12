#!/usr/bin/env node
// Checks every href and src in the built site (dist/).
//   node scripts/check-links.mjs            internal links only (offline, fast)
//   node scripts/check-links.mjs --external  also requests each external URL once
// Internal: the target file must exist in dist/. External: any status >= 400, network error or
// timeout (8 s) is broken, except on hosts that block scripts outright: LinkedIn answers 999 or
// stalls, so its links are reported as unchecked instead of failing the run.
import { existsSync, statSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";

const DIST = resolve("dist");
const SITE = "https://nicorosaless.github.io";
const checkExternal = process.argv.includes("--external");
const TIMEOUT_MS = 8000;
const BLOCKS_BOTS = new Set([999]);
const BOT_WALLED_HOSTS = ["linkedin.com"];
const botWalled = (url) => {
  const host = new URL(url).hostname;
  return BOT_WALLED_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
};

async function htmlFiles(dir, out = []) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) await htmlFiles(full, out);
    else if (e.name.endsWith(".html")) out.push(full);
  }
  return out;
}

function internalTarget(url) {
  const path = decodeURIComponent(url.split(/[?#]/)[0]);
  if (!path) return null;
  const file = join(DIST, path);
  if (existsSync(file) && statSync(file).isFile()) return file;
  if (existsSync(join(file, "index.html"))) return join(file, "index.html");
  return false;
}

// The MAPS slides are a static Next.js export with their own asset paths; only its entry page is checked.
const files = (await htmlFiles(DIST)).filter((f) => !relative(DIST, f).startsWith("maps/slides/") || f.endsWith("maps/slides/index.html"));
const broken = [];
const external = new Map();

for (const file of files) {
  const html = await readFile(file, "utf8");
  for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(mailto:|data:|#|javascript:)/.test(url)) continue;
    const where = relative(DIST, file);
    if (url.startsWith(SITE)) {
      if (internalTarget(url.slice(SITE.length)) === false) broken.push(`${where}: ${url}`);
    } else if (/^https?:/.test(url)) {
      if (!external.has(url)) external.set(url, where);
    } else if (url.startsWith("/")) {
      if (internalTarget(url) === false) broken.push(`${where}: ${url}`);
    } else {
      // Relative URLs (a deck's own media) resolve against the page's folder.
      const target = "/" + relative(DIST, join(dirname(file), url));
      if (internalTarget(target) === false) broken.push(`${where}: ${url}`);
    }
  }
}

let unchecked = [];
if (checkExternal) {
  const results = await Promise.all(
    [...external].map(async ([url, where]) => {
      try {
        const res = await fetch(url, {
          method: "GET",
          redirect: "follow",
          headers: { "user-agent": "Mozilla/5.0 (link check)" },
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        await res.body?.cancel();
        return { url, where, status: res.status };
      } catch (err) {
        const timedOut = err.name === "TimeoutError" || err.name === "AbortError";
        return { url, where, status: timedOut ? `timeout after ${TIMEOUT_MS / 1000} s` : `error: ${err.cause?.code ?? err.message}` };
      }
    }),
  );
  for (const r of results) {
    const failed = typeof r.status !== "number" || r.status >= 400;
    if (BLOCKS_BOTS.has(r.status) || (failed && botWalled(r.url))) unchecked.push(`${r.url} (${r.status})`);
    else if (failed) broken.push(`${r.where}: ${r.url} → ${r.status}`);
  }
}

console.log(`checked ${files.length} page(s), ${external.size} external URL(s)${checkExternal ? "" : " (not requested; pass --external)"}`);
if (unchecked.length) console.log(`unchecked, site blocks scripts:\n  ${unchecked.join("\n  ")}`);
if (broken.length) {
  console.error(`broken:\n  ${broken.join("\n  ")}`);
  process.exit(1);
}
console.log("no broken links");
