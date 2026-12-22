// Renders ```diagram blocks (YAML spec) to static SVG at build time. The author places boxes on a grid;
// this file sizes them, routes the wires at right angles around boxes, group titles and each other,
// and leaves colour to CSS (src/styles.css, .dgm).
//
//   title, subtitle, caption
//   wide: true             let the panel grow past the text column
//   box: 168               widest a box may get before its text wraps
//   nodes:  id: { at: [col, row], label, note, kind, items, in, span, phone }
//     at     1-based cell; 1.5 sits halfway between two cells
//     phone  cell on narrow screens. Without any `phone`, the grid is transposed (left-to-right
//            becomes top-to-bottom) and so are the wire sides
//     kind   focus (the subject) · data (stored set) · ext (outside the system) · frozen (not trained)
//            mark (the attack) · many (N parallel copies) · op (+, ×, σ)
//     items  rows inside the box; "!text" marks a row, "*text" gives it the accent
//     in     id of the group that holds it;  span: columns the box covers
//   groups: id: Label  |  id: { label, note }
//   edges:  "a -> b: label"   -> plain · => main path · <-> both ways · --> optional · !> the attack
//           "a.bottom -> b.left" picks the sides; otherwise they follow from the grid
import YAML from "yaml";
import { esc, panel } from "./panel.js";

// Helvetica advance widths (1/1000 em) for ASCII 32–126. Arial and Neue Haas are close enough to size boxes.
const ADV = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const measure = (s, size) => [...String(s)].reduce((w, c) => w + (ADV[c.charCodeAt(0) - 32] ?? 600), 0) * (size / 1000) * 1.03;
const wrap = (s, size, max) => {
  const lines = [""];
  for (const word of String(s).split(/\s+/)) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (lines.at(-1) && measure(next, size) > max) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
};

const T = 14, N = 12.5, L = 12, PADX = 12, PADY = 11, LT = 19, LN = 16, ROW = 24;
const U = 6; // routing grid
const snap = (v) => Math.round(v / U) * U;
const KINDS = new Set(["box", "focus", "data", "ext", "frozen", "mark", "many", "op"]);
const EDGE = { "->": "flow", "=>": "main", "-->": "opt", "!>": "mark", "<->": "both" };
const FLIP = { right: "bottom", bottom: "right", left: "top", top: "left" };
const DIR = { right: [1, 0], left: [-1, 0], bottom: [0, 1], top: [0, -1] };

function parse(code) {
  const spec = YAML.parse(code);
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) throw new Error("diagram: the block must be a YAML mapping");
  const norm = (o) => Object.entries(o ?? {}).map(([id, v]) => ({ id, ...(typeof v === "string" ? { label: v } : v) }));
  const nodes = norm(spec.nodes).map((n) => ({ kind: "box", items: [], ...n }));
  const groups = norm(spec.groups);
  if (!nodes.length) throw new Error("diagram: needs `nodes`");
  const ids = new Set(nodes.map((n) => n.id));
  for (const n of nodes) {
    if (n.label == null) throw new Error(`diagram node "${n.id}" needs a label`);
    if (!Array.isArray(n.at)) throw new Error(`diagram node "${n.id}" needs a cell: at: [col, row]`);
    if (!KINDS.has(n.kind)) throw new Error(`diagram node "${n.id}": unknown kind "${n.kind}"`);
    if (n.in && !groups.some((g) => g.id === n.in)) throw new Error(`diagram node "${n.id}": unknown group "${n.in}"`);
  }
  const edges = (spec.edges ?? []).map((e) => {
    const raw = typeof e === "string" ? e : Object.entries(e).map(([k, v]) => `${k}: ${v}`)[0];
    const m = raw.match(/^\s*(\w+)(?:\.(\w+))?\s*(<->|-->|->|=>|!>)\s*(\w+)(?:\.(\w+))?\s*(?::\s*(.*))?$/);
    if (!m) throw new Error(`diagram edge not understood: ${raw}`);
    for (const id of [m[1], m[4]]) if (!ids.has(id)) throw new Error(`diagram edge "${raw}": unknown node "${id}"`);
    for (const s of [m[2], m[5]]) if (s && !DIR[s]) throw new Error(`diagram edge "${raw}": unknown side "${s}"`);
    return { raw, from: m[1], to: m[4], out: m[2], in: m[5], kind: EDGE[m[3]], label: m[6] ?? "" };
  });
  return { spec, nodes, groups, edges };
}

