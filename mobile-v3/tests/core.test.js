"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../core.js");

const concat = (...parts) => {
  const size = parts.reduce((n, part) => n + part.length, 0);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) { out.set(part, offset); offset += part.length; }
  return out;
};
const varint = number => {
  let n = number;
  const out = [];
  while (n > 127) { out.push((n & 127) | 128); n = Math.floor(n / 128); }
  out.push(n);
  return new Uint8Array(out);
};
const fieldVarint = (field, value) => concat(varint(field * 8), varint(value));
const fieldBytes = (field, bytes) => concat(varint(field * 8 + 2), varint(bytes.length), bytes);
const fieldDouble = (field, value) => {
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setFloat64(0, value, true);
  return concat(varint(field * 8 + 1), bytes);
};
const utf8 = value => new TextEncoder().encode(value);

function timelineQuota(nowSeconds, value) {
  const timestamp = fieldVarint(1, nowSeconds + 3600);
  const window = concat(fieldVarint(1, 1), fieldBytes(2, timestamp), fieldDouble(3, value));
  const entry = concat(fieldBytes(1, utf8("5h")), fieldBytes(2, window));
  const limit = fieldBytes(13, entry);
  const event = fieldBytes(4, limit);
  return fieldBytes(1, event);
}
function timelineQuotaNoReset(value) {
  const window = concat(fieldVarint(1, 1), fieldDouble(3, value));
  const entry = concat(fieldBytes(1, utf8("5h")), fieldBytes(2, window));
  const limit = fieldBytes(13, entry);
  const event = fieldBytes(4, limit);
  return fieldBytes(1, event);
}
function timelineStatus(id, status) {
  const conversation = concat(fieldBytes(1, utf8(id)), fieldVarint(3, status));
  const update = fieldBytes(2, conversation);
  return fieldBytes(1, fieldBytes(1, update));
}

test("organization id accepts safe identifiers only", () => {
  assert.equal(C.safeOrgId("org_abc-123"), "org_abc-123");
  assert.equal(C.safeOrgId("abc/../../bad"), null);
  assert.equal(C.safeOrgId(""), null);
});

test("REST usage reads server percentages and ISO reset", () => {
  const now = Date.now();
  const data = C.normalizeUsageRest({
    five_hour: { utilization: 21, resets_at: new Date(now + 3600000).toISOString() },
    seven_day: { utilization: 47, resets_at: new Date(now + 86400000).toISOString() }
  }, now);
  assert.equal(data.fiveHour.percent, 21);
  assert.equal(data.weekly.percent, 47);
  assert.equal(data.source, "usage-api");
  assert.equal(data.official, true);
});

test("zero utilization is valid and missing windows remain null", () => {
  const now = Date.now();
  const data = C.normalizeUsageRest({
    five_hour: { utilization: 0, resets_at: now + 3600000 },
    seven_day: null
  }, now);
  assert.equal(data.fiveHour.percent, 0);
  assert.equal(data.weekly, null);
});

test("empty REST response does not become zero quota", () => {
  assert.equal(C.normalizeUsageRest({ five_hour: null, seven_day: null }), null);
  assert.equal(C.normalizeUsageRest(null), null);
});

test("valid quota percentage survives when reset timestamp is absent", () => {
  const data = C.normalizeUsageRest({ five_hour: { utilization: 21 }, seven_day: null }, Date.now());
  assert.equal(data.fiveHour.percent, 21);
  assert.equal(data.fiveHour.resetAt, null);
  assert.equal(C.cleanExpired(data, Date.now()), data);
});

test("cleanExpired preserves snapshot identity when nothing expired", () => {
  const now = Date.now();
  const snapshot = { fiveHour: { percent: 14, resetAt: now + 3600000 }, weekly: null };
  assert.equal(C.cleanExpired(snapshot, now), snapshot);
});

test("REST rejects invalid percentages and expired windows", () => {
  const now = Date.now();
  assert.equal(C.normalizeUsageRest({
    five_hour: { utilization: 101, resets_at: now + 10000 }
  }, now), null);
  assert.equal(C.normalizeUsageRest({
    five_hour: { utilization: 21, resets_at: now - 10 }
  }, now), null);
});

test("message_limit converts fractional utilization once", () => {
  const now = Date.now();
  const data = C.normalizeMessageLimit({
    windows: {
      "5h": { utilization: 0.21, resets_at: Math.floor((now + 3600000) / 1000) },
      "7d": { utilization: 0.63, resets_at: Math.floor((now + 86400000) / 1000) }
    }
  }, now);
  assert.equal(data.fiveHour.percent, 21);
  assert.equal(data.weekly.percent, 63);
});

test("message_limit supports one window only", () => {
  const now = Date.now();
  const data = C.normalizeMessageLimit({
    windows: { "5h": { utilization: 0, resets_at: (now + 60000) / 1000 } }
  }, now);
  assert.equal(data.fiveHour.percent, 0);
  assert.equal(data.weekly, null);
});

