import { test } from "node:test";
import assert from "node:assert/strict";
import { models, projects } from "../src/data/profile.js";

test("every listed project names a GitHub repository", () => {
  for (const p of projects) {
    assert.match(p.repo ?? "", /^[\w.-]+\/[\w.-]+$/, `${p.name}: needs repo "owner/name"`);
    assert.ok(p.oneLiner && p.group, `${p.name}: needs oneLiner and group`);
  }
  assert.equal(new Set(projects.map((p) => p.repo)).size, projects.length, "no duplicate repos");
});

test("models only carry links that are set, and say their status", () => {
  for (const m of models) {
    assert.ok(m.status, `${m.name}: needs a status`);
    for (const [key, href] of Object.entries(m.links ?? {})) {
      assert.match(href, /^(https:\/\/|\/)/, `${m.name}.${key}: absolute URL or site path`);
    }
  }
});

test("projects that are not public are not listed", () => {
  // The models on this page whose repos are not public yet (2026-12-05). Move one out only after it is.
  // Other private repos are not named here; `npm run check:links` catches any link that 404s.
  const notPublic = ["pomelo-lm", "xerra", "secrebench-open"];
  for (const p of projects) assert.ok(!notPublic.includes(p.repo.split("/")[1]), `${p.repo} is not public`);
});
