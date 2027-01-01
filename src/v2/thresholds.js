/* Thresholds only consume official quota snapshots.
 * Auto-stop is scoped to pending monitor-owned automation, never to Claude's
 * active generation unless a separately verified stop action is implemented.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) {
    root.ClaudeMiniV2 = root.ClaudeMiniV2 || {};
    root.ClaudeMiniV2.thresholds = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DEFAULTS = Object.freeze([
    { id: "medium", percent: 50, label: "Medium" },
    { id: "danger", percent: 80, label: "Danger" },
    { id: "critical", percent: 90, label: "Critical" }
  ]);

  function normalizeThresholds(input) {
    if (!Array.isArray(input)) return DEFAULTS.map(x => ({ ...x }));
    const seen = new Set();
    const seenPercent = new Set();
    const result = [];
    for (const item of input) {
      const percent = Number(item?.percent);
      if (!Number.isFinite(percent) || percent < 1 || percent > 100) continue;
      const id = typeof item.id === "string" && item.id.trim() ? item.id.trim() : "threshold-" + percent;
      if (seen.has(id) || seenPercent.has(Math.round(percent))) continue;
      seen.add(id);
      seenPercent.add(Math.round(percent));
      result.push({ id, percent: Math.round(percent), label: String(item.label || id) });
    }
    return result.sort((a, b) => a.percent - b.percent);
  }

  function createThresholdEngine(options) {
    const opts = options && typeof options === "object" ? options : {};
    const thresholds = normalizeThresholds(opts.thresholds);
    const fired = new Set();

    function evaluate(snapshot) {
      if (!snapshot || snapshot.isOfficial !== true) return [];
      const alerts = [];
      for (const [metric, value] of [["5h", snapshot.session], ["7d", snapshot.weekly]]) {
        if (!value || !Number.isFinite(Number(value.percent))) continue;
        const percent = Math.max(0, Math.min(100, Number(value.percent)));
        const resetAt = Number.isFinite(Number(value.resetAt)) ? Number(value.resetAt) : 0;
        const windowKey = metric + ":" + resetAt;
        for (const threshold of thresholds) {
          const key = windowKey + ":" + threshold.id;
          if (percent >= threshold.percent && !fired.has(key)) {
            fired.add(key);
            alerts.push({
              metric,
              thresholdId: threshold.id,
              label: threshold.label,
              thresholdPercent: threshold.percent,
              actualPercent: percent,
              resetAt: resetAt || null,
              source: snapshot.source,
              isOfficial: true
            });
          }
        }
      }
      return alerts;
    }

    function reset() { fired.clear(); }
    function exportState() { return Array.from(fired); }
    function importState(keys) {
      fired.clear();
      if (Array.isArray(keys)) keys.filter(x => typeof x === "string").forEach(x => fired.add(x));
    }
    return Object.freeze({ evaluate, reset, exportState, importState, thresholds });
  }

  function createAutoStopController(options) {
    const opts = options && typeof options === "object" ? options : {};
    let enabled = opts.enabled === true;
    let stopped = false;
    let reason = null;

    function configure(value) {
      enabled = value === true;
      if (!enabled) { stopped = false; reason = null; }
    }

    function evaluate(snapshot, thresholdPercent) {
      if (!enabled || stopped || !snapshot || snapshot.isOfficial !== true) {
        return { stopped: false, reason: "inactive-or-not-official" };
      }
      const percent = [snapshot.session?.percent, snapshot.weekly?.percent]
        .filter(Number.isFinite)
        .reduce((max, value) => Math.max(max, value), 0);
      const threshold = Number(thresholdPercent);
      if (!Number.isFinite(threshold) || threshold < 1 || threshold > 100 || percent < threshold) {
        return { stopped: false, reason: "threshold-not-reached" };
      }

      // The host app must provide an explicit queue owned by this monitor.
      // This callback must never be presented as aborting an in-flight Claude reply.
      if (typeof opts.stopOwnedQueue !== "function") {
        return { stopped: false, reason: "no-monitor-owned-queue-controller" };
      }
      try {
        const result = opts.stopOwnedQueue({ percent, threshold, source: snapshot.source });
        if (result !== true) return { stopped: false, reason: "queue-stop-not-confirmed" };
        stopped = true;
        reason = "monitor-owned-queue-stopped";
        return { stopped: true, reason, percent, threshold };
      } catch {
        return { stopped: false, reason: "queue-stop-error" };
      }
    }

    function resume() { stopped = false; reason = null; }
    return Object.freeze({
      configure,
      evaluate,
      resume,
      getState: () => ({ enabled, stopped, reason })
    });
  }

  return Object.freeze({ DEFAULTS, normalizeThresholds, createThresholdEngine, createAutoStopController });
});
