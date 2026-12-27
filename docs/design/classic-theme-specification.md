# Classic theme specification

The Classic theme is an original Open Download Manager visual language: compact utility chrome, blue command emphasis, green transfer progress, neutral grey surfaces, clear tables, and an informative status bar. It must not copy IDM logos, icons, screenshots, proprietary assets, or exact branded artwork.

## Theme modes

The setting becomes a four-value preference:

- **Classic** — default; dense blue/grey utility interface with green progress.
- **Light** — current modern light surface treatment using the same semantic tokens.
- **Dark** — high-contrast dark surfaces using the same semantic tokens.
- **System** — follows `prefers-color-scheme` and updates when the preference changes.

All components consume semantic variables. No component should hard-code a theme-specific hex value.

## Semantic color tokens

### Classic

| Token | Value | Use |
|---|---|---|
| `--odm-bg` | `#eef1f5` | Application background |
| `--odm-surface` | `#ffffff` | Cards, dialogs, table body |
| `--odm-surface-muted` | `#e2e7ed` | Sidebar, inactive panels |
| `--odm-border` | `#b8c2cc` | Dividers and field borders |
| `--odm-text` | `#1d2733` | Primary text |
| `--odm-text-muted` | `#5c6875` | Secondary text/status hints |
| `--odm-primary` | `#1769aa` | Primary commands and selection |
| `--odm-primary-hover` | `#125588` | Hover/pressed primary |
| `--odm-accent` | `#2b82c9` | Links and focus accents |
| `--odm-progress` | `#299447` | Transfer progress |
| `--odm-progress-track` | `#cdd8d0` | Progress track |
| `--odm-success` | `#237a3b` | Complete/healthy state |
| `--odm-warning` | `#a56500` | Waiting/attention |
| `--odm-danger` | `#b3261e` | Failed/cancel action |
| `--odm-selection` | `#cfe5fb` | Selected table row |
| `--odm-focus` | `#005fcc` | Keyboard focus ring |

### Light

`--odm-bg: #f7f8fa`, `--odm-surface: #ffffff`, `--odm-surface-muted: #edf0f3`, `--odm-border: #d6dbe1`, `--odm-text: #17202a`, `--odm-text-muted: #66717d`, `--odm-primary: #1769aa`, `--odm-progress: #268a43`.

### Dark

`--odm-bg: #161a1f`, `--odm-surface: #20262d`, `--odm-surface-muted: #2a323b`, `--odm-border: #414b57`, `--odm-text: #edf2f7`, `--odm-text-muted: #aeb8c3`, `--odm-primary: #61a9e2`, `--odm-primary-hover: #8bc5ee`, `--odm-progress: #61c477`, `--odm-selection: #244c6d`.

Dark status colors must meet contrast requirements; never use green/red alone to communicate state.

## Typography

- System UI stack: `Segoe UI, Inter, Roboto, system-ui, sans-serif`.
- Body: 13px / 1.35; compact table text may use 12px but never below 11px.
- Toolbar labels: 12px medium.
- Page title: 18px semibold; section title: 14px semibold.
- Status bar: 11px / 1.3.
- Numerals for size, speed, and progress should use tabular figures.
- Use browser locale formatting for dates, sizes, and rates.

## Dimensions and density

- Popup width: 380–420px; minimum usable height 420px.
- Full manager minimum content width: 760px; at narrow widths switch to stacked cards.
- Toolbar: 36px high, 8px horizontal padding.
- Secondary toolbar/filter strip: 32px high.
- Sidebar: 208px expanded, 52px collapsed.
- Table header: 30px high; row: 44px default, 56px when a second metadata line is needed.
- Progress bar: 8px high in a row; 12px in details dialog.
- Status bar: 26px high.
- Default spacing scale: 4, 8, 12, 16, 24px.
- Focus ring: 2px with 2px offset; never remove it for mouse users.

## Application layout

