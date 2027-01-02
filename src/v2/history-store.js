/* V2 local aggregate history. Never stores prompt or response text. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) {
    root.ClaudeMiniV2 = root.ClaudeMiniV2 || {};
    root.ClaudeMiniV2.history = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const DAY = 86400000;

  function createHistoryStore(storage, options) {
    const opts = options && typeof options === "object" ? options : {};
    const key = typeof opts.key === "string" ? opts.key : "cmu_v2_history";
    const retentionMs = Number.isFinite(opts.retentionMs) ? opts.retentionMs : 7 * DAY;
    const maxItems = Number.isFinite(opts.maxItems) ? opts.maxItems : 5000;
    const read = () => {
      try {
        const raw = storage?.getItem?.(key);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch { return []; }
    };
    let items = read();

    function persist() {
      try {
        storage?.setItem?.(key, JSON.stringify(items));
        return true;
      } catch { return false; }
    }

    function prune(now) {
      const cutoff = now - retentionMs;
      items = items.filter(item => item && Number.isFinite(item.at) && item.at >= cutoff);
      if (items.length > maxItems) items = items.slice(-maxItems);
    }

    function recordOfficial(snapshot) {
      if (!snapshot || snapshot.isOfficial !== true || typeof snapshot.source !== "string") return false;
      const at = Number.isFinite(snapshot.receivedAt) ? snapshot.receivedAt : Date.now();
      const cleanWindow = value => {
        if (!value || !Number.isFinite(Number(value.percent))) return null;
        return {
          percent: Math.max(0, Math.min(100, Number(value.percent))),
          resetAt: Number.isFinite(Number(value.resetAt)) ? Number(value.resetAt) : null
        };
      };
      const session = cleanWindow(snapshot.session);
      const weekly = cleanWindow(snapshot.weekly);
      const models = {};
      if (snapshot.models && typeof snapshot.models === "object") {
        for (const [name, value] of Object.entries(snapshot.models)) {
          const clean = cleanWindow(value);
          if (typeof name === "string" && name.length <= 60 && clean) models[name] = clean;
        }
      }
      let extra = null;
      if (snapshot.extra && Number.isFinite(Number(snapshot.extra.usedCredits)) &&
          Number.isFinite(Number(snapshot.extra.monthlyLimit)) && Number(snapshot.extra.monthlyLimit) > 0) {
        extra = {
          usedCredits: Math.max(0, Number(snapshot.extra.usedCredits)),
          monthlyLimit: Number(snapshot.extra.monthlyLimit),
          currency: typeof snapshot.extra.currency === "string" ? snapshot.extra.currency : "USD",
          percent: Math.max(0, Math.min(100, Number(snapshot.extra.percent) || 0)),
          isEnabled: snapshot.extra.isEnabled === true
        };
      }
      if (!session && !weekly && !Object.keys(models).length && !extra) return false;
      const item = { type: "official", source: snapshot.source, at, session, weekly, models, extra };
      const signature = JSON.stringify(item);
      if (items.some(old => JSON.stringify(old) === signature)) return false;
      items.push(item);
      prune(at);
      return persist();
    }

    function recordEstimate(totals, at) {
      if (!totals || totals.isOfficial !== false || totals.source !== "visible-dom-estimate") return false;
      const chars = Number(totals.chars);
      const tokens = Number(totals.estimatedTokens);
      if (!Number.isFinite(chars) || chars < 0 || !Number.isFinite(tokens) || tokens < 0) return false;
      const timestamp = Number.isFinite(at) ? at : Date.now();
      const item = {
        type: "estimate",
        source: "visible-dom-estimate",
        at: timestamp,
        chars: Math.floor(chars),
        estimatedTokens: Math.floor(tokens),
        messages: Math.max(0, Math.floor(Number(totals.messages) || 0))
      };
      items.push(item);
      prune(timestamp);
      return persist();
    }

    function getRange(startAt, endAt) {
      const start = Number.isFinite(startAt) ? startAt : 0;
      const end = Number.isFinite(endAt) ? endAt : Date.now();
      return items.filter(item => item.at >= start && item.at <= end).map(item => ({ ...item }));
    }

    function clear() {
      items = [];
      try { storage?.removeItem?.(key); return true; }
      catch { return false; }
    }

    function snapshot() { return items.map(item => ({ ...item })); }

    prune(Date.now());
    return Object.freeze({ recordOfficial, recordEstimate, getRange, clear, snapshot, persist });
  }

  return Object.freeze({ createHistoryStore, DAY });
});
