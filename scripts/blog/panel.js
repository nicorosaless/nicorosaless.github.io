// The frame every figure shares: title, what is being measured, body, caption.
export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function panel({ className = "", title, subtitle, caption, body }) {
  const head = [title && `<p class="panel__title">${esc(title)}</p>`, subtitle && `<p class="panel__sub">${esc(subtitle)}</p>`].filter(Boolean);
  return (
    `<figure class="${["panel", className].filter(Boolean).join(" ")}">` +
    (head.length ? `<div class="panel__head">${head.join("")}</div>` : "") +
    `<div class="panel__body">${body}</div>` +
    (caption ? `<figcaption>${esc(caption)}</figcaption>` : "") +
    `</figure>\n`
  );
}
