/* ─── Claude Usage Monitor: page-world limit reader ──────────────────────────
 * Runs in claude.ai's own JavaScript world, and only after the user turns on
 * the on-page bar. When a reply finishes, claude.ai streams the 5-hour and
 * 7-day limit windows with it; on the Free plan that is the ONLY place the
 * limits exist (/usage answers with every field null there). Two transports
 * carry them:
 *   - classic chat: a `message_limit` server-sent event on .../completion;
 *   - unified interface (2026-10): Connect frames on
 *     /claudeai-rpc/...ConversationService/StreamTimeline, first as a binary
 *     body and since 2026-12 base64-encoded, one per server-sent event.
 *
 * Privacy boundary: this file extracts only the limit fields (utilization and
 * reset time of the 5-hour and 7-day windows) and never turns any other byte
 * into text. Event-stream lines are matched on their raw bytes and only the
 * limit event's line is decoded; StreamTimeline frames are matched on the
 * bytes of the "5h"/"7d" labels and walked as numbers and lengths. Gzip
 * frames are expanded under a strict size cap, then checked for quota fields
 * as protobuf bytes; chat text is never decoded or stored. A
 * PerformAction request (a send, but also opening a chat) is noticed by its
 * URL alone; no request body is ever read. It stores nothing and sends nothing else: the figures go to the
 * extension's own bar script on this page (window.postMessage, same origin).
 * Reading stops at 8 MB per response. The one body parsed whole is the small
 * JSON error a send refused at the limit gets instead of a stream (no
 * conversation content).
 *
 * A reply that ends without the limits is reported too, as the bare fact
 * ("stream-miss"): claude.ai changes its format without notice, and on the Free
 * plan the bar would otherwise keep promising figures that can't arrive.
 *
 * Event shapes (not documented APIs):
 *   message_limit.windows = { "5h": {status, resets_at, utilization}, "7d": {...}, ... }
 *     (observed 2026-08) utilization is a 0-1 fraction, resets_at is unix
 *     seconds, and a window that has run out reports status "exceeded_limit"
 *     while utilization can stay < 1.
 *   StreamTimeline (observed 2026-10-14, an alpha API): one protobuf message
 *     per window, holding the label "5h"/"7d", the reset as unix seconds and
 *     the utilization as a double. Field numbers are not relied on, only the
 *     labels and the wire types: an alpha API can renumber at any time.
 *
 * One block comment on purpose: addons-linter reads a file that opens with a
 * long run of // lines as minified code, which holds back AMO auto-approval.
 */

