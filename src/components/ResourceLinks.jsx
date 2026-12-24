import { FileText, Trophy } from "lucide-react";

const ICONS = {
  devpost: { label: "Devpost", className: "icon-mask icon-mask--devpost" },
  github: { label: "GitHub", className: "icon-mask icon-mask--github" },
  blog: { label: "Write-up", lucide: FileText },
  results: { label: "Official results", lucide: Trophy },
};

// One icon per link (GitHub, Devpost, write-up, official results), used by the hackathons and the projects.
export default function ResourceLinks({ links, title }) {
  return (
    <span className="xp__links">
      {Object.entries(links).map(([key, href]) => {
        const icon = ICONS[key];
        const Lucide = icon.lucide;
        const external = !href.startsWith("/");
        return (
          <a
            key={key}
            href={href}
            aria-label={`${title} on ${icon.label}`}
            title={icon.label}
            {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
          >
            {Lucide ? <Lucide size={19} strokeWidth={1.75} aria-hidden="true" /> : <span className={icon.className} aria-hidden="true" />}
          </a>
        );
      })}
    </span>
  );
}
