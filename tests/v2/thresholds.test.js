const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeThresholds, createThresholdEngine, createAutoStopController } = require("../../src/v2/thresholds.js");

test("defaults include 50, 80 and 90 percent alerts", () => {
  const engine = createThresholdEngine();
  assert.deepEqual(engine.thresholds.map(x => x.percent), [50, 80, 90]);
});

test("thresholds are sorted, bounded and deduplicated", () => {
  const values = normalizeThresholds([
    { id: "high", percent: 90 },
    { id: "mid", percent: 50 },
    { id: "duplicate", percent: 50 },
    { id: "bad", percent: 120 },
    { id: "nan", percent: "NaN" }
  ]);
  assert.deepEqual(values.map(x => x.percent), [50, 90]);
});

test("only official readings trigger alerts", () => {
  const engine = createThresholdEngine();
  assert.deepEqual(engine.evaluate({
    isOfficial: false, source: "visible-dom-estimate",
    session: { percent: 99 }, weekly: { percent: 99 }
  }), []);
});

test("all reached thresholds fire once per metric and reset window", () => {
  const engine = createThresholdEngine();
  const snap = {
    isOfficial: true, source: "message_limit-sse",
    session: { percent: 92, resetAt: 5000 }, weekly: { percent: 55, resetAt: 9000 }
  };
  const alerts = engine.evaluate(snap);
  assert.deepEqual(alerts.map(a => [a.metric, a.thresholdPercent]), [
    ["5h", 50], ["5h", 80], ["5h", 90], ["7d", 50]
  ]);
  assert.deepEqual(engine.evaluate(snap), []);
});

test("a new reset window can alert again", () => {
  const engine = createThresholdEngine();
  engine.evaluate({ isOfficial: true, source: "usage-api", session: { percent: 60, resetAt: 1000 } });
  const alerts = engine.evaluate({ isOfficial: true, source: "usage-api", session: { percent: 60, resetAt: 2000 } });
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].resetAt, 2000);
});

test("missing official windows are not treated as zero or alert", () => {
  const engine = createThresholdEngine();
  assert.deepEqual(engine.evaluate({ isOfficial: true, source: "usage-api", session: null, weekly: null }), []);
});

test("auto-stop is disabled by default and never uses estimated values", () => {
  let calls = 0;
  const controller = createAutoStopController({ stopOwnedQueue: () => { calls++; return true; } });
  const result = controller.evaluate({
    isOfficial: false, session: { percent: 99 }, weekly: null
  }, 80);
  assert.equal(result.stopped, false);
  assert.equal(calls, 0);
});

test("auto-stop requires a confirmed monitor-owned queue callback", () => {
  const missing = createAutoStopController({ enabled: true });
  assert.equal(missing.evaluate({
    isOfficial: true, session: { percent: 90 }, weekly: null
  }, 80).reason, "no-monitor-owned-queue-controller");

  let stopped = 0;
  const working = createAutoStopController({
    enabled: true,
    stopOwnedQueue: () => { stopped++; return true; }
  });
  const result = working.evaluate({
    isOfficial: true, source: "usage-api", session: { percent: 90 }, weekly: null
  }, 80);
  assert.equal(result.stopped, true);
  assert.equal(stopped, 1);
  assert.equal(working.evaluate({
    isOfficial: true, source: "usage-api", session: { percent: 95 }, weekly: null
  }, 80).stopped, false);
  working.resume();
  assert.equal(working.getState().stopped, false);
});

test("queue stop failure is reported honestly", () => {
  const controller = createAutoStopController({
    enabled: true,
    stopOwnedQueue: () => false
  });
  const result = controller.evaluate({
    isOfficial: true, session: { percent: 95 }, weekly: null
  }, 80);
  assert.equal(result.stopped, false);
  assert.equal(result.reason, "queue-stop-not-confirmed");
});