function sized(n, max) {
  if (n.kind === "op") return { ...n, w: 30, h: 30, title: [n.label], notes: [] };
  const title = wrap(n.label, T, max - 2 * PADX);
  const notes = n.note ? wrap(n.note, N, max - 2 * PADX) : [];
  const w = 2 * PADX + Math.max(...title.map((s) => measure(s, T) * 1.03), ...notes.map((s) => measure(s, N)), ...n.items.map((s) => measure(s, N)));
  const h = 2 * PADY + title.length * LT + (notes.length ? 2 + notes.length * LN : 0) + (n.items.length ? n.items.length * ROW - 3 : 0);
  return { ...n, w: Math.ceil(w), h, title, notes };
}

function place({ spec, nodes, groups, edges }, narrow) {
  const flip = narrow && !nodes.some((n) => n.phone);
  let bs = nodes.map((n) => sized(n, narrow ? 136 : (spec.box ?? 168)));
  bs = bs.map((n) => ({ ...n, span: flip ? 1 : (n.span ?? 1), cell: narrow ? (n.phone ?? [n.at[1], n.at[0]]) : n.at }));
  if (narrow && !flip) bs = bs.map((n) => ({ ...n, span: 1, cell: n.phone ?? n.at }));
  const es = edges.map((e) => ({ ...e, out: flip ? FLIP[e.out] : narrow ? undefined : e.out, in: flip ? FLIP[e.in] : narrow ? undefined : e.in }));
  const by = Object.fromEntries(bs.map((n) => [n.id, n]));

  const plain = bs.filter((n) => n.kind !== "op");
  const uniH = Math.max(...plain.filter((n) => !n.items.length).map((n) => n.h));
  plain.forEach((n) => (n.h = Math.max(n.h, uniH)));
  if (spec.uniform !== false) {
    const w = Math.max(...plain.filter((n) => n.span === 1).map((n) => n.w));
    plain.forEach((n) => (n.w = w));
  }

  // Tracks. A box on a half cell does not size a track.
  const track = (axis, dim) => {
    const count = Math.ceil(Math.max(...bs.map((n) => n.cell[axis] + (axis ? 0 : n.span - 1))));
    const size = Array(count).fill(0);
    for (const n of bs) if (Number.isInteger(n.cell[axis]) && n.span === 1) size[n.cell[axis] - 1] = Math.max(size[n.cell[axis] - 1], n[dim]);
    const base = axis ? (narrow ? 30 : 36) : narrow ? 24 : (spec.gap ?? 40);
    const gap = Array(count + 1).fill(base);
    gap[0] = gap[count] = 0;
    return { size: size.map((v) => v || 30), gap };
  };
  const cols = track(0, "w"), rows = track(1, "h");
  bs.forEach((n) => { if (n.kind !== "op" && n.span === 1 && Number.isInteger(n.cell[0])) n.w = cols.size[n.cell[0] - 1]; });

  // Room for groups and for the labels that sit in a gap.
  const pad = narrow ? 10 : 14;
  for (const g of groups) {
    const m = bs.filter((n) => n.in === g.id);
    g.head = 30 + (g.note ? LN : 0);
    const lo = (a) => Math.floor(Math.min(...m.map((n) => n.cell[a]))) - 1;
    const hi = (a) => Math.ceil(Math.max(...m.map((n) => n.cell[a] + (a ? 0 : n.span - 1))));
    Object.assign(g, { m, c0: lo(0), c1: hi(0), r0: lo(1), r1: hi(1) });
  }
  const bump = (tr, i, v) => (tr.extra[i] = Math.max(tr.extra[i], v));
  for (const tr of [cols, rows]) tr.extra = tr.gap.map(() => 0);
  for (const g of groups) { bump(cols, g.c0, pad); bump(rows, g.r0, g.head); }
  const after = [cols, rows].map((tr) => tr.gap.map(() => 0));
  for (const g of groups) { after[0][g.c1] = pad; after[1][g.r1] = pad; }
  [cols, rows].forEach((tr, a) => (tr.gap = tr.gap.map((v, i) => v + tr.extra[i] + after[a][i])));

  const side = (e) => {
    const a = by[e.from].cell, b = by[e.to].cell, dx = b[0] - a[0], dy = b[1] - a[1];
    const down = narrow;
    let s;
    if (down ? Math.abs(dy) >= 0.5 : Math.abs(dx) < 0.5) s = dy > 0 ? ["bottom", "top"] : ["top", "bottom"];
    else s = dx > 0 ? ["right", "left"] : ["left", "right"];
    return [e.out ?? s[0], e.in ?? s[1]];
  };
  es.forEach((e) => {
    [e.out, e.in] = side(e);
    e.lines = e.label ? wrap(e.label, L, narrow ? 84 : 112) : [];
    e.lw = e.lines.length ? Math.ceil(Math.max(...e.lines.map((s) => measure(s, L)))) + 12 : 0;
    e.lh = e.lines.length * 15 + 2;
    if (!e.label) return;
    const a = by[e.from].cell, b = by[e.to].cell;
    if (e.out === "right" && e.in === "left" && Math.ceil(b[0]) - Math.floor(a[0]) <= 1) cols.gap[Math.floor(a[0])] = Math.max(cols.gap[Math.floor(a[0])], e.lw + (narrow ? 26 : 40));
    if (e.out === "bottom" && e.in === "top" && Math.ceil(b[1]) - Math.floor(a[1]) <= 1) rows.gap[Math.floor(a[1])] = Math.max(rows.gap[Math.floor(a[1])], e.lh + 40);
  });

  const centres = (tr) => { let p = tr.gap[0]; return tr.size.map((s, i) => { const c = p + s / 2; p += s + tr.gap[i + 1]; return snap(c); }); };
  const cx = centres(cols), cy = centres(rows);
  const at = (c, v) => { const i = Math.floor(v) - 1, f = v - Math.floor(v); return f ? snap(c[i] + (c[i + 1] - c[i]) * f) : c[i]; };
  for (const n of bs) {
    n.cx = n.span > 1 ? snap((cx[n.cell[0] - 1] + cx[n.cell[0] + n.span - 2]) / 2) : at(cx, n.cell[0]);
    if (n.span > 1) n.w = cx[n.cell[0] + n.span - 2] - cx[n.cell[0] - 1] + (cols.size[n.cell[0] - 1] + cols.size[n.cell[0] + n.span - 2]) / 2;
    n.cy = at(cy, n.cell[1]);
    n.x = n.cx - n.w / 2;
    n.y = n.cy - n.h / 2;
  }
  // A group fills its cells, so sibling groups line up even when one holds fewer boxes.
  for (const g of groups) {
    const x0 = cx[g.c0] - cols.size[g.c0] / 2, x1 = cx[g.c1 - 1] + cols.size[g.c1 - 1] / 2;
    const y0 = cy[g.r0] - rows.size[g.r0] / 2, y1 = cy[g.r1 - 1] + rows.size[g.r1 - 1] / 2;
    Object.assign(g, { x: x0 - pad, y: y0 - g.head - 4, w: x1 - x0 + 2 * pad, h: y1 - y0 + g.head + 4 + pad });
  }
  return { bs, by, groups, es };
}

