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
// paragraph. Projects without a `story` go in a plain list at the end.
export function ProjectNotes({ items, withMore = true }) {
  const sorted = newestFirst(items);
  const told = sorted.filter((p) => p.story);
  const rest = sorted.filter((p) => !p.story);
  return (
    <>
      <div className="pnotes">
        {told.map((p) => (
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
      {withMore && rest.length > 0 && (
        <div className="pmore reveal">
          <p className="pmore__intro">Smaller tools I made for myself:</p>
          <ul className="pmore__list">
            {rest.map((p) => (
              <li key={p.repo}>
                <span className="pmore__name">{p.name}</span>
                <ResourceLinks links={iconLinks(p)} title={p.name} />
                <span className="pmore__short">{p.oneLiner}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
