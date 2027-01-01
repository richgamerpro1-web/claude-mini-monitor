const test = require("node:test");
const assert = require("node:assert/strict");
const stream = require("../../src/v2/stream-parser.js");

function vi(n) {
  const out = [];
  let v = n >>> 0;
  while (v > 127) { out.push((v & 127) | 128); v >>>= 7; }
  out.push(v);
  return Uint8Array.from(out);
}
function fieldVarint(field, value) {
  return concat(vi(field * 8), vi(value));
}
function fieldBytes(field, value) {
  const bytes = value instanceof Uint8Array ? value : new TextEncoder().encode(value);
  return concat(vi(field * 8 + 2), concat(vi(bytes.length), bytes));
}
function fieldDouble(field, value) {
  const b = new Uint8Array(8);
  new DataView(b.buffer).setFloat64(0, value, true);
  return concat(vi(field * 8 + 1), b);
}
function concat(a, b) {
  const out = new Uint8Array(a.length + b.length);
  out.set(a); out.set(b, a.length);
  return out;
}
function connectFrame(flags, payload) {
  const len = payload.length;
  return concat(Uint8Array.of(flags, (len >>> 24) & 255, (len >>> 16) & 255, (len >>> 8) & 255, len & 255), payload);
}

test("SSE parser handles chunk boundaries and dispatches message_limit", () => {
  const seen = [];
  const p = stream.createSseParser(value => seen.push(value));
  p.push('event: message_limit\ndata: {"type":"message_limit","message_limit":{"windows":{');
  p.push('"5h":{"utilization":0.25}}}}\n\n');
  assert.equal(seen.length, 1);
  assert.equal(seen[0].windows["5h"].utilization, 0.25);
});

test("SSE parser flushes a final event without a trailing blank line", () => {
  const seen = [];
  const p = stream.createSseParser(value => seen.push(value));
  p.push('data: {"windows":{"7d":{"utilization":0.75}}}');
  p.finish();
  assert.equal(seen.length, 1);
  assert.equal(seen[0].windows["7d"].utilization, 0.75);
});

test("SSE parser ignores comments, unrelated events and DONE", () => {
  const seen = [];
  const p = stream.createSseParser(value => seen.push(value));
  p.push(': keepalive\n\ndata: {"type":"content_block_delta","delta":{"text":"hi"}}\n\n');
  p.push('data: [DONE]\n\n');
  p.finish();
  assert.equal(seen.length, 0);
});

test("Connect parser reassembles frames split across chunks", () => {
  const seen = [];
  const p = stream.createConnectFrameParser(frame => seen.push(frame));
  const bytes = connectFrame(0, Uint8Array.of(1, 2, 3, 4));
  p.push(bytes.slice(0, 3));
  assert.equal(seen.length, 0);
  p.push(bytes.slice(3, 7));
  assert.equal(seen.length, 0);
  p.push(bytes.slice(7));
  assert.equal(seen.length, 1);
  assert.deepEqual(Array.from(seen[0].payload), [1, 2, 3, 4]);
});

test("Connect parser recognises transport trailer separately", () => {
  const seen = [];
  const p = stream.createConnectFrameParser(frame => seen.push(frame));
  p.push(connectFrame(2, Uint8Array.of(123)));
  assert.equal(seen.length, 1);
  assert.equal(seen[0].kind, "transport-end");
});

test("Connect parser rejects oversized frames", () => {
  const p = stream.createConnectFrameParser(() => {}, { maxFrameBytes: 4 });
  assert.throws(() => p.push(Uint8Array.of(0, 0, 0, 0, 5)), /limit/);
});

test("protobuf decoder rejects malformed and truncated payloads", () => {
  assert.throws(() => stream.decodeProtoFields(Uint8Array.of(0)), /field/);
  assert.throws(() => stream.decodeProtoFields(Uint8Array.of(10, 5, 1)), /truncated/);
});

test("timeline parser decodes quota windows from documented observed schema", () => {
  const timestamp = fieldVarint(1, 1790000000);
  const window5 = concat(fieldVarint(1, 1), concat(fieldBytes(2, timestamp), fieldDouble(3, 0.42)));
  const window7 = concat(fieldVarint(1, 1), concat(fieldBytes(2, timestamp), fieldDouble(3, 0.7)));
  const entry5 = concat(fieldBytes(1, "5h"), fieldBytes(2, window5));
  const entry7 = concat(fieldBytes(1, "7d"), fieldBytes(2, window7));
  const limit = concat(fieldBytes(13, entry5), fieldBytes(13, entry7));
  const event = fieldBytes(4, limit);
  const payload = fieldBytes(1, event);
  const result = stream.decodeTimelinePayload(payload, 12345);
  assert.equal(result.kind, "message-limit");
  assert.equal(result.isOfficial, true);
  assert.equal(result.receivedAt, 12345);
  assert.equal(result.windows["5h"].utilization, 0.42);
  assert.equal(result.windows["7d"].utilization, 0.7);
  assert.equal(result.windows["5h"].resets_at, 1790000000000);
});

test("timeline parser decodes conversation status for per-reply end detection", () => {
  const conversation = concat(fieldBytes(1, "conversation-abc"), fieldVarint(3, 4));
  const update = fieldBytes(2, conversation);
  const event = fieldBytes(1, update);
  const payload = fieldBytes(1, event);
  const result = stream.decodeTimelinePayload(payload);
  assert.equal(result.kind, "conversation-status");
  assert.equal(result.conversationId, "conversation-abc");
  assert.equal(result.phase, "ended");
});

test("timeline parser marks busy status without calling it ended", () => {
  const conversation = concat(fieldBytes(1, "c1"), fieldVarint(3, 2));
  const payload = fieldBytes(1, fieldBytes(1, fieldBytes(2, conversation)));
  const result = stream.decodeTimelinePayload(payload);
  assert.equal(result.phase, "busy");
});

test("timeline parser rejects empty or unrelated protobuf messages", () => {
  assert.equal(stream.decodeTimelinePayload(new Uint8Array(0)), null);
  assert.equal(stream.decodeTimelinePayload(fieldVarint(2, 1)), null);
});