// Ports: a wire that can run straight keeps the middle of the side; the others step away towards their target.
function ports({ bs, by, groups, es }) {
  for (const n of bs) for (const s of Object.keys(DIR)) {
    const cross = DIR[s][0] ? "cy" : "cx";
    const ends = es.flatMap((e) => [
      ...(e.from === n.id && e.out === s ? [{ e, k: "p0", far: by[e.to] }] : []),
      ...(e.to === n.id && e.in === s ? [{ e, k: "p1", far: by[e.from] }] : []),
    ]).map((q) => ({ ...q, pull: q.far[cross] - n[cross] })).sort((a, b) => a.pull - b.pull);
    // a labelled wire needs its label's half width before the next one
    const room = Math.max(0, ...ends.map((q) => (q.e.label ? (DIR[s][0] ? q.e.lh : q.e.lw) / 2 + 9 : 0)));
    const half = (DIR[s][0] ? n.h : n.w) / 2 - 10;
    const step = n.kind === "op" ? 6 : Math.min(ends.length > 1 ? Math.max(12, Math.ceil(room / U) * U) : 12, Math.floor(half / U) * U);
    const zero = ends.findIndex((q) => q.pull === 0);
    const neg = ends.filter((q) => q.pull < 0).length;
    ends.forEach((q, i) => {
      let off = 0;
      if (ends.length > 1) off = zero >= 0 ? (i - zero) * step : neg === 0 || neg === ends.length ? snap((i - (ends.length - 1) / 2) * step * 2) / 2 : (i < neg ? i - neg : i - neg + 1) * step;
      off = snap(off);
      const [dx, dy] = DIR[s];
      // coming in through the top of a group: step past its title
      const g = s === "top" && q.pull !== 0 && q.far.in !== n.in && groups.find((v) => v.id === n.in && Math.floor(n.cell[1]) - 1 === v.r0);
      if (g) {
        const clear = g.x + 14 + Math.max(measure(g.label ?? "", 13), measure(g.note ?? "", N)) + 5;
        if (n.cx + off < clear && clear <= n.x + n.w - 10) off = Math.ceil((clear - n.cx) / U) * U;
      }
      q.e[q.k] = { x: n.cx + (dx ? (dx * n.w) / 2 : off), y: n.cy + (dy ? (dy * n.h) / 2 : off), dx, dy };
    });
  }
}