test("message_limit rejects percent-scale payloads instead of guessing", () => {
  const now = Date.now();
  assert.equal(C.normalizeMessageLimit({
    windows: { "5h": { utilization: 21, resets_at: (now + 60000) / 1000 } }
  }, now), null);
});

test("merge keeps previously known weekly window when a new message only has 5h", () => {
  const now = Date.now();
  const previous = {
    fiveHour: { percent: 10, resetAt: now + 3600000, status: "within_limit" },
    weekly: { percent: 25, resetAt: now + 86400000, status: "within_limit" },
    source: "message_limit", receivedAt: now - 1000, official: true
  };
  const incoming = {
    fiveHour: { percent: 12, resetAt: now + 3600000, status: "within_limit" },
    weekly: null, source: "message_limit", receivedAt: now, official: true
  };
  const merged = C.mergeSnapshots(previous, incoming, now);
  assert.equal(merged.fiveHour.percent, 12);
  assert.equal(merged.weekly.percent, 25);
});

test("partial update retains prior window when its reset timestamp is unknown", () => {
  const now = Date.now();
  const previous = {
    fiveHour: { percent: 21, resetAt: null, status: "within_limit" },
    weekly: { percent: 34, resetAt: now + 86400000, status: "within_limit" },
    receivedAt: now - 1000,
    official: true
  };
  const incoming = {
    fiveHour: null,
    weekly: { percent: 35, resetAt: now + 86400000, status: "within_limit" },
    receivedAt: now,
    official: true
  };
  const merged = C.mergeSnapshots(previous, incoming, now);
  assert.equal(merged.fiveHour.percent, 21);
  assert.equal(merged.weekly.percent, 35);
});

test("fresh percentage without reset retains a known future reset timestamp", () => {
  const now = Date.now();
  const priorReset = now + 3600000;
  const previous = { fiveHour: { percent: 12, resetAt: priorReset }, weekly: null, official: true };
  const incoming = { fiveHour: { percent: 16, resetAt: null }, weekly: null, receivedAt: now, official: true };
  const merged = C.mergeSnapshots(previous, incoming, now);
  assert.equal(merged.fiveHour.percent, 16);
  assert.equal(merged.fiveHour.resetAt, priorReset);
});

test("new quota replaces old quota when both lack reset timestamp", () => {
  const now = Date.now();
  const previous = { fiveHour: { percent: 12, resetAt: null }, weekly: null, official: true };
  const incoming = { fiveHour: { percent: 22, resetAt: null }, weekly: null, receivedAt: now, official: true };
  assert.equal(C.mergeSnapshots(previous, incoming, now).fiveHour.percent, 22);
});

test("merge refuses an older reset window overwriting a current one", () => {
  const now = Date.now();
  const previous = { fiveHour: { percent: 25, resetAt: now + 3000000 }, weekly: null, official: true };
  const incoming = { fiveHour: { percent: 8, resetAt: now + 1000000 }, weekly: null, official: true };
  assert.equal(C.mergeSnapshots(previous, incoming, now).fiveHour.percent, 25);
});

test("expired cached windows are cleared", () => {
  const old = { fiveHour: { percent: 80, resetAt: 100 }, weekly: { percent: 18, resetAt: 999999 }, official: true };
  const current = C.cleanExpired(old, 500);
  assert.equal(current.fiveHour, null);
  assert.equal(current.weekly.percent, 18);
});

test("protobuf parser reads quota map and floating-point utilization", () => {
  const now = Date.now();
  const payload = timelineQuota(Math.floor(now / 1000), 0.21);
  const result = C.parseTimelineEvent(payload, now);
  assert.equal(result.snapshot.fiveHour.percent, 21);
  assert.equal(result.snapshot.weekly, null);
});

test("protobuf quota percent remains valid when reset timestamp is omitted", () => {
  const result = C.parseTimelineEvent(timelineQuotaNoReset(0.21), Date.now());
  assert.equal(result.snapshot.fiveHour.percent, 21);
  assert.equal(result.snapshot.fiveHour.resetAt, null);
});

test("protobuf parser reads conversation status for timeline end detection", () => {
  const result = C.parseTimelineEvent(timelineStatus("conversation_123", 4));
  assert.equal(result.conversationId, "conversation_123");
  assert.equal(result.status, 4);
});

test("protobuf parser rejects truncated data", () => {
  assert.throws(() => C.parseProtoFields(new Uint8Array([0x0a, 0x05, 0x01])), /terpotong/);
});

test("protobuf parser enforces frame byte cap", () => {
  assert.throws(() => C.parseProtoFields(new Uint8Array(12), 8), /batas ukuran/);
});

