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

```text
src/
├── App.tsx                 # Application state and workflow orchestration
├── components/             # Entry screens, project/output panels, and dialogs
├── core/                   # Bundle generation, file/exclusion logic, settings, and localization
├── test/                   # Shared test setup
├── App.test.tsx            # Application workflow tests
└── index.css               # Global styles
docs/
└── architecture.md         # Architecture, data flow, and extension guide
```

See the [architecture and source guide](docs/architecture.md) for component and sequence diagrams,
state flow, module responsibilities, and guidance for extending the app.

Settings, including the selected language and output options, are stored in browser local storage.

## Docker

Build and run the production container:

```sh
docker build -t repofuse .
docker run --rm -p 8080:8080 repofuse
```

Open [http://localhost:8080](http://localhost:8080).
