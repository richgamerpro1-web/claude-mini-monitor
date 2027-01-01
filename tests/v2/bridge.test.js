const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const usage = require("../../src/v2/usage-normalizer.js");
const stream = require("../../src/v2/stream-parser.js");

function concat(a, b) {
  const out = new Uint8Array(a.length + b.length);
  out.set(a); out.set(b, a.length);
  return out;
}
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
function connectFrame(payload) {
  const len = payload.length;
  return concat(Uint8Array.of(0, (len >>> 24) & 255, (len >>> 16) & 255, (len >>> 8) & 255, len & 255), payload);
}
function timelineQuotaPayload() {
  const timestamp = fieldVarint(1, 1790000000);
  const window = concat(fieldVarint(1, 1), concat(fieldBytes(2, timestamp), fieldDouble(3, 0.65)));
  const entry = concat(fieldBytes(1, "5h"), fieldBytes(2, window));
  const limit = fieldBytes(13, entry);
  const event = fieldBytes(4, limit);
  return fieldBytes(1, event);
}
function timelineStatusPayload(status) {
  const conversation = concat(fieldBytes(1, "c-test"), fieldVarint(3, status));
  const update = fieldBytes(2, conversation);
  return fieldBytes(1, fieldBytes(1, update));
}
function wait(ms = 30) { return new Promise(resolve => setTimeout(resolve, ms)); }

function setupBridge(fetchImpl) {
  const messages = [];
  const window = {
    fetch: fetchImpl,
    postMessage(data, origin) { messages.push({ data, origin }); },
    __cmuV2Bridge: null,
    ClaudeMiniV2: { usage, stream }
  };
  const sandbox = {
    window,
    location: { origin: "https://claude.ai", href: "https://claude.ai/" },
    URL, Request, Response, TextDecoder, TextEncoder, Uint8Array, DataView,
    Blob, DecompressionStream, atob, Date, Map, Set, String, Number, Boolean,
    Math, JSON, Error, Promise, setTimeout, clearTimeout, console
  };
  const code = fs.readFileSync(path.join(__dirname, "../../src/v2/bridge.js"), "utf8");
  vm.runInNewContext(code, sandbox, { filename: "bridge.js" });
  return { window, messages };
}

test("bridge installs a late fetch hook and announces its limitation", async () => {
  const h = setupBridge(async () => new Response(JSON.stringify([]), {
    headers: { "content-type": "application/json" }
  }));
  await wait();
  const ready = h.messages.find(x => x.data.type === "bridge-ready");
  assert.ok(ready);
  assert.equal(ready.data.payload.mode, "bookmarklet-late");
  assert.equal(typeof h.window.fetch, "function");
});

test("bridge emits T0 when PerformAction is sent", async () => {
  const h = setupBridge(async () => new Response(null, { status: 204 }));
  await h.window.fetch("https://claude.ai/claudeai-rpc/ConversationService/PerformAction", { method: "POST" });
  assert.ok(h.messages.some(x => x.data.type === "request-start" && x.data.payload.route === "action"));
});

test("bridge reads StreamTimeline Connect frames and emits only official quota", async () => {
  const frame = connectFrame(timelineQuotaPayload());
  const h = setupBridge(async input => {
    const url = String(input);
    if (url.includes("StreamTimeline")) {
      return new Response(frame, { headers: { "content-type": "application/connect+proto" } });
    }
    return new Response(JSON.stringify([]), { headers: { "content-type": "application/json" } });
  });
  await h.window.fetch("https://claude.ai/claudeai-rpc/ConversationService/StreamTimeline");
  await wait(50);
  const quota = h.messages.find(x => x.data.type === "official-usage");
  assert.ok(quota);
  assert.equal(quota.data.payload.source, "streamtimeline");
  assert.equal(quota.data.payload.session.percent, 65);
  assert.equal(quota.data.payload.weekly, null);
  assert.ok(h.messages.some(x => x.data.type === "stream-activity"));
});

test("bridge handles completion SSE message_limit metadata", async () => {
  const body = 'data: {"type":"message_limit","message_limit":{"windows":{"7d":{"utilization":0.25,"resets_at":1790000000}}}}\n\n';
  const h = setupBridge(async input => {
    const url = String(input);
    if (url.includes("/completion")) {
      return new Response(body, { headers: { "content-type": "text/event-stream" } });
    }
    return new Response(JSON.stringify([]), { headers: { "content-type": "application/json" } });
  });
  await h.window.fetch("https://claude.ai/api/organizations/org/chat_conversations/c1/completion");
  await wait(50);
  const quota = h.messages.find(x => x.data.type === "official-usage");
  assert.ok(quota);
  assert.equal(quota.data.payload.source, "message_limit-sse");
  assert.equal(quota.data.payload.weekly.percent, 25);
  assert.equal(quota.data.payload.session, null);
  assert.ok(h.messages.some(x => x.data.type === "reply-end"));
});

test("bridge emits per-conversation reply end only after busy then ended status", async () => {
  const frames = concat(connectFrame(timelineStatusPayload(2)), connectFrame(timelineStatusPayload(4)));
  const h = setupBridge(async input => {
    if (String(input).includes("StreamTimeline")) {
      return new Response(frames, { headers: { "content-type": "application/connect+proto" } });
    }
    return new Response(JSON.stringify([]), { headers: { "content-type": "application/json" } });
  });
  await h.window.fetch("https://claude.ai/claudeai-rpc/ConversationService/StreamTimeline");
  await wait(50);
  const starts = h.messages.filter(x => x.data.type === "reply-start");
  const ends = h.messages.filter(x => x.data.type === "reply-end");
  assert.equal(starts.length, 1);
  assert.equal(ends.length, 1);
  assert.equal(ends[0].data.payload.conversationId, "c-test");
});
