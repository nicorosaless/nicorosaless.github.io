import { repoUrl } from "../data/profile";
import { storyParts } from "../story";
import ResourceLinks from "./ResourceLinks";

const external = (href) => (/^https?:/.test(href) ? { target: "_blank", rel: "noreferrer" } : {});

const newestFirst = (items) => [...items].sort((a, b) => b.started.localeCompare(a.started));

// The same icons as the hackathons: GitHub always, the write-up when there is one.
const iconLinks = (p) => ({ github: repoUrl(p.repo), ...(p.links?.post ? { blog: p.links.post } : {}) });

function Story({ text }) {
  return storyParts(text).map((part, i) =>
    typeof part === "string" ? (
      part
    ) : (
      <a key={i} href={part.href} {...external(part.href)}>
        {part.text}
      </a>
    ),
  );
}

// Public code, written up the way shud.in does it: each project is its name, its links as icons and a
// paragraph.
export function ProjectNotes({ items }) {
  return (
    <div className="pnotes">
      {newestFirst(items).map((p) => (
        <article key={p.repo} className="pnote reveal">
          <div className="pnote__head">
            <h3 className="pnote__name">{p.name}</h3>
            <ResourceLinks links={iconLinks(p)} title={p.name} />
          </div>
          <p className="pnote__text">
            <Story text={p.story} />
          </p>
        </article>
      ))}
    </div>
  );
}
