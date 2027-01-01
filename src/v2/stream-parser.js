/* Pure stream helpers for Claude Mini Monitor V2.
 * Claude's StreamTimeline protobuf is private and versioned: field numbers
 * are deliberately not assumed. We locate 5h/7d labels and their numeric
 * fields recursively, validating timestamps before treating them as resets.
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
  const MAX_DEPTH = 8;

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

  function readVarint(bytes, state, end) {
    let value = 0;
    let multiplier = 1;
    for (let i = 0; i < 10 && state.pos < end; i++) {
      const byte = bytes[state.pos++];
      value += (byte & 0x7f) * multiplier;
      if (byte < 0x80) return value;
      multiplier *= 128;
    }
    throw new Error("invalid or truncated varint");
  }

  function parseProtoFields(bytes, start = 0, end = bytes.length) {
    if (!(bytes instanceof Uint8Array) || start < 0 || end > bytes.length || start > end) return null;
    const fields = [];
    const state = { pos: start };
    try {
      while (state.pos < end) {
        const tag = readVarint(bytes, state, end);
        if (tag < 8) return null;
        const field = Math.floor(tag / 8);
        const wire = tag % 8;
        if (wire === 0) {
          fields.push({ field, wire, value: readVarint(bytes, state, end) });
        } else if (wire === 1 || wire === 5) {
          const size = wire === 1 ? 8 : 4;
          if (state.pos + size > end) return null;
          fields.push({ field, wire, start: state.pos, end: state.pos + size });
          state.pos += size;
        } else if (wire === 2) {
          const length = readVarint(bytes, state, end);
          if (length > end - state.pos) return null;
          fields.push({ field, wire, start: state.pos, end: state.pos + length });
          state.pos += length;
        } else {
          return null;
        }
      }
      return fields;
    } catch {
      return null;
    }
  }

  function labelFor(bytes, field) {
    if (field.wire !== 2 || field.end - field.start !== 2) return null;
    if (bytes[field.start] === 0x35 && bytes[field.start + 1] === 0x68) return "5h";
    if (bytes[field.start] === 0x37 && bytes[field.start + 1] === 0x64) return "7d";
    return null;
  }

  function collectWindowNumbers(bytes, fields, nowSeconds, depth, found) {
    for (const field of fields) {
      if (found.utilization !== null && found.resetAt !== null) return;
      if (field.wire === 1 && found.utilization === null) {
        const value = new DataView(bytes.buffer, bytes.byteOffset + field.start, 8).getFloat64(0, true);
        if (Number.isFinite(value) && value >= 0 && value <= 1.5) found.utilization = value;
      } else if (field.wire === 0 && found.resetAt === null) {
        const value = field.value;
        if (Number.isFinite(value) && value > nowSeconds - 3600 && value < nowSeconds + 8 * 86400) {
          found.resetAt = value;
        }
      } else if (field.wire === 2 && depth < MAX_DEPTH && field.end > field.start) {
        const nested = parseProtoFields(bytes, field.start, field.end);
        if (nested) collectWindowNumbers(bytes, nested, nowSeconds, depth + 1, found);
      }
    }
  }

  function findQuotaWindows(bytes, start, end, depth, nowSeconds, result) {
    const fields = parseProtoFields(bytes, start, end);
    if (!fields) return;
    const labelField = fields.find(field => labelFor(bytes, field));
    if (labelField) {
      const key = labelFor(bytes, labelField);
      if (!result[key]) {
        const found = { utilization: null, resetAt: null };
        collectWindowNumbers(bytes, fields.filter(field => field !== labelField), nowSeconds, depth + 1, found);
        if (found.resetAt !== null) {
          // proto3 omits a zero-valued double. A present window label and
          // valid reset are sufficient evidence for a 0% reading.
          result[key] = {
            utilization: found.utilization === null ? 0 : found.utilization,
            resets_at: found.resetAt,
            status: "within_limit"
          };
        }
      }
      return;
    }
    if (depth >= MAX_DEPTH) return;
    for (const field of fields) {
      if (field.wire !== 2 || field.end <= field.start) continue;
      findQuotaWindows(bytes, field.start, field.end, depth + 1, nowSeconds, result);
    }
  }

  function decodeTimelinePayload(payload, receivedAt, nowMs) {
    if (!(payload instanceof Uint8Array) || payload.length === 0) return null;
    const nowSeconds = (Number.isFinite(nowMs) ? nowMs : Date.now()) / 1000;
    const windows = {};
    findQuotaWindows(payload, 0, payload.length, 0, nowSeconds, windows);
    if (!Object.keys(windows).length) return null;
    return {
      kind: "message-limit",
      source: "streamtimeline",
      receivedAt: Number.isFinite(receivedAt) ? receivedAt : Date.now(),
      isOfficial: true,
      windows
    };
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
    parseProtoFields,
    decodeTimelinePayload,
    createConnectFrameParser
  });
});
