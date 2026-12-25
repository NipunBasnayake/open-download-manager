# Contributing

Thank you for helping improve Open Download Manager.

## Development setup

1. Fork the repository and create a focused branch from `main`.
2. Install Node.js 24+ and npm 11+.
3. Run `npm install` and then `npm run dev`.
4. Before opening a pull request, run formatting verification, lint, type checking, tests, and both browser builds.

## Conventions

- Use strict TypeScript and keep browser-specific code behind an adapter or entrypoint boundary.
- Keep permissions minimal and explain any new permission in the pull request.
- Use Prettier formatting and ESLint rules already configured in the repository.
- Add deterministic unit tests for domain, queue, storage, or state-transition changes.
- Never commit credentials, signed URLs, generated `.output/` files, or user data.

## Branches and commits

Use short descriptive branches such as `feat/queue-retry`, `fix/firefox-manifest`, or `docs/setup`. Use Conventional Commits, for example `feat(queue): persist retry attempts` or `fix(ui): announce download errors`.

## Pull requests

Explain the user impact, implementation boundaries, permissions changes, and test evidence. Keep pull requests focused; split unrelated work. Include screenshots or a short recording for substantial UI changes and call out known browser limitations.

## Issues

Search existing issues first. Include browser/version, extension build target, reproduction steps, expected behavior, actual behavior, and sanitized logs. Do not post credentials, private URLs, or personal download data.
