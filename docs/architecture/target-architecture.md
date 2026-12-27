# Target architecture

This target architecture extends the existing WXT/React/TypeScript/Dexie design. It does not replace the current native-download path. New capabilities must be introduced behind interfaces and adapters, with the browser Downloads API remaining the safe baseline.

## Existing architecture to preserve

```text
Popup / Manager / Options / future Side Panel or Content Panel
                         │ typed runtime messages
                         ▼
                Background application service
        ┌───────────────┼────────────────┬──────────────┐
        ▼               ▼                ▼              ▼
 QueueManager   MediaDownloadService  Reconciler   Browser adapters
        │               │                │              │
        └───────────────┴────────────────┴──────────────┘
                         ▼
                 DownloadRepository
                         ▼
                    Dexie / IndexedDB
```

Current evidence: `entrypoints/background.ts` owns browser events and message handling; `BrowserDownloadEngine` adapts `browser.downloads`; `QueueManager` owns FIFO concurrency; `DownloadRepository` owns Dexie access; the media provider registry is separate; UI surfaces subscribe to background update messages.

## Bounded module responsibilities

### Download engine

`DownloadEngine` remains the application-level lifecycle contract. Add an engine selector rather than changing callers:

```ts
interface DownloadEngine {
  capabilities(): Promise<DownloadEngineCapabilities>;
  start(options: DownloadOptions): Promise<DownloadResult>;
  pause(id: string): Promise<void>;
  resume(id: string): Promise<void>;
  cancel(id: string): Promise<void>;
  get(id: string): Promise<DownloadItem | null>;
  list(query?: DownloadQuery): Promise<DownloadItem[]>;
}

interface DownloadEngineCapabilities {
  mode: 'browser-native' | 'segmented' | 'fallback';
  pause: 'supported' | 'browser-dependent' | 'unsupported';
  resume: 'supported' | 'browser-dependent' | 'unsupported';
  rateLimit: boolean;
  perDownloadHeaders: boolean;
}
```

`BrowserDownloadEngine` continues to wrap the browser API. `SegmentedDownloadEngine` is optional and selected only after a capability probe and policy check. The selector records which engine handled a download so recovery does not reinterpret a segmented record as a browser record.

### Segmented transfer engine

Responsibilities:

- Probe URL, redirects, content length, validators, `Accept-Ranges`, CORS/access, and authentication policy.
- Create a bounded segment plan with a per-host and global connection budget.
- Fetch byte ranges, validate status and `Content-Range`, persist checkpoints, and report observed bytes.
- Reallocate only completed or safely abandoned ranges; never overlap unverified writes.
- Assemble parts into a browser-managed output using a documented storage strategy.
- Abort, retry, back off, and fall back without corrupting a native-download record.

Non-responsibilities: bypassing DRM/paywalls, collecting credentials, rewriting protected streams, or promising higher speed.

Conceptual types:

```ts
interface Segment {
  id: string;
  start: number;
  endExclusive: number;
  received: number;
  state: 'pending' | 'active' | 'complete' | 'failed';
  etag?: string;
}

interface TransferCheckpoint {
  transferId: string;
  url: string;
  totalBytes?: number;
  validator?: { etag?: string; lastModified?: string };
  segments: Segment[];
  storageKey: string;
  updatedAt: number;
}
```

### Connection manager

Owns budgets and fairness, not UI state:

```ts
interface ConnectionPolicy {
  globalMax: number;
  perHostMax: number;
  rateLimitBytesPerSecond?: number;
  connectTimeoutMs: number;
  idleTimeoutMs: number;
}

interface ConnectionManager {
  acquire(host: string): Promise<() => void>;
  update(policy: ConnectionPolicy): Promise<void>;
}
```

For native downloads it reports that byte throttling and per-connection control are browser-owned. For segmented downloads it enforces the policy and persists enough state to recover after background suspension.

### Download recovery

Keep the current reconciliation pattern and generalize it with an engine discriminator. Recovery must:

- load persisted active records;
- query the relevant engine/browser;
- merge only monotonic, non-stale progress;
- mark missing work as retryable interruption;
- restore queue and schedule intent;
- never fabricate completion;
- broadcast after durable state changes.

The Chrome service worker and Firefox event page may both disappear, so recovery is a first-class startup path, not an exceptional path.

### Queue manager

Retain the current `QueueManager` for the initial queue, then introduce explicit entities:

```ts
interface DownloadQueue {
  id: string;
  name: string;
  state: 'active' | 'paused' | 'draining';
  priority: number;
  maxConcurrent: number;
  createdAt: number;
  updatedAt: number;
}
```

`QueueManager` schedules work; it does not own transfer bytes. Queue operations must be transactional with download/queue membership updates. A durable lease or claim token is needed if multiple background invocations can process the same queue concurrently.

### Scheduler

Scheduler owns intent, not timing guarantees:

