import { test } from "node:test";
import assert from "node:assert/strict";
import { projects } from "../src/data/profile.js";
import { storyParts } from "../src/story.js";

test("every listed project names a GitHub repository", () => {
  for (const p of projects) {
    assert.match(p.repo ?? "", /^[\w.-]+\/[\w.-]+$/, `${p.name}: needs repo "owner/name"`);
    assert.ok(p.oneLiner, `${p.name}: needs oneLiner`);
  }
  assert.equal(new Set(projects.map((p) => p.repo)).size, projects.length, "no duplicate repos");
});

test("projects that are not public are not listed", () => {
  // Work whose repos are not public yet (2026-12-05). Move one out only after it is.
  // Other private repos are not named here; `npm run check:links` catches any link that 404s.
  const notPublic = ["pomelo-lm", "xerra", "secrebench-open"];
  for (const p of projects) assert.ok(!notPublic.includes(p.repo.split("/")[1]), `${p.repo} is not public`);
});

test("every project says when it started and in which language", () => {
  for (const p of projects) {
    assert.match(p.started ?? "", /^20\d\d-(0[1-9]|1[0-2])$/, `${p.name}: started as YYYY-MM`);
    assert.ok(p.lang, `${p.name}: needs lang`);
  }
});

test("story links become pieces in order", () => {
  assert.deepEqual(storyParts("Built MAPS, see [the post](/maps/)."), ["Built MAPS, see ", { text: "the post", href: "/maps/" }, "."]);
  assert.deepEqual(storyParts("No links here."), ["No links here."]);
});

test("every project has a story with no broken link markup", () => {
  for (const p of projects) {
    assert.ok(p.story, `${p.name}: needs a story`);
    assert.doesNotMatch(p.story.replace(/\[[^\]]+\]\([^)\s]+\)/g, ""), /[[\]]/, `${p.name}: broken link markup`);
  }
});
