# Download engine reliability audit

Date: 2026-12-26

## Existing implementation assessment

The MVP already had a sound high-level separation: `BrowserDownloadEngine` adapts the browser Downloads API, `QueueManager` owns concurrency and persisted queue entries, `DownloadRepository` owns Dexie access, and `entrypoints/background.ts` owns browser events and message handling. The UI uses typed runtime messages and IndexedDB-backed domain records rather than simulating transfer work.

The original implementation was functional for direct downloads and completion display, but it was not yet safe across worker suspension, event races, or malformed persisted data.

## Problems identified

- Active records were not reconciled with `browser.downloads` after a worker restart.
- `downloads.onChanged` discarded events when an IndexedDB record did not exist yet, allowing an event race to lose progress or completion.
- Queue processing had only an in-memory re-entry guard and could leave work queued if another enqueue occurred during a processing pass.
- Paused downloads consumed queue concurrency slots.
- Browser cancellation was stored as `interrupted`, and queued downloads could not be cancelled.
- Start failures were indistinguishable from browser interruptions.
- `DownloadEngine.list()` returned an empty array instead of querying the browser.
- IndexedDB reads trusted unvalidated records and settings.
- Background promise paths could reject without an explicit error handler.
- Runtime messages used a type assertion without sender or basic payload validation.
- The background broadcast existed, but popup/dashboard pages did not subscribe to update messages.

## Changes implemented

### Lifecycle and event reconciliation

- Added explicit `failed` and reliable `cancelled` state handling.
- Cancellation errors such as `USER_CANCELED` normalize to `cancelled`.
- Event updates now create records when the browser event wins a race with the initial `downloads.download()` response.
- Terminal `complete` and `cancelled` records cannot regress because of stale events.
- Progress speed is derived only from observed browser byte deltas; no progress is simulated.
- Missing total-size information remains optional and does not block progress or completion.
- `DownloadEngine.list()` now queries and normalizes browser records.

### Service worker and recovery behavior

- All browser listeners are registered synchronously before asynchronous recovery begins.
- Persisted active records are reconciled against the browser on background initialization and `runtime.onStartup`.
- Missing browser records become retryable `interrupted` records; completed history is preserved rather than recreated.
- Background operations use explicit rejection handlers and log only non-sensitive error messages.

### Queue reliability

- Queue processing requests a rerun when called during an active pass, preventing missed scheduling.
- Paused downloads no longer consume active transfer capacity.
- Replacing a queued record with the browser record is performed in one Dexie transaction.
- Queue start failures are recorded as `failed` and remain retryable.
- Queued downloads can be cancelled and removed from scheduling.

### Storage and synchronization

- Added a Dexie schema version 2 boundary.
- Added sanitizers for downloads, queue entries, and settings. Invalid records are ignored instead of crashing the UI or worker; settings are clamped to safe values.
- Repository tests use isolated database names.
- Popup and dashboard pages subscribe to `downloads:updated` messages and refresh from the background.

### Security and permissions

- Runtime messages are checked for a trusted extension sender and a known message type before handling.
- Direct URLs continue to allow only HTTP and HTTPS.
- No host permissions, blocking interception, external backend, credentials, or signed-URL storage were added.

## Browser compatibility decision

Chrome and Edge continue to use Manifest V3 with a service-worker background. WXT's default Firefox target remains Manifest V2 because Firefox does not support extension background service workers; Firefox uses background scripts/event pages. WXT can produce a Firefox MV3 build, but that build still uses `background.scripts` for Firefox's event-page model. The default release command is therefore explicit about Firefox MV2, while `npm run build:firefox:mv3` remains available for compatibility experiments.

See [WXT browser targeting](https://wxt.dev/guide/essentials/target-different-browsers.html) and [MDN background browser support](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/background) for the platform distinction.

Generated manifests contain only `downloads`, `storage`, and `contextMenus` as required permissions. Notifications remain optional. Firefox declares `data_collection_permissions.required: ["none"]`.

## Test results

The reliability test suite covers:

- Browser event normalization, cancellation, completion, missing size, and real listing.
- Terminal-event regression prevention and observed speed calculation.
- Restart recovery for missing browser downloads.
- Queue concurrency and duplicate scheduling prevention.
- State transitions and retry behavior.
- IndexedDB persistence, malformed-record filtering, and settings clamping.
- URL validation and MIME-aware categorization.

Verification commands:

```text
npm run format:check   passed
npm run lint           passed
npm run typecheck      passed
npm run test           passed
npm run build:chrome   passed
npm run build:firefox  passed
```

## Remaining limitations

- Actual pause/resume behavior depends on browser support and remote-server behavior.
- A browser can remove a download record before recovery runs; that is surfaced as a retryable interruption rather than fabricated completion.
- The browser Downloads API remains responsible for filename conflict resolution and transfer integrity.
- The project has deterministic unit tests but no automated browser-installation or end-to-end test harness yet.
- Firefox MV3 is buildable but is not the default release target until the event-page/service-worker compatibility path is exercised on supported Firefox versions.

## Manual verification instructions

### Chrome or Edge

1. Run `npm run build:chrome`.
2. Open the extensions page, enable Developer mode, and load `.output/chrome-mv3` unpacked.
3. Start a direct PDF or ZIP URL from the popup and verify queued, starting, progress, and complete states.
4. Start several large downloads, set the concurrency limit to 1, and verify only one transfer is active.
5. Pause, resume, cancel, and retry a download where the server/browser supports those operations.
6. Reload the extension service worker and verify active records reconcile without duplicates.
7. Right-click a supported link and select “Download with Open Download Manager”.

### Firefox

1. Run `npm run build:firefox`.
2. Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `.output/firefox-mv2/manifest.json`.
3. Repeat direct, queued, context-menu, cancellation, retry, and restart checks.
4. Inspect the generated manifest and confirm only the documented permissions are present.
5. Use `npm run build:firefox:mv3` only for experimental MV3 compatibility checks; it is not the default release artifact.
