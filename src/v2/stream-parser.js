/* Pure stream helpers for Claude Mini Monitor V2.
 * Uses the observed Claude message_limit and StreamTimeline protobuf shapes.
 * These are undocumented private web transports: validate every field strictly.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) {
    root.ClaudeMiniV2 = root.ClaudeMiniV2 || {};
    root.ClaudeMiniV2.stream = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const textDecoder = new TextDecoder();

  function parseSseJsonLine(line) {
    const value = String(line || "").trim();
    if (!value.startsWith("data:")) return null;
    const raw = value.slice(5).trim();
    if (!raw || raw === "[DONE]") return null;
    try {
      const event = JSON.parse(raw);
      if (event?.type === "message_limit" && event.message_limit?.windows) return event.message_limit;
      if (event?.windows) return event;
    } catch {}
    return null;
  }

  function createSseParser(onLimit) {
    let carry = "";
    let dataLines = [];
    function dispatch() {
      if (!dataLines.length) return;
      const joined = dataLines.join("\n");
      dataLines = [];
      const parsed = parseSseJsonLine("data:" + joined);
      if (parsed && typeof onLimit === "function") onLimit(parsed);
    }
    function processLine(line) {
      if (line === "") { dispatch(); return; }
      if (line.startsWith(":")) return;
      if (line.startsWith("data:")) dataLines.push(line.slice(5).replace(/^ /, ""));
    }
    return Object.freeze({
      push(chunk) {
        carry += typeof chunk === "string" ? chunk : textDecoder.decode(chunk, { stream: true });
        const lines = carry.split(/\r\n|\n|\r/);
        carry = lines.pop() || "";
        for (const line of lines) processLine(line);
      },
      finish() {
        if (carry) processLine(carry);
        carry = "";
        dispatch();
      },
      reset() { carry = ""; dataLines = []; }
    });
  }

  function readVarint(bytes, state) {
    let value = 0;
    let multiplier = 1;
    for (let i = 0; i < 10; i++) {
      if (state.pos >= bytes.length) throw new Error("truncated varint");
      const byte = bytes[state.pos++];
      value += (byte & 0x7f) * multiplier;
      if (byte < 0x80) return value;
      multiplier *= 128;
    }
    throw new Error("varint too long");
  }

  function decodeProtoFields(bytes) {
    if (!(bytes instanceof Uint8Array)) throw new TypeError("protobuf payload must be Uint8Array");
    const fields = new Map();
    const state = { pos: 0 };
    while (state.pos < bytes.length) {
      const tag = readVarint(bytes, state);
      const fieldNumber = Math.floor(tag / 8);
      const wireType = tag % 8;
      if (fieldNumber <= 0) throw new Error("invalid protobuf field");
      let value;
      if (wireType === 0) {
        value = readVarint(bytes, state);
      } else if (wireType === 1) {
        if (state.pos + 8 > bytes.length) throw new Error("truncated fixed64");
        value = new DataView(bytes.buffer, bytes.byteOffset + state.pos, 8).getFloat64(0, true);
        state.pos += 8;
      } else if (wireType === 2) {
        const length = readVarint(bytes, state);
        if (length > bytes.length - state.pos) throw new Error("truncated bytes");
        value = bytes.subarray(state.pos, state.pos + length);
        state.pos += length;
      } else if (wireType === 5) {
        if (state.pos + 4 > bytes.length) throw new Error("truncated fixed32");
        state.pos += 4;
        continue;
      } else {
        throw new Error("unsupported protobuf wire type");
      }
      if (!fields.has(fieldNumber)) fields.set(fieldNumber, []);
      fields.get(fieldNumber).push(value);
    }
    return fields;
  }

  const first = (fields, field) => fields.get(field)?.[0];

  function decodeTimestamp(value) {
    if (!(value instanceof Uint8Array)) return null;
    const fields = decodeProtoFields(value);
    const seconds = first(fields, 1);
    if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) return null;
    const nanos = first(fields, 2);
    const extra = typeof nanos === "number" && Number.isFinite(nanos) ? nanos / 1e6 : 0;
    return Math.trunc(seconds * 1000 + extra);
  }

  function decodeTimelinePayload(payload, receivedAt) {
    try {
      const outer = decodeProtoFields(payload);
      const eventBytes = first(outer, 1);
      if (!(eventBytes instanceof Uint8Array)) return null;
      const event = decodeProtoFields(eventBytes);

      // StreamTimeline event variant: ConversationUpdate.
      const updateBytes = first(event, 1);
      if (updateBytes instanceof Uint8Array) {
        const update = decodeProtoFields(updateBytes);
        const conversationBytes = first(update, 2);
        if (conversationBytes instanceof Uint8Array) {
          const conversation = decodeProtoFields(conversationBytes);
          const idBytes = first(conversation, 1);
          const status = first(conversation, 3);
          const conversationId = idBytes instanceof Uint8Array ? textDecoder.decode(idBytes) : null;
          if (typeof status === "number") {
            const busy = new Set([2, 3, 6]);
            const ended = new Set([1, 4, 5]);
            return {
              kind: "conversation-status",
              conversationId,
              status,
              phase: busy.has(status) ? "busy" : ended.has(status) ? "ended" : "unknown"
            };
          }
        }
      }

      // StreamTimeline event variant: message_limit.
      const limitBytes = first(event, 4);
      if (!(limitBytes instanceof Uint8Array)) return null;
      const limit = decodeProtoFields(limitBytes);
      const entries = limit.get(13) || [];
      const windows = {};
      for (const entryBytes of entries) {
        if (!(entryBytes instanceof Uint8Array)) continue;
        const entry = decodeProtoFields(entryBytes);
        const keyBytes = first(entry, 1);
        const windowBytes = first(entry, 2);
        if (!(keyBytes instanceof Uint8Array) || !(windowBytes instanceof Uint8Array)) continue;
        const key = textDecoder.decode(keyBytes);
        if (key !== "5h" && key !== "7d") continue;
        const window = decodeProtoFields(windowBytes);
        const resetAt = decodeTimestamp(first(window, 2));
        const utilizationRaw = first(window, 3);
        const status = first(window, 1);
        if (resetAt === null) continue;
        if (typeof utilizationRaw !== "number" || !Number.isFinite(utilizationRaw) || utilizationRaw < 0) continue;
        windows[key] = {
          utilization: utilizationRaw,
          resets_at: resetAt,
          status: status === 3 ? "exceeded_limit" : "within_limit"
        };
      }
      if (!Object.keys(windows).length) return null;
      return {
        kind: "message-limit",
        source: "streamtimeline",
        receivedAt: Number.isFinite(receivedAt) ? receivedAt : Date.now(),
        isOfficial: true,
        windows
      };
    } catch {
      return null;
    }
  }

  function createConnectFrameParser(onFrame, options) {
    const maxFrameBytes = Number.isFinite(options?.maxFrameBytes) ? options.maxFrameBytes : 4 * 1024 * 1024;
    let buffer = new Uint8Array(0);
    let ended = false;
    return Object.freeze({
      push(chunk) {
        if (ended) return;
        if (!(chunk instanceof Uint8Array)) throw new TypeError("frame chunk must be Uint8Array");
        const next = new Uint8Array(buffer.length + chunk.length);
        next.set(buffer);
        next.set(chunk, buffer.length);
        buffer = next;
        let offset = 0;
        while (buffer.length - offset >= 5) {
          const flags = buffer[offset];
          const length = buffer[offset + 1] * 0x1000000 +
            (buffer[offset + 2] << 16) + (buffer[offset + 3] << 8) + buffer[offset + 4];
          if (length > maxFrameBytes) throw new RangeError("Connect frame exceeds configured limit");
          if (buffer.length - offset < 5 + length) break;
          const payload = buffer.slice(offset + 5, offset + 5 + length);
          offset += 5 + length;
          if (flags & 0x02) {
            ended = true;
            if (typeof onFrame === "function") onFrame({ kind: "transport-end", flags, payload });
          } else if (typeof onFrame === "function") {
            onFrame({ kind: "data", flags, payload, compressed: Boolean(flags & 0x01) });
          }
          if (ended) break;
        }
        buffer = buffer.slice(offset);
      },
      finish() {
        const leftover = buffer.length;
        buffer = new Uint8Array(0);
        return { ended, leftover };
      }
    });
  }

  return Object.freeze({
    parseSseJsonLine,
    createSseParser,
    decodeProtoFields,
    decodeTimelinePayload,
    createConnectFrameParser
  });
});