(() => {
  if (window.__claudeUsageMonitorStream) return;
  window.__claudeUsageMonitorStream = true;

  const COMPLETION_PATH = /^\/api\/organizations\/([^/]+)\/chat_conversations\/[^/]+\/(?:retry_)?completion$/;
  // Match the RPC suffix rather than assuming one fixed prefix. Claude has
  // changed the leading path between web builds.
  const TIMELINE_PATH = /ConversationService\/StreamTimeline$/;
  // Sending a message in the unified interface. Only the URL is looked at.
  const ACTION_PATH = /ConversationService\/PerformAction$/;
  // The event arrives near the end of the stream, after the reply. A long reply
  // is still far below this; past it we stop reading rather than buffer forever.
  const MAX_BYTES = 8 * 1024 * 1024;

  // The bookmarklet runs after the page has loaded, unlike a browser
  // extension's document_start script. Keep the normal fetch hook, but also
  // tap Response.body below: that fallback can still see streams when Claude
  // cached its original fetch function before this bookmarklet was activated.
  const scanOnlyResponses = new WeakSet();
  const handledResponses = new WeakSet();
  const tappedResponses = new WeakMap();

  function notify(type, extra = {}) {
    window.postMessage({ source: 'claude-usage-monitor', type, ...extra }, location.origin);
  }

  // Evidence mode stores transport timing only, never prompts or reply content.
  let evidenceSerial = 0;
  let activeEvidence = null;

  function beginEvidence(route, via) {
    const at = Date.now();
    if (activeEvidence && !activeEvidence.endAt) {
      notify('evidence-end', {id:activeEvidence.id,route:activeEvidence.route,at,outcome:'superseded-by-new-request'});
    }
    activeEvidence = {id:++evidenceSerial,route,via:via||'unknown',startAt:at,firstActivityAt:0,lastActivityAt:0,lastNotifyAt:0,activityCount:0,byteCount:0,frameCount:0,quotaAt:0,endAt:0};
    notify('evidence-start',{id:activeEvidence.id,route,via:activeEvidence.via,at});
  }

  function evidenceActivity(route,kind,bytes) {
    const current=activeEvidence;
    if(!current || current.route!==route) return;
    const at=Date.now();
    if(!current.firstActivityAt) current.firstActivityAt=at;
    current.lastActivityAt=at;
    current.activityCount++;
    current.byteCount+=Math.max(0,Number(bytes)||0);
    if(kind==='reply-frame') current.frameCount++;
    if(!current.lastNotifyAt || at-current.lastNotifyAt>=700 || current.activityCount===1) {
      current.lastNotifyAt=at;
      notify('evidence-activity',{id:current.id,route,kind,at,firstActivityAt:current.firstActivityAt,lastActivityAt:current.lastActivityAt,activityCount:current.activityCount,byteCount:current.byteCount,frameCount:current.frameCount,via:current.via});
    }
  }

  function evidenceQuota(route,source) {
    const current=activeEvidence;
    const at=Date.now();
    if(current) current.quotaAt=at;
    notify('evidence-quota',{id:current?current.id:null,route,source,at,startAt:current?current.startAt:0,firstActivityAt:current?current.firstActivityAt:0,lastActivityAt:current?current.lastActivityAt:0,activityCount:current?current.activityCount:0,byteCount:current?current.byteCount:0,frameCount:current?current.frameCount:0,via:current?current.via:'unmatched'});
  }

  function endEvidence(route,outcome) {
    const current=activeEvidence;
    if(!current || current.route!==route) return;
    const at=Date.now();
    current.endAt=at;
    notify('evidence-end',{id:current.id,route:current.route,at,outcome,firstActivityAt:current.firstActivityAt,lastActivityAt:current.lastActivityAt,quotaAt:current.quotaAt,activityCount:current.activityCount,byteCount:current.byteCount,frameCount:current.frameCount,via:current.via});
    activeEvidence=null;
  }

  function beginAction() {
    sentAt = Date.now();
    sawReply = false;
    resetReplyWatch();
    beginEvidence('timeline','PerformAction');
    notify('request-seen', { route: 'action' });
  }

  // Third path: older/mobile web clients may use XMLHttpRequest instead of fetch.
  // Only response streams from Claude's two known chat endpoints are inspected.
  const xhrMeta = new WeakMap();
  try {
    const xhrOpen = XMLHttpRequest.prototype.open;
    const xhrSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url) {
      xhrMeta.set(this, { method: String(method || 'GET').toUpperCase(), url: String(url || '') });
      return xhrOpen.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function () {
      const meta = xhrMeta.get(this);
      const kind = meta && classify(meta.url);
      if (kind?.type === 'action') beginAction();
      else if (kind?.type === 'completion') beginEvidence('completion','xhr-send');
      if (kind && kind.type !== 'action') {
        const xhr = this;
        xhr.addEventListener('loadend', () => {
          try {
            const type = xhr.getResponseHeader('content-type') || '';
            let body = null;
            if (xhr.response instanceof ArrayBuffer) body = new Uint8Array(xhr.response);
            else if (ArrayBuffer.isView(xhr.response)) body = new Uint8Array(xhr.response.buffer, xhr.response.byteOffset, xhr.response.byteLength);
            else if (typeof xhr.responseText === 'string') body = xhr.responseText;
            else if (typeof xhr.response === 'string') body = xhr.response;
            else if (xhr.response && typeof xhr.response === 'object') body = JSON.stringify(xhr.response);
            if (body === null) {
              notify('format-miss', { route: kind.type, via: 'xhr', contentType: type || 'unknown' });
              return;
            }
            const inferredType = type || (kind.type === 'timeline' ? 'application/connect+proto' : 'text/event-stream');
            const response = new Response(body, { status: xhr.status || 200, headers: { 'content-type': inferredType } });
            const scan = scannerFor(kind, inferredType);
            notify('request-seen', { route: kind.type, via: 'xhr' });
            if (scan) Promise.resolve(scan(response)).catch(() => notify('read-error', { via: 'xhr' }));
            else notify('format-miss', { route: kind.type, via: 'xhr', contentType: inferredType.split(';')[0] });
          } catch {
            notify('read-error', { via: 'xhr' });
          }
        }, { once: true });
      }
      return xhrSend.apply(this, arguments);
    };
  } catch {
    // If the browser protects XHR's prototype, fetch and Response.body remain active.
  }

  // Resource timing cannot expose response bodies, but it can tell us whether
  // the mobile page is calling a different endpoint that our parser misses.
  try {
    const seenResources = new Set();
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const kind = classify(entry.name);
        if (!kind || seenResources.has(entry.name)) continue;
        seenResources.add(entry.name);
        notify('resource-seen', { route: kind.type, via: 'performance' });
      }
    });
    observer.observe({ type: 'resource', buffered: false });
  } catch {
    // Resource Timing is diagnostic only, never required for reading limits.
  }

  function scanResponse(response, kind) {
    if (!response || handledResponses.has(response)) return;
    handledResponses.add(response);
    if (kind.type === 'action') {
      beginAction();
      return;
    }
    if (kind.type === 'completion' && (!activeEvidence || activeEvidence.route !== 'completion')) beginEvidence('completion','response-hook');
    notify('request-seen', { route: kind.type });
    try {
      const type = response.headers.get('content-type') || '';
      const scan = scannerFor(kind, type);
      if (scan) {
        scanOnlyResponses.add(response);
        Promise.resolve(scan(response)).catch(() => notify('read-error'));
      } else if (response.ok && type && !type.includes('application/json')) {
        postMiss(kind.orgId);
        notify('format-miss', { route: kind.type, contentType: type.split(';')[0] });
      }
    } catch {
      notify('read-error');
    }
  }

  // First choice: intercept fetch calls made after this bookmarklet starts.
  const previousFetch = window.fetch;
  const wrappedFetch = function (input, init) {
    const kind = classify(input);
    if (kind?.type === 'action') beginAction();
    else if (kind?.type === 'completion') beginEvidence('completion','fetch');
    const pending = previousFetch.apply(this, arguments);
    if (!kind) return pending;
    if (kind.type === 'action') return pending;
    return pending.then((response) => {
      // A clone is read in the background; Claude receives the untouched body.
      try {
        const clone = response.clone();
        scanOnlyResponses.add(clone);
        scanResponse(clone, kind);
        handledResponses.add(response);
      } catch { /* clone failed; the Response.body fallback may still work */ }
      return response;
    });
  };
  window.fetch = wrappedFetch;

  // Fallback for fetch references cached by Claude before the bookmarklet ran.
  // Response.body is a live prototype getter, so we can tee the stream when
  // Claude accesses it: one branch goes to Claude, the other to this reader.
  try {
    const bodyDescriptor = Object.getOwnPropertyDescriptor(Response.prototype, 'body');
    if (bodyDescriptor && bodyDescriptor.get && bodyDescriptor.configurable) {
      Object.defineProperty(Response.prototype, 'body', {
        configurable: true,
        enumerable: bodyDescriptor.enumerable,
        get: function () {
          if (scanOnlyResponses.has(this) || handledResponses.has(this)) {
            return bodyDescriptor.get.call(this);
          }
          if (tappedResponses.has(this)) return tappedResponses.get(this);
          const body = bodyDescriptor.get.call(this);
          if (!body) return body;
          const kind = classify(this.url);
          if (!kind) return body;
          if (kind.type === 'action') {
            beginAction();
            handledResponses.add(this);
            return body;
          }
          if (kind.type === 'completion' && (!activeEvidence || activeEvidence.route !== 'completion')) beginEvidence('completion','response-body-hook');
          const type = this.headers.get('content-type') || '';
          const scan = scannerFor(kind, type);
          if (!scan) {
            handledResponses.add(this);
            if (this.ok && type && !type.includes('application/json')) {
              postMiss(kind.orgId);
              notify('format-miss', { route: kind.type, contentType: type.split(';')[0] });
            }
            return body;
          }
          try {
            const branches = body.tee();
            tappedResponses.set(this, branches[0]);
            handledResponses.add(this);
            const monitorCopy = new Response(branches[1], {
              status: this.status,
              statusText: this.statusText,
              headers: this.headers,
            });
            scanOnlyResponses.add(monitorCopy);
            notify('request-seen', { route: kind.type });
            Promise.resolve(scan(monitorCopy)).catch(() => notify('read-error'));
            return branches[0];
          } catch {
            return body;
          }
        },
      });
    }
  } catch {
    // Some browsers may not allow changing the native Response.body getter.
  }

  notify('monitor-ready', {
    fetchHook: window.fetch === wrappedFetch,
    responseBodyHook: Boolean(Object.getOwnPropertyDescriptor(Response.prototype, 'body')?.get),
    xhrHook: typeof XMLHttpRequest !== 'undefined' && Boolean(xhrMeta),
  });

  function classify(input) {
    try {
      const raw = typeof input === 'string' ? input : (input && input.url) || String(input);
      const url = new URL(raw, location.href);
      if (url.origin !== location.origin) return null;
      const completion = COMPLETION_PATH.exec(url.pathname);
      if (completion) return { type: 'completion', orgId: completion[1] };
      if (TIMELINE_PATH.test(url.pathname)) return { type: 'timeline' };
      if (ACTION_PATH.test(url.pathname)) return { type: 'action' };
    } catch { /* unparsable URL: not ours */ }
    return null;
  }

  function scannerFor(kind, type) {
    if (kind.type === 'timeline') {
      if (type.includes('application/connect+proto')) return (response) => scanTimeline(response.body);
      if (type.includes('text/event-stream')) return (response) => scanTimelineEvents(response.body);
      return null;
    }
    if (type.includes('text/event-stream')) return (response) => scanEventStream(response.body, kind.orgId);
    // A send refused at the limit answers with JSON instead of a stream, and
    // still carries the same payload a level or two down.
    if (type.includes('application/json')) {
      return async (response) => {
        const data = await response.json();
        let found = findMessageLimit(data, 0);
        // A limit refusal may nest the same message_limit object as JSON text
        // inside error.message rather than as a normal object.
        if (!found && typeof data?.error?.message === 'string') {
          try { found = findMessageLimit(JSON.parse(data.error.message), 0); } catch {}
        }
        if (found) reportMessageLimit(found, kind.orgId);
      };
    }
    return null;
  }

  function post(limits, orgId, eventKey, reply, dataSource) {
    if (!limits.session && !limits.weekly) return false;
    window.postMessage({
      source: 'claude-usage-monitor',
      type: 'stream-limits',
      limits, orgId, eventKey, reply,
      dataSource: dataSource || 'reply-stream'
    }, location.origin);
    return true;
  }

  function apiWindow(bucket) {
    if (!bucket || typeof bucket !== 'object') return null;
    const rawPct = bucket.utilization ?? bucket.percent;
    if (rawPct === null || rawPct === undefined || rawPct === '') return null;
    const percentage = Number(rawPct);
    const rawReset = bucket.resets_at;
    const resetTime = typeof rawReset === 'number'
      ? (rawReset > 1e12 ? rawReset : rawReset * 1000)
      : Date.parse(rawReset || '');
    if (!Number.isFinite(percentage) || percentage < 0 ||
        !Number.isFinite(resetTime) || resetTime <= 0) return null;
    return { percentage: Math.min(100, percentage), resetTime };
  }

  let officialUsagePlan = 'unknown';

  async function refreshOfficialUsageApi() {
    try {
      const options = {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: { Accept: 'application/json, text/plain, */*' }
      };
      const orgResponse = await previousFetch.call(window, '/api/organizations', options);
      if (!orgResponse.ok) throw new Error('organizations-http');
      const orgPayload = await orgResponse.json();
      const orgs = Array.isArray(orgPayload) ? orgPayload
        : Array.isArray(orgPayload?.organizations) ? orgPayload.organizations : [];
      const chatOrgs = orgs.filter(org =>
        org && Array.isArray(org.capabilities) && org.capabilities.includes('chat'));
      const org = chatOrgs[0] || orgs[0];
      const orgId = org && (org.uuid || org.organization_uuid || org.id);
      if (!orgId) throw new Error('organization-not-found');

      const tier = String(org.rate_limit_tier || '').toLowerCase();
      const capabilities = Array.isArray(org.capabilities) ? org.capabilities : [];
      if (capabilities.includes('claude_pro') || tier.includes('pro')) officialUsagePlan = 'Pro';
      else if (capabilities.includes('claude_max') || tier.includes('max')) officialUsagePlan = 'Max';
      else if (tier.includes('team')) officialUsagePlan = 'Team';
      else if (tier.includes('enterprise') || org.raven_type) officialUsagePlan = 'Team';
      else if (tier.includes('free') || tier === 'default' || tier === 'default_claude_ai') officialUsagePlan = 'Free';
      else officialUsagePlan = 'unknown';

      const usageResponse = await previousFetch.call(
        window,
        '/api/organizations/' + encodeURIComponent(String(orgId)) + '/usage',
        options
      );
      if (!usageResponse.ok) throw new Error('usage-http');
      const usage = await usageResponse.json();
      const limits = Array.isArray(usage?.limits) ? usage.limits : [];
      const sessionScoped = limits.find(item => item?.kind === 'session');
      const weeklyScoped = limits.find(item => item?.kind === 'weekly_all');
      const session = apiWindow(sessionScoped) || apiWindow(usage?.five_hour);
      const weekly = apiWindow(weeklyScoped) || apiWindow(usage?.seven_day);

      if (!session && !weekly) {
        notify('official-empty', { plan: officialUsagePlan, source: 'usage-api' });
        return officialUsagePlan;
      }
      post({ session, weekly }, String(orgId), null, false, 'usage-api');
      return officialUsagePlan;
    } catch {
      notify('official-api-error');
      return 'unknown';
    }
  }

  function postMiss(orgId) {
    window.postMessage({ source: 'claude-usage-monitor', type: 'stream-miss', orgId: orgId || null }, location.origin);
  }

  // ── Classic chat: server-sent events ──────────────────────────────────────
  const DATA_PREFIX = ascii('data:');
  const EVENT_MARK = ascii('"message_limit"');
  // The limit event is a line of a few hundred bytes; a longer line is skipped
  // without being kept.
  const MAX_LINE = 64 * 1024;

  async function scanEventStream(body, orgId) {
    if (!body) return;
    if (!activeEvidence || activeEvidence.route !== 'completion') beginEvidence('completion','stream-body');
    const reader = body.getReader();
    let carry = null;
    let skipping = false;
    let bytes = 0;
    let reported = false;
    let outcome = 'stream-ended';
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        evidenceActivity('completion','sse-chunk',value.byteLength);
        bytes += value.byteLength;
        let start = 0;
        for (let nl = value.indexOf(0x0A); nl !== -1; nl = value.indexOf(0x0A, start)) {
          if (!skipping && checkLine(carry ? concat(carry, value.subarray(start, nl)) : value.subarray(start, nl), orgId)) reported = true;
          carry = null;
          skipping = false;
          start = nl + 1;
        }
        if (!skipping && start < value.length) {
          carry = carry ? concat(carry, value.subarray(start)) : value.slice(start);
          if (carry.length > MAX_LINE) { carry = null; skipping = true; }
        }
        if (bytes > MAX_BYTES) {
          outcome = 'reader-size-cap';
          reader.cancel().catch(() => {});
          break;
        }
      }
    } catch (error) {
      outcome = 'stream-read-error-or-cancelled';
      throw error;
    } finally {
      endEvidence('completion',outcome);
    }
    if (!reported) postMiss(orgId);
  }

  // Only a `data:` line carrying the event name is decoded; every other line is
  // dropped as bytes. True when it carried limits.
  function checkLine(line, orgId) {
    if (!startsWith(line, DATA_PREFIX) || indexOfBytes(line, EVENT_MARK) === -1) return false;
    try {
      const event = JSON.parse(new TextDecoder().decode(line.subarray(DATA_PREFIX.length)));
      if (event && event.type === 'message_limit') return reportMessageLimit(event.message_limit, orgId);
    } catch { /* malformed record: ignore */ }
    return false;
  }

  function findMessageLimit(node, depth) {
    if (!node || typeof node !== 'object' || depth > 4) return null;
    if (node.message_limit && typeof node.message_limit === 'object') return node.message_limit;
    if (node.windows && typeof node.windows === 'object') return node;
    for (const key of Object.keys(node)) {
      const found = findMessageLimit(node[key], depth + 1);
      if (found) return found;
    }
    return null;
  }

  function toWindow(win) {
    if (!win || typeof win !== 'object') return null;
    const utilization = Number(win.utilization);
    const resetsAt = Number(win.resets_at);
    if (!Number.isFinite(utilization) || !Number.isFinite(resetsAt) || resetsAt <= 0) return null;
    return {
      percentage: usedUp(utilization, win.status === 'exceeded_limit') ? 100 : Math.min(99, Math.round(utilization * 100)),
      resetTime: resetsAt * 1000,
      utilization,
    };
  }

  // 100 means "used up" to every reader (the bar, the popup, the badge), so a
  // window that still takes messages tops out at 99 even when 99.6% rounds up.
  function usedUp(utilization, exceeded) {
    return exceeded || utilization >= 1;
  }

  // Every completion is a sent message, so `reply` is always true here; the org
  // comes from the request path and lets the background drop another org's.
  function reportMessageLimit(messageLimit, orgId) {
    const windows = messageLimit && messageLimit.windows;
    if (!windows) return false;
    const accepted = post({ session: toWindow(windows['5h']), weekly: toWindow(windows['7d']) }, orgId || null, null, true);
    if (accepted) evidenceQuota('completion','message_limit');
    return accepted;
  }

  // ── Unified interface: StreamTimeline (Connect + protobuf) ─────────────────
  // Connect streaming frames: 1 flag byte, a 4-byte big-endian length, then the
  // payload. Flag 0x01 is gzip, 0x02 is the end-of-stream JSON (never read).
  // Reply and quota events can both arrive in gzip frames. Compressed payloads
  // are expanded with a strict size cap and checked only for protobuf quota fields.
  const FRAME_HEADER = 5;
  const MAX_FRAME = 4 * 1024 * 1024;
  const MAX_DECOMPRESSED_FRAME = 8 * 1024 * 1024;
  const MAX_DEPTH = 8;
  const RESET_AHEAD_S = 8 * 24 * 60 * 60;
  const RECENT_KEYS = 32;
  // A send whose limits never came (stopped, failed) stops counting after this.
  const REPLY_WINDOW_MS = 10 * 60 * 1000;

  // A limits event counts as a message (`reply`) only when an action from this
  // page came first and reply frames followed it: reopened streams replay the
  // timeline, reply frames and limits included, with nothing sent. Opening a
  // chat is an action too and its snapshot comes in gzip frames, but its
  // stream carries no limits event (observed 2026-10-24), so it never counts.
  // Page-wide on purpose: the stream reopens often, and the limits can arrive
  // on a different stream than the reply did.
  let sentAt = 0;
  let sawReply = false;
  // Events already reported from this page; a reopened stream replays them.
  // The frame holds the event's id, so two events with the same figures still
  // get different keys.
  const recentKeys = [];

  // A reply whose limits never came. Opening a chat also brings compressed
  // frames, but in one burst: only frames that keep coming for a few seconds
  // are a reply being written. The limits may come late or on another stream,
  // so the miss waits for a quiet spell.
  const REPLY_GAP_MS = 2 * 1000;
  const REPLY_SPAN_MS = 3 * 1000;
  const MISS_QUIET_MS = 30 * 1000;
  let runStart = 0;   // first frame of the current run of close frames
  let lastFrame = 0;
  let missTimer = null;

  function resetReplyWatch() {
    clearTimeout(missTimer);
    missTimer = null;
    runStart = 0;
    lastFrame = 0;
  }

  function noteReplyFrame() {
    sawReply = true;
    evidenceActivity('timeline','reply-frame',0);
    const now = Date.now();
    if (!sentAt || now - sentAt > REPLY_WINDOW_MS) return;
    if (!runStart || now - lastFrame > REPLY_GAP_MS) runStart = now;
    lastFrame = now;
    if (missTimer === null && now - runStart < REPLY_SPAN_MS) return;
    clearTimeout(missTimer);
    missTimer = setTimeout(() => {
      resetReplyWatch();
      sentAt = 0;
      postMiss(null);
    }, MISS_QUIET_MS);
  }

  // A quota event can itself be inside a gzip-compressed Connect frame.
  // Decompress only the frame bytes, cap the expanded size, then pass the bytes
  // to the protobuf reader. No prompt or reply text is decoded or stored.
  async function readCompressedFrame(payload) {
    if (typeof DecompressionStream !== 'function' || typeof Blob === 'undefined') {
      if (!gzipUnsupportedNotified) {
        gzipUnsupportedNotified = true;
        notify('format-miss', { route:'timeline', via:'gzip-decompression-unsupported' });
      }
      return;
    }
    let reader = null;
    try {
      const stream = new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'));
      reader = stream.getReader();
      const chunks = [];
      let total = 0;
      for (;;) {
        const {done,value} = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_DECOMPRESSED_FRAME) {
          await reader.cancel().catch(() => {});
          notify('format-miss', { route:'timeline', via:'gzip-frame-size-cap' });
          return;
        }
        chunks.push(value);
      }
      const expanded = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        expanded.set(chunk,offset);
        offset += chunk.byteLength;
      }
      readFrame(expanded);
    } catch {
      try { await reader?.cancel(); } catch {}
      notify('read-error', { via:'timeline-gzip' });
    }
  }

  let gzipUnsupportedNotified = false;

  async function scanTimeline(body) {
    if (!body) return;
    const reader = body.getReader();
    const queue = byteQueue();
    let frame = null;
    let skip = 0;
    let bytes = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        endEvidence('timeline','stream-ended');
        return;
      }
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) { reader.cancel().catch(() => {}); return; }
      queue.push(value);
      for (;;) {
        if (skip) {
          skip -= queue.drop(skip);
          if (skip) break;
        }
        if (!frame) {
          if (queue.size < FRAME_HEADER) break;
          const head = queue.take(FRAME_HEADER);
          const flags = head[0];
          const length = head[1] * 0x1000000 + (head[2] << 16) + (head[3] << 8) + head[4];
          if (length > MAX_FRAME) { reader.cancel().catch(() => {}); return; }
          if (flags & 0x02) { skip = length; continue; }
          if (flags & 0x01) {
            noteReplyFrame();
            frame = { length, compressed:true };
          } else if (flags === 0x00) {
            frame = { length, compressed:false };
          } else {
            skip = length;
            continue;
          }
        }
        if (queue.size < frame.length) break;
        const current = frame;
        const payload = queue.take(current.length);
        frame = null;
        if (current.compressed) await readCompressedFrame(payload);
        else readFrame(payload);
      }
    }
  }

  // Some Claude builds expose the same Connect frames as base64 SSE data lines.
  async function scanTimelineEvents(body) {
    if (!body) return;
    const reader = body.getReader();
    let carry = null;
    let skipping = false;
    let bytes = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        endEvidence('timeline','stream-ended');
        return;
      }
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) { reader.cancel().catch(() => {}); return; }
      let start = 0;
      for (let nl = value.indexOf(0x0A); nl !== -1; nl = value.indexOf(0x0A, start)) {
        if (!skipping) await timelineEvent(carry ? concat(carry, value.subarray(start, nl)) : value.subarray(start, nl));
        carry = null;
        skipping = false;
        start = nl + 1;
      }
      if (!skipping && start < value.length) {
        carry = carry ? concat(carry, value.subarray(start)) : value.slice(start);
        if (carry.length > MAX_LINE) {
          const head = eventHeader(carry);
          if (head && (head.flags & 0x01) && !(head.flags & 0x02)) noteReplyFrame();
          carry = null;
          skipping = true;
        }
      }
    }
  }

  async function timelineEvent(line) {
    const head = eventHeader(line);
    if (!head) return;
    const end = line[line.length - 1] === 0x0D ? line.length - 1 : line.length;
    const frames = fromBase64(line, head.at, end);
    if (!frames) return;
    for (let pos = 0; pos + FRAME_HEADER <= frames.length;) {
      const flags = frames[pos];
      const next = pos + FRAME_HEADER + frameLength(frames, pos);
      if (next > frames.length) return;
      const payload = frames.subarray(pos + FRAME_HEADER, next);
      if (flags & 0x02) {
        // End-of-stream trailer.
      } else if (flags & 0x01) {
        noteReplyFrame();
        await readCompressedFrame(payload);
      } else if (flags === 0x00) {
        readFrame(payload);
      }
      pos = next;
    }
  }

  function eventHeader(line) {
    if (!startsWith(line, DATA_PREFIX)) return null;
    const at = line[DATA_PREFIX.length] === 0x20 ? DATA_PREFIX.length + 1 : DATA_PREFIX.length;
    const head = line.length >= at + 8 ? fromBase64(line, at, at + 8) : null;
    if (!head || head.length < FRAME_HEADER) return null;
    return { flags:head[0], at };
  }

  function frameLength(bytes, pos) {
    return bytes[pos + 1] * 0x1000000 + (bytes[pos + 2] << 16) + (bytes[pos + 3] << 8) + bytes[pos + 4];
  }

  function readFrame(payload) {
    if (!payload) return;
    // Prefer Claude's observed StreamTimeline protobuf schema: response.event=1,
    // event.message_limit=4, message_limit.windows=13. This is stricter than
    // guessing which nested double/time fields happen to resemble quota values.
    let limits = readTimelineLimit(payload);
    // Keep the previous schema-tolerant reader as a fallback for older variants.
    if (!limits && (hasLabel(payload, 0x35, 0x68) || hasLabel(payload, 0x37, 0x64))) {
      const found = {};
      findWindows(payload, 0, payload.length, 0, found);
      const rated = (w) => Boolean(w && w.utilization !== null);
      if (rated(found.session) || rated(found.weekly)) {
        limits = { session: toLimit(found.session), weekly: toLimit(found.weekly) };
      }
    }
    if (!limits || (!limits.session && !limits.weekly)) return;
    resetReplyWatch();
    const eventKey = fnv1a(payload);
    if (recentKeys.includes(eventKey)) { sawReply = false; return; }
    recentKeys.push(eventKey);
    if (recentKeys.length > RECENT_KEYS) recentKeys.shift();
    const reply = sawReply && sentAt > 0 && Date.now() - sentAt < REPLY_WINDOW_MS;
    sawReply = false;
    if (reply) sentAt = 0;
    const accepted = post(limits, null, eventKey, reply);
    if (accepted && reply) evidenceQuota('timeline','StreamTimeline message_limit frame');
  }

  const timelineUtf8 = new TextDecoder();

  function readTimelineLimit(payload) {
    try {
      const outer = protoFields(payload);
      const eventBytes = outer[1]?.[0];
      if (!(eventBytes instanceof Uint8Array)) return null;
      const event = protoFields(eventBytes);
      const limitBytes = event[4]?.[0];
      if (!(limitBytes instanceof Uint8Array)) return null;
      const windows = {};
      const entries = protoFields(limitBytes)[13] || [];
      for (const entryBytes of entries) {
        if (!(entryBytes instanceof Uint8Array)) continue;
        const entry = protoFields(entryBytes);
        const keyBytes = entry[1]?.[0];
        const windowBytes = entry[2]?.[0];
        if (!(keyBytes instanceof Uint8Array) || !(windowBytes instanceof Uint8Array)) continue;
        const key = timelineUtf8.decode(keyBytes);
        if (key !== '5h' && key !== '7d') continue;
        const window = protoFields(windowBytes);
        const resetBytes = window[2]?.[0];
        const reset = resetBytes instanceof Uint8Array ? protoFields(resetBytes)[1]?.[0] : null;
        const rawUtilization = window[3]?.[0];
        if (typeof reset !== 'number' || !Number.isFinite(reset)) continue;
        const utilization = typeof rawUtilization === 'number' && Number.isFinite(rawUtilization)
          ? rawUtilization
          : 0;
        windows[key] = {
          status: window[1]?.[0] === 3 ? 'exceeded_limit' : 'within_limit',
          resets_at: reset,
          utilization,
        };
      }
      if (!windows['5h'] && !windows['7d']) return null;
      return {
        session: toWindow(windows['5h']),
        weekly: toWindow(windows['7d']),
      };
    } catch {
      return null;
    }
  }

  // Decode one protobuf message level. Field numbers are used only for the
  // known StreamTimeline envelope documented by the public reference project.
  function protoFields(bytes) {
    const out = {};
    let pos = 0;
    const readVarint = () => {
      let value = 0;
      for (let shift = 0; ; shift += 7) {
        if (pos >= bytes.length || shift > 63) throw new Error('bad varint');
        const byte = bytes[pos++];
        value += (byte & 0x7f) * 2 ** shift;
        if (byte < 0x80) return value;
      }
    };
    while (pos < bytes.length) {
      const tag = readVarint();
      const wire = tag % 8;
      let value;
      if (wire === 0) {
        value = readVarint();
      } else if (wire === 1) {
        if (pos + 8 > bytes.length) throw new Error('truncated fixed64');
        value = new DataView(bytes.buffer, bytes.byteOffset + pos, 8).getFloat64(0, true);
        pos += 8;
      } else if (wire === 2) {
        const length = readVarint();
        if (length < 0 || pos + length > bytes.length) throw new Error('truncated bytes');
        value = bytes.subarray(pos, pos + length);
        pos += length;
      } else if (wire === 5) {
        if (pos + 4 > bytes.length) throw new Error('truncated fixed32');
        pos += 4;
        continue;
      } else {
        throw new Error('bad wire type');
      }
      const fieldNumber = Math.floor(tag / 8);
      (out[fieldNumber] ||= []).push(value);
    }
    return out;
  }

  // proto3 leaves a 0.0 double out of the frame: a window with its reset but
  // no utilization is at 0% when the other window in the frame was read whole
  // (readFrame checks that), e.g. a weekly window that has just reset.
  function toLimit(win) {
    if (!win) return null;
    const utilization = win.utilization ?? 0;
    return {
      percentage: usedUp(utilization, false) ? 100 : Math.min(99, Math.round(utilization * 100)),
      resetTime: win.resetsAt * 1000,
      utilization,
    };
  }

  // A window is a message that directly holds a 2-byte field "5h" or "7d".
  function findWindows(bytes, start, end, depth, found) {
    const list = fields(bytes, start, end);
    if (!list) return;
    const label = list.find((f) => f.wire === 2 && f.end - f.start === 2 && labelAt(bytes, f.start));
    if (label) {
      const key = labelAt(bytes, label.start);
      if (!found[key]) found[key] = windowFrom(bytes, list.filter((f) => f !== label), depth);
      return;
    }
    if (depth >= MAX_DEPTH) return;
    for (const f of list) {
      if (f.wire === 2 && f.end > f.start) findWindows(bytes, f.start, f.end, depth + 1, found);
    }
  }

  function labelAt(bytes, i) {
    if (bytes[i] === 0x35 && bytes[i + 1] === 0x68) return 'session';
    if (bytes[i] === 0x37 && bytes[i + 1] === 0x64) return 'weekly';
    return null;
  }

  // Inside the window (outside its label): the utilization is the first double
  // in 0..1.5, the reset the first integer that reads as a unix time from an
  // hour ago to 8 days ahead. Without a reset there is no window; a missing
  // utilization stays null here (see toLimit).
  function windowFrom(bytes, list, depth) {
    const nowS = Date.now() / 1000;
    const hit = { utilization: null, resetsAt: null };
    collect(bytes, list, depth, hit, nowS);
    return hit.resetsAt === null ? null : hit;
  }

  function collect(bytes, list, depth, hit, nowS) {
    for (const f of list) {
      if (hit.utilization !== null && hit.resetsAt !== null) return;
      if (f.wire === 1 && hit.utilization === null) {
        const value = new DataView(bytes.buffer, bytes.byteOffset + f.start, 8).getFloat64(0, true);
        if (Number.isFinite(value) && value >= 0 && value <= 1.5) hit.utilization = value;
      } else if (f.wire === 0 && hit.resetsAt === null) {
        if (f.value > nowS - 3600 && f.value < nowS + RESET_AHEAD_S) hit.resetsAt = f.value;
      } else if (f.wire === 2 && depth < MAX_DEPTH) {
        const sub = fields(bytes, f.start, f.end);
        if (sub) collect(bytes, sub, depth + 1, hit, nowS);
      }
    }
  }

  // Schema-free protobuf: splits bytes[start, end) into fields, or returns null
  // when they don't parse cleanly as a message (they are then opaque bytes).
  // Field values are kept as offsets; nothing is decoded here.
  function fields(bytes, start, end) {
    const list = [];
    let pos = start;
    while (pos < end) {
      const tag = varint(bytes, pos, end);
      if (!tag || tag.value < 8) return null;
      pos = tag.next;
      const wire = tag.value % 8;
      if (wire === 0) {
        const v = varint(bytes, pos, end);
        if (!v) return null;
        list.push({ wire, value: v.value });
        pos = v.next;
      } else if (wire === 1 || wire === 5) {
        const size = wire === 1 ? 8 : 4;
        if (pos + size > end) return null;
        list.push({ wire, start: pos, end: pos + size });
        pos += size;
      } else if (wire === 2) {
        const len = varint(bytes, pos, end);
        if (!len || len.next + len.value > end) return null;
        list.push({ wire, start: len.next, end: len.next + len.value });
        pos = len.next + len.value;
      } else {
        return null;
      }
    }
    return list;
  }

  function varint(bytes, pos, end) {
    let value = 0;
    for (let i = 0, scale = 1; i < 10 && pos < end; i++, scale *= 128) {
      const b = bytes[pos++];
      value += (b & 0x7f) * scale;
      if (b < 0x80) return { value, next: pos };
    }
    return null;
  }

  // Chunks of a response, consumed a frame at a time without joining them all.
  function byteQueue() {
    const chunks = [];
    let size = 0;
    return {
      get size() { return size; },
      push(chunk) {
        if (!chunk.byteLength) return;
        chunks.push(chunk);
        size += chunk.byteLength;
      },
      // Removes up to n bytes and returns how many it removed.
      drop(n) {
        const count = Math.min(n, size);
        let left = count;
        while (left) {
          const head = chunks[0];
          if (head.byteLength <= left) { chunks.shift(); left -= head.byteLength; }
          else { chunks[0] = head.subarray(left); left = 0; }
        }
        size -= count;
        return count;
      },
      // Removes exactly n bytes (n <= size) and returns them in one array.
      take(n) {
        const out = new Uint8Array(n);
        let offset = 0;
        while (offset < n) {
          const head = chunks[0];
          const k = Math.min(head.byteLength, n - offset);
          out.set(head.subarray(0, k), offset);
          offset += k;
          if (k === head.byteLength) chunks.shift();
          else chunks[0] = head.subarray(k);
        }
        size -= n;
        return out;
      },
    };
  }

  // ── Byte helpers ───────────────────────────────────────────────────────────
  function ascii(text) {
    return Uint8Array.from(text, (c) => c.charCodeAt(0));
  }

  function concat(a, b) {
    const out = new Uint8Array(a.byteLength + b.byteLength);
    out.set(a);
    out.set(b, a.byteLength);
    return out;
  }

  function startsWith(bytes, prefix) {
    if (bytes.byteLength < prefix.byteLength) return false;
    for (let i = 0; i < prefix.byteLength; i++) if (bytes[i] !== prefix[i]) return false;
    return true;
  }

  function indexOfBytes(bytes, needle) {
    for (let i = bytes.indexOf(needle[0]); i !== -1 && i + needle.byteLength <= bytes.byteLength; i = bytes.indexOf(needle[0], i + 1)) {
      let j = 1;
      while (j < needle.byteLength && bytes[i + j] === needle[j]) j++;
      if (j === needle.byteLength) return i;
    }
    return -1;
  }

  // Base64 (standard or URL-safe, padding optional) from bytes[start, end) to
  // bytes, without going through a string. Null on any other character.
  const B64 = new Int8Array(128).fill(-1);
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.split('').forEach((c, i) => { B64[c.charCodeAt(0)] = i; });
  B64[0x2D] = 62;  // -
  B64[0x5F] = 63;  // _

  function fromBase64(bytes, start, end) {
    const out = new Uint8Array(Math.floor((end - start) * 3 / 4));
    let acc = 0;
    let bits = 0;
    let n = 0;
    for (let i = start; i < end; i++) {
      const c = bytes[i];
      if (c === 0x3D) break;  // =
      const v = c < 128 ? B64[c] : -1;
      if (v < 0) return null;
      acc = ((acc << 6) | v) & 0xFFFFFF;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        out[n++] = (acc >> bits) & 0xFF;
      }
    }
    return out.subarray(0, n);
  }

  function hasLabel(bytes, a, b) {
    for (let i = bytes.indexOf(0x02); i !== -1 && i + 2 < bytes.byteLength; i = bytes.indexOf(0x02, i + 1)) {
      if (bytes[i + 1] === a && bytes[i + 2] === b) return true;
    }
    return false;
  }

  // FNV-1a, 32 bits: a short key that tells events apart, never sent anywhere
  // beyond the extension.
  function fnv1a(bytes) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < bytes.byteLength; i++) {
      hash ^= bytes[i];
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }

  // Try the official usage endpoint once at startup. Paid plans also get a
  // low-frequency refresh; Free accounts receive empty buckets here and rely
  // on the official metadata attached to each reply.
  refreshOfficialUsageApi().then(plan => {
    if (plan !== 'Free') {
      setInterval(() => {
        if (document.visibilityState === 'visible') refreshOfficialUsageApi();
      }, 180000);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && officialUsagePlan !== 'Free') {
      refreshOfficialUsageApi();
    }
  });
})();