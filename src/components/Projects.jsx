import { ArrowUpRight } from "lucide-react";
import { repoUrl } from "../data/profile";

const LINK_LABELS = { github: "GitHub", hf: "Hugging Face", post: "Write-up", demo: "Demo", paper: "Paper" };

const external = (href) => (/^https?:/.test(href) ? { target: "_blank", rel: "noreferrer" } : {});

function LinkRow({ links }) {
  const entries = Object.entries(links ?? {}).filter(([, href]) => href);
  if (!entries.length) return null;
  return (
    <span className="link-row">
      {entries.map(([key, href]) => (
        <a key={key} href={href} {...external(href)}>
          {LINK_LABELS[key] ?? key}
          <ArrowUpRight size={12} strokeWidth={1.75} aria-hidden="true" />
        </a>
      ))}
    </span>
  );
}

// Models being trained for release. Until a link exists, the row says so instead of linking.
export function ModelList({ items }) {
  return (
    <ul className="models">
      {items.map((m) => (
        <li key={m.name} className="model reveal">
          <div className="model__head">
            <h3 className="model__name">{m.name}</h3>
            <span className="model__area">{m.area}</span>
          </div>
          <p className="model__text">{m.oneLiner}</p>
          <p className="model__status">
            <span className="status-dot" aria-hidden="true" />
            {m.status}
            {Object.values(m.links ?? {}).some(Boolean) ? <LinkRow links={m.links} /> : <span className="model__pending">· not released yet</span>}
          </p>
        </li>
      ))}
    </ul>
  );
}

// Public code. Every item links to its GitHub repository first.
export function ProjectList({ items }) {
  return (
    <ul className="projects">
      {items.map((p) => (
        <li key={p.repo} className="project reveal">
          <a className="project__name" href={repoUrl(p.repo)} target="_blank" rel="noreferrer">
            {p.name}
            <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" />
          </a>
          <p className="project__text">{p.oneLiner}</p>
          <span className="project__meta">
            <span className="project__repo">{p.repo}</span>
            <LinkRow links={p.links} />
          </span>
        </li>
      ))}
    </ul>
  );
}
