import { test } from "node:test";
import assert from "node:assert/strict";
import { renderChart, logTicks, niceTicks } from "../scripts/blog/charts.js";

const count = (html, re) => (html.match(re) ?? []).length;
const svgHeight = (html) => Number(html.match(/viewBox="0 0 \d+ (\d+)"/)[1]);

test("line and bar keep working as before", () => {
  const line = renderChart("type: line\nx: [1, 2, 3]\nseries:\n  - name: a\n    data: [3, 2, 1]");
  assert.equal(count(line, /<circle class="chart__dot"/g), 3);
  assert.equal(count(line, /<path class="chart__line"/g), 1);
  const bar = renderChart("type: bar\nx: [A, B]\nseries:\n  - data: [1, 2]\n  - data: [3, null]");
  assert.equal(count(bar, /<rect class="chart__bar"/g), 3);
});

test("error bars: symmetric numbers and [lo, hi] bounds, with the interval in the tooltip", () => {
  const html = renderChart("type: bar\nx: [A, B, C]\ndata: [0.4, 0.5, 0.6]\nerror: [0.05, [0.3, 0.7], null]");
  assert.equal(count(html, /class="chart__err"/g), 2);
  assert.match(html, /A: 0\.4 \[0\.35, 0\.45\]/);
  assert.match(html, /B: 0\.5 \[0\.3, 0\.7\]/);
});

test("error list must match the data length", () => {
  assert.throws(() => renderChart("type: line\ndata: [1, 2, 3]\nerror: [0.1]"), /one entry per data point/);
});