```ts
interface ScheduleRule {
  id: string;
  queueId: string;
  enabled: boolean;
  startAt?: number;
  stopAt?: number;
  weekdays?: number[];
  timezone: string;
  missedRun: 'run-on-wake' | 'skip' | 'ask';
}
```

An `AlarmAdapter` maps the next due schedule to `browser.alarms`; startup always reconstructs missing alarms. Device sleep and browser closure are surfaced as missed-run states.

### Browser integration

Use capability adapters around WXT’s `browser` object:

```ts
interface BrowserAdapter {
  kind: 'chrome' | 'edge' | 'firefox';
  manifestTarget: 'mv3' | 'mv2';
  downloads: BrowserDownloadsPort;
  notifications?: NotificationsPort;
  alarms?: AlarmsPort;
  sidePanel?: SidePanelPort;
  commands?: CommandsPort;
}
```

Adapters normalize Promise/callback differences, missing APIs, event-page/service-worker behavior, and feature availability. Do not branch on browser identity throughout domain code.

### Media engine and video detection

Preserve the provider registry and authorization model. Add a `PageMediaDetector` content script only after a permission decision:

```ts
interface MediaCandidate {
  url: string;
  kind: 'video' | 'audio' | 'image';
  mimeType?: string;
  source: 'dom-element' | 'network-hint' | 'user-pasted';
  confidence: 'high' | 'medium' | 'low';
}
```

The detector reports candidates. The background service validates and authorizes the actual URL. It must reject DRM/MSE/blob-only candidates unless a future supported path is explicitly designed and documented.

### Site Grabber

Site Grabber is a bounded crawler, not an unrestricted browser. Separate the project model from download execution:

```ts
interface GrabProject {
  id: string;
  rootUrl: string;
  scope: 'same-origin' | 'same-site' | 'allowlist';
  maxDepth: number;
  includeRules: string[];
  excludeRules: string[];
  state: 'draft' | 'crawling' | 'review' | 'queued' | 'complete' | 'failed';
}
```

The crawler produces a reviewable set of URL candidates; the queue owns actual downloads. HTML rewriting/offline browsing is a separate, deferred export target.

### Batch imports

`BatchParser` accepts pasted text, clipboard text after explicit user action, or selected page links. It returns line-level diagnostics and normalized HTTP(S) URLs. It must not enqueue during parsing. A review screen creates queue items transactionally.

### Categories

Keep current fixed categories as defaults. Add user-defined `CategoryRule` records with explicit precedence and safe relative filename templates. Category assignment is pure and deterministic so it can be tested without browser APIs.

### Network configuration

Separate configuration into:

- native-browser inherited behavior;
- segmented-engine policy;
- optional host access grants;
- proxy/UA features, which are disabled until a browser adapter proves support.

Never store credentials by default. Redact query strings and authorization material from logs and persisted errors.

### Storage

Use a versioned Dexie schema for:

- downloads and lifecycle records;
- queue definitions and queue membership;
- schedules and next-fire intent;
- category rules;
- media candidates/metadata;
- optional segmented checkpoints and bounded parts;
- grabber projects and discovered candidates;
- settings and permission state.

Every new record requires a sanitizer, migration test, and cleanup policy. Large binary storage must be opt-in and quota-aware; metadata should remain usable if binary parts are evicted.

### Theme system

Replace direct color assumptions with semantic CSS variables consumed by Tailwind/components. Themes are data (`classic`, `light`, `dark`, `system`) and not scattered conditional class names. Content overlays must use a shadow root or fully namespaced styles.

### Messaging

Retain typed messages but add runtime schemas and request IDs for asynchronous work:

```ts
interface BackgroundRequest<T extends string, P> {
  type: T;
  requestId: string;
  payload: P;
}

interface BackgroundEvent<T extends string, P> {
  type: T;
  payload: P;
  occurredAt: number;
}
```

Messages from content scripts must include tab/frame context and be authorization-checked. Large binary data should not travel through runtime messaging.

## Security boundaries

- No broad host permissions without a documented user benefit, warning, and review.
- No `eval`, remote code, credential collection, DRM bypass, paywall bypass, or watermark-removal feature.
- Treat page URLs, filenames, MIME types, headers, and HTML as untrusted input.
- Prevent path traversal in filenames and offline exports.
- Keep content scripts minimal and avoid injecting into privileged browser pages.
- Redact sensitive URLs from logs, notifications, test snapshots, and error persistence.
- Make permission denial a supported product state.

## Data-flow acceptance invariant

Every download must have one durable owner and one explicit engine mode:

```text
user intent
  → validated request
  → queue membership
  → selected engine
  → browser/segment events
  → normalized lifecycle record
  → durable repository write
  → UI broadcast
```

No UI component may simulate progress, mutate IndexedDB directly, or bypass the background service for a transfer action.
