import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderDiagram } from "../scripts/blog/diagram.js";

const SMALL = `
title: Scout
subtitle: One issue
nodes:
  issue: { at: [1, 1], label: GitHub issue, kind: ext }
  scout: { at: [2, 1], label: Code scout, note: 4 turns, kind: focus }
  repo: { at: [2, 2], label: Repository, kind: data }
edges:
  - issue => scout
  - "scout <-> repo: glob, grep"
caption: The scout reads.
`;

// Every architecture we publish, plus the three in the style guide.
const published = ["halo-scout.en", "guia-de-estilo"].flatMap((f) =>
  [...readFileSync(`content/posts/${f}.md`, "utf8").matchAll(/```diagram\n([\s\S]*?)```/g)].map((m) => m[1]),
);

const drawings = (html) => [...html.matchAll(/<svg class="dgm dgm--(\w)" viewBox="0 0 (\d+) (\d+)"[\s\S]*?<\/svg>/g)].map((m) => ({ kind: m[1], w: +m[2], svg: m[0] }));
const wires = (svg) => [...svg.matchAll(/<polyline points="([^"]+)"/g)].map((m) => m[1].split(" ").map((p) => p.split(",").map(Number)));
const boxes = (svg) => [...svg.matchAll(/<rect class="face" x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));

test("a diagram gives a wide and a phone drawing inside a titled panel", () => {
  const html = renderDiagram(SMALL);
  assert.match(html, /^<figure class="panel panel--dgm">/);
  assert.match(html, /panel__title">Scout<.*panel__sub">One issue</);
  assert.match(html, /<figcaption>The scout reads\.<\/figcaption>/);
  assert.deepEqual(drawings(html).map((d) => d.kind), ["w", "n"]);
  assert.match(html, /aria-label="Scout\. GitHub issue to Code scout; Code scout to Repository \(glob, grep\)\."/);
});

test("wires run at right angles and never cross a box, in every published diagram", () => {
  assert.ok(published.length >= 5);
  for (const spec of [SMALL, ...published]) {
    for (const { kind, svg } of drawings(renderDiagram(spec))) {
      const name = `${spec.match(/title: (.*)/)[1]} (${kind})`;
      const all = boxes(svg);
      for (const line of wires(svg)) {
        for (let i = 1; i < line.length; i++) {
          const [[ax, ay], [bx, by]] = [line[i - 1], line[i]];
          assert.ok(Math.abs(ax - bx) < 0.6 || Math.abs(ay - by) < 0.6, `${name}: diagonal wire ${line[i - 1]} → ${line[i]}`);
          for (const [x, y, w, h] of all) {
            // 2px of tolerance: a wire touches the box it leaves from.
            const inside = Math.max(ax, bx) > x + 2 && Math.min(ax, bx) < x + w - 2 && Math.max(ay, by) > y + 2 && Math.min(ay, by) < y + h - 2;
            assert.ok(!inside, `${name}: a wire crosses the box at ${x},${y}`);
          }
        }
      }
    }
  }
});

test("published diagrams fit the column, and a phone without shrinking much", () => {
  for (const spec of published) {
    const [wide, phone] = drawings(renderDiagram(spec));
    const room = /^wide: true$/m.test(spec) ? 1052 : 812;
    assert.ok(wide.w <= room, `${wide.w}px does not fit in ${room}`);
    assert.ok(phone.w <= 380, `phone drawing is ${phone.w}px wide`);
  }
});

test("bad diagrams fail loudly with a readable message", () => {
  const node = "nodes:\n  a: { at: [1, 1], label: A }\n  b: { at: [2, 1], label: B }\n";
  assert.throws(() => renderDiagram("just text"), /must be a YAML mapping/);
  assert.throws(() => renderDiagram("title: x"), /needs `nodes`/);
  assert.throws(() => renderDiagram("nodes:\n  a: { label: A }"), /node "a" needs a cell/);
  assert.throws(() => renderDiagram("nodes:\n  a: { at: [1, 1], label: A, kind: blob }"), /unknown kind "blob"/);
  assert.throws(() => renderDiagram("nodes:\n  a: { at: [1, 1], label: A, in: g }"), /unknown group "g"/);
  assert.throws(() => renderDiagram(`${node}edges:\n  - a => c`), /unknown node "c"/);
  assert.throws(() => renderDiagram(`${node}edges:\n  - a ~ b`), /edge not understood: a ~ b/);
  assert.throws(() => renderDiagram(`${node}edges:\n  - a.up => b`), /unknown side "up"/);
});

test("labels are escaped", () => {
  const html = renderDiagram('title: "a & b"\nnodes:\n  a: { at: [1, 1], label: "<script>" }');
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /a &amp; b/);
});
