import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Moon, Sun } from "lucide-react";
import { posts } from "virtual:blog";
import { hackathons, jobs, links, models, projects } from "./data/profile";
import Timeline from "./components/Timeline";
import { ModelList, ProjectList } from "./components/Projects";
import SoleSpaceDemo from "./components/SoleSpaceDemo";
import { samePage } from "./route-change";

const HOME_URL = import.meta.env.BASE_URL;
const BLOG_URL = `${HOME_URL}blog/`;
const PROJECTS_URL = `${HOME_URL}projects/`;
const FEED_URL = `${HOME_URL}feed.xml`;
const THEME_KEY = "theme";
const t = { copyCode: "Copy", copied: "Copied" };

const postUrl = (slug) => `${HOME_URL}${slug}/`;
const trim = (path) => path.replace(/\/+$/, "");

// Pure, so the prerender (no window) and the browser share it.
export function routeFor(pathname, hash = "") {
  const path = trim(pathname);
  if (path === trim(BLOG_URL)) return { page: "blog" };
  if (path === trim(PROJECTS_URL)) return { page: "projects" };
  const post = posts.find((p) => path === trim(postUrl(p.slug)));
  if (post) return { page: "post", post };
  if (hash === "#solespace") return { page: "solespace" };
  const legacy = posts.find((p) => hash === `#${p.slug}`);
  if (legacy) return { page: "post", post: legacy, legacy: true };
  return { page: "home" };
}

function getCurrentRoute() {
  const route = routeFor(window.location.pathname, window.location.hash);
  // Old links to /#slug land on the post's own path.
  if (route.legacy) window.history.replaceState(null, "", postUrl(route.post.slug));
  return route;
}

function readTheme() {
  if (typeof window === "undefined") return "dark";
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === "light" || v === "dark") return v;
  } catch {
    // Storage blocked: fall back to the system.
  }
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function useTheme() {
  const [theme, setTheme] = useState(readTheme);
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Private mode: preference just won't persist.
    }
    setTheme(next);
  };
  return [theme, toggle];
}

// Posts are written in Spanish and English; the site is English, so prefer that.
const tr = (post) => post.translations.en ?? Object.values(post.translations)[0];
const postLang = (post) => (post.translations.en ? "en" : Object.keys(post.translations)[0]);

const formatDate = (iso) =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll(".reveal");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function TopBar({ page, theme, onThemeToggle }) {
  const Icon = theme === "dark" ? Sun : Moon;
  const label = theme === "dark" ? "Light mode" : "Dark mode";
  return (
    <header className="top-bar">
      <nav className="top-nav">
        <a href={HOME_URL} aria-current={page === "home" ? "page" : undefined}>
          home
        </a>
        <a href={PROJECTS_URL} aria-current={page === "projects" ? "page" : undefined}>
          projects
        </a>
        <a href={BLOG_URL} aria-current={page === "blog" || page === "post" ? "page" : undefined}>
          blog
        </a>
      </nav>
      <button type="button" className="theme-toggle" onClick={onThemeToggle} aria-label={label} title={label}>
        <Icon size={14} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </header>
  );
}

function PostList({ items, withDescription = false }) {
  return (
    <ul className="post-list">
      {items.map((post) => (
        <li key={post.slug}>
          <a className="post-link" href={postUrl(post.slug)}>
            <span className="post-link__title">
              {tr(post).title}
              {tr(post).draft && <span className="draft-badge">draft</span>}
            </span>
            <span className="post-link__date">{formatDate(tr(post).date)}</span>
          </a>
          {withDescription && tr(post).description && <p className="post-link__desc">{tr(post).description}</p>}
        </li>
      ))}
    </ul>
  );
}

