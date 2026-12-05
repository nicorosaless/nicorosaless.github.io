import { test } from "node:test";
import assert from "node:assert/strict";
import { samePage } from "../src/route-change.js";

const post = (slug) => ({ page: "post", post: { slug } });

test("an anchor inside a post (#fn1, #fnref1) stays on the same page", () => {
  assert.ok(samePage(post("maps"), post("maps")));
  assert.ok(samePage({ page: "home" }, { page: "home" }));
});

test("moving to another page counts as a page change", () => {
  assert.ok(!samePage({ page: "home" }, { page: "solespace" }));
  assert.ok(!samePage({ page: "solespace" }, { page: "home" }));
  assert.ok(!samePage({ page: "home" }, { ...post("maps"), legacy: true }));
  assert.ok(!samePage(post("maps"), post("guia-de-estilo")));
});
