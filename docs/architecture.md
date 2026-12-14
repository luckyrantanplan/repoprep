# RepoFuse Architecture and Source Guide

RepoFuse is a client-side React application. It reads files selected by the user in the browser,
applies selection and exclusion rules, and builds a Markdown, XML, or JSON context bundle. There is
no application server or upload step.

## Source layout

```text
src/
├── App.tsx
├── components/
│   ├── Dialogs.tsx
│   ├── EntryScreens.tsx
│   ├── OutputPanels.tsx
│   └── ProjectPanels.tsx
├── core/
│   ├── bundle.ts
│   ├── core.test.ts
│   ├── exclusions.ts
│   ├── files.ts
│   ├── i18n.ts
│   ├── presets.ts
│   ├── settings.ts
│   ├── translations.ts
│   └── types.ts
├── test/
│   └── setup.ts
├── App.test.tsx
├── index.css
└── main.tsx
```

| Area                                   | Responsibility                                                                                               |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `main.tsx`                             | Mounts the React application and imports global styles.                                                      |
| `App.tsx`                              | Owns workspace state, reads selected files, coordinates rules and output generation, and wires UI callbacks. |
| `components/EntryScreens.tsx`          | Landing and ready-to-download screens.                                                                       |
| `components/ProjectPanels.tsx`         | Smart exclusions, project file search/tree, and selection controls.                                          |
| `components/OutputPanels.tsx`          | Bundle settings and output preview/copy/download controls.                                                   |
| `components/Dialogs.tsx`               | File-content inspection and largest-files dialogs.                                                           |
| `core/types.ts`                        | Shared domain types and supported format/locale unions.                                                      |
| `core/files.ts`                        | Language detection, byte checks, token estimates, and number formatting.                                     |
| `core/exclusions.ts`                   | Default rules, custom pattern matching, binary extensions, and directory-tree formatting.                    |
| `core/bundle.ts`                       | Pure bundle serialization for Markdown, XML, and JSON.                                                       |
| `core/settings.ts`                     | Default settings and validated local-storage load/save.                                                      |
| `core/presets.ts`                      | Built-in prompt templates.                                                                                   |
| `core/i18n.ts`, `core/translations.ts` | English fallback and French message catalog.                                                                 |
| `*.test.ts(x)`                         | Focused tests for core logic and user-visible workflows.                                                     |

## Component and dependency diagram

The app shell owns the state and passes data plus callbacks to presentational components. Core
modules are kept independent of React so their behavior can be tested directly.

```mermaid
flowchart LR
  User[User]
  BrowserFiles[Browser file picker / drag and drop]
  Storage[(localStorage)]
  App[App.tsx<br/>state and orchestration]

  subgraph UI[React components]
    Entry[EntryScreens]
    Project[ProjectPanels]
    Output[OutputPanels]
    Dialogs[Dialogs]
  end

  subgraph Core[Core modules]
    Files[files.ts<br/>classification and estimates]
    Rules[exclusions.ts<br/>selection rules]
    Settings[settings.ts]
    I18n[i18n.ts + translations.ts]
    Bundle[bundle.ts<br/>Markdown / XML / JSON]
    Types[types.ts]
  end

  Download[Browser Blob download]

  User --> Entry
  User --> Project
  User --> Output
  User --> Dialogs
  Entry -->|actions| App
  Project -->|selection and rule changes| App
  Output -->|format and prompt options| App
  Dialogs -->|close / selection actions| App

  BrowserFiles --> App
  App --> Files
  App --> Rules
  App --> Bundle
  App --> I18n
  App <--> Settings
  Settings <--> Storage
  Bundle --> App
  App --> Output
  App --> Download
  Types -. shared contracts .-> App
  Types -. shared contracts .-> Core
```

## File selection and bundle sequence

