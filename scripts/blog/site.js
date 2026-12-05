// Site-wide metadata for <head>, the RSS feed and the sitemap. Pages that are not posts live here too,
// because GitHub Pages has no rewrites and each one needs its own HTML file.
export const SITE = {
  url: "https://nicorosaless.github.io",
  name: "Nicolas Rosales",
  title: "Nicolas Rosales",
  description:
    "Nicolas Rosales, AI student at UPC in Barcelona. ML systems and model training: pretraining, post-training with RL, audio models and evals.",
  lang: "en",
};

export const PAGES = [
  { path: "/", title: SITE.title, description: SITE.description },
  { path: "/projects/", title: `Projects · ${SITE.name}`, description: "Models in training and public code. Every project links to its GitHub repository." },
  { path: "/blog/", title: `Blog · ${SITE.name}`, description: "Technical notes on training, measuring and shipping models." },
];

// Slugs a post can't take because a page already uses the path.
export const RESERVED_SLUGS = new Set(["blog", "projects", "feed.xml", "sitemap.xml", "robots.txt", "posts-media", "assets"]);