class Heap {
  a = [];
  push(k, v) { const a = this.a; let i = a.push([k, v]) - 1; while (i && a[(i - 1) >> 1][0] > a[i][0]) { [a[i], a[(i - 1) >> 1]] = [a[(i - 1) >> 1], a[i]]; i = (i - 1) >> 1; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[i], a[c]] = [a[c], a[i]]; i = c; } } return top[1]; }
  get size() { return this.a.length; }
}

function route({ bs, groups, es }) {
  const M = 10; // cells of free margin around everything
  const X1 = Math.max(...bs.map((n) => n.x + n.w), ...groups.map((g) => g.x + g.w)), Y1 = Math.max(...bs.map((n) => n.y + n.h), ...groups.map((g) => g.y + g.h));
  const X0 = Math.min(0, ...bs.map((n) => n.x), ...groups.map((g) => g.x)), Y0 = Math.min(0, ...bs.map((n) => n.y), ...groups.map((g) => g.y));
  const ox = snap(X0) - M * U, oy = snap(Y0) - M * U;
  const W = Math.ceil((X1 - ox) / U) + M, H = Math.ceil((Y1 - oy) / U) + M;
  const id = (i, j) => j * W + i;
  const inside = new Uint8Array(W * H), edgeH = new Uint8Array(W * H), edgeV = new Uint8Array(W * H), block = new Uint8Array(W * H), text = new Uint8Array(W * H), useH = new Uint8Array(W * H), useV = new Uint8Array(W * H);
  const fill = (arr, x, y, w, h) => { for (let j = Math.max(0, Math.ceil((y - oy) / U)); j <= Math.min(H - 1, Math.floor((y + h - oy) / U)); j++) for (let i = Math.max(0, Math.ceil((x - ox) / U)); i <= Math.min(W - 1, Math.floor((x + w - ox) / U)); i++) arr[id(i, j)] = 1; };
  bs.forEach((n) => fill(block, n.x - 9, n.y - 9, n.w + 18, n.h + 18));
  groups.forEach((g) => fill(text, g.x + 8, g.y + 4, Math.max(measure(g.label ?? "", 13), measure(g.note ?? "", N)) + 14, g.head));
  groups.forEach((g) => fill(inside, g.x, g.y, g.w, g.h));
  for (const g of groups) for (const d of [0, 1]) {
    fill(edgeH, g.x, g.y + d * g.h - 11, g.w, 22);
    fill(edgeV, g.x + d * g.w - 11, g.y, 22, g.h);
  }
  const stub = (p) => {
    // first grid cell clear of the box
    const d = 12, x = p.x + p.dx * d, y = p.y + p.dy * d;
    const f = (v, s) => (s > 0 ? Math.ceil(v) : s < 0 ? Math.floor(v) : Math.round(v));
    return [f((x - ox) / U, p.dx), f((y - oy) / U, p.dy)];
  };
  const D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const straight = (e) => (e.p0.dx && e.p0.y === e.p1.y) || (e.p0.dy && e.p0.x === e.p1.x);
  const len = (e) => Math.abs(e.p0.x - e.p1.x) + Math.abs(e.p0.y - e.p1.y);
  for (const e of [...es].sort((a, b) => straight(b) - straight(a) || len(a) - len(b))) {
    const [si, sj] = stub(e.p0), [gi, gj] = stub(e.p1);
    const sd = D.findIndex(([x, y]) => x === e.p0.dx && y === e.p0.dy), gd = D.findIndex(([x, y]) => x === -e.p1.dx && y === -e.p1.dy);
    const cost = new Float64Array(W * H * 4).fill(Infinity), prev = new Int32Array(W * H * 4).fill(-1);
    const heap = new Heap(), s0 = id(si, sj) * 4 + sd;
    cost[s0] = 0;
    heap.push(0, s0);
    let goal = -1;
    const gap = straight(e) ? 0 : 1;
    while (heap.size) {
      const s = heap.pop(), d = s % 4, c = (s - d) / 4, i = c % W, j = (c - i) / W;
      if (i === gi && j === gj && d === gd) { goal = s; break; }
      for (let nd = 0; nd < 4; nd++) {
        if ((nd + 2) % 4 === d) continue;
        const ni = nd === d ? i + D[nd][0] : i, nj = nd === d ? j + D[nd][1] : j;
        if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
        const nc = id(ni, nj);
        if (block[nc] && !(ni === gi && nj === gj)) continue;
        let w = nd === d ? 1 : 9;
        if (nd === d) {
          const horiz = D[nd][1] === 0, same = horiz ? useH : useV, other = horiz ? useV : useH;
          if (same[nc]) w += 40;
          if (other[nc]) w += 7;
          const k = horiz ? W : 1;
          if (gap && (same[nc - k] || same[nc + k])) w += 5;
          if (text[nc]) w += 30;
          if (inside[nc]) w += 0.4; // turn outside a group when it costs the same
          if ((horiz ? edgeH : edgeV)[nc]) w += 6;
        }
        const ns = nc * 4 + nd, t = cost[s] + w;
        if (t < cost[ns]) { cost[ns] = t; prev[ns] = s; heap.push(t + Math.abs(ni - gi) + Math.abs(nj - gj), ns); }
      }
    }
    if (goal < 0) throw new Error(`diagram edge "${e.raw}": no way through, leave more room on the grid`);
    const path = [];
    for (let s = goal; s >= 0; s = prev[s]) { const c = (s - (s % 4)) / 4, i = c % W; path.unshift([ox + i * U, oy + ((c - i) / W) * U]); }
    for (let q = 0; q < path.length - 1; q++) { const h = path[q][1] === path[q + 1][1]; for (const p of [path[q], path[q + 1]]) (h ? useH : useV)[id(Math.round((p[0] - ox) / U), Math.round((p[1] - oy) / U))] = 1; }
    // a turn repeats its cell, so drop repeats before merging straight runs
    const pts = [[e.p0.x, e.p0.y], ...path, [e.p1.x, e.p1.y]].filter((p, i, all) => !i || p[0] !== all[i - 1][0] || p[1] !== all[i - 1][1]);
    e.pts = pts.filter((p, i) => { const a = pts[i - 1], b = pts[i + 1]; return !a || !b || !((a[0] === p[0] && p[0] === b[0]) || (a[1] === p[1] && p[1] === b[1])); });
  }
}

