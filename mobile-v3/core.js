/* Claude Mini Monitor Mobile V3 core.
 * Independent from src/v2 and the legacy monitor. No DOM, timers, or network work here.
 * StreamTimeline field map is based on the public Claude Token Counter project;
 * keep the date visible because the upstream protobuf schema is undocumented.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CMU_MOBILE_V3_CORE = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SCHEMA_VERIFIED_DATE = "2026-10-07";
  const ORG_RE = /^[A-Za-z0-9_-]{1,64}$/;
  const DAY_MS = 86400000;
  const FIVE_HOURS_MS = 5 * 60 * 60 * 1000;

  function safeOrgId(value) {
    return typeof value === "string" && ORG_RE.test(value) ? value : null;
  }

  function toResetMs(value) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value > 1e12 ? value : value * 1000;
    }
    if (typeof value === "string" && value.trim()) {
      const parsed = Date.parse(value);
      return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
  }

  function normalizeWindow(raw, mode, now) {
    if (!raw || typeof raw !== "object") return null;
    if (raw.utilization === null || raw.utilization === undefined || raw.utilization === "") return null;
    const n = Number(raw.utilization);
    if (!Number.isFinite(n)) return null;
    let percent;
    if (mode === "percentage") {
      if (n < 0 || n > 100) return null;
      percent = n;
    } else {
      if (n < 0 || n > 1) return null;
      percent = n * 100;
    }
    const rawReset = raw.resets_at ?? raw.reset_at ?? raw.resetAt;
    const resetAt = toResetMs(rawReset);
    if (rawReset !== null && rawReset !== undefined && rawReset !== "" &&
        (!Number.isFinite(resetAt) || resetAt <= (Number.isFinite(now) ? now : Date.now()))) return null;
    return {
      percent: Math.round(percent * 10) / 10,
      resetAt: Number.isFinite(resetAt) ? resetAt : null,
      status: raw.status === "exceeded_limit" || raw.status === 3 ? "exceeded_limit" : "within_limit"
    };
  }

  function normalizeUsageRest(raw, now) {
    if (!raw || typeof raw !== "object") return null;
    const fiveHour = normalizeWindow(raw.five_hour, "percentage", now);
    const weekly = normalizeWindow(raw.seven_day, "percentage", now);
    if (!fiveHour && !weekly) return null;
    return { fiveHour, weekly, source: "usage-api", receivedAt: Number.isFinite(now) ? now : Date.now(), official: true };
  }

  function normalizeMessageLimit(raw, now, source) {
    if (!raw || typeof raw !== "object" || !raw.windows || typeof raw.windows !== "object") return null;
    const fiveHour = normalizeWindow(raw.windows["5h"], "fraction", now);
    const weekly = normalizeWindow(raw.windows["7d"], "fraction", now);
    if (!fiveHour && !weekly) return null;
    return {
      fiveHour,
      weekly,
      source: source || raw.via || "message_limit",
      receivedAt: Number.isFinite(now) ? now : Date.now(),
      official: true
    };
  }

  function mergeSnapshots(previous, incoming, now) {
    if (!incoming || incoming.official !== true) return previous || null;
    const currentTime = Number.isFinite(now) ? now : Date.now();
    const prior = previous && typeof previous === "object" ? previous : {};
    const merged = { ...prior };
    for (const key of ["fiveHour", "weekly"]) {
      const fresh = incoming[key];
      if (!fresh) {
        if (prior[key] && Number.isFinite(prior[key].resetAt) && prior[key].resetAt <= currentTime) merged[key] = null;
        continue;
      }
      const old = prior[key];
      if (old && Number.isFinite(old.resetAt) && old.resetAt > currentTime &&
          Number.isFinite(fresh.resetAt) && fresh.resetAt < old.resetAt) continue;
      merged[key] = !Number.isFinite(fresh.resetAt) && old &&
        Number.isFinite(old.resetAt) && old.resetAt > currentTime
        ? { ...fresh, resetAt: old.resetAt }
        : fresh;
    }
    merged.source = incoming.source || prior.source || "unknown";
    merged.receivedAt = incoming.receivedAt || currentTime;
    merged.official = true;
    return merged.fiveHour || merged.weekly ? merged : null;
  }

  function cleanExpired(snapshot, now) {
    if (!snapshot) return null;
    const t = Number.isFinite(now) ? now : Date.now();
    const next = { ...snapshot };
    let changed = false;
    for (const key of ["fiveHour", "weekly"]) {
      if (next[key] && Number.isFinite(next[key].resetAt) && next[key].resetAt <= t) {
        next[key] = null;
        changed = true;
      }
    }
    if (!changed) return snapshot;
    return next.fiveHour || next.weekly ? next : null;
  }

  function readVarint(bytes, state) {
    let value = 0;
    let multiplier = 1;
    for (let i = 0; i < 10; i++) {
      if (state.pos >= bytes.length) throw new Error("protobuf varint terpotong");
      const byte = bytes[state.pos++];
      value += (byte & 0x7f) * multiplier;
      if (!Number.isSafeInteger(value)) throw new Error("protobuf varint terlalu besar");
      if ((byte & 0x80) === 0) return value;
      multiplier *= 128;
    }
    throw new Error("protobuf varint terlalu panjang");
  }

  function parseProtoFields(input, maxBytes) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input || []);
    const cap = Number.isFinite(maxBytes) ? maxBytes : 4 * 1024 * 1024;
    if (bytes.length > cap) throw new Error("protobuf melewati batas ukuran");
    const fields = Object.create(null);
    const state = { pos: 0 };
    while (state.pos < bytes.length) {
      const key = readVarint(bytes, state);
      const number = Math.floor(key / 8);
      const wire = key & 7;
      if (!number) throw new Error("nomor field protobuf tidak valid");
      let value;
      if (wire === 0) {
        value = readVarint(bytes, state);
      } else if (wire === 1) {
        if (state.pos + 8 > bytes.length) throw new Error("protobuf fixed64 terpotong");
        value = new DataView(bytes.buffer, bytes.byteOffset + state.pos, 8).getFloat64(0, true);
        state.pos += 8;
      } else if (wire === 2) {
        const length = readVarint(bytes, state);
        if (length > cap || state.pos + length > bytes.length) throw new Error("protobuf bytes terpotong/terlalu besar");
        value = bytes.subarray(state.pos, state.pos + length);
        state.pos += length;
      } else if (wire === 5) {
        if (state.pos + 4 > bytes.length) throw new Error("protobuf fixed32 terpotong");
        value = new DataView(bytes.buffer, bytes.byteOffset + state.pos, 4).getFloat32(0, true);
        state.pos += 4;
      } else {
        throw new Error("protobuf wire type tidak didukung: " + wire);
      }
      (fields[number] ||= []).push(value);
    }
    return fields;
  }

  function utf8(bytes) {
    try { return new TextDecoder().decode(bytes); } catch { return ""; }
  }

  function parseTimelineLimit(limitBytes, now) {
    if (!(limitBytes instanceof Uint8Array)) return null;
    const entries = parseProtoFields(limitBytes)[13] || [];
    const windows = {};
    for (const entryBytes of entries) {
      if (!(entryBytes instanceof Uint8Array)) continue;
      const entry = parseProtoFields(entryBytes);
      const key = entry[1] && utf8(entry[1][0]);
      const valueBytes = entry[2] && entry[2][0];
      if (!key || !(valueBytes instanceof Uint8Array)) continue;
      const value = parseProtoFields(valueBytes);
      const timestampBytes = value[2] && value[2][0];
      let resetSeconds = null;
      if (timestampBytes instanceof Uint8Array) {
        const timestamp = parseProtoFields(timestampBytes);
        resetSeconds = timestamp[1] && timestamp[1][0];
      }
      const utilization = value[3] && value[3][0];
      if (typeof utilization !== "number") continue;
      windows[key] = {
        status: value[1] && value[1][0] === 3 ? "exceeded_limit" : "within_limit",
        resets_at: typeof resetSeconds === "number" ? resetSeconds : undefined,
        utilization
      };
    }
    return normalizeMessageLimit({ windows, via: "streamtimeline" }, now, "streamtimeline");
  }

  function parseTimelineEvent(payload, now) {
    const rootFields = parseProtoFields(payload);
    const eventBytes = rootFields[1] && rootFields[1][0];
    if (!(eventBytes instanceof Uint8Array)) return {};
    const event = parseProtoFields(eventBytes);
    const updateBytes = event[1] && event[1][0];
    if (updateBytes instanceof Uint8Array) {
      const update = parseProtoFields(updateBytes);
      const conversationBytes = update[2] && update[2][0];
      if (conversationBytes instanceof Uint8Array) {
        const conversation = parseProtoFields(conversationBytes);
        const idBytes = conversation[1] && conversation[1][0];
        const status = conversation[3] && conversation[3][0];
        return {
          conversationId: idBytes instanceof Uint8Array ? utf8(idBytes) : "",
          status: typeof status === "number" ? status : null
        };
      }
    }
    const quota = event[4] && event[4][0];
    const snapshot = parseTimelineLimit(quota, now);
    return snapshot ? { snapshot } : {};
  }

  function createTimelineFrameParser(onFrame, options) {
    const maxFrameBytes = Number.isFinite(options && options.maxFrameBytes)
      ? Math.min(options.maxFrameBytes, 4 * 1024 * 1024)
      : 4 * 1024 * 1024;
    let buffer = new Uint8Array(0);
    function push(chunk) {
      const incoming = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk || []);
      if (buffer.length + incoming.length > maxFrameBytes + 5) throw new Error("buffer StreamTimeline terlalu besar");
      const merged = new Uint8Array(buffer.length + incoming.length);
      merged.set(buffer);
      merged.set(incoming, buffer.length);
      buffer = merged;
      while (buffer.length >= 5) {
        const length = new DataView(buffer.buffer, buffer.byteOffset + 1, 4).getUint32(0, false);
        const flags = buffer[0];
        if (length > maxFrameBytes) throw new Error("ukuran frame StreamTimeline tidak wajar");
        if (buffer.length < 5 + length) break;
        const payload = buffer.slice(5, 5 + length);
        buffer = buffer.slice(5 + length);
        onFrame({ flags, payload });
      }
    }
    function finish() {
      const leftover = buffer.length;
      buffer = new Uint8Array(0);
      return { leftover };
    }
    return { push, finish };
  }

  function thresholdDefaults() {
    return [
      { id: "medium", label: "Medium", percent: 50, enabled: true },
      { id: "danger", label: "Danger", percent: 80, enabled: true },
      { id: "critical", label: "Critical", percent: 90, enabled: true }
    ];
  }

  function thresholdAlerts(snapshot, thresholds, fired, now) {
    const t = Number.isFinite(now) ? now : Date.now();
    const sent = new Set(Array.isArray(fired) ? fired : []);
    const alerts = [];
    for (const key of ["fiveHour", "weekly"]) {
      const window = snapshot && snapshot[key];
      if (!window || (Number.isFinite(window.resetAt) && window.resetAt <= t)) continue;
      for (const threshold of thresholds || []) {
        if (!threshold || threshold.enabled === false) continue;
        const boundary = Number(threshold.percent);
        if (!Number.isFinite(boundary) || boundary < 1 || boundary > 100) continue;
        const windowIdentity = Number.isFinite(window.resetAt) ? window.resetAt : "unknown-reset";
        const stamp = key + "|" + windowIdentity + "|" + threshold.id;
        if (window.percent < boundary) {
          sent.delete(stamp);
          continue;
        }
        if (sent.has(stamp)) continue;
        sent.add(stamp);
        alerts.push({ metric: key, threshold: threshold.id, label: threshold.label, percent: window.percent, boundary, stamp });
      }
    }
    return { alerts, fired: Array.from(sent).slice(-100) };
  }

  function estimateTokensFromChars(chars, ratio) {
    const count = Math.max(0, Number(chars) || 0);
    const divisor = Number.isFinite(Number(ratio)) && Number(ratio) > 0 ? Number(ratio) : 4;
    return Math.ceil(count / divisor);
  }

  function estimateWindow(events, spanMs, now, anchor) {
    const t = Number.isFinite(now) ? now : Date.now();
    const cutoff = t - spanMs;
    const anchorAt = anchor && Number.isFinite(anchor.at) ? anchor.at : cutoff;
    const eventChars = anchor && anchor.eventChars && typeof anchor.eventChars === "object"
      ? anchor.eventChars : Object.create(null);
    let chars = 0, user = 0, assistant = 0;
    for (const item of events || []) {
      if (!item || !Number.isFinite(item.at) || item.at > t) continue;
      const updatedAt = Number.isFinite(item.updatedAt) ? item.updatedAt : item.at;
      let delta = 0;
      if (item.at >= Math.max(cutoff, anchorAt)) {
        delta = Math.max(0, Number(item.chars) || 0);
      } else if (updatedAt >= Math.max(cutoff, anchorAt)) {
        // A message was already visible at the official baseline, but its streamed
        // answer kept growing afterwards. Count only characters added after baseline.
        delta = Math.max(0, (Number(item.chars) || 0) - (Number(eventChars[item.key]) || 0));
      }
      if (!delta) continue;
      chars += delta;
      if (item.role === "user") user++;
      else if (item.role === "assistant") assistant++;
    }
    return {
      chars,
      estimatedTokens: estimateTokensFromChars(chars),
      userMessages: user,
      assistantMessages: assistant,
      messages: user + assistant,
      official: false,
      source: "visible-dom-estimate-since-official-baseline"
    };
  }

  function updateEstimateEvent(events, event, maxItems) {
    const list = Array.isArray(events) ? events.slice() : [];
    if (!event || typeof event.key !== "string" || !event.key || !["user", "assistant"].includes(event.role)) {
      return list;
    }
    const chars = Math.max(0, Math.floor(Number(event.chars) || 0));
    const at = Number.isFinite(event.at) ? event.at : Date.now();
    const index = list.findIndex(item => item.key === event.key);
    if (index >= 0) {
      // Keep the first-seen timestamp while the streamed message grows.
      // Updating the timestamp on every poll would incorrectly move it out of the
      // five-hour/seven-day window and make the estimate unstable.
      list[index] = { key: event.key, role: event.role, chars, at: list[index].at, updatedAt: at };
    } else {
      list.push({ key: event.key, role: event.role, chars, at, updatedAt: at });
    }
    const cap = Number.isFinite(maxItems) ? Math.max(50, Math.floor(maxItems)) : 1200;
    return list.slice(-cap);
  }

  return Object.freeze({
    SCHEMA_VERIFIED_DATE, DAY_MS, FIVE_HOURS_MS, safeOrgId, toResetMs,
    normalizeWindow, normalizeUsageRest, normalizeMessageLimit, mergeSnapshots,
    cleanExpired, parseProtoFields, parseTimelineLimit, parseTimelineEvent,
    createTimelineFrameParser, thresholdDefaults, thresholdAlerts,
    estimateTokensFromChars, estimateWindow, updateEstimateEvent
  });
});
