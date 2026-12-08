// Site-wide metadata for <head>, the RSS feed and the sitemap. Pages that are not posts live here too,
// because GitHub Pages has no rewrites and each one needs its own HTML file.
export const SITE = {
  url: "https://nicorosaless.github.io",
  name: "Nicolas Rosales",
  title: "Nicolas Rosales",
  description:
    "Nicolas Rosales, Artificial Intelligence student at UPC in Barcelona. Software Engineer at Quality Chemicals, AI Engineer intern at Accenture, and joining Mango as a data science intern.",
  lang: "en",
};

export const PAGES = [
  { path: "/", title: SITE.title, description: SITE.description },
  { path: "/projects/", title: `Projects · ${SITE.name}`, description: "Models in training and public code. Every project links to its GitHub repository." },
  { path: "/blog/", title: `Blog · ${SITE.name}`, description: "Technical notes on training, measuring and shipping models." },
];

// Slugs a post can't take because a page already uses the path.
export const RESERVED_SLUGS = new Set(["blog", "projects", "feed.xml", "sitemap.xml", "robots.txt", "posts-media", "assets"]);
