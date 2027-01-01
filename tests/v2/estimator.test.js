const test = require("node:test");
const assert = require("node:assert/strict");
const { createEstimator, estimateTokens } = require("../../src/v2/estimator.js");

test("draft estimate is transient and is not included in totals", () => {
  const e = createEstimator();
  const draft = e.setDraft("hello world");
  assert.equal(draft.chars, 11);
  assert.equal(draft.estimatedTokens, 3);
  assert.equal(e.getTotals(7 * 86400000, 1000).chars, 0);
});

test("sent user message is counted once", () => {
  const e = createEstimator();
  e.observeMessage("m1", "user", "hello world", 1000);
  e.observeMessage("m1", "user", "hello world", 1500);
  const total = e.getTotals(3600000, 2000);
  assert.equal(total.chars, 11);
  assert.equal(total.userMessages, 1);
  assert.equal(total.estimatedTokens, 3);
  assert.equal(total.isOfficial, false);
});

test("streaming assistant text only updates the current length", () => {
  const e = createEstimator();
  e.observeMessage("m2", "assistant", "hello", 1000);
  e.observeMessage("m2", "assistant", "hello world", 2000);
  e.observeMessage("m2", "assistant", "hello world", 2500);
  const total = e.getTotals(3600000, 3000);
  assert.equal(total.chars, 11);
  assert.equal(total.assistantMessages, 1);
});

test("message edits correct the prior length instead of double-counting", () => {
  const e = createEstimator();
  e.observeMessage("m3", "user", "abcdefghij", 1000);
  e.observeMessage("m3", "user", "abc", 2000);
  assert.equal(e.getTotals(3600000, 3000).chars, 3);
});

test("old messages fall out of rolling windows", () => {
  const e = createEstimator();
  e.observeMessage("old", "user", "old text", 1000);
  e.observeMessage("new", "assistant", "new text", 9000);
  const total = e.getTotals(5000, 10000);
  assert.equal(total.chars, 8);
  assert.equal(total.assistantMessages, 1);
  assert.equal(total.userMessages, 0);
});

test("draft changes and clearing do not alter message history", () => {
  const e = createEstimator();
  e.observeMessage("sent", "user", "sent content", 1000);
  e.setDraft("unsent draft");
  e.setDraft("");
  assert.equal(e.getDraft().chars, 0);
  assert.equal(e.getTotals(3600000, 2000).chars, 12);
});

test("snapshot can be restored and is sanitized", () => {
  const e = createEstimator();
  e.importState([
    { key: "valid", role: "user", chars: 14, firstSeenAt: 1000, lastSeenAt: 1200 },
    { key: "bad-role", role: "system", chars: 999, firstSeenAt: 1000 },
    { key: "bad-count", role: "assistant", chars: "NaN", firstSeenAt: 1000 }
  ]);
  assert.equal(e.getTotals(3600000, 2000).chars, 14);
  assert.equal(e.exportState().length, 1);
});

test("invalid keys, roles and windows are rejected", () => {
  const e = createEstimator();
  assert.throws(() => e.observeMessage("", "user", "x", 1), /key/);
  assert.throws(() => e.observeMessage("x", "system", "x", 1), /role/);
  assert.throws(() => e.getTotals(-1, 1), /windowMs/);
});

test("token estimates are rounded upward and never presented as official", () => {
  assert.equal(estimateTokens(1), 1);
  assert.equal(estimateTokens(4), 1);
  assert.equal(estimateTokens(5), 2);
  const e = createEstimator();
  e.observeMessage("x", "user", "12345", 1000);
  assert.equal(e.getTotals(60000, 2000).isOfficial, false);
});
