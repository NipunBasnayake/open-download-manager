# IDM feature parity roadmap

This roadmap turns the feature matrix into reviewable phases. Each phase is intended to be a focused branch and pull request. No phase should weaken the existing native Downloads API fallback or broaden permissions without a separate security review.

## Phase 0: Architecture and feature gap analysis

**Objective:** Establish the evidence-based product boundary and extension seams.

**Required features:** Complete parity matrix, browser-only feasibility, target architecture, design specification, capability inventory, permission inventory, and baseline browser test plan.

**Prerequisites:** Current repository audit only.

**Reuse:** Existing `BrowserDownloadEngine`, `QueueManager`, reconciliation, repository/sanitizers, provider registry, message contracts, UI surfaces, and tests.

**New modules required:** Architecture decision records, capability matrix, browser adapter contract, runtime message validation plan, test-fixture plan.

**Security implications:** No source changes or new permissions in this phase. Mark host access, alarms, side panel, clipboard, proxy, and content scripts as gated decisions.

**Testing strategy:** Verify current format/lint/type/test/build commands and capture Chrome/Edge/Firefox install smoke evidence.

**Acceptance criteria:** The five planning documents agree on status, feasibility, source evidence, and phase dependencies; unsupported desktop claims are removed from future scope.

**Dependencies:** None.

**Recommended branch:** `docs/idm-parity-foundation`

**Pull Request scope:** Documentation only; no application source, manifest, package, migration, or permission changes.

## Phase 1: Classic IDM-inspired application UI

**Objective:** Give the existing behavior a coherent original Classic theme and information-dense manager experience.

**Required features:** Semantic theme tokens, Classic/light/dark/system modes, stable toolbar command registry, sidebar views, table density, status bar, empty/loading/error states, responsive popup/manager/options surfaces, accessible dialogs.

**Prerequisites:** Phase 0 and design specification.

**Reuse:** Current React entrypoints, `AppShell`, `DownloadRow`, theme helper, Zustand store, message subscription.

**New modules required:** Theme token layer, layout primitives, toolbar/sidebar components, details dialog, visual regression fixtures.

**Security implications:** No new permissions. Avoid exposing unsupported actions such as arbitrary paths, UA, or antivirus scanning.

**Testing strategy:** Component tests, keyboard/accessibility tests, screenshot/visual checks at popup and dashboard sizes, theme preference tests.

**Acceptance criteria:** Existing lifecycle behavior remains intact; every visible command is backed by a working message path or clearly disabled with an explanation; all four theme choices work.

**Dependencies:** Phase 0.

**Recommended branch:** `feat/classic-manager-ui`

**Pull Request scope:** UI and theme work only, with no lifecycle or permission changes.

## Phase 2: Advanced download engine and segmented downloading

**Objective:** Add an optional, verifiable transfer engine for servers that support safe range requests while preserving native fallback.

**Required features:** Capability probe, Range requests, segment planner, connection manager, checkpoints, bounded part storage, integrity validation, cancellation, backoff, recovery, telemetry, and explicit engine mode.

**Prerequisites:** Phase 0 architecture; Phase 1 is recommended for user-visible diagnostics but not technically required.

**Reuse:** `DownloadEngine` contract, repository, reconciliation, queue lifecycle, URL validation, browser-native engine.

**New modules required:** `SegmentedDownloadEngine`, `TransferCheckpoint` storage, segment allocator, storage/quota manager, engine selector, test HTTP server.

**Security implications:** CORS/host access, credential policy, sensitive URL redaction, storage quota, response validation, and denial-of-service safeguards require review. Never bypass DRM or authentication controls.

**Testing strategy:** Deterministic range server tests, corrupted/overlapping segment tests, restart and quota tests, browser smoke tests, performance measurements that report conditions rather than promise acceleration.

**Acceptance criteria:** A range-capable test server produces byte-identical output; unsupported servers fall back cleanly; cancellation cleans checkpoints; worker restart does not duplicate or lose segments; native downloads remain the default when policy is uncertain.

**Dependencies:** Phase 0; queue/storage schema design.

**Recommended branch:** `feat/segmented-download-engine`

**Pull Request scope:** Engine and tests; no automatic interception, proxy settings, or broad host permissions bundled in.

## Phase 3: Full browser integration and automatic download capture

**Objective:** Improve link/media assistance while preserving explicit user control.

**Required features:** Opt-in content scripts, link/media candidate detection, page-to-background messaging, duplicate suppression, context-menu expansion, optional in-page media panel, and per-site access controls.

**Prerequisites:** Phase 0 security decision; media detector contract; Phase 1 UI; Phase 2 only if candidates may use segmented transfer.

**Reuse:** Provider registry, media authorization, context-menu path, runtime messaging, media workspace.

**New modules required:** Content-script detector, candidate validator, panel injector, permission onboarding, site allowlist/blocklist.