```mermaid
sequenceDiagram
  actor User
  participant UI as Entry / Project UI
  participant App as App.tsx
  participant Browser as Browser file APIs
  participant Files as core/files.ts
  participant Rules as core/exclusions.ts
  participant Bundle as core/bundle.ts
  participant Output as OutputPanels

  User->>UI: Choose files/folder or drop files
  UI->>App: Invoke file-selection callback
  App->>Browser: Read File objects and relative paths
  Browser-->>App: File data
  loop Each selected file
    App->>Files: Check binary bytes, detect language, estimate tokens
    Files-->>App: File metadata and content classification
  end
  App->>App: Store workspace files
  App->>Rules: Evaluate binary, size, preset, and custom exclusions
  Rules-->>App: Selection state and exclusion reason
  App->>Bundle: Serialize selected files with current output options
  Bundle-->>App: Bundle text
  App->>Output: Render preview and statistics
  User->>Output: Copy or download
  Output->>App: Invoke copy/download callback
  App-->>User: Clipboard text or browser Blob download
```

## State and data flow

1. **Workspace ingestion:** File-picker and drag-and-drop paths converge in `App.tsx`. Directory
   selection preserves relative paths; drag-and-drop traversal handles nested directories when the
   browser exposes directory entries.
2. **File classification:** Files are represented as `WorkspaceFile` values. Binary extensions and
   suspicious bytes are skipped from text bundling. Text files receive a detected language and a
   heuristic token estimate.
3. **Rule evaluation:** `matchesExclusion` checks binary status, the size limit, enabled preset
   patterns, and user patterns. The UI derives `EvaluatedFile` values from workspace files and the
   current rules.
4. **User selection:** A manual checkbox override takes precedence over rule-based selection.
   Changing rules or clearing the override recalculates the effective selection; excluded files are
   not deleted from the workspace.
5. **Bundle generation:** Selected, non-binary files and output options are passed to
   `generateBundleOutput`. The generator applies optional tree, metadata, line-number, blank-line,
   and prompt settings.
6. **Output:** The generated text drives the preview and summary statistics. Copy uses the Clipboard
   API; download creates a temporary browser `Blob` URL.

The token figure is an estimate based on text length and punctuation, not a model-specific
tokenizer. It is intended for relative sizing and rough context-budget planning.

## Settings and privacy

`AppSettings` is persisted under `repofuse-settings-v1`. It includes the language, exclusions,
output format, and prompt/output options. Workspace file contents are held in application memory
only; they are not written to local storage. All file reading and bundle generation happen in the
browser.

Settings loaded from storage are checked field-by-field. Invalid or missing values fall back to
defaults. When adding a setting, update the `AppSettings` type, `createDefaultSettings`,
`loadSavedSettings`, the app state/persistence wiring, and the relevant tests.

## UI performance

Derived selections, file trees, bundle output, and output statistics are memoized in `App.tsx`.
Large output previews are truncated to 45,000 characters unless the user expands them. Keep costly
derived computations outside presentational components where practical.

## Extending the application

### Add an output format

1. Add the format to `OutputFormat` in `core/types.ts`.
2. Implement serialization in `generateBundleOutput` in `core/bundle.ts`.
3. Add a typed option to `FORMAT_OPTIONS` in `components/OutputPanels.tsx`.
4. Add focused serialization tests in `core/core.test.ts`.
5. Check settings validation in `core/settings.ts` and the output-format UI.

### Add an exclusion rule

Update the default preset or matching behavior in `core/exclusions.ts`, then test representative
matching and non-matching paths. Keep rule evaluation pure so it remains easy to verify without
rendering the UI.

### Change user-facing text

Use the English source string as the translation key. Add its French translation to
`core/translations.ts`; components receive the `t` function from the app shell.

## Development and verification

```sh
npm test
npm run lint
npm run format:check
npm run build
```

The CI workflow runs these checks on pushes and pull requests. UI tests use Vitest, jsdom, and React
Testing Library; core tests exercise serialization, exclusions, localization, and settings without
needing a browser.
