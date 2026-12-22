// Renders ```chart blocks (YAML spec) to static SVG at build time (`rows` is plain HTML).
// Colors come from CSS custom properties, so charts follow the site theme.
//
// Spec (every key optional unless noted):
//   type: line | bar | hbar | scatter | rows              (default line)
//   title, subtitle, caption, x_label, y_label            subtitle: what is measured, and which way is better
//   x: [labels]            category labels for line, bar and hbar (hbar draws them on the left)
//   series: [{ name, data, error, line }]                 (or a single top-level `data`/`error`)
//     data   line/bar/hbar: one number per label (null skips it)
//            scatter: [[x, y], …] or [[x, y, "point label"], …]
//     error  one entry per data point: a number (±) or [lo, hi] (absolute bounds); null skips it
//     line   scatter only: join the points with a line
//   y_min, y_max, x_min, x_max                            fix the value range
//   y_log: true  (line, bar, scatter)   x_log: true  (hbar, scatter)
//   ref_line: 0.5 | { y: 0.5, label: chance } | { x: 1 } | [ … ]   dashed reference line(s); a plain
//            number or `value` sits on the value axis (y, or x for hbar); x needs hbar or scatter
//   show_values: true                                     hbar: print each value after its bar
//   unit: "%"                                             rows: printed after each value
//
// `rows` compares a few systems: one group per label in `x`, one row per series (name, bar, value).
// The first series is the subject and takes the accent; the rest are grey.
import YAML from "yaml";
import { esc, panel } from "./panel.js";

const W = 640;
const H = 320;
const PAD = { top: 16, right: 24, bottom: 36, left: 52 };
const SERIES_VARS = ["--chart-1", "--chart-2", "--chart-3", "--chart-4"];
const TYPES = ["line", "bar", "hbar", "scatter", "rows"];

const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const f1 = (v) => v.toFixed(1);
const colorOf = (si) => `var(${SERIES_VARS[si % SERIES_VARS.length]})`;

export const fmt = (v) => (Math.abs(v) >= 1000 ? v.toLocaleString("en-US") : String(+v.toPrecision(4)));

export function niceTicks(min, max, count = 5) {
  if (min === max) max = min + 1;
  const span = max - min;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) ?? 10 * mag;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(10));
  return ticks;
}

// Decades that cover [min, max]; with two decades or fewer, 2 and 5 are ticked too.
export function logTicks(min, max) {
  if (!(min > 0)) throw new Error("chart: a log axis needs every value > 0");
  const e0 = Math.floor(Math.log10(min));
  let e1 = Math.ceil(Math.log10(max));
  if (e1 === e0) e1 += 1;
  const mults = e1 - e0 <= 2 ? [1, 2, 5] : [1];
  const top = 10 ** e1;
  const ticks = [];
  for (let e = e0; e <= e1; e++) {
    for (const m of mults) {
      const v = +(m * 10 ** e).toPrecision(6);
      if (v <= top * (1 + 1e-9)) ticks.push(v);
    }
  }
  return ticks;
}

// Maps values onto [r0, r1] in pixels. `zero` pulls 0 into a linear domain (bars start at 0).
function makeScale(values, { min, max, log, zero }, [r0, r1]) {
  const finite = values.filter(isNum);
  if (!finite.length && (min == null || max == null)) throw new Error("chart: nothing numeric to plot");
  const extra = zero && !log ? [0] : [];
  const lo = min ?? Math.min(...finite, ...extra);
  const hi = max ?? Math.max(...finite, ...extra);
  if (log) {
    if (finite.some((v) => v <= 0)) throw new Error("chart: a log axis needs every value > 0");
    const ticks = logTicks(lo, hi);
    const a = Math.log10(ticks[0]);
    const b = Math.log10(ticks.at(-1));
    return { ticks, base: ticks[0], map: (v) => r0 + ((Math.log10(v) - a) / (b - a)) * (r1 - r0) };
  }
  const ticks = niceTicks(lo, hi);
  const a = ticks[0];
  const b = ticks.at(-1);
  return { ticks, base: Math.min(Math.max(0, a), b), map: (v) => r0 + ((v - a) / (b - a)) * (r1 - r0) };
}

function errInterval(v, e) {
  if (e == null || v == null) return null;
  if (isNum(e)) return [v - e, v + e];
  if (Array.isArray(e) && e.length === 2 && e.every(isNum)) return [Math.min(...e), Math.max(...e)];
  throw new Error(`chart: error entries are a number (±) or [lo, hi], got ${JSON.stringify(e)}`);
}