**Security implications:** Host permissions, content-script injection, untrusted page data, frame boundaries, and privacy disclosures. Do not observe or store page contents beyond the candidate needed for a user action.

**Testing strategy:** Browser-level tests for normal links, downloads, HTML5 media, SPAs, iframes, blob/MSE/DRM, permission denial, and duplicate events on Chrome/Edge/Firefox.

**Acceptance criteria:** Detection is opt-in and reversible; every candidate is validated before enqueue; protected/indirect media is clearly unsupported; no duplicate browser and manager downloads occur.

**Dependencies:** Phase 1; permission review; optionally Phase 2.

**Recommended branch:** `feat/browser-media-integration`

**Pull Request scope:** Integration and detection only; no Site Grabber or unrestricted network interception.

## Phase 4: Download categories and advanced management

**Objective:** Expand fixed categorization into user-controlled organization and properties.

**Required features:** Custom categories, deterministic category rules, filename templates using safe relative paths, properties dialog, history cleanup/export, multi-select actions, and category filters.

**Prerequisites:** Phase 1 UI; schema migration discipline.

**Reuse:** Existing fixed categories, sanitizers, repository, manager filters, download metadata.

**New modules required:** Category rule engine, category CRUD repository, properties dialog, export/import serializer.

**Security implications:** Path traversal, unsafe filenames, untrusted MIME/extension, export privacy, and browser destination limitations.

**Testing strategy:** Pure rule tests, migration tests, filename/path security tests, browser filename conflict tests, and accessible multi-select UI tests.

**Acceptance criteria:** Rules are deterministic and explainable; paths remain browser-safe; no control implies arbitrary filesystem access; existing records migrate without data loss.

**Dependencies:** Phase 1.

**Recommended branch:** `feat/download-categories-properties`

**Pull Request scope:** Organization and metadata management; no scheduler or transfer engine changes.

## Phase 5: Multiple queues and scheduling

**Objective:** Provide named queues, per-queue policies, and best-effort scheduled starts/stops.

**Required features:** Queue CRUD, reorder/priority, per-queue concurrency, queue state, schedule rules, alarms adapter, timezone/DST handling, missed-run behavior, and schedule status.

**Prerequisites:** Phase 4 categories/properties; durable storage migrations; browser alarms permission decision.

**Reuse:** Current queue processing and re-entry protection, repository, reconciliation, settings UI.

**New modules required:** Queue entities/membership, scheduler, alarm adapter, schedule editor, durable claims/leases.

**Security implications:** New `alarms` permission, background lifecycle, duplicate alarm execution, and device-sleep expectations. Scheduling must never imply the extension can wake a powered-off device.

**Testing strategy:** Fake clock, DST/timezone, restart, duplicate alarm, browser sleep/wake, queue fairness, and browser-level tests.

**Acceptance criteria:** Named queues can be paused/reordered independently; schedules survive restart; missed runs are visible; no duplicate starts occur.

**Dependencies:** Phase 4; browser adapter groundwork.

**Recommended branch:** `feat/queues-scheduler`

**Pull Request scope:** Queue and schedule domain plus adapter; no proxy or site crawling.

## Phase 6: Batch downloading

**Objective:** Let users review and enqueue many URLs safely.

**Required features:** Paste/import parser, explicit clipboard action, line diagnostics, duplicate detection, filename/category overrides, preview table, transactional enqueue, and cancellation.

**Prerequisites:** Phase 4 categories and Phase 5 queue target; batch UI from Phase 1.

**Reuse:** URL validator, QueueManager, category utility, typed messages, manager table.

**New modules required:** Batch parser, import review model, clipboard adapter, batch enqueue transaction.

**Security implications:** Clipboard privacy, untrusted text/URLs, huge input limits, and no silent clipboard polling.

**Testing strategy:** Parser property tests, mixed line fixtures, duplicate and invalid URL tests, permission denial, large input, and partial enqueue failure tests.

**Acceptance criteria:** Users can inspect the exact items before enqueue; only HTTP(S) items pass; invalid lines are actionable; clipboard is read only after explicit action.

**Dependencies:** Phase 4 and Phase 5.

**Recommended branch:** `feat/batch-download-import`

**Pull Request scope:** Batch parser/review and optional clipboard permission; no crawler.

## Phase 7: Advanced video and media detection

**Objective:** Improve authorized direct-media discovery and format/quality presentation without bypassing protection.

**Required features:** DOM media detector, candidate confidence, media panel, supported manifest/variant parsing where accessible, quality selection, provider guidance, and authorization UI.

**Prerequisites:** Phase 3 integration and Phase 6 review table; Phase 2 for any segmented direct-file path.

**Reuse:** Existing provider registry, direct media formats, authorization claims, media workspace, queue lifecycle.

**New modules required:** Content detector, candidate store, panel UI, optional manifest parser, provider capability table.

**Security implications:** Host permissions, sensitive media URLs, DRM/MSE boundary, page-injected data, and platform terms. No scraping private APIs or bypassing access controls.

