# Open Download Manager

Open Download Manager is a free, open-source, privacy-first browser download manager. It uses each browser's native Downloads API and stores download metadata locally, with no account, ads, external backend, or premium tier.

## Goals

- Make everyday downloads easier to inspect, pause, resume, retry, and organize.
- Keep data local and permissions narrow.
- Provide a maintainable foundation for community contributions across Chrome, Edge, and Firefox.

## Current features

- Direct HTTP/HTTPS downloads through the browser Downloads API.
- Persisted download metadata and a concurrency-limited queue.
- Progress, state, category, timestamps, and browser error reporting.
- Pause, resume, cancel, retry, search, and status filters where the browser supports them.
- Compact popup, full manager dashboard, settings page, and link context-menu action.
- MIME-aware file categories for documents, images, video, audio, archives, software, and other files.
- Media workspace for supported direct video, audio, and image URLs, plus local creator-original imports.
- Light/dark/system theme setting and optional completion-notification permission.

## Branding and themes

Open Download Manager uses the official logo at
`public/icons/Open Download Manager Logo.png`. Its primary brand colour is `#1FEA1F` with
`#000000` logo foreground; derived semantic tokens cover hover, soft-surface, border, focus,
progress, active-navigation, and success states. The Classic theme is the default, while Light,
Dark, and System preserve the same brand colours over their respective surfaces.

Browser icons are generated from the original logo at 16, 32, 48, and 128 pixels. The 16px and
32px derivatives are also used as local favicons. WXT supplies the icon map to Chrome, Edge, and
Firefox builds without adding permissions or external branding requests.

## Screenshots

Screenshots will be added as the interface stabilizes. The extension can be previewed locally with the development command below.

## Technology

WXT 0.21, React 19, TypeScript 5.9, Vite 8, Tailwind CSS 4, Zustand 5, Dexie 4, Lucide React, Vitest 5, ESLint 10, and Prettier 3.

## Supported browsers

- Google Chrome and Microsoft Edge through Manifest V3.
- Mozilla Firefox through WXT's Manifest V2 compatibility target.

Firefox MV3 can be generated for experiments with `npm run build:firefox:mv3`, but the release build intentionally remains MV2 because Firefox uses background scripts/event pages rather than extension service workers.

## Local development

Requirements: Node.js 24+ and npm 11+.

```sh
npm install
npm run dev
```

WXT will create a development extension in `.output/`. Load the browser-specific directory as an unpacked extension, or use WXT's browser startup support when developing interactively.

Useful commands:

```sh
npm run format:check
npm run lint
npm run typecheck
npm run test
npm run build:chrome
npm run build:firefox
```

## Architecture

WXT entrypoints live in `entrypoints/`: the background worker owns browser events, the popup and manager are React pages, and options is the settings page. Reusable UI is in `src/components/`; domain models and typed message contracts are in `src/types/`; browser APIs are isolated behind `src/core/download-engine/`; queue and persistence live in `src/core/queue/` and `src/core/storage/`.

The initial engine deliberately delegates transfer work to the browser Downloads API. It does not claim segmented acceleration or guaranteed resume support when a remote server or browser cannot provide it.

## Media downloads

See [docs/features/media-downloads.md](docs/features/media-downloads.md) for supported formats, provider behavior, creator-original imports, and platform restrictions. Platform pages are not scraped and DRM, paywall, authentication, and watermark-removal bypasses are not supported.

## Roadmap

- Add richer history cleanup and export tools.
- Improve per-download filename and destination controls.
- Add optional native-engine adapter support without changing the browser-first default.
- Expand browser compatibility coverage and end-to-end tests.

## Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Bug reports, feature proposals, and documentation improvements are welcome.

## Privacy

Open Download Manager has no required account or hosted service. Download metadata and settings are kept in local IndexedDB. URLs are passed to the browser's native Downloads API to perform the requested download; the extension does not transmit them to an Open Download Manager server.

## License

Released under the [MIT License](LICENSE).
