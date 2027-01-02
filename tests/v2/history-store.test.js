const test = require("node:test");
const assert = require("node:assert/strict");
const { createHistoryStore, DAY } = require("../../src/v2/history-store.js");

function memoryStorage() {
  const data = new Map();
  return {
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
    data
  };
}

test("official readings are stored with source and separate 5h/7d values", () => {
  const storage = memoryStorage();
  const h = createHistoryStore(storage);
  assert.equal(h.recordOfficial({
    source: "message_limit-sse", receivedAt: 1000, isOfficial: true,
    session: { percent: 41, resetAt: 2000 }, weekly: { percent: 22, resetAt: 3000 }
  }), true);
  const item = h.snapshot()[0];
  assert.equal(item.type, "official");
  assert.equal(item.source, "message_limit-sse");
  assert.equal(item.session.percent, 41);
  assert.equal(item.weekly.percent, 22);
});

test("estimates are stored as estimates and never as official readings", () => {
  const h = createHistoryStore(memoryStorage());
  h.recordEstimate({
    source: "visible-dom-estimate", isOfficial: false,
    chars: 100, estimatedTokens: 25, messages: 2
  }, 1000);
  const item = h.snapshot()[0];
  assert.equal(item.type, "estimate");
  assert.equal(item.source, "visible-dom-estimate");
  assert.equal("session" in item, false);
});

test("invalid and unavailable official readings are not stored as zero", () => {
  const h = createHistoryStore(memoryStorage());
  assert.equal(h.recordOfficial({ source: "usage-api", isOfficial: true, session: null, weekly: null }), false);
  assert.equal(h.recordOfficial({ source: "estimate", isOfficial: false, session: { percent: 90 } }), false);
  assert.equal(h.snapshot().length, 0);
});

test("duplicate official snapshots do not create duplicate history rows", () => {
  const h = createHistoryStore(memoryStorage());
  const item = {
    source: "usage-api", receivedAt: 1000, isOfficial: true,
    session: { percent: 20, resetAt: 5000 }, weekly: null
  };
  assert.equal(h.recordOfficial(item), true);
  assert.equal(h.recordOfficial(item), false);
  assert.equal(h.snapshot().length, 1);
});

test("retention removes points older than seven days", () => {
  const storage = memoryStorage();
  const h = createHistoryStore(storage, { retentionMs: 7 * DAY });
  h.recordEstimate({ source: "visible-dom-estimate", isOfficial: false, chars: 4, estimatedTokens: 1 }, 1000);
  h.recordEstimate({ source: "visible-dom-estimate", isOfficial: false, chars: 8, estimatedTokens: 2 }, Date.now());
  assert.equal(h.snapshot().length, 1);
});

test("range filters by timestamp and preserves the source type", () => {
  const h = createHistoryStore(memoryStorage());
  h.recordEstimate({ source: "visible-dom-estimate", isOfficial: false, chars: 4, estimatedTokens: 1 }, 100);
  h.recordOfficial({ source: "usage-api", isOfficial: true, receivedAt: 200, session: { percent: 15 } });
  assert.equal(h.getRange(150, 250).length, 1);
  assert.equal(h.getRange(150, 250)[0].type, "official");
});

test("clear removes persisted history", () => {
  const storage = memoryStorage();
  const h = createHistoryStore(storage);
  h.recordEstimate({ source: "visible-dom-estimate", isOfficial: false, chars: 4, estimatedTokens: 1 }, Date.now());
  assert.equal(h.clear(), true);
  assert.equal(h.snapshot().length, 0);
  assert.equal(storage.getItem("cmu_v2_history"), null);
});

test("storage failures do not throw into the dashboard", () => {
  const storage = { getItem: () => { throw Error("blocked"); }, setItem: () => { throw Error("full"); } };
  const h = createHistoryStore(storage);
  assert.equal(h.recordEstimate({ source: "visible-dom-estimate", isOfficial: false, chars: 4, estimatedTokens: 1 }), false);
});


test("official history preserves model-scoped quota and extra credit metadata", () => {
  const h = createHistoryStore(memoryStorage());
  h.recordOfficial({
    source: "usage-api", receivedAt: 1234, isOfficial: true,
    session: null, weekly: null,
    models: { Fable: { percent: 33, resetAt: 9000 } },
    extra: { usedCredits: 5, monthlyLimit: 10, currency: "USD", percent: 50, isEnabled: true }
  });
  const item = h.snapshot()[0];
  assert.equal(item.models.Fable.percent, 33);
  assert.equal(item.extra.usedCredits, 5);
  assert.equal(item.extra.percent, 50);
});