const whiskerV = (x, y1, y2) =>
  `<path class="chart__err" d="M${f1(x)},${f1(y1)}V${f1(y2)}M${f1(x - 4)},${f1(y1)}H${f1(x + 4)}M${f1(x - 4)},${f1(y2)}H${f1(x + 4)}"/>`;
const whiskerH = (y, x1, x2) =>
  `<path class="chart__err" d="M${f1(x1)},${f1(y)}H${f1(x2)}M${f1(x1)},${f1(y - 4)}V${f1(y + 4)}M${f1(x2)},${f1(y - 4)}V${f1(y + 4)}"/>`;
const errText = (iv) => (iv ? ` [${fmt(iv[0])}, ${fmt(iv[1])}]` : "");
const tip = (s, label, value, iv) => `<title>${esc(s.name ? `${s.name} · ` : "")}${esc(label)}: ${esc(value)}${esc(errText(iv))}</title>`;

function normalize(spec) {
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) throw new Error("chart: the block must be a YAML mapping");
  const type = spec.type ?? "line";
  if (!TYPES.includes(type)) throw new Error(`chart: unknown type "${type}" (use ${TYPES.join(" | ")})`);
  if (spec.x_log && (type === "line" || type === "bar")) throw new Error(`chart: x_log needs type hbar or scatter, not ${type}`);
  if (spec.y_log && type === "hbar") throw new Error("chart: hbar puts values on the x axis; use x_log");

  const series = spec.series ?? (spec.data ? [{ name: spec.name ?? "", data: spec.data, error: spec.error }] : null);
  if (!Array.isArray(series) || !series.length) throw new Error("chart: needs `series` (or `data`)");
  series.forEach((s, i) => {
    const who = `series "${s.name ?? i + 1}"`;
    if (!Array.isArray(s.data)) throw new Error(`chart: ${who} needs a \`data\` list`);
    if (s.error != null && (!Array.isArray(s.error) || s.error.length !== s.data.length)) {
      throw new Error(`chart: ${who}: \`error\` needs one entry per data point`);
    }
    if (type === "scatter") {
      for (const p of s.data) {
        if (!Array.isArray(p) || !isNum(p[0]) || !isNum(p[1])) throw new Error(`chart: ${who}: scatter points are [x, y] or [x, y, "label"]`);
      }
    } else {
      for (const v of s.data) if (v != null && !isNum(v)) throw new Error(`chart: ${who}: values must be numbers or null, got ${JSON.stringify(v)}`);
    }
  });

  const n = Math.max(...series.map((s) => s.data.length));
  const x = spec.x ?? Array.from({ length: n }, (_, i) => i + 1);
  if (type !== "scatter" && x.length < n) throw new Error("chart: `x` has fewer labels than data points");
  // Numeric axes per type: line and bar plot values up y, hbar along x, scatter on both.
  const axes = type === "scatter" ? ["x", "y"] : type === "hbar" ? ["x"] : ["y"];
  const valueAxis = type === "hbar" ? "x" : "y";
  for (const axis of ["x", "y"]) {
    const [kMin, kMax] = [`${axis}_min`, `${axis}_max`];
    for (const k of [kMin, kMax]) {
      if (spec[k] == null) continue;
      if (!axes.includes(axis)) throw new Error(`chart: ${type} charts have no numeric ${axis} axis, so ${k} does not apply`);
      if (!isNum(spec[k])) throw new Error(`chart: ${k} must be a number, got ${JSON.stringify(spec[k])}`);
      if (spec[`${axis}_log`] && spec[k] <= 0) throw new Error(`chart: ${k} must be > 0 on a log axis`);
    }
    if (isNum(spec[kMin]) && isNum(spec[kMax]) && spec[kMin] >= spec[kMax]) throw new Error(`chart: ${kMin} must be below ${kMax}`);
  }

  // Each reference line ends up as { x } or { y } on an axis the chart has; `value` means the value axis.
  const refs = (spec.ref_line == null ? [] : [].concat(spec.ref_line)).map((r) => {
    if (isNum(r)) r = { value: r };
    if (!r || ![r.x, r.y, r.value].some(isNum)) throw new Error("chart: ref_line is a number or { x | y | value: number, label }");
    const keys = ["x", "y", "value"].filter((k) => r[k] != null);
    if (keys.length !== 1 || !isNum(r[keys[0]])) throw new Error("chart: each ref_line takes one of x, y or value, as a number");
    const axis = keys[0] === "value" ? valueAxis : keys[0];
    if (!axes.includes(axis)) throw new Error(`chart: ${type} charts take ref_line { ${valueAxis} } or a plain number, not { ${axis} }`);
    return { [axis]: r[keys[0]], label: r.label };
  });
  return { ...spec, type, series, x, refs };
}

