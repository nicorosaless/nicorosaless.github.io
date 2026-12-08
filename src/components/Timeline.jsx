import { useState } from "react";
import ResourceLinks from "./ResourceLinks";

// Logos come in every shape, from wide wordmarks to square marks. Sizing each one to the same
// area (not the same height) makes them read as equally heavy. `scale` corrects marks with a lot
// of internal whitespace, like a symbol next to small text.
const LOGO_AREA = 2400;
const MAX_W = 128;
const MAX_H = 44;

function Logo({ src, alt, scale = 1 }) {
  const [size, setSize] = useState(null);
  const onLoad = (e) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
    if (!w || !h) return;
    const ratio = w / h;
    let width = Math.sqrt(LOGO_AREA * ratio) * scale;
    let height = width / ratio;
    if (width > MAX_W * scale) [width, height] = [MAX_W * scale, (MAX_W * scale) / ratio];
    if (height > MAX_H) [width, height] = [MAX_H * ratio, MAX_H];
    setSize({ width: Math.round(width), height: Math.round(height) });
  };
  // Until it is measured the logo is hidden by a class, not an inline style, so the <noscript> rule in
  // index.html can show the prerendered logos when JavaScript never runs.
  return <img src={src} alt={alt} title={alt} onLoad={onLoad} className={size ? undefined : "is-measuring"} style={size ?? undefined} />;
}

function Body({ text }) {
  return text.split("\n\n").map((para) => (
    <p key={para.slice(0, 24)} className="xp__text">
      {para}
    </p>
  ));
}

// Rail · logos · text. Used for both jobs and hackathons. `collapsible` folds each body into a
// <details>, so the list reads as one line per item.
export default function Timeline({ items, collapsible = false }) {
  return (
    <ol className="xp">
      {items.map((item) => (
        <li key={`${item.title}-${item.date}`} className={`xp__item${item.upcoming ? " xp__item--upcoming" : ""} reveal`}>
          <div className="xp__rail" aria-hidden="true">
            <span className="xp__dot" />
          </div>
          <div className={`xp__logo${item.logos.length > 1 ? " xp__logo--stack" : ""}`}>
            {item.logos.map((l) => (
              <Logo key={l.src} {...l} />
            ))}
          </div>
          <div className="xp__body">
            <div className="xp__head">
              <h3 className="xp__role">{item.title}</h3>
              <span className="xp__date">{item.date}</span>
            </div>
            {(item.result || item.links) && (
              <div className="xp__meta">
                {item.result && <span className="xp__result">{item.result}</span>}
                {item.links && <ResourceLinks links={item.links} title={item.title} />}
              </div>
            )}
            {item.body &&
              (collapsible ? (
                <details className="xp__more">
                  <summary>What we built</summary>
                  <Body text={item.body} />
                </details>
              ) : (
                <Body text={item.body} />
              ))}
          </div>
        </li>
      ))}
    </ol>
  );
}
