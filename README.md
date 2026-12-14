# RepoFuse — Codebase Context Bundler

A React app for selecting project files and generating token-aware context bundles for LLM workflows.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Getting started

```sh
npm install
npm run dev
```

Vite prints the local development URL after startup.

## Production build

```sh
npm run build
npm run preview
```

The app source is in `src/`. Styling uses Tailwind CSS and icons come from `lucide-react`.

## Quality checks

```sh
npm test
npm run lint
npm run format:check
npm run build
```

Use `npm run format` to apply Prettier formatting. Tests use Vitest, React Testing Library, and jsdom.

## Project structure

- `src/core/` — bundle generation, file/exclusion helpers, settings, presets, and localization
- `src/components/` — entry screens, project/output panels, and dialogs
- `src/App.tsx` — application state and workflow orchestration

Settings, including the selected language and output options, are stored in browser local storage.

## Docker

Build and run the production container:

```sh
docker build -t repofuse .
docker run --rm -p 8080:8080 repofuse
```

Open [http://localhost:8080](http://localhost:8080).