test("hbar draws one row per label, grows with the rows and puts labels on the left", () => {
  const spec = (n) =>
    `type: hbar\nx: [${Array.from({ length: n }, (_, i) => `"system ${i}"`).join(", ")}]\ndata: [${Array.from({ length: n }, (_, i) => i + 1).join(", ")}]`;
  const small = renderChart(spec(3));
  const big = renderChart(spec(8));
  assert.equal(count(small, /<rect class="chart__bar"/g), 3);
  assert.equal(count(small, /chart__cat"[^>]*text-anchor="end"/g), 3);
  assert.ok(svgHeight(big) > svgHeight(small));
  assert.match(small, /chart--hbar/);
});

test("hbar with error bars, a reference line and printed values", () => {
  const html = renderChart(`
type: hbar
x: [UTMOS22, ECAPA control]
data: [0.422, 0.607]
error: [[0.32, 0.52], null]
ref_line: { value: 0.5, label: chance }
show_values: true
x_min: 0
x_max: 1
`);
  assert.equal(count(html, /class="chart__err"/g), 1);
  assert.equal(count(html, /<line class="chart__ref"/g), 1);
  assert.match(html, /chart__ref-label[^>]*>chance</);
  assert.equal(count(html, /class="chart__value"/g), 2);
});

test("log axes tick by decades and reject non-positive values", () => {
  assert.deepEqual(logTicks(0.076, 6.6), [0.01, 0.1, 1, 10]);
  assert.deepEqual(logTicks(3, 40), [1, 2, 5, 10, 20, 50, 100]);
  const html = renderChart("type: hbar\nx_log: true\nx: [a, b]\ndata: [0.076, 6.6]");
  assert.match(html, />0\.01</);
  assert.match(html, />10</);
  assert.match(html, /log scale on x/);
  assert.throws(() => renderChart("type: scatter\ny_log: true\ndata: [[1, 0], [2, 3]]"), /log axis needs every value > 0/);
});

test("log scale places a decade at equal distances", () => {
  const html = renderChart("type: scatter\nx_log: true\ny_log: true\nx_min: 1\nx_max: 1000\ndata: [[1, 1], [10, 10], [100, 100], [1000, 1000]]");
  const xs = [...html.matchAll(/<circle class="chart__dot" cx="([\d.]+)"/g)].map((m) => Number(m[1]));
  const steps = xs.slice(1).map((x, i) => x - xs[i]);
  for (const s of steps) assert.ok(Math.abs(s - steps[0]) < 0.2, `uneven decades: ${steps}`);
});

test("scatter: point labels, optional line, y error bars and an x reference line", () => {
  const html = renderChart(`
type: scatter
series:
  - name: systems
    data: [[4.05, 1.2, "worst"], [2.82, 4.6, "human"]]
    error: [0.2, [4.1, 4.9]]
  - name: trend
    line: true
    data: [[2, 1], [3, 2], [4, 3]]
ref_line: [{ x: 3, label: x=3 }, { y: 2.5 }]
`);
  assert.equal(count(html, /class="chart__point-label"/g), 2);
  assert.equal(count(html, /<path class="chart__line"/g), 1);
  assert.equal(count(html, /class="chart__err"/g), 2);
  assert.equal(count(html, /<line class="chart__ref"/g), 2);
  assert.match(html, /human: \(2\.82, 4\.6\) \[4\.1, 4\.9\]/);
});

test("rows: one bar per series and label, scaled to the largest, with the unit on each value", () => {
  const html = renderChart(`
type: rows
title: Violations
subtitle: "% of episodes. Lower is better."
unit: "%"
x: [Qwen, Ministral]
series:
  - name: Fine-tuned
    data: [1.5, 47]
  - name: Base
    data: [94, null]
`);
  assert.match(html, /panel__title">Violations<.*panel__sub">% of episodes\. Lower is better\.</);
  assert.equal(count(html, /class="rows__group"/g), 2);
  assert.equal(count(html, /class="rows__row/g), 3, "null skips the row");
  assert.equal(count(html, /rows__row is-subject"><span>Fine-tuned</g), 2, "the first series is the subject");
  assert.match(html, /width:100\.0%"><\/i><b>94\.0%</);
  assert.match(html, /width:50\.0%"><\/i><b>47\.0%</, "every value shows the same decimals");
});

test("rows rejects what it cannot draw", () => {
  assert.throws(() => renderChart("type: rows\nx: [a]\ndata: [1]\nref_line: 1"), /rows charts do not take ref_line; use hbar/);
  assert.throws(() => renderChart("type: rows\nx: [a]\ndata: [1]\nerror: [0.1]"), /do not take error/);
  assert.throws(() => renderChart("type: rows\nx: [a, b]\ndata: [-1, 2]"), /need values >= 0/);
});

test("bad specs fail loudly with a readable message", () => {
  assert.throws(() => renderChart("type: pie\ndata: [1]"), /unknown type "pie"/);
  assert.throws(() => renderChart("type: bar\nx_log: true\ndata: [1]"), /x_log needs type hbar or scatter/);
  assert.throws(() => renderChart("type: hbar\ny_log: true\ndata: [1]"), /use x_log/);
  assert.throws(() => renderChart("type: scatter\ndata: [1, 2]"), /scatter points are/);
  assert.throws(() => renderChart("type: line\ndata: [1, oops]"), /values must be numbers/);
  assert.throws(() => renderChart("type: line\ndata: [1]\nref_line: { label: x }"), /ref_line is a number/);
});

test("a reference line on an axis the chart does not have fails instead of drawing NaN", () => {
  assert.throws(() => renderChart("type: line\ndata: [1, 2]\nref_line: { x: 1 }"), /line charts take ref_line \{ y \}/);
  assert.throws(() => renderChart("type: bar\ndata: [1, 2]\nref_line: { x: 1, label: a }"), /bar charts take ref_line \{ y \}/);
  assert.throws(() => renderChart("type: hbar\ndata: [1, 2]\nref_line: { y: 1 }"), /hbar charts take ref_line \{ x \}/);
  assert.throws(() => renderChart("type: scatter\ndata: [[1, 2]]\nref_line: { x: 1, y: 2 }"), /one of x, y or value/);
  // value means "the value axis": y for line, bar and scatter, x for hbar.
  for (const spec of [
    "type: line\ndata: [1, 2]\nref_line: { y: 1.5 }",
    "type: bar\ndata: [1, 2]\nref_line: 1.5",
    "type: hbar\ndata: [1, 2]\nref_line: { x: 1.5 }",
    "type: scatter\ndata: [[1, 2], [2, 3]]\nref_line: [{ x: 1.5 }, { value: 2.5 }]",
  ]) {
    assert.doesNotMatch(renderChart(spec), /NaN/, spec);
  }
});

test("axis ranges must be numbers, in order, and on an axis that has values", () => {
  assert.throws(() => renderChart("type: line\ndata: [1, 2]\ny_min: low"), /y_min must be a number/);
  assert.throws(() => renderChart("type: scatter\ndata: [[1, 2]]\nx_min: 5\nx_max: 1"), /x_min must be below x_max/);
  assert.throws(() => renderChart("type: bar\ndata: [1, 2]\nx_min: 0"), /bar charts have no numeric x axis/);
  assert.throws(() => renderChart("type: hbar\ndata: [1, 2]\ny_max: 3"), /hbar charts have no numeric y axis/);
  assert.throws(() => renderChart("type: hbar\nx_log: true\ndata: [1, 2]\nx_min: 0"), /x_min must be > 0 on a log axis/);
  assert.doesNotMatch(renderChart("type: line\ndata: [1, 2]\ny_min: 0\ny_max: 3"), /NaN/);
});

test("labels are escaped", () => {
  const html = renderChart('type: bar\nx: ["<script>"]\ndata: [1]\ntitle: "a & b"');
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /a &amp; b/);
});

test("niceTicks still covers the range", () => {
  const t = niceTicks(0.3, 0.65);
  assert.ok(t[0] <= 0.3 && t.at(-1) >= 0.65);
});