function yAxis(parts, ys, x0, x1) {
  for (const t of ys.ticks) {
    const y = f1(ys.map(t));
    parts.push(`<line class="chart__grid" x1="${x0}" x2="${x1}" y1="${y}" y2="${y}"/>`);
    parts.push(`<text class="chart__tick" x="${x0 - 8}" y="${y}" text-anchor="end" dominant-baseline="middle">${fmt(t)}</text>`);
  }
}

function xAxis(parts, xs, y0, y1) {
  for (const t of xs.ticks) {
    const x = f1(xs.map(t));
    parts.push(`<line class="chart__grid" x1="${x}" x2="${x}" y1="${y0}" y2="${y1}"/>`);
    parts.push(`<text class="chart__tick" x="${x}" y="${y1 + 18}" text-anchor="middle">${fmt(t)}</text>`);
  }
}

function refH(parts, r, ys, x0, x1) {
  const y = f1(ys.map(r.y));
  parts.push(`<line class="chart__ref" x1="${x0}" x2="${x1}" y1="${y}" y2="${y}"/>`);
  if (r.label) parts.push(`<text class="chart__ref-label" x="${x1}" y="${f1(+y - 5)}" text-anchor="end">${esc(r.label)}</text>`);
}

function refV(parts, r, xs, y0, y1) {
  const x = f1(xs.map(r.x));
  parts.push(`<line class="chart__ref" x1="${x}" x2="${x}" y1="${y0}" y2="${y1}"/>`);
  if (r.label) parts.push(`<text class="chart__ref-label" x="${x}" y="${y0 - 5}" text-anchor="middle">${esc(r.label)}</text>`);
}

// line and bar: categories along x, values up y.
function renderColumns(spec) {
  const { type, series, x, refs } = spec;
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const errs = series.map((s) => s.data.map((v, i) => errInterval(v, s.error?.[i])));
  const values = [...series.flatMap((s) => s.data), ...errs.flat(2), ...refs.map((r) => r.y)];
  const ys = makeScale(values, { min: spec.y_min, max: spec.y_max, log: spec.y_log, zero: type === "bar" }, [PAD.top + ih, PAD.top]);
  const parts = [];
  yAxis(parts, ys, PAD.left, W - PAD.right);

  const band = iw / x.length;
  const sx = (i) => (type === "bar" ? PAD.left + band * (i + 0.5) : PAD.left + (x.length === 1 ? iw / 2 : (i / (x.length - 1)) * iw));
  const labelEvery = Math.ceil(x.length / 10);
  x.forEach((label, i) => {
    if (i % labelEvery) return;
    parts.push(`<text class="chart__tick" x="${f1(sx(i))}" y="${H - PAD.bottom + 18}" text-anchor="middle">${esc(label)}</text>`);
  });

  series.forEach((s, si) => {
    const color = colorOf(si);
    if (type === "line") {
      const pts = s.data.map((v, i) => (v == null ? null : [sx(i), ys.map(v)]));
      const d = pts.reduce((acc, p, i) => (p ? acc + `${acc && pts[i - 1] ? "L" : "M"}${f1(p[0])},${f1(p[1])}` : acc), "");
      parts.push(`<path class="chart__line" d="${d}" style="stroke:${color}"/>`);
      pts.forEach((p, i) => {
        if (!p) return;
        const iv = errs[si][i];
        if (iv) parts.push(whiskerV(p[0], ys.map(iv[0]), ys.map(iv[1])));
        parts.push(`<circle class="chart__dot" cx="${f1(p[0])}" cy="${f1(p[1])}" r="3" style="fill:${color}">${tip(s, x[i], fmt(s.data[i]), iv)}</circle>`);
      });
    } else {
      const gap = band * 0.2;
      const bw = (band - gap) / series.length;
      const yBase = ys.map(ys.base);
      s.data.forEach((v, i) => {
        if (v == null) return;
        const bx = PAD.left + band * i + gap / 2 + bw * si;
        const yv = ys.map(v);
        const iv = errs[si][i];
        parts.push(`<rect class="chart__bar" x="${f1(bx)}" y="${f1(Math.min(yv, yBase))}" width="${f1(Math.max(bw - 1, 1))}" height="${f1(Math.abs(yBase - yv))}" style="fill:${color}">${tip(s, x[i], fmt(v), iv)}</rect>`);
        if (iv) parts.push(whiskerV(bx + (bw - 1) / 2, ys.map(iv[0]), ys.map(iv[1])));
      });
    }
  });

  for (const r of refs) refH(parts, r, ys, PAD.left, W - PAD.right);
  return { parts, height: H };
}

