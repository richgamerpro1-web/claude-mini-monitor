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


  function normalizeModelName(value) {
    const name = String(value || "").trim();
    if (!name || name.length > 60) return null;
    return name;
  }

  function normalizeExtraUsage(extra) {
    if (!extra || typeof extra !== "object") return null;
    const usedCents = finiteNumber(extra.used_credits);
    const limitCents = finiteNumber(extra.monthly_limit);
    if (usedCents === null || limitCents === null || usedCents < 0 || limitCents <= 0) return null;
    const usedCredits = usedCents / 100;
    const monthlyLimit = limitCents / 100;
    return {
      isEnabled: Boolean(extra.is_enabled),
      usedCredits,
      monthlyLimit,
      currency: typeof extra.currency === "string" ? extra.currency : "USD",
      percent: Math.min(100, Math.max(0, (usedCredits / monthlyLimit) * 100))
    };
  }

  function normalizeModelLimits(payload) {
    const models = {};
    const put = (name, bucket) => {
      const label = normalizeModelName(name);
      const value = normalizeRestWindow(bucket);
      if (label && value) models[label] = value;
    };
    const limits = Array.isArray(payload?.limits) ? payload.limits : [];
    for (const item of limits) {
      if (item?.kind !== "weekly_scoped") continue;
      put(item.scope?.model?.display_name, {
        utilization: item.percent,
        resets_at: item.resets_at,
        status: item.status
      });
    }
    put("Opus", payload?.seven_day_opus);
    put("Sonnet", payload?.seven_day_sonnet);
    put("Claude Design", payload?.seven_day_omelette);
    put("Fable", payload?.seven_day_fable);
    return models;
  }

  function normalizeRest(payload, receivedAt) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;

    const session = normalizeRestWindow(
      payload.five_hour ?? findLimit(payload.limits, "session")
    );
    const weekly = normalizeRestWindow(
      payload.seven_day ?? findLimit(payload.limits, "weekly_all")
    );

    const models = normalizeModelLimits(payload);
    const extra = normalizeExtraUsage(payload.extra_usage);
    if (!session && !weekly && !Object.keys(models).length && !extra) return null;
    return {
      source: "usage-api",
      receivedAt: Number.isFinite(receivedAt) ? receivedAt : Date.now(),
      isOfficial: true,
      session,
      weekly,
      models,
      extra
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
    normalizeModelLimits,
    normalizeExtraUsage,
    normalizeStreamWindow,
    normalizeMessageLimit
  });
});
