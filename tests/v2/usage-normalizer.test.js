const test = require("node:test");
const assert = require("node:assert/strict");
const usage = require("../../src/v2/usage-normalizer.js");

test("REST keeps percentages as percentages instead of scaling twice", () => {
  const result = usage.normalizeRest({
    five_hour: { utilization: 16, resets_at: "2027-01-01T12:00:00Z" },
    seven_day: { utilization: 57, resets_at: 1790000000 }
  }, 1234);
  assert.equal(result.isOfficial, true);
  assert.equal(result.source, "usage-api");
  assert.equal(result.receivedAt, 1234);
  assert.equal(result.session.percent, 16);
  assert.equal(result.weekly.percent, 57);
  assert.equal(result.session.resetAt, Date.parse("2027-01-01T12:00:00Z"));
  assert.equal(result.weekly.resetAt, 1790000000000);
});

test("an all-null Free REST response remains unavailable, not 0%", () => {
  assert.equal(usage.normalizeRest({ five_hour: null, seven_day: null }), null);
  assert.equal(usage.normalizeRest({}), null);
});

test("a single valid window is kept without inventing its partner", () => {
  const result = usage.normalizeRest({
    five_hour: { utilization: 44, resets_at: 1790000000 },
    seven_day: null
  });
  assert.equal(result.session.percent, 44);
  assert.equal(result.weekly, null);
});

test("zero percent is a real reading, not missing data", () => {
  const result = usage.normalizeRest({
    five_hour: { utilization: 0, resets_at: 1790000000 }
  });
  assert.equal(result.session.percent, 0);
});

test("REST accepts scoped session and weekly_all buckets", () => {
  const result = usage.normalizeRest({
    limits: [
      { kind: "session", percent: 31, resets_at: 1790000000 },
      { kind: "weekly_all", percent: 62, resets_at: 1791000000 },
      { kind: "weekly_scoped", percent: 12, resets_at: 1791000000 }
    ]
  });
  assert.equal(result.session.percent, 31);
  assert.equal(result.weekly.percent, 62);
});

test("REST rejects malformed or negative percentages", () => {
  assert.equal(usage.normalizeRest({ five_hour: { utilization: "lots" } }), null);
  assert.equal(usage.normalizeRest({ five_hour: { utilization: -1 } }), null);
  assert.equal(usage.normalizeRest(null), null);
  assert.equal(usage.normalizeRest([]), null);
});

test("REST clamps a percentage above 100 and honors exceeded_limit", () => {
  assert.equal(usage.normalizeRest({
    five_hour: { utilization: 140 }
  }).session.percent, 100);
  assert.equal(usage.normalizeRest({
    five_hour: { status: "exceeded_limit" }
  }).session.percent, 100);
});

test("SSE message_limit converts fractions to percentages exactly once", () => {
  const result = usage.normalizeMessageLimit({
    type: "message_limit",
    message_limit: {
      windows: {
        "5h": { utilization: 0.42, resets_at: 1790000000 },
        "7d": { utilization: 0.57, resets_at: 1791000000 }
      }
    }
  }, { receivedAt: 2222 });
  assert.equal(result.source, "message_limit-sse");
  assert.equal(result.receivedAt, 2222);
  assert.equal(result.session.percent, 42);
  assert.equal(result.weekly.percent, 57);
  assert.equal(result.session.resetAt, 1790000000000);
});

test("SSE preserves a real zero and leaves an absent weekly window null", () => {
  const result = usage.normalizeMessageLimit({
    windows: { "5h": { utilization: 0, resets_at: 1790000000 } }
  });
  assert.equal(result.session.percent, 0);
  assert.equal(result.weekly, null);
});

test("SSE does not show a rounded 100 before the limit is exceeded", () => {
  const result = usage.normalizeMessageLimit({
    windows: {
      "5h": { utilization: 0.999, status: "within_limit", resets_at: 1790000000 },
      "7d": { utilization: 0.3, status: "exceeded_limit", resets_at: 1791000000 }
    }
  });
  assert.equal(result.session.percent, 99);
  assert.equal(result.weekly.percent, 100);
});

test("SSE rejects invalid data rather than inventing a window", () => {
  assert.equal(usage.normalizeMessageLimit({ windows: {} }), null);
  assert.equal(usage.normalizeMessageLimit({ windows: { "5h": { utilization: "nope" } } }), null);
  assert.equal(usage.normalizeMessageLimit({ windows: { "5h": { utilization: -0.2 } } }), null);
  assert.equal(usage.normalizeMessageLimit(null), null);
});


test("REST exposes per-model scoped limits and normalized extra credits", () => {
  const result = usage.normalizeRest({
    limits: [
      { kind: "weekly_all", percent: 55, resets_at: 1791000000 },
      { kind: "weekly_scoped", percent: 21, resets_at: 1791000000, scope: { model: { display_name: "Fable" } } }
    ],
    extra_usage: { used_credits: 1250, monthly_limit: 5000, currency: "USD", is_enabled: true }
  });
  assert.equal(result.weekly.percent, 55);
  assert.equal(result.models.Fable.percent, 21);
  assert.equal(result.extra.usedCredits, 12.5);
  assert.equal(result.extra.monthlyLimit, 50);
  assert.equal(result.extra.percent, 25);
});

test("REST does not invent model or credit rows when fields are absent", () => {
  const result = usage.normalizeRest({ five_hour: { utilization: 22, resets_at: 1790000000 } });
  assert.deepEqual(result.models, {});
  assert.equal(result.extra, null);
});
