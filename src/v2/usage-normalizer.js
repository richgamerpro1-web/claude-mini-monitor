/* Pure official-usage payload normalizers for Claude Mini Monitor V2.
 * This module never infers missing values and never converts estimates into quota.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) {
    root.ClaudeMiniV2 = root.ClaudeMiniV2 || {};
    root.ClaudeMiniV2.usage = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function finiteNumber(value) {
    if (value === null || value === undefined || value === "") return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  function normalizeReset(value) {
    if (value === null || value === undefined || value === "") return null;
    if (typeof value === "string" && !/^\d+(?:\.\d+)?$/.test(value.trim())) {
      const parsed = Date.parse(value);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    }
    const n = finiteNumber(value);
    if (n === null || n <= 0) return null;
    return n > 1e12 ? Math.trunc(n) : Math.trunc(n * 1000);
  }

  function normalizeRestWindow(bucket) {
    if (!bucket || typeof bucket !== "object" || Array.isArray(bucket)) return null;
    const raw = bucket.utilization ?? bucket.percent ?? bucket.percentage;
    const value = finiteNumber(raw);
    const status = typeof bucket.status === "string" ? bucket.status : "unknown";

    if (value === null && status !== "exceeded_limit") return null;
    if (value !== null && value < 0) return null;

    const percent = status === "exceeded_limit" ? 100 : Math.min(100, value);
    return {
      percent,
      resetAt: normalizeReset(bucket.resets_at ?? bucket.reset_at ?? bucket.resetAt),
      status,
      rawValue: value
    };
  }

  function findLimit(limits, kind) {
    if (!Array.isArray(limits)) return null;
    return limits.find(item => item && item.kind === kind) || null;
  }

  function normalizeRest(payload, receivedAt) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;

    const session = normalizeRestWindow(
      payload.five_hour ?? findLimit(payload.limits, "session")
    );
    const weekly = normalizeRestWindow(
      payload.seven_day ?? findLimit(payload.limits, "weekly_all")
    );

    if (!session && !weekly) return null;
    return {
      source: "usage-api",
      receivedAt: Number.isFinite(receivedAt) ? receivedAt : Date.now(),
      isOfficial: true,
      session,
      weekly
    };
  }

  function findMessageLimit(node, depth) {
    if (!node || typeof node !== "object" || depth > 5) return null;
    if (node.message_limit && typeof node.message_limit === "object") return node.message_limit;
    if (node.windows && typeof node.windows === "object") return node;
    for (const key of Object.keys(node)) {
      const found = findMessageLimit(node[key], depth + 1);
      if (found) return found;
    }
    return null;
  }

  function normalizeStreamWindow(bucket) {
    if (!bucket || typeof bucket !== "object" || Array.isArray(bucket)) return null;
    const utilization = finiteNumber(bucket.utilization);
    const status = typeof bucket.status === "string" ? bucket.status : "unknown";
    if (utilization === null && status !== "exceeded_limit") return null;
    if (utilization !== null && utilization < 0) return null;

    let percent;
    if (status === "exceeded_limit" || utilization >= 1) {
      percent = 100;
    } else {
      percent = Math.max(0, Math.min(99, Math.round(utilization * 100)));
    }

    return {
      percent,
      resetAt: normalizeReset(bucket.resets_at ?? bucket.reset_at),
      status,
      rawValue: utilization
    };
  }

  function normalizeMessageLimit(payload, options) {
    const opts = options && typeof options === "object" ? options : {};
    const limit = findMessageLimit(payload, 0);
    const windows = limit && limit.windows;
    if (!windows || typeof windows !== "object") return null;

    const session = normalizeStreamWindow(windows["5h"]);
    const weekly = normalizeStreamWindow(windows["7d"]);
    if (!session && !weekly) return null;

    return {
      source: opts.source || "message_limit-sse",
      receivedAt: Number.isFinite(opts.receivedAt) ? opts.receivedAt : Date.now(),
      isOfficial: true,
      session,
      weekly
    };
  }

  return Object.freeze({
    normalizeReset,
    normalizeRestWindow,
    normalizeRest,
    normalizeStreamWindow,
    normalizeMessageLimit
  });
});