// Each label goes on its own wire, where it covers no other wire, box or label.
function labels({ bs, es }) {
  const done = [];
  const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const e of es.filter((q) => q.label)) {
    let best;
    for (let i = 0; i < e.pts.length - 1; i++) {
      const [a, b] = [e.pts[i], e.pts[i + 1]], len = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), horiz = a[1] === b[1];
      for (const f of [0.5, 0.4, 0.6, 0.3, 0.7]) {
        const box = { x: a[0] + (b[0] - a[0]) * f - e.lw / 2, y: a[1] + (b[1] - a[1]) * f - e.lh / 2, w: e.lw, h: e.lh };
        let bad = Math.abs(f - 0.5) * 20 + Math.max(0, (horiz ? e.lw : e.lh) + 24 - len) * 4 - len / 20;
        for (const n of bs) if (hit(box, { x: n.x - 4, y: n.y - 4, w: n.w + 8, h: n.h + 8 })) bad += 500;
        for (const d of done) if (hit(box, d)) bad += 500;
        for (const o of es) if (o !== e) for (let k = 0; k < o.pts.length - 1; k++) {
          const [p, q] = [o.pts[k], o.pts[k + 1]];
          if (hit(box, { x: Math.min(p[0], q[0]) - 2, y: Math.min(p[1], q[1]) - 2, w: Math.abs(p[0] - q[0]) + 4, h: Math.abs(p[1] - q[1]) + 4 })) bad += 200;
        }
        if (!best || bad < best.bad) best = { ...box, bad };
      }
    }
    if (best.bad >= 120) throw new Error(`diagram edge "${e.raw}": no room for its label`);
    done.push((e.box = best));
  }
}