**Testing strategy:** Browser media fixtures, source changes, manifests, unsupported DRM/blob media, cross-origin, frame, permission, and accessibility tests.

**Acceptance criteria:** Every listed quality is a real accessible source; protected/indirect media is rejected honestly; no watermark-removal or credential collection exists.

**Dependencies:** Phase 3; optionally Phase 2.

**Recommended branch:** `feat/authorized-media-detection`

**Pull Request scope:** Media detection/presentation only; provider additions must include policy and tests.

## Phase 8: Site Grabber and offline website downloading

**Objective:** Offer a bounded, review-first crawler and define a constrained offline export, if it can be made safe and honest.

**Required features:** Grabber projects, same-origin default scope, depth/URL/file filters, canonicalization, deduplication, robots/policy handling, crawl pause/resume, candidate review, queue handoff, and optional static export.

**Prerequisites:** Phase 6 batch model, Phase 5 queues/scheduling, Phase 4 categories, permission/security review, and storage quota design.

**Reuse:** Batch parser, queue manager, repository, category rules, manager UI.

**New modules required:** Crawler, link extractor, project repository, crawl worker, scope policy, review UI, export/rewriter only if explicitly approved.

**Security implications:** Host permissions, SSRF-like navigation concerns, HTML/script rewriting, path traversal, unbounded crawl/storage, robots/legal policy, and malicious pages.

**Testing strategy:** Local crawl fixtures with cycles, redirects, canonical URLs, malicious HTML, cross-origin links, huge graphs, cancellation, quotas, and offline navigation.

**Acceptance criteria:** Scope and limits are visible; no candidate is downloaded outside policy; projects resume without duplicate traversal; the product does not call a constrained export a full website mirror.

**Dependencies:** Phases 4–6.

**Recommended branch:** `feat/site-grabber`

**Pull Request scope:** Crawl discovery and review first; static offline rewriting is a separate PR only after a security design is approved.

## Phase 9: Advanced network features and cross-browser completion

**Objective:** Close only the browser-supported portions of the remaining parity gap and make the release matrix dependable.

**Required features:** Per-engine limits/timeouts, browser capability reporting, Chrome/Edge/Firefox adapter completion, side-panel fallback, optional proxy investigation, localization, keyboard commands, permissions dashboard, and release compatibility suite.

**Prerequisites:** All prior phases that the specific feature depends on; explicit decision for each high-impact permission.

**Reuse:** Browser adapter, segmented engine, scheduler, theme system, message contracts, current build commands.

**New modules required:** Capability registry, commands adapter, locale catalog, permissions UX, browser test harness, optional proxy adapter.

**Security implications:** Proxy and host permissions are high impact; localization can hide permission wording errors; browser-specific APIs must fail closed and restore settings.

**Testing strategy:** Packaged install tests, API capability matrix, Chrome/Edge/Firefox release builds, permission grant/deny, service-worker/event-page restart, and regression suite.

**Acceptance criteria:** Release docs enumerate supported browser/version/API combinations; unsupported features are hidden or labelled; permission changes are reviewed; all baseline verification commands pass.

**Dependencies:** Phases 0–8 as applicable.

**Recommended branch:** `feat/cross-browser-completion`

**Pull Request scope:** One capability slice plus browser tests; do not bundle unrelated network or permission changes.

## Development standards

### Branch and commit workflow

- Start every change from an up-to-date `main` branch.
- Use focused branches such as `feat/queues-scheduler`, `fix/firefox-recovery`, or `docs/browser-feasibility`.
- Use Conventional Commits: `feat(queue): add named queue persistence`, `fix(engine): preserve terminal state`, `docs(roadmap): clarify browser limits`.
- No direct unreviewed changes to `main`; merge only through a reviewed pull request.

### Pull-request requirements

Every PR must include user impact, scope, source files, permissions changes, migration notes, browser targets, security considerations, test evidence, and known limitations. UI changes include screenshots or a short recording. New browser APIs include a compatibility table and graceful fallback behavior.

### Testing gates

- Unit tests for domain rules, sanitizers, parsers, queues, state transitions, and transfer algorithms.
- Integration tests for repository/queue/engine boundaries and background message handling.
- Browser-level tests for packaged Chrome, Edge, Firefox MV2, and any supported Firefox MV3 target.
- Manual tests for permissions, popup/side panel/full dashboard, worker restart, browser restart, and device sleep/wake where relevant.
- Run formatting, lint, typecheck, unit tests, and relevant browser builds before merge.

### Documentation and security gates

- Update the parity matrix when behavior or feasibility changes.
- Document new permissions before implementation and explain them in the UI.
- Redact credentials, signed URLs, cookies, personal paths, and downloaded content from logs/tests.
- Review content scripts, host access, proxy changes, HTML rewriting, path handling, and storage migrations as security-sensitive.
- Never claim segmentation, interception, scheduling reliability, offline mirroring, antivirus, or browser parity beyond verified acceptance criteria.
