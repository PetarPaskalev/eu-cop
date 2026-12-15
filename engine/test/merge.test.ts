import { test } from "node:test";
import assert from "node:assert/strict";
import { latestOk, compareOnCommon } from "../src/eval/merge.ts";

test("merge: later runs replace failed items; both sides are compared only on items each finished", () => {
  const a = latestOk([
    [{ item_id: "base", scores: { f1: 0.8, key_accuracy: 1 } }, { item_id: "v1", scores: { error: 1 } }, { item_id: "v2", scores: { error: 1 } }],
    [{ item_id: "v1", scores: { f1: 0.6, key_accuracy: 0.5 } }],
  ]);
  assert.deepEqual([...a.keys()].sort(), ["base", "v1"], "v2 failed in every run");
  assert.equal(a.get("v1")!.scores.f1, 0.6, "the re-run replaced the failure");
  const b = latestOk([[{ item_id: "base", scores: { f1: 0.4, key_accuracy: 0.5 } }, { item_id: "v1", scores: { f1: 0.2, key_accuracy: 0 } }, { item_id: "v2", scores: { f1: 0.9, key_accuracy: 1 } }]]);
  const c = compareOnCommon(a, b, (id) => id === "base");
  assert.deepEqual(c.common, ["base", "v1"]);
  assert.equal(c.a.f1, 0.7);
  assert.equal(c.b.f1, 0.30000000000000004);
  assert.equal(c.a.flip_consistency, 0.5, "mean key_accuracy over the non-base items");
  assert.equal(c.b.flip_consistency, 0);
  assert.deepEqual(c.onlyA, []);
  assert.deepEqual(c.onlyB, ["v2"]);
});