function Footer() {
  const items = [
    { label: "GitHub", href: links.github },
    { label: "LinkedIn", href: links.linkedin },
    { label: "Email", href: links.email },
    { label: "RSS", href: FEED_URL },
  ];
  return (
    <footer className="footer">
      {items.map((l) => (
        <a key={l.label} href={l.href} {...(l.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>
          <ArrowUpRight size={13} strokeWidth={1.75} aria-hidden="true" />
          {l.label}
        </a>
      ))}
      <a href={links.resume} download="Nicolas Rosales Resume.pdf">
        <ArrowDown size={13} strokeWidth={1.75} aria-hidden="true" />
        Resume
      </a>
    </footer>
  );
}

function HomePage() {
  useReveal();
  const latest = posts.slice(0, 5);
  const featured = projects.filter((p) => p.featured);
  return (
    <>
      <section className="intro">
        <h1 className="intro__title">Nicolas Rosales</h1>
        <div className="intro__body">
          <p>
            I work on ML systems and model training: pretraining, post-training with RL, audio models and evals. I'm a
            third-year Artificial Intelligence student at UPC in Barcelona.
          </p>
          <p>
            Before this I built products: two summers as an AI engineer intern at Accenture, on agents and GraphRAG,
            and full-stack and agent work on Kora, an operations platform for regulated industries. In January I join
            Mango as a data science intern.
          </p>
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">Models</h2>
        <p className="section__lede">
          Work in progress for Hugging Face: a speech model in training, an agent benchmark being built and a
          pretraining stack with an unreleased base model. None is out yet; each gets code and a write-up when it is.
        </p>
        <ModelList items={models} />
      </section>

      {latest.length > 0 && (
        <section className="section">
          <h2 className="section__title">Writing</h2>
          <PostList items={latest} withDescription />
          <a className="go-link" href={BLOG_URL}>
            All posts →
          </a>
        </section>
      )}

      <section className="section">
        <h2 className="section__title">Selected code</h2>
        <ProjectList items={featured} />
        <a className="go-link" href={PROJECTS_URL}>
          All projects →
        </a>
      </section>

      <section className="section">
        <h2 className="section__title">Experience</h2>
        <Timeline items={jobs} />
      </section>

      <section className="section">
        <h2 className="section__title">Hackathons</h2>
        <Timeline items={hackathons} collapsible />
      </section>
    </>
  );
}

function ProjectsPage() {
  useReveal();
  useEffect(() => {
    document.title = "Projects · Nicolas Rosales";
  }, []);
  const groups = [...new Set(projects.map((p) => p.group))];
  return (
    <>
      <section>
        <h1 className="intro__title">Projects</h1>
        <p className="page-lede">
          Every project here links to its public GitHub repository. The models get their links when the weights are out.
        </p>
      </section>
      <section className="section section--tight">
        <h2 className="section__title">Models in training</h2>
        <ModelList items={models} />
      </section>
      {groups.map((g) => (
        <section key={g} className="section section--tight">
          <h2 className="section__title">{g}</h2>
          <ProjectList items={projects.filter((p) => p.group === g)} />
        </section>
      ))}
    </>
  );
}

function BlogPage() {
  useEffect(() => {
    document.title = "Blog · Nicolas Rosales";
  }, []);
  return (
    <section>
      <h1 className="intro__title">Blog</h1>
      <PostList items={posts} />
    </section>
  );
}

function SoleSpacePage() {
  return (
    <div>
      <h1 className="post-title">SoleSpace</h1>
      <SoleSpaceDemo />
    </div>
  );
}

function Post({ post }) {
  const text = tr(post);
  const bodyRef = useRef(null);

  useEffect(() => {
    document.title = `${text.title} · Nicolas Rosales`;
  }, [text.title]);

  useEffect(() => {
    const body = bodyRef.current;
    async function onClick(event) {
      const button = event.target.closest("[data-copy]");
      if (!button) return;
      const code = button.closest(".code")?.querySelector("pre")?.innerText ?? "";
      try {
        await navigator.clipboard.writeText(code);
        button.textContent = t.copied;
      } catch {
        button.textContent = "×";
      }
      setTimeout(() => (button.textContent = t.copyCode), 1400);
    }
    body.querySelectorAll("[data-copy]").forEach((b) => (b.textContent = t.copyCode));
    body.addEventListener("click", onClick);
    return () => body.removeEventListener("click", onClick);
  }, [text.html]);

  return (
    <article lang={postLang(post)}>
      <p className="post-meta">
        {formatDate(text.date)} · {text.minutes} min read
        {text.draft && <span className="draft-badge">draft</span>}
      </p>
      <h1 className="post-title">{text.title}</h1>
      <div className="prose" ref={bodyRef} dangerouslySetInnerHTML={{ __html: text.html }} />
    </article>
  );
}

// `path` is set only by the prerender; in the browser the route comes from the URL.
export default function App({ path }) {
  const [route, setRoute] = useState(() => (path != null ? routeFor(path) : getCurrentRoute()));
  const [theme, toggleTheme] = useTheme();
  const routeRef = useRef(route);

  useEffect(() => {
    function handleHashChange() {
      const next = getCurrentRoute();
      if (samePage(routeRef.current, next)) return;
      routeRef.current = next;
      setRoute(next);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  let page;
  if (route.page === "solespace") page = <SoleSpacePage />;
  else if (route.page === "projects") page = <ProjectsPage />;
  else if (route.page === "post") page = <Post post={route.post} />;
  else if (route.page === "blog") page = <BlogPage />;
  else page = <HomePage />;

  return (
    <div className="site">
      <main className={`site-shell site-shell--${route.page}`}>
        <TopBar page={route.page} theme={theme} onThemeToggle={toggleTheme} />
        {page}
        <Footer />
      </main>
    </div>
  );
}