const r = (v) => Math.round(v * 2) / 2;

function drawNode(n) {
  const { w, h, kind } = n, x = Math.round(n.x), y = Math.round(n.y);
  let s = `<g class="dgm-n dgm-n--${kind}">`;
  if (kind === "data" || kind === "many") for (const d of [3, 6]) s += `<path class="sheet" d="M${r(x + d)} ${r(y + h) + d - 0.5}H${r(x + w) + d - 0.5}V${r(y + d)}"/>`;
  s += `<rect class="face" x="${r(x)}" y="${r(y)}" width="${w}" height="${h}"/>`;
  if (["box", "data", "many"].includes(kind)) s += `<rect class="rule" x="${r(x)}" y="${r(y)}" width="${w}" height="1"/><rect class="tick" x="${r(x)}" y="${r(y)}" width="8" height="1"/>`;
  if (kind === "op") return `${s}<text class="t" x="${n.cx}" y="${n.cy + 5}" text-anchor="middle">${esc(n.label)}</text></g>`;
  const text = n.title.length * LT + (n.notes.length ? 2 + n.notes.length * LN : 0);
  let ty = n.items.length ? y + PADY : y + (h - text) / 2;
  n.title.forEach((l) => ((s += `<text class="t" x="${r(x + PADX)}" y="${r(ty + 14)}">${esc(l)}</text>`), (ty += LT)));
  ty += 2;
  n.notes.forEach((l) => ((s += `<text class="n" x="${r(x + PADX)}" y="${r(ty + 12)}">${esc(l)}</text>`), (ty += LN)));
  n.items.forEach((row, i) => {
    const cls = { "!": " m", "*": " a" }[String(row)[0]] ?? "", top = r(y + h - (n.items.length - i) * ROW);
    s += `<line class="row" x1="${r(x)}" x2="${r(x + w)}" y1="${top}" y2="${top}"/><text class="n${cls}" x="${r(x + PADX)}" y="${top + 16}">${esc(String(row).replace(/^[!*]/, ""))}</text>`;
  });
  return s + "</g>";
}

