// Used by scripts/prerender.mjs only: renders each page to static HTML so the shells carry real content
// for crawlers, link previews and readers without JavaScript. The browser then renders over it.
import { renderToString } from "react-dom/server";
import { posts } from "virtual:blog";
import App from "./App";

export const paths = ["/", "/projects/", "/blog/", ...posts.map((p) => `/${p.slug}/`)];

export const render = (path) => renderToString(<App path={path} />);
