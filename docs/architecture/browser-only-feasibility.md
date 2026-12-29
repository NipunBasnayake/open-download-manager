# Browser-only feasibility analysis

Status of analysis: 2026-12-28. The target remains a browser extension with no mandatory desktop companion, backend, account, or paid tier.

## Executive conclusion

The browser-only product can provide a strong download organizer around the browser’s native Downloads API: local metadata, queues, scheduling while the browser/device is available, categories, batch review, context actions, direct-media detection, notifications, and extension-page dashboards are feasible.

Exact desktop IDM parity is not feasible in a browser-only extension. The hard boundary is not the UI; it is control over network connections, arbitrary local files, system-wide traffic, and long-running execution. A segmented engine may be prototyped with `fetch()` and Range requests for user-authorized origins, but it must be treated as a separate transfer engine with strict fallback rules, quota limits, and a more demanding permission/security model.

## Capability assessment

| Capability | Classification | Evidence and design consequence |
|---|---|---|
| Browser Downloads API | Feasible, browser-dependent | The current adapter can start, list, pause, resume, cancel, and normalize browser records. The API requires the `downloads` permission and exposes browser-owned progress, errors, filenames, and pause/resume behavior. See [Chrome downloads API](https://developer.chrome.com/docs/extensions/reference/api/downloads) and [MDN downloads API](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/downloads). |
| Manifest V3 | Feasible on Chrome/Edge | MV3 uses a service worker that can be terminated; global memory is not durable and timers are not a scheduler. Persist state and register listeners synchronously. See [Chrome service-worker lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle). |
| Firefox WebExtensions | Feasible with an adapter | Firefox’s event/background-page model differs from Chrome’s MV3 service worker. The repository deliberately targets Firefox MV2 by default; keep API boundaries and recovery logic independent of process lifetime. See [MDN background scripts](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Background_scripts). |
| Background execution | Feasible for event-driven work; not guaranteed continuous | Browser events wake the background context, but suspension can occur between events. Use IndexedDB and idempotent operations; do not rely on in-memory queue locks, `setTimeout`, or a continuously running transfer loop. |
| Browser storage | Feasible for metadata and bounded local data | IndexedDB is already used for downloads, queues, settings, and original media. It is appropriate for records and small/medium blobs, but quota, eviction, private browsing, and large-file performance need explicit handling. The [IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) does not provide a universal native-file writer. |
| IndexedDB limits | Browser-dependent | Quotas and eviction vary by browser/profile. `navigator.storage.estimate()` can inform UX, but it is not a guarantee. Store metadata by default; if a segmented engine stores parts, cap size and clean up transactionally. |
| HTTP Range requests | Technically possible, server- and permission-dependent | Extension pages/service workers can issue `fetch()` requests when origin access and CORS permit it. A server may ignore Range, reject it, compress unexpectedly, or require credentials. Verify `206`, `Content-Range`, stable validators, and byte counts before trusting a segment. |
| CORS and host permissions | Feasible with explicit access; privacy-sensitive | Host permissions allow extension fetches, content scripts, and request APIs for matching hosts. They are not a universal bypass for every server policy, and requesting `<all_urls>` would materially broaden trust. See [Chrome permission declarations](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions). Prefer explicit user activation, optional host permissions, and the native Downloads API fallback. |
| Native filesystem access | Not equivalent to desktop | The Downloads API chooses the browser-managed destination. Extension pages can use browser-managed storage and, where supported, user-mediated file APIs, but cannot silently choose arbitrary paths or behave like a desktop filesystem service. Any path handling must use browser-safe relative filenames and traversal checks. |
| Proxy APIs | Browser-specific and high impact | Chrome exposes a `proxy` API requiring the `proxy` permission and changing browser proxy settings, not a simple per-download proxy parameter. See [Chrome proxy API](https://developer.chrome.com/docs/extensions/reference/api/proxy). Default product behavior should inherit browser networking and avoid global proxy mutation. |
| Context menus | Feasible | The current extension already creates a link menu. Additional link/image/page selections are possible, subject to browser context data and explicit URL validation. |
| Content scripts | Feasible with host access or activeTab | Content scripts can inspect DOM media elements and inject an original in-page panel, then message the background context. They cannot automatically see arbitrary page JavaScript state or decrypt protected media. Keep the script small, isolated, permission-scoped, and removable. See [Chrome content scripts](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts) and [message passing](https://developer.chrome.com/docs/extensions/develop/concepts/messaging). |
| HTML5 media detection | Feasible for exposed direct sources | `<video>`, `<audio>`, and `<source>` URLs can be observed in the DOM. Blob URLs, Media Source Extensions, encrypted media, cross-origin restrictions, and adaptive manifests can prevent extraction of a usable file URL. Detection must be advisory and must not promise capture. |
| Browser side panel | Browser-dependent | Chrome’s Side Panel API provides a persistent extension page and requires the `sidePanel` permission. Firefox and Edge equivalents need a compatibility decision. See [Chrome Side Panel API](https://developer.chrome.com/docs/extensions/reference/api/sidePanel). Use a full tab fallback where the API is absent. |
| Browser alarms | Feasible for best-effort scheduling | `alarms` can wake extension code but cannot wake a sleeping device, and alarm persistence/reliability differs by browser/version. Recreate important alarms during startup and persist the intended schedule. See [Chrome alarms API](https://developer.chrome.com/docs/extensions/reference/api/alarms). |
| Browser clipboard | Feasible as an explicit action | A paste button or user gesture can request clipboard text with the relevant browser permission/context. Silent continuous clipboard polling is privacy-invasive and should not be part of the default design. Parse and preview locally. |
| Automatic download interception | Limited, permission-sensitive | A content script can observe page links and DOM changes; request/network APIs have browser-specific restrictions and broad host permissions. There is no cross-browser, permission-free hook that universally replaces every browser download decision. Default to explicit context actions and opt-in per-site assistance. |
| Download speed limiting | Not available for native downloads | A byte-rate limiter is feasible only when the extension owns the transfer stream. Native `downloads` transfers cannot be throttled per item by this project’s current adapter. |
| Per-download headers/User-Agent | Not a native Downloads API feature | Custom headers and UA require a different request path or browser-specific privileged APIs. Do not add controls until the behavior is implemented and security-reviewed on every release target. |
| Credentials and cookies | Browser-dependent | The native Downloads API may use browser session cookies for the target host, but the extension should not collect or persist credentials. A segmented `fetch` path must define whether credentials are omitted, same-origin, or explicitly user-authorized. |
| Antivirus integration | Not an extension replacement | Browser/OS download protection remains authoritative. The extension can surface browser danger/interruption state, but cannot claim to scan files or replace antivirus software. |
| Localization | Feasible | Use extension message catalogs, locale-aware dates/numbers, and layout tests. Content panels and notifications must use the same catalog. |

## Browser API and lifecycle rules

1. Register event listeners synchronously during background initialization. Recovery and migration run after listener registration.
2. Treat all background memory as disposable. Persist queue state, leases, schedule intent, and transfer checkpoints before doing work.
3. Make every event handler idempotent. A browser event, alarm, or message may be delivered after a restart or more than once.
4. Use `browser.alarms` for delayed background work; do not rely on service-worker timers.
5. Keep native Downloads API behavior as the default fallback. A custom transfer path must never silently change the security or authentication model.
6. Prefer optional, narrowly scoped host permissions. Explain any new permission in the UI and pull request.
7. Never log full URLs, credentials, cookies, signed query strings, downloaded content, or local filesystem paths.

## What “segmented browser transfer” would mean

It would not be a drop-in enhancement to `browser.downloads.download()`. It would be an alternate engine:

```ts
interface TransferEngine {
  probe(request: TransferRequest): Promise<TransferCapabilities>;
  start(request: TransferRequest): Promise<TransferHandle>;
  pause(handle: TransferHandle): Promise<void>;
  resume(handle: TransferHandle): Promise<void>;
  cancel(handle: TransferHandle): Promise<void>;
  recover(checkpoint: TransferCheckpoint): Promise<TransferHandle>;
}
```

The engine must verify server range behavior, persist a checkpoint, bound memory/storage, validate every response, merge only verified byte ranges, and fall back to a native download when any requirement is not met. It cannot promise an IDM-like speedup: server limits, browser scheduling, congestion, CPU, storage quota, and the source itself determine actual performance.

## Capability-based product tiers

### Baseline: no new broad permissions

Native browser downloads, local metadata, queues, fixed categories, context-menu links, direct media URLs, popup/manager/options pages, themes, and optional notifications.

### Opt-in extension features

Batch paste, explicit clipboard import, named queues, alarms-based scheduling, Chrome side panel, and narrowly scoped media content scripts. Each requires a separate permission and privacy review.

### Deferred or native-only boundary

Arbitrary filesystem directories, system-wide interception, reliable per-download proxy/UA/header control, antivirus replacement, and full offline website mirroring are not part of the browser-only parity promise.
