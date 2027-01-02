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
function fieldVarint(field, value) { return concat(vi(field * 8), vi(value)); }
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
function quotaWindow(label, resetSeconds, utilization, fields = {}) {
  let bytes = fieldBytes(fields.labelField || 3, label);
  bytes = concat(bytes, fieldVarint(fields.resetField || 21, resetSeconds));
  if (utilization !== undefined) bytes = concat(bytes, fieldDouble(fields.utilField || 8, utilization));
  return bytes;
}
function wrap(field, payload) { return fieldBytes(field, payload); }
const nowMs = Date.now();
const resetSeconds = Math.floor(nowMs / 1000) + 3600;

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

test("protobuf field parser rejects malformed and truncated payloads", () => {
  assert.equal(stream.parseProtoFields(Uint8Array.of(0)), null);
  assert.equal(stream.parseProtoFields(Uint8Array.of(10, 5, 1)), null);
});

test("StreamTimeline finds both windows without relying on protobuf field numbers", () => {
  const five = quotaWindow("5h", resetSeconds, 0.42, { labelField: 5, resetField: 17, utilField: 9 });
  const seven = quotaWindow("7d", resetSeconds + 3600, 0.7, { labelField: 2, resetField: 31, utilField: 7 });
  const payload = wrap(29, wrap(6, concat(wrap(11, five), wrap(4, seven))));
  const result = stream.decodeTimelinePayload(payload, 12345, nowMs);
  assert.equal(result.kind, "message-limit");
  assert.equal(result.isOfficial, true);
  assert.equal(result.receivedAt, 12345);
  assert.equal(result.windows["5h"].utilization, 0.42);
  assert.equal(result.windows["7d"].utilization, 0.7);
  assert.equal(result.windows["5h"].resets_at, resetSeconds);
  assert.equal(result.windows["7d"].resets_at, resetSeconds + 3600);
});

test("StreamTimeline recognises 0 percent when proto3 omits zero double", () => {
  const zeroWindow = quotaWindow("5h", resetSeconds, undefined);
  const result = stream.decodeTimelinePayload(wrap(18, zeroWindow), 111, nowMs);
  assert.equal(result.windows["5h"].utilization, 0);
  assert.equal(result.windows["5h"].resets_at, resetSeconds);
});

test("StreamTimeline rejects stale reset numbers and unknown messages", () => {
  const stale = quotaWindow("7d", Math.floor(nowMs / 1000) - 10 * 86400, 0.5);
  assert.equal(stream.decodeTimelinePayload(wrap(2, stale), 1, nowMs), null);
  assert.equal(stream.decodeTimelinePayload(new Uint8Array(0)), null);
  assert.equal(stream.decodeTimelinePayload(fieldVarint(2, 1), 1, nowMs), null);
});

test("StreamTimeline ignores arbitrary conversation-like fields without quota labels", () => {
  const unrelated = concat(fieldBytes(1, "conversation-abc"), fieldVarint(3, 4));
  assert.equal(stream.decodeTimelinePayload(wrap(1, unrelated), 1, nowMs), null);
});


test("raw SSE parser decodes only a message_limit data line across byte chunks", () => {
  const seen = [];
  const parser = stream.createRawMessageLimitParser(value => seen.push(value));
  const input = new TextEncoder().encode(
    'data: {"type":"content_block_delta","delta":{"text":"private reply text"}}\n\n' +
    'data: {"type":"message_limit","message_limit":{"windows":{"5h":{"utilization":0.23,"resets_at":1790000000}}}}\n'
  );
  parser.push(input.slice(0, 61));
  parser.push(input.slice(61));
  parser.finish();
  assert.equal(seen.length, 1);
  assert.equal(seen[0].windows["5h"].utilization, 0.23);
});

test("quota Connect parser skips compressed reply bytes and still reads following plain frame", () => {
  const seen = [];
  const parser = stream.createQuotaConnectFrameParser(frame => seen.push(frame));
  const compressed = connectFrame(1, Uint8Array.from([123, 34, 112, 114, 105, 118, 97, 116, 101, 34, 58, 49, 125]));
  const plain = connectFrame(0, Uint8Array.of(8, 1, 16, 2));
  const all = concat(compressed, plain);
  parser.push(all.slice(0, 9));
  parser.push(all.slice(9, 17));
  parser.push(all.slice(17));
  assert.equal(seen.length, 2);
  assert.equal(seen[0].kind, "reply-frame");
  assert.equal("payload" in seen[0], false);
  assert.equal(seen[1].kind, "data");
  assert.deepEqual(Array.from(seen[1].payload), [8, 1, 16, 2]);
});

test("Timeline base64 SSE parser drops compressed frames before decoding their body", () => {
  const plain = connectFrame(0, Uint8Array.of(8, 1, 16, 2));
  const compressed = connectFrame(1, Uint8Array.from([1, 2, 3, 4, 5, 6, 7]));
  const seen = [];
  const parser = stream.createTimelineSseParser(bytes => seen.push(bytes));
  parser.push("data: " + Buffer.from(compressed).toString("base64") + "\n");
  parser.push("data: " + Buffer.from(plain).toString("base64") + "\n");
  parser.finish();
  assert.equal(seen.length, 1);
  assert.deepEqual(Array.from(seen[0]), Array.from(plain));
});


test("quota Connect parser reports only buffered bytes for an incomplete plain frame", () => {
  const parser = stream.createQuotaConnectFrameParser(() => {});
  parser.push(Uint8Array.of(0, 0, 0, 0, 10, 1, 2, 3));
  const result = parser.finish();
  assert.equal(result.leftover, 3);
});
