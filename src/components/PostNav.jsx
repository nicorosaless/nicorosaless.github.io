import { useEffect, useState } from "react";

const LABELS = {
  en: { contents: "Contents", rail: "On this page", soon: "Soon", back: "Back to blog" },
  es: { contents: "Índice", rail: "En esta página", soon: "Pronto", back: "Volver al blog" },
};
const labelsFor = (lang) => LABELS[lang] ?? LABELS.en;

const SITES = [
  { key: "github", label: "Code" },
  { key: "huggingface", label: "Hugging Face" },
];

// The contents list and the rail only pay off with a few sections.
export const hasToc = (toc) => (toc?.filter((h) => h.level === 2).length ?? 0) >= 2;

const sourceButtons = (links) =>
  SITES.filter((s) => links?.[s.key]).map(({ key, label }) => (
    <a key={key} className="btn" href={links[key]} target="_blank" rel="noreferrer">
      <span className={`icon-mask icon-mask--${key}`} aria-hidden="true" />
      {label}
    </a>
  ));

// The post's repo and Hugging Face page, as buttons under the lead.
export function PostLinks({ links }) {
  const buttons = sourceButtons(links);
  return buttons.length ? <div className="btns post-links">{buttons}</div> : null;
}

// The end of a post, in place of the site footer: what to try, the sources, the other links, and the way back.
export function PostEnd({ links, more = [], lang, blogUrl }) {
  const button = (l) =>
    l.soon ? (
      <span key={l.label} className="btn btn--soon">
        {l.label} <small>{labelsFor(lang).soon}</small>
      </span>
    ) : (
      <a key={l.label} className={l.main ? "btn btn--main" : "btn"} href={l.url} target="_blank" rel="noreferrer">
        {l.label}
      </a>
    );
  return (
    <footer className="post-end">
      <div className="btns">
        {more.filter((l) => l.main).map(button)}
        {sourceButtons(links)}
        {more.filter((l) => !l.main).map(button)}
      </div>
      <a className="go-link" href={blogUrl}>
        ← {labelsFor(lang).back}
      </a>
    </footer>
  );
}

// The sections, as a plain list: no heading, only the h2s. Hidden where the side rail fits.
export function PostToc({ toc, lang }) {
  if (!hasToc(toc)) return null;
  return (
    <nav className="post-toc" aria-label={labelsFor(lang).contents}>
      <ol>
        {toc
          .filter((h) => h.level === 2)
          .map((h) => (
            <li key={h.id}>
              <a href={`#${h.id}`}>{h.text}</a>
            </li>
          ))}
      </ol>
    </nav>
  );
}

// The section being read: the last heading above the top quarter of the screen, or the last one
// once the page bottoms out (a short final section never reaches that line).
function useActiveHeading(ids) {
  const [active, setActive] = useState(null);
  const key = ids.join(" ");
  useEffect(() => {
    if (!ids.length) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.25;
      let current = null;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el || el.getBoundingClientRect().top > line) break;
        current = id;
      }
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      if (bottom && current) current = ids.at(-1);
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
    // `key` stands for `ids`, which is a new array on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return active;
}

// Fixed on the left on wide screens: one dash per section, the current one lit. Hover or keyboard
// focus uncovers the section names beside the dashes, with the current one on a grey block.
export function PostRail({ toc, lang }) {
  const show = hasToc(toc);
  const active = useActiveHeading(show ? toc.map((h) => h.id) : []);
  if (!show) return null;
  return (
    <nav className="post-rail" aria-label={labelsFor(lang).rail}>
      <ol>
        {toc.map((h) => (
          <li key={h.id} className={`post-rail__item post-rail__item--h${h.level}`}>
            <a href={`#${h.id}`} aria-current={active === h.id ? "location" : undefined}>
              <span className="post-rail__dash" aria-hidden="true" />
              <span className="post-rail__label">{h.text}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
