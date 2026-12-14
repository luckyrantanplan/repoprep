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

## Docker

Build and run the production container:

```sh
docker build -t repofuse .
docker run --rm -p 8080:8080 repofuse
```

Open [http://localhost:8080](http://localhost:8080).