test("Connect frame parser buffers partial chunks and emits complete frame", () => {
  const payload = timelineStatus("conversation_123", 4);
  const frame = concat(
    new Uint8Array([0]),
    new Uint8Array([(payload.length >>> 24) & 255, (payload.length >>> 16) & 255, (payload.length >>> 8) & 255, payload.length & 255]),
    payload
  );
  const received = [];
  const parser = C.createTimelineFrameParser(frameData => received.push(frameData), { maxFrameBytes: 4096 });
  parser.push(frame.subarray(0, 3));
  assert.equal(received.length, 0);
  parser.push(frame.subarray(3, 8));
  parser.push(frame.subarray(8));
  assert.equal(received.length, 1);
  assert.equal(received[0].flags, 0);
  assert.deepEqual(Array.from(received[0].payload), Array.from(payload));
  assert.equal(parser.finish().leftover, 0);
});

test("Connect frame parser rejects over-large frame declarations", () => {
  const parser = C.createTimelineFrameParser(() => {}, { maxFrameBytes: 16 });
  assert.throws(() => parser.push(new Uint8Array([0, 0, 0, 1, 0])), /ukuran frame/);
});

test("threshold alerts fire once per reset window and threshold", () => {
  const now = Date.now();
  const snapshot = {
    fiveHour: { percent: 82, resetAt: now + 3600000 },
    weekly: { percent: 20, resetAt: now + 86400000 }
  };
  const first = C.thresholdAlerts(snapshot, C.thresholdDefaults(), [], now);
  assert.deepEqual(first.alerts.map(x => x.threshold), ["medium", "danger"]);
  const second = C.thresholdAlerts(snapshot, C.thresholdDefaults(), first.fired, now);
  assert.equal(second.alerts.length, 0);
});

test("threshold alerts with unknown reset deduplicate and re-arm after dropping below", () => {
  const now = Date.now();
  const snapshot = {
    fiveHour: { percent: 82, resetAt: null },
    weekly: null,
    receivedAt: now
  };
  const first = C.thresholdAlerts(snapshot, C.thresholdDefaults(), [], now);
  assert.deepEqual(first.alerts.map(x => x.threshold), ["medium", "danger"]);

  const refreshed = { ...snapshot, receivedAt: now + 1000 };
  const second = C.thresholdAlerts(refreshed, C.thresholdDefaults(), first.fired, now + 1000);
  assert.equal(second.alerts.length, 0);

  const below = { fiveHour: { percent: 40, resetAt: null }, weekly: null, receivedAt: now + 2000 };
  const cleared = C.thresholdAlerts(below, C.thresholdDefaults(), second.fired, now + 2000);
  assert.equal(cleared.alerts.length, 0);

  const crossedAgain = { fiveHour: { percent: 82, resetAt: null }, weekly: null, receivedAt: now + 3000 };
  const again = C.thresholdAlerts(crossedAgain, C.thresholdDefaults(), cleared.fired, now + 3000);
  assert.deepEqual(again.alerts.map(x => x.threshold), ["medium", "danger"]);
});

test("thresholds can fire again in a new reset window", () => {
  const now = Date.now();
  const a = { fiveHour: { percent: 80, resetAt: now + 10000 }, weekly: null };
  const b = { fiveHour: { percent: 80, resetAt: now + 20000 }, weekly: null };
  const first = C.thresholdAlerts(a, C.thresholdDefaults(), [], now);
  const second = C.thresholdAlerts(b, C.thresholdDefaults(), first.fired, now);
  assert.ok(second.alerts.some(x => x.threshold === "danger"));
});

test("visible text estimate uses rolling windows and stays unofficial", () => {
  const now = Date.now();
  const rows = [
    { key: "a", role: "user", chars: 400, at: now - 60000 },
    { key: "b", role: "assistant", chars: 800, at: now - 60000 },
    { key: "old", role: "assistant", chars: 4000, at: now - 8 * C.DAY_MS }
  ];
  const result = C.estimateWindow(rows, C.DAY_MS * 7, now);
  assert.equal(result.estimatedTokens, 300);
  assert.equal(result.messages, 2);
  assert.equal(result.official, false);
});

test("estimate event updates same message rather than double counting", () => {
  let events = [];
  events = C.updateEstimateEvent(events, { key: "chat|assistant|1", role: "assistant", chars: 50, at: 1 });
  events = C.updateEstimateEvent(events, { key: "chat|assistant|1", role: "assistant", chars: 100, at: 2 });
  assert.equal(events.length, 1);
  assert.equal(events[0].chars, 100);
});

test("estimate ignores invalid roles and keys", () => {
  const events = C.updateEstimateEvent([], { key: "", role: "system", chars: 10, at: 1 });
  assert.equal(events.length, 0);
});

test("token estimate labels a character heuristic rather than official token count", () => {
  assert.equal(C.estimateTokensFromChars(101, 4), 26);
});
