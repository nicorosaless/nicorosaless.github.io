import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Moon, Sun } from "lucide-react";
import { posts } from "virtual:blog";
import { hackathons, jobs, links, projects } from "./data/profile";
import Timeline from "./components/Timeline";
import { ProjectNotes } from "./components/Projects";
import { PostEnd, PostLinks, PostRail, PostToc } from "./components/PostNav";
import { samePage } from "./route-change";

const HOME_URL = import.meta.env.BASE_URL;
const BLOG_URL = `${HOME_URL}blog/`;
const PROJECTS_URL = `${HOME_URL}projects/`;
const THEME_KEY = "theme";
const t = { copyCode: "Copy", copied: "Copied", copyFailed: "Could not copy" };

const postUrl = (slug) => `${HOME_URL}${slug}/`;
const trim = (path) => path.replace(/\/+$/, "");

// Pure, so the prerender (no window) and the browser share it.
export function routeFor(pathname, hash = "") {
  const path = trim(pathname);
  if (path === trim(BLOG_URL)) return { page: "blog" };
  if (path === trim(PROJECTS_URL)) return { page: "projects" };
  const post = posts.find((p) => path === trim(postUrl(p.slug)));
  if (post) return { page: "post", post };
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
  ];
  return (
    <footer className="footer">
      {items.map((l) => (
        <a key={l.label} href={l.href} {...(l.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>
          <ArrowUpRight size={13} strokeWidth={1.75} aria-hidden="true" />
          {l.label}
        </a>
      ))}
      <a href={links.resume} target="_blank" rel="noreferrer">
        <ArrowUpRight size={13} strokeWidth={1.75} aria-hidden="true" />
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
            I'm Nicolas, an Artificial Intelligence student at UPC in Barcelona. I was a Software Engineer at Quality
            Chemicals, building Kora, their operations platform for regulated industries, and spent two summers as an AI
            Engineer intern at Accenture working on agents and GraphRAG. In January I join Mango's product team as a data
            science intern.
          </p>
          <p>
            In my free time I study whatever catches my interest in maths and machine learning, go to the gym, and also
            enjoy wrestling, BJJ and racket sports. Right now I'm most interested in audio models.
          </p>
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">Experience</h2>
        <Timeline items={jobs} />
      </section>

      <section className="section">
        <h2 className="section__title">Projects</h2>
        <ProjectNotes items={featured} />
        <a className="go-link" href={PROJECTS_URL}>
          All projects →
        </a>
      </section>

      <section className="section">
        <h2 className="section__title">Hackathons and competitions</h2>
        <Timeline items={hackathons} />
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
    </>
  );
}

function ProjectsPage() {
  useReveal();
  useEffect(() => {
    document.title = "Projects · Nicolas Rosales";
  }, []);
  return (
    <>
      <section>
        <h1 className="intro__title">Projects</h1>
        <p className="page-lede">
          Every project here links to its public GitHub repository.
        </p>
      </section>
      <section className="section section--tight">
        <h2 className="section__title">Code</h2>
        <ProjectNotes items={projects} />
      </section>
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

function Post({ post }) {
  const text = tr(post);
  const bodyRef = useRef(null);

  useEffect(() => {
    document.title = `${text.title} · Nicolas Rosales`;
  }, [text.title]);

  useEffect(() => {
    const body = bodyRef.current;
    async function onClick(event) {
      // An embedded deck (```slides block): the button puts its frame on the whole screen.
      const full = event.target.closest("[data-fullscreen]");
      if (full) {
        const frame = full.closest(".slides")?.querySelector(".slides__frame");
        if (document.fullscreenElement) document.exitFullscreen();
        else (frame?.requestFullscreen ?? frame?.webkitRequestFullscreen)?.call(frame)?.catch?.(() => {});
        // Arrow keys should move the slides, so the deck gets the focus.
        frame?.querySelector("iframe")?.focus();
        return;
      }
      const button = event.target.closest("[data-copy]");
      if (!button) return;
      const code = button.closest(".code")?.querySelector("pre")?.innerText ?? "";
      // The button shows an icon picked by data-copy; its text is for screen readers.
      const show = (state, text) => {
        button.dataset.copy = state;
        button.textContent = text;
      };
      try {
        await navigator.clipboard.writeText(code);
        show("done", t.copied);
      } catch {
        show("failed", t.copyFailed);
      }
      setTimeout(() => show("", t.copyCode), 1400);
    }
    body.addEventListener("click", onClick);
    return () => body.removeEventListener("click", onClick);
  }, [text.html]);

  return (
    <article lang={postLang(post)}>
      <p className="post-meta">
        {formatDate(text.date)}
        {text.draft && <span className="draft-badge">draft</span>}
      </p>
      <h1 className="post-title">{text.title}</h1>
      {text.description && (
        <p className="post-lead">
          <span>{text.description}</span>
        </p>
      )}
      <PostLinks links={text.links} />
      <PostToc toc={text.toc} lang={postLang(post)} />
      <PostRail toc={text.toc} lang={postLang(post)} />
      <div className="prose" ref={bodyRef} dangerouslySetInnerHTML={{ __html: text.html }} />
      <PostEnd links={text.links} more={text.endLinks} lang={postLang(post)} blogUrl={BLOG_URL} />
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
  if (route.page === "projects") page = <ProjectsPage />;
  else if (route.page === "post") page = <Post post={route.post} />;
  else if (route.page === "blog") page = <BlogPage />;
  else page = <HomePage />;

  return (
    <div className="site">
      <main className={`site-shell site-shell--${route.page}`}>
        <TopBar page={route.page} theme={theme} onThemeToggle={toggleTheme} />
        {page}
        {route.page !== "post" && <Footer />}
      </main>
    </div>
  );
}
