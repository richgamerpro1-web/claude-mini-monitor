/* V2 visible-text estimator core.
 * Counts visible text approximately; it is not Claude's official token usage.
 * Draft text is transient and is never committed to history until sent.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) {
    root.ClaudeMiniV2 = root.ClaudeMiniV2 || {};
    root.ClaudeMiniV2.estimator = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DEFAULT_CHARS_PER_TOKEN = 4;

  function cleanText(value) {
    return String(value ?? "").replace(/\s+/g, " ").trim();
  }

  function estimateTokens(chars, charsPerToken) {
    const n = Math.max(0, Number(chars) || 0);
    const ratio = Number(charsPerToken);
    const divisor = Number.isFinite(ratio) && ratio > 0 ? ratio : DEFAULT_CHARS_PER_TOKEN;
    return n ? Math.ceil(n / divisor) : 0;
  }

  function createEstimator(options) {
    const opts = options && typeof options === "object" ? options : {};
    const charsPerToken = Number.isFinite(Number(opts.charsPerToken)) && Number(opts.charsPerToken) > 0
      ? Number(opts.charsPerToken)
      : DEFAULT_CHARS_PER_TOKEN;
    const messages = new Map();
    let draft = "";

    function observeMessage(key, role, text, at) {
      if (typeof key !== "string" || !key.trim()) throw new TypeError("message key is required");
      if (role !== "user" && role !== "assistant") throw new TypeError("role must be user or assistant");
      const body = cleanText(text);
      const timestamp = Number.isFinite(at) ? at : Date.now();
      const existing = messages.get(key);
      const previousChars = existing ? existing.chars : 0;

      if (!existing) {
        if (!body) return { changed: false, addedChars: 0, totalChars: 0 };
        messages.set(key, { key, role, chars: body.length, firstSeenAt: timestamp, lastSeenAt: timestamp });
        return { changed: true, addedChars: body.length, totalChars: body.length };
      }

      if (existing.role !== role) throw new TypeError("message role cannot change for an existing key");
      if (existing.chars === body.length) {
        existing.lastSeenAt = timestamp;
        return { changed: false, addedChars: 0, totalChars: existing.chars };
      }

      // Store the current message length, rather than adding the whole message
      // again on every DOM mutation. A shrinking edit corrects the estimate.
      existing.chars = body.length;
      existing.lastSeenAt = timestamp;
      return {
        changed: true,
        addedChars: body.length - previousChars,
        totalChars: body.length
      };
    }

    function setDraft(text) {
      draft = cleanText(text);
      return getDraft();
    }

    function getDraft() {
      return {
        chars: draft.length,
        estimatedTokens: estimateTokens(draft.length, charsPerToken),
        isEstimate: true
      };
    }

    function getTotals(windowMs, now) {
      const current = Number.isFinite(now) ? now : Date.now();
      const span = Number(windowMs);
      if (!Number.isFinite(span) || span < 0) throw new RangeError("windowMs must be a non-negative number");
      const cutoff = current - span;
      let chars = 0;
      let userMessages = 0;
      let assistantMessages = 0;
      for (const message of messages.values()) {
        if (message.firstSeenAt < cutoff) continue;
        chars += message.chars;
        if (message.role === "user") userMessages++;
        else assistantMessages++;
      }
      return {
        chars,
        estimatedTokens: estimateTokens(chars, charsPerToken),
        userMessages,
        assistantMessages,
        messages: userMessages + assistantMessages,
        source: "visible-dom-estimate",
        isOfficial: false
      };
    }

    function exportState() {
      return Array.from(messages.values()).map(item => ({ ...item }));
    }

    function importState(items) {
      if (!Array.isArray(items)) throw new TypeError("estimator state must be an array");
      messages.clear();
      for (const item of items) {
        if (!item || typeof item.key !== "string" ||
            (item.role !== "user" && item.role !== "assistant") ||
            !Number.isFinite(Number(item.chars)) || Number(item.chars) < 0 ||
            !Number.isFinite(Number(item.firstSeenAt))) continue;
        messages.set(item.key, {
          key: item.key,
          role: item.role,
          chars: Math.floor(Number(item.chars)),
          firstSeenAt: Number(item.firstSeenAt),
          lastSeenAt: Number.isFinite(Number(item.lastSeenAt)) ? Number(item.lastSeenAt) : Number(item.firstSeenAt)
        });
      }
    }

    function clear() {
      messages.clear();
      draft = "";
    }

    return Object.freeze({ observeMessage, setDraft, getDraft, getTotals, exportState, importState, clear });
  }

  return Object.freeze({ cleanText, estimateTokens, createEstimator });
});