// hbar: one row per label, values along x. Reads well for rankings with long names.
function renderHbar(spec) {
  const { series, x: labels, refs } = spec;
  const rowH = Math.max(26, 12 * series.length + 14);
  const longest = Math.max(...labels.map((l) => String(l).length));
  const left = Math.min(240, Math.max(64, Math.round(longest * 6.6) + 16));
  const right = spec.show_values ? 56 : PAD.right;
  // Room above the rows for reference-line labels, which sit on top of the plot.
  const plotTop = PAD.top + (refs.some((r) => r.label) ? 12 : 0);
  const plotBottom = plotTop + rowH * labels.length;
  const height = plotBottom + PAD.bottom;

  const errs = series.map((s) => s.data.map((v, i) => errInterval(v, s.error?.[i])));
  const values = [...series.flatMap((s) => s.data), ...errs.flat(2), ...refs.map((r) => r.x)];
  const xs = makeScale(values, { min: spec.x_min, max: spec.x_max, log: spec.x_log, zero: true }, [left, W - right]);
  const parts = [];
  xAxis(parts, xs, plotTop, plotBottom);

  const inner = rowH * 0.72;
  const bh = inner / series.length;
  const xBase = xs.map(xs.base);
  labels.forEach((label, r) => {
    const rowTop = plotTop + rowH * r;
    parts.push(`<text class="chart__tick chart__cat" x="${left - 8}" y="${f1(rowTop + rowH / 2)}" text-anchor="end" dominant-baseline="middle">${esc(label)}</text>`);
    series.forEach((s, si) => {
      const v = s.data[r];
      if (v == null) return;
      const y = rowTop + (rowH - inner) / 2 + bh * si;
      const xv = xs.map(v);
      const iv = errs[si][r];
      parts.push(`<rect class="chart__bar" x="${f1(Math.min(xv, xBase))}" y="${f1(y)}" width="${f1(Math.abs(xv - xBase))}" height="${f1(Math.max(bh - 1, 1))}" style="fill:${colorOf(si)}">${tip(s, label, fmt(v), iv)}</rect>`);
      if (iv) parts.push(whiskerH(y + (bh - 1) / 2, xs.map(iv[0]), xs.map(iv[1])));
      if (spec.show_values) {
        const end = Math.max(xv, iv ? xs.map(iv[1]) : xv);
        parts.push(`<text class="chart__value" x="${f1(end + 6)}" y="${f1(y + bh / 2)}" dominant-baseline="middle">${fmt(v)}</text>`);
      }
    });
  });

  for (const r of refs) refV(parts, r, xs, plotTop, plotBottom);
  return { parts, height };
}