```text
┌──────────────────────────────────────────────────────────────┐
│ App title / queue summary / window commands                  │ 36
├──────────────┬───────────────────────────────────────────────┤
│ Categories   │ Main toolbar: add, pause, resume, retry, ...  │ 36
│ Queues       ├───────────────────────────────────────────────┤
│ Saved views  │ Filter/search strip                           │ 32
│ Grabber      ├───────────────────────────────────────────────┤
│              │ Download list / empty / loading state         │
│              │                                               │
├──────────────┴───────────────────────────────────────────────┤
│ Selected count | active count | total speed | storage note   │ 26
└──────────────────────────────────────────────────────────────┘
```

The sidebar is a navigation aid, not a second source of truth. Filters are query state; downloads remain owned by the background service and repository.

## Download list table

Recommended columns:

1. Selection checkbox with an accessible group label.
2. Status/category icon with text alternative.
3. File name and host on a second line.
4. Progress bar and received/total bytes.
5. Speed and estimated remaining time when available.
6. Status/error text.
7. Queue/category.
8. Created/completed date.
9. Row actions: pause/resume, cancel, retry, details.

Rows must support keyboard navigation, context menus, multi-selection, and a details dialog. A complete item must not show a fake active speed; an unknown total must render an indeterminate progress state rather than `0%` presented as a measured value.

## Progress bars and statuses

- Queued: neutral track with “Queued” label.
- Starting: animated but determinate only when the browser reports bytes.
- Downloading: green fill, bytes and observed rate.
- Paused: amber/blue fill with “Paused” text.
- Complete: green fill and check icon.
- Interrupted/failed: red or amber state plus retryability.
- Cancelled: neutral muted state.

Use icon + text + color. Animation must stop for `prefers-reduced-motion`.

## Toolbars and menus

Primary commands are short and explicit: `Add`, `Pause`, `Resume`, `Cancel`, `Retry`, `Delete history`, `Open folder` only when the browser API supports it, `Settings`, and `Help`.

Context menus use a 4px radius, 28px minimum item height, a visible keyboard shortcut column where applicable, and a separator between lifecycle actions and destructive actions. Destructive commands require confirmation when they affect more than one item.

Toolbar customization is a future preference, so the initial implementation must keep a stable command registry and accessible labels even if the visual arrangement changes.

## Dialogs

Dialogs use a 480px maximum width by default and have:

- clear title and close button;
- concise explanation of browser limitations;
- labelled inputs and inline validation;
- primary action on the right, cancel on the left of it;
- focus trap and Escape handling;
- no hidden credential collection;
- explicit permission explanation before a browser permission request.

The download properties dialog must separate editable fields from read-only browser facts such as browser ID, timestamps, and browser-provided error code.

## Status bar

The status bar communicates durable facts, not transient implementation details:

`3 downloads | 1 active | 2.4 MB/s observed | Queue: Main | Browser-managed transfer`

Use a warning affordance for unknown totals, browser limitations, quota pressure, or a missed schedule. Never claim “accelerated” unless the segmented engine actually ran and reports its mode.

## Empty and loading states

Empty states are task-oriented:

- No downloads: `Paste a URL or use Download with Open Download Manager from a link.`
- No filtered matches: `No downloads match this filter.` with `Clear filters`.
- No queue items: `This queue is empty.` with `Add downloads`.
- Media unavailable: explain that protected or indirect streams are unsupported.

Loading states use skeleton rows or a compact spinner with a text label. Errors include retry and a non-sensitive explanation.

## Responsive surfaces

### Popup

Keep the URL input and active downloads above the fold. Show at most three recent rows and a stable `View all downloads` action. Do not put a dense table in the popup.

### Side panel

Use a 300–420px width layout with the same toolbar and compact list. The panel can retain browsing context but must degrade to a full manager tab where the browser lacks a side-panel API.

### Full dashboard

Use the full table, sidebar, multi-selection, filters, details dialog, batch review, queue management, and status bar. It is the primary surface for advanced features.

### In-page media panel

If implemented, inject a namespaced/shadow-root panel anchored near the detected media player. It must be dismissible, not cover controls by default, respect reduced motion, and communicate why a candidate is unsupported.

## Accessibility and localization requirements

- WCAG AA contrast target for text and controls.
- Full keyboard operation and visible focus.
- `aria-live` only for meaningful state changes, rate-limited.
- Screen-reader names for icons, progress, and status.
- No color-only status communication.
- Layout tested with 30–100% text expansion, pseudo-locale, and RTL where localization is introduced.