function draw(parsed, narrow) {
  const g = place(parsed, narrow);
  ports(g);
  route(g);
  labels(g);
  const { bs, groups, es } = g;
  const xs = [], ys = [];
  const add = (x, y, w = 0, h = 0) => { xs.push(x, x + w); ys.push(y, y + h); };
  bs.forEach((n) => add(n.x, n.y, n.w + (["data", "many"].includes(n.kind) ? 6 : 0), n.h + (["data", "many"].includes(n.kind) ? 6 : 0)));
  groups.forEach((q) => add(q.x, q.y, q.w, q.h));
  es.forEach((e) => { e.pts.forEach((p) => add(p[0] - 1, p[1] - 1, 2, 2)); if (e.box) add(e.box.x, e.box.y, e.box.w, e.box.h); });
  const vx = Math.floor(Math.min(...xs)) - 1, vy = Math.floor(Math.min(...ys)) - 1, w = 2 * Math.ceil((Math.ceil(Math.max(...xs)) + 1 - vx) / 2), // even, so centring keeps whole pixels
     h = Math.ceil(Math.max(...ys)) + 1 - vy;

  const back = groups.map((q) => `<rect class="dgm-g" x="${r(q.x)}" y="${r(q.y)}" width="${r(q.w)}" height="${r(q.h)}"/><text class="dgm-gt" x="${r(q.x + 14)}" y="${r(q.y + 21)}">${esc(q.label ?? "")}</text>${q.note ? `<text x="${r(q.x + 14)}" y="${r(q.y + 38)}">${esc(q.note)}</text>` : ""}`).join("");
  const wires = es.map((e) => {
    const head = (a, b) => { const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]); return { end: [b[0] - dx * 6, b[1] - dy * 6], tip: [b, [b[0] - dx * 7 - dy * 4, b[1] - dy * 7 - dx * 4], [b[0] - dx * 7 + dy * 4, b[1] - dy * 7 + dx * 4]] }; };
    const heads = [head(...e.pts.slice(-2))], line = [...e.pts.slice(0, -1), heads[0].end];
    if (e.kind === "both") { heads.push(head(e.pts[1], e.pts[0])); line[0] = heads[1].end; }
    // the wire is cut under its label, so the label needs no background
    let lab = "";
    if (e.box) lab = e.lines.map((t, i) => `<text class="dgm-l${e.kind === "mark" ? " m" : ""}" text-anchor="middle" x="${r(e.box.x + e.box.w / 2)}" y="${r(e.box.y + 12.5 + i * 15)}">${esc(t)}</text>`).join("");
    const segs = e.box ? cut(line, e.box) : [line];
    return `<g class="dgm-e dgm-e--${e.kind}">${segs.map((q) => `<polyline points="${q.map((p) => p.map(r).join(",")).join(" ")}"/>`).join("")}${heads.map((q) => `<polygon points="${q.tip.map((p) => p.map(r).join(",")).join(" ")}"/>`).join("")}</g>${lab}`;
  });
  // the attack and the main path go on top of plain wires
  const order = { flow: 0, both: 0, opt: 0, main: 1, mark: 2 };
  const sorted = wires.map((s, i) => [order[es[i].kind], s]).sort((a, b) => a[0] - b[0]).map((q) => q[1]).join("");
  return { w, h, body: `<g transform="translate(${-vx} ${-vy})">${back}${sorted}${bs.map(drawNode).join("")}</g>` };
}

function cut(line, b) {
  const inside = (p) => p[0] >= b.x && p[0] <= b.x + b.w && p[1] >= b.y && p[1] <= b.y + b.h;
  const mid = [b.x + b.w / 2, b.y + b.h / 2];
  for (let i = 0; i < line.length - 1; i++) {
    const [p, q] = [line[i], line[i + 1]], horiz = p[1] === q[1];
    if (horiz ? Math.abs(p[1] - mid[1]) > 1 || mid[0] < Math.min(p[0], q[0]) || mid[0] > Math.max(p[0], q[0]) : Math.abs(p[0] - mid[0]) > 1 || mid[1] < Math.min(p[1], q[1]) || mid[1] > Math.max(p[1], q[1])) continue;
    const s = horiz ? Math.sign(q[0] - p[0]) : Math.sign(q[1] - p[1]);
    const a = horiz ? [mid[0] - (s * b.w) / 2, p[1]] : [p[0], mid[1] - (s * b.h) / 2], z = horiz ? [mid[0] + (s * b.w) / 2, p[1]] : [p[0], mid[1] + (s * b.h) / 2];
    return [[...line.slice(0, i + 1), a], [z, ...line.slice(i + 1)]].filter((l) => !l.every(inside));
  }
  return [line];
}

export function renderDiagram(code) {
  const parsed = parse(code);
  const { spec, edges, nodes } = parsed;
  const name = (id) => nodes.find((n) => n.id === id).label;
  const alt = `${spec.title ?? "Diagram"}. ${edges.map((e) => `${name(e.from)} to ${name(e.to)}${e.label ? ` (${e.label})` : ""}`).join("; ")}.`;
  // Two drawings, one per screen width; CSS shows the one that fits.
  const [wide, narrow] = ["w", "n"].map((k) => {
    const d = draw(parsed, k === "n");
    return `<svg class="dgm dgm--${k}" viewBox="0 0 ${d.w} ${d.h}" width="${d.w}" height="${d.h}" role="img" aria-label="${esc(alt)}">${d.body}</svg>`;
  });
  return panel({ ...spec, className: `panel--dgm${spec.wide ? " panel--wide" : ""}`, body: wide + narrow });
}
