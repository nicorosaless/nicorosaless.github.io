#!/usr/bin/env node
// Runs after `vite build`: renders every page with React on the server and writes the markup into
// the matching dist/<path>/index.html, inside <div id="root">. Crawlers, link previews and readers
// without JavaScript get the real text; in the browser, main.jsx renders over it.
import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import blog from "./blog/vite-plugin-blog.js";

const DIST = resolve("dist");
const ROOT_EMPTY = '<div id="root"></div>';

const server = await createServer({
  configFile: false,
  root: resolve("."),
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  plugins: [react(), blog({ drafts: process.env.BLOG_DRAFTS === "1" })],
});

try {
  const { paths, render } = await server.ssrLoadModule("/src/entry-server.jsx");
  for (const path of paths) {
    const file = join(DIST, path, "index.html");
    const shell = await readFile(file, "utf8");
    if (!shell.includes(ROOT_EMPTY)) throw new Error(`prerender: ${file} has no empty #root`);
    const markup = render(path);
    // Function replacer: post HTML can contain `$`, which String.replace would expand.
    await writeFile(file, shell.replace(ROOT_EMPTY, () => `<div id="root">${markup}</div>`));
  }
  console.log(`prerender: ${paths.length} page(s)`);
} finally {
  await server.close();
}
