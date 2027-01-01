/* Claude Mini Monitor V2 page-world bridge.
 * Bookmarklet mode is late injection: this captures only requests/streams that
 * are still unread or begin after installation. document_start is needed for
 * guaranteed first-request capture.
 */
(() => {
  "use strict";
  if (window.__cmuV2Bridge) return;
  const api = window.ClaudeMiniV2;
  if (!api?.usage || !api?.stream) return;
  window.__cmuV2Bridge = { installedAt: Date.now(), mode: "bookmarklet-late" };

  const SOURCE = "claude-mini-monitor-v2";
  const ORIGIN = location.origin;
  const COMPLETION = /^\/api\/organizations\/([^/]+)\/chat_conversations\/[^/]+\/(?:retry_)?completion$/;
  const TIMELINE = /^\/claudeai-rpc\/[\w.]*ConversationService\/StreamTimeline$/;
  const ACTION = /^\/claudeai-rpc\/[\w.]*ConversationService\/PerformAction$/;
  const previousFetch = window.fetch;
  const conversationStates = new Map();
  let requestCount = 0;

  function emit(type, payload) {
    window.postMessage({ source: SOURCE, type, payload: payload || {} }, ORIGIN);
  }

  function classify(input) {
    try {
      const raw = typeof input === "string" ? input :
        input instanceof Request ? input.url : input?.url || String(input);
      const url = new URL(raw, location.href);
      if (url.origin !== ORIGIN) return null;
      const completion = COMPLETION.exec(url.pathname);
      if (completion) return { type: "completion", orgId: completion[1] };
      if (TIMELINE.test(url.pathname)) return { type: "timeline" };
      if (ACTION.test(url.pathname)) return { type: "action" };
      return null;
    } catch { return null; }
  }

  function reportOfficial(snapshot) {
    if (!snapshot || snapshot.isOfficial !== true) return;
    emit("official-usage", snapshot);
  }

  function receiveLimit(raw, source) {
    const snapshot = api.usage.normalizeMessageLimit(raw, { source });
    if (snapshot) reportOfficial(snapshot);
  }

  function receiveTimelinePayload(payload) {
    const decoded = api.stream.decodeTimelinePayload(payload);
    if (!decoded) return;
    if (decoded.kind === "message-limit") {
      receiveLimit({ windows: decoded.windows }, "streamtimeline");
      return;
    }
    if (decoded.kind === "conversation-status" && decoded.conversationId) {
      const previous = conversationStates.get(decoded.conversationId) || "unknown";
      conversationStates.set(decoded.conversationId, decoded.phase);
      if (decoded.phase === "busy" && previous !== "busy") {
        emit("reply-start", { conversationId: decoded.conversationId, at: Date.now(), source: "streamtimeline-status" });
      } else if (decoded.phase === "ended" && previous === "busy") {
        emit("reply-end", { conversationId: decoded.conversationId, at: Date.now(), source: "streamtimeline-status" });
      }
    }
  }

  async function gunzip(bytes) {
    if (typeof DecompressionStream !== "function" || typeof Blob === "undefined") {
      emit("diagnostic", { code: "gzip-unsupported", message: "Browser tidak mendukung decompression stream." });
      return null;
    }
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    } catch {
      emit("diagnostic", { code: "gzip-decode-failed" });
      return null;
    }
  }

  function decodeBase64(value) {
    try {
      const normalized = String(value).replace(/-/g, "+").replace(/_/g, "/");
      const binary = atob(normalized);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return bytes;
    } catch { return null; }
  }

  async function processConnectFrame(frame) {
    if (frame.kind === "transport-end") {
      emit("transport-end", { at: Date.now(), source: "connect-trailer" });
      return;
    }
    let payload = frame.payload;
    if (frame.compressed) {
      payload = await gunzip(payload);
      if (!payload) return;
    }
    receiveTimelinePayload(payload);
  }

  function createTimelineFrameHandler() {
    return api.stream.createConnectFrameParser(frame => {
      processConnectFrame(frame).catch(() => emit("diagnostic", { code: "frame-processing-failed" }));
    }, { maxFrameBytes: 4 * 1024 * 1024 });
  }

  async function scanConnect(body) {
    if (!body) { emit("diagnostic", { code: "timeline-body-missing" }); return; }
    const reader = body.getReader();
    const parser = createTimelineFrameHandler();
    let bytes = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        emit("stream-activity", { route: "timeline", bytes: value.byteLength, at: Date.now() });
        if (bytes > 32 * 1024 * 1024) {
          await reader.cancel().catch(() => {});
          emit("diagnostic", { code: "timeline-size-cap" });
          return;
        }
        parser.push(value);
      }
      const tail = parser.finish();
      if (tail.leftover) emit("diagnostic", { code: "timeline-incomplete-frame", leftover: tail.leftover });
      emit("transport-end", { route: "timeline", at: Date.now() });
    } catch {
      emit("diagnostic", { code: "timeline-reader-error" });
    }
  }

  async function scanTimelineEvents(body) {
    if (!body) { emit("diagnostic", { code: "timeline-body-missing" }); return; }
    const reader = body.getReader();
    const decoder = new TextDecoder();
    const parser = createTimelineFrameHandler();
    let carry = "";
    let bytes = 0;
    const processLine = line => {
      if (!line.startsWith("data:")) return;
      let value = line.slice(5).trim();
      if (!value || value === "[DONE]") return;
      const payload = decodeBase64(value);
      if (payload) parser.push(payload);
    };
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        emit("stream-activity", { route: "timeline-sse", bytes: value.byteLength, at: Date.now() });
        if (bytes > 32 * 1024 * 1024) {
          await reader.cancel().catch(() => {});
          emit("diagnostic", { code: "timeline-sse-size-cap" });
          return;
        }
        carry += decoder.decode(value, { stream: true });
        const lines = carry.split(/\r\n|\n|\r/);
        carry = lines.pop() || "";
        for (const line of lines) processLine(line);
      }
      carry += decoder.decode();
      if (carry) processLine(carry);
      const tail = parser.finish();
      if (tail.leftover) emit("diagnostic", { code: "timeline-incomplete-frame", leftover: tail.leftover });
      emit("transport-end", { route: "timeline-sse", at: Date.now() });
    } catch {
      emit("diagnostic", { code: "timeline-sse-reader-error" });
    }
  }

  async function scanCompletionSse(body) {
    if (!body) return;
    const reader = body.getReader();
    const parser = api.stream.createSseParser(raw => receiveLimit(raw, "message_limit-sse"));
    let bytes = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        emit("stream-activity", { route: "completion", bytes: value.byteLength, at: Date.now() });
        if (bytes > 32 * 1024 * 1024) {
          await reader.cancel().catch(() => {});
          emit("diagnostic", { code: "completion-size-cap" });
          return;
        }
        parser.push(value);
      }
      parser.finish();
      emit("transport-end", { route: "completion", at: Date.now() });
      emit("reply-end", { at: Date.now(), source: "completion-stream-end" });
    } catch {
      emit("diagnostic", { code: "completion-reader-error" });
    }
  }

  async function scanErrorJson(response, source) {
    try {
      const data = await response.json();
      let raw = data;
      if (typeof data?.error?.message === "string") {
        try { raw = JSON.parse(data.error.message); } catch {}
      }
      receiveLimit(raw, source);
    } catch {}
  }

  function inspectResponse(response, kind) {
    if (!response || !kind) return;
    const contentType = response.headers.get("content-type") || "";
    let clone;
    try { clone = response.clone(); } catch {
      emit("diagnostic", { code: "response-clone-failed", route: kind.type });
      return;
    }
    emit("request-seen", { route: kind.type, status: response.status, contentType, at: Date.now() });

    if (kind.type === "completion") {
      if (contentType.includes("text/event-stream")) {
        scanCompletionSse(clone.body);
      } else if (contentType.includes("application/json")) {
        scanErrorJson(clone, "limit-refusal");
      } else {
        emit("diagnostic", { code: "completion-format-unknown", contentType });
      }
      return;
    }

    if (kind.type === "timeline") {
      if (contentType.includes("application/connect+proto")) {
        scanConnect(clone.body);
      } else if (contentType.includes("text/event-stream")) {
        scanTimelineEvents(clone.body);
      } else {
        emit("diagnostic", { code: "timeline-format-unknown", contentType });
      }
    }
  }

  window.fetch = function (input, init) {
    const kind = classify(input);
    const method = String(init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
    if (kind?.type === "action" && method === "POST") {
      emit("request-start", { route: "action", at: Date.now(), id: ++requestCount });
    }
    const pending = previousFetch.apply(this, arguments);
    if (!kind || kind.type === "action") return pending;
    return pending.then(response => {
      inspectResponse(response, kind);
      return response;
    });
  };

  emit("bridge-ready", {
    mode: "bookmarklet-late",
    installedAt: window.__cmuV2Bridge.installedAt,
    fetchHook: window.fetch !== previousFetch
  });

  // The REST endpoint can be a source on paid plans. Free accounts commonly
  // return null windows; that is reported as empty, never converted to 0%.
  (async () => {
    try {
      const orgResponse = await previousFetch.call(window, "/api/organizations", {
        credentials: "include", cache: "no-store"
      });
      if (!orgResponse.ok) throw new Error("organizations-http-" + orgResponse.status);
      const orgPayload = await orgResponse.json();
      const orgs = Array.isArray(orgPayload) ? orgPayload :
        Array.isArray(orgPayload?.organizations) ? orgPayload.organizations : [];
      const org = orgs.find(item => item && Array.isArray(item.capabilities) && item.capabilities.includes("chat")) || orgs[0];
      const orgId = org?.uuid || org?.organization_uuid || org?.id;
      if (!orgId) throw new Error("organization-not-found");
      const response = await previousFetch.call(window,
        "/api/organizations/" + encodeURIComponent(String(orgId)) + "/usage",
        { credentials: "include", cache: "no-store" });
      if (!response.ok) throw new Error("usage-http-" + response.status);
      const payload = await response.json();
      const snapshot = api.usage.normalizeRest(payload);
      if (snapshot) reportOfficial(snapshot);
      else emit("usage-empty", { source: "usage-api" });
    } catch (error) {
      emit("diagnostic", { code: "usage-api-unavailable", detail: String(error?.message || error) });
    }
  })();
})();