// scatter: numeric x and y, optional point labels, optional connecting line per series.
function renderScatter(spec) {
  const { series, refs } = spec;
  const ih = H - PAD.top - PAD.bottom;
  const errs = series.map((s) => s.data.map((p, i) => errInterval(p[1], s.error?.[i])));
  const xVals = [...series.flatMap((s) => s.data.map((p) => p[0])), ...refs.map((r) => r.x)];
  const yVals = [...series.flatMap((s) => s.data.map((p) => p[1])), ...errs.flat(2), ...refs.map((r) => r.y)];
  const xs = makeScale(xVals, { min: spec.x_min, max: spec.x_max, log: spec.x_log }, [PAD.left, W - PAD.right]);
  const ys = makeScale(yVals, { min: spec.y_min, max: spec.y_max, log: spec.y_log }, [PAD.top + ih, PAD.top]);
  const parts = [];
  yAxis(parts, ys, PAD.left, W - PAD.right);
  for (const t of xs.ticks) {
    parts.push(`<text class="chart__tick" x="${f1(xs.map(t))}" y="${H - PAD.bottom + 18}" text-anchor="middle">${fmt(t)}</text>`);
  }

  for (const r of refs) {
    if (isNum(r.x)) refV(parts, r, xs, PAD.top, PAD.top + ih);
    else refH(parts, r, ys, PAD.left, W - PAD.right);
  }

  series.forEach((s, si) => {
    const color = colorOf(si);
    const pts = s.data.map((p) => [xs.map(p[0]), ys.map(p[1])]);
    if (s.line) parts.push(`<path class="chart__line" d="${pts.map((p, i) => `${i ? "L" : "M"}${f1(p[0])},${f1(p[1])}`).join("")}" style="stroke:${color}"/>`);
    s.data.forEach((p, i) => {
      const [cx, cy] = pts[i];
      const iv = errs[si][i];
      if (iv) parts.push(whiskerV(cx, ys.map(iv[0]), ys.map(iv[1])));
      const label = p[2] != null ? String(p[2]) : "";
      parts.push(`<circle class="chart__dot" cx="${f1(cx)}" cy="${f1(cy)}" r="4" style="fill:${color}">${tip(s, label || fmt(p[0]), `(${fmt(p[0])}, ${fmt(p[1])})`, iv)}</circle>`);
      if (label) parts.push(`<text class="chart__point-label" x="${f1(cx + 7)}" y="${f1(cy - 7)}">${esc(label)}</text>`);
    });
  });
  return { parts, height: H };
}

// Keys `rows` would otherwise drop without a word.
const NOT_IN_ROWS = ["x_min", "x_max", "y_min", "y_max", "x_log", "y_log", "ref_line", "x_label", "y_label"];

function renderRows(spec) {
  const { series, x, unit = "" } = spec;
  const extra = NOT_IN_ROWS.filter((k) => spec[k] != null).concat(series.some((s) => s.error) ? ["error"] : []);
  if (extra.length) throw new Error(`chart: rows charts do not take ${extra.join(", ")}; use hbar`);
  const values = series.flatMap((s) => s.data).filter(isNum);
  const max = Math.max(...values);
  if (!(max > 0) || values.some((v) => v < 0)) throw new Error("chart: rows charts need values >= 0, with at least one above 0");
  const decimals = Math.max(...values.map((v) => String(v).split(".")[1]?.length ?? 0));
  const row = (s, si, i) =>
    s.data[i] == null
      ? ""
      : `<div class="rows__row${si === 0 ? " is-subject" : ""}"><span>${esc(s.name ?? "")}</span>` +
        `<span class="rows__bar"><i style="width:${f1((s.data[i] / max) * 100)}%"></i><b>${s.data[i].toFixed(decimals)}${esc(unit)}</b></span></div>`;
  return x.map((label, i) => `<div class="rows__group">${esc(label)}</div>${series.map((s, si) => row(s, si, i)).join("")}`).join("");
}

export function renderChart(source) {
  const spec = normalize(YAML.parse(source));
  const { type, series } = spec;
  const frame = (body) => panel({ ...spec, className: `chart chart--${type}`, body });
  if (type === "rows") return frame(renderRows(spec));

  const { parts, height } = type === "hbar" ? renderHbar(spec) : type === "scatter" ? renderScatter(spec) : renderColumns(spec);
  const label = spec.title ?? series.map((s) => s.name).filter(Boolean).join(", ");
  const legend =
    series.length > 1 || series[0].name
      ? `<ul class="chart__legend">${series.map((s, si) => `<li><span style="background:${colorOf(si)}"></span>${esc(s.name ?? "")}</li>`).join("")}</ul>`
      : "";
  const axes = [spec.y_label && `↑ ${esc(spec.y_label)}`, spec.x_label && `→ ${esc(spec.x_label)}`].filter(Boolean);
  const scales = [spec.x_log && "x", spec.y_log && "y"].filter(Boolean);
  if (scales.length) axes.push(`log scale on ${scales.join(" and ")}`);

  return frame(
    `${legend}<svg viewBox="0 0 ${W} ${height}" role="img" aria-label="${esc(label)}">${parts.join("")}</svg>` +
      (axes.length ? `<p class="chart__axes">${axes.join(" · ")}</p>` : ""),
  );
}
