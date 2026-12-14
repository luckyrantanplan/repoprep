import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  Folder,
  FolderOpen,
  FileCode,
  FileText,
  FileJson,
  FileImage,
  Upload,
  FolderPlus,
  Trash2,
  Search,
  CheckSquare,
  Square,
  MinusSquare,
  ChevronRight,
  ChevronDown,
  SlidersHorizontal,
  Sparkles,
  Copy,
  Check,
  Download,
  Eye,
  X,
  AlertTriangle,
  Cpu,
  Layers,
  Terminal,
  FileWarning,
  Info,
  RefreshCw,
  Code2,
  BarChart3,
  Maximize2,
  Minimize2
} from 'lucide-react';

// ============================================================================
// CONSTANTS & SAMPLE PROJECT DATA
// ============================================================================

const BINARY_EXTENSIONS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'ico', 'bmp', 'tiff', 'svgz',
  'mp3', 'wav', 'ogg', 'flac', 'mp4', 'webm', 'avi', 'mov', 'mkv',
  'zip', 'tar', 'gz', 'tgz', 'bz2', '7z', 'rar', 'jar', 'war',
  'exe', 'dll', 'so', 'dylib', 'bin', 'dat', 'iso', 'dmg',
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
  'woff', 'woff2', 'ttf', 'otf', 'eot',
  'pyc', 'pyo', 'pyd', 'class', 'o', 'obj', 'a', 'lib', 'wasm',
  'sqlite', 'sqlite3', 'db', 'ds_store'
]);

const DEFAULT_EXCLUSION_PRESETS = [
  {
    id: 'node_modules',
    label: 'Dependencies (node_modules, venv, vendor)',
    enabled: true,
    patterns: ['node_modules/', '.venv/', 'venv/', '__pycache__/', 'vendor/', '.pnpm-store/']
  },
  {
    id: 'git_vcs',
    label: 'Version Control (.git, .svn, .hg)',
    enabled: true,
    patterns: ['.git/', '.svn/', '.hg/']
  },
  {
    id: 'build_dist',
    label: 'Build & Cache (dist, build, .next, coverage)',
    enabled: true,
    patterns: ['dist/', 'build/', '.next/', 'out/', 'coverage/', '.turbo/', '.cache/', 'target/']
  },
  {
    id: 'lockfiles',
    label: 'Lockfiles (package-lock.json, yarn.lock, etc.)',
    enabled: true,
    patterns: ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'Cargo.lock', 'poetry.lock', 'Gemfile.lock', 'composer.lock']
  },
  {
    id: 'env_secrets',
    label: 'Environment & Secrets (.env*, *.pem, *.key)',
    enabled: true,
    patterns: ['.env', '.env.local', '.env.production', '.env.development', '.pem', '.key', '.cert']
  },
  {
    id: 'minified',
    label: 'Minified & Source Maps (*.min.js, *.map)',
    enabled: true,
    patterns: ['.min.js', '.min.css', '.bundle.js', '.map']
  },
  {
    id: 'tests',
    label: 'Test Suites (*.test.*, *.spec.*, __tests__)',
    enabled: false,
    patterns: ['.test.', '.spec.', '__tests__/', '__mocks__/']
  },
  {
    id: 'dotfiles',
    label: 'Hidden Dotfiles & IDE (.vscode, .idea, .DS_Store)',
    enabled: false,
    patterns: ['.vscode/', '.idea/', '.DS_Store', '.eslintrc', '.prettierrc']
  }
];

const PROMPT_PRESETS = [
  {
    id: 'none',
    name: 'None (Raw Context)',
    position: 'prepend',
    text: ''
  },
  {
    id: 'review',
    name: 'Code Review & Bug Hunt',
    position: 'prepend',
    text: `You are a principal software engineer conducting a thorough code review. Analyze the attached codebase for:\n1. Critical bugs, race conditions, or edge-case crashes\n2. Security vulnerabilities or unsafe data handling\n3. Performance bottlenecks and unnecessary re-renders/allocations\n4. Actionable refactoring recommendations with concrete code examples.`
  },
  {
    id: 'architecture',
    name: 'Architecture & Refactoring',
    position: 'prepend',
    text: `Analyze the architecture, module boundaries, and data flow of this codebase. Identify tight coupling, duplicated logic, or scalability bottlenecks, and propose a clean, modular refactoring roadmap.`
  },
  {
    id: 'docs',
    name: 'Generate README & Docs',
    position: 'prepend',
    text: `Based strictly on the provided codebase, write a comprehensive, developer-friendly README.md covering: Project Overview, Architecture Diagram (Mermaid), Folder Structure, Setup & Installation, Configuration, and Key APIs/Components.`
  },
  {
    id: 'feature',
    name: 'Implement New Feature',
    position: 'append',
    text: `\n---\nTask: Using the existing conventions, types, and architecture from the codebase above, implement the following feature cleanly without breaking existing functionality:\n[DESCRIBE YOUR FEATURE HERE]`
  }
];

const SETTINGS_STORAGE_KEY = 'repofuse-settings-v1';

const FRENCH_TRANSLATIONS: Record<string, string> = {
  '100% Browser-Local': '100 % dans le navigateur',
  'Language': 'Langue',
  'Bundle local folders & codebases into clean, token-optimized LLM prompts':
    'Transformez des dossiers et projets locaux en prompts optimisés pour les LLM',
  'Select Folder': 'Choisir un dossier',
  'Add Folder': 'Ajouter un dossier',
  'Select Files': 'Choisir des fichiers',
  'Add Files': 'Ajouter des fichiers',
  'Simple View': 'Vue simplifiée',
  'Load Sample Project': 'Charger un projet exemple',
  Clear: 'Effacer',
  'Clear all files from workspace': 'Supprimer tous les fichiers de l’espace de travail',
  'Workspace cleared': 'Espace de travail effacé',
  'Drop a project folder or files here': 'Déposez un dossier de projet ou des fichiers ici',
  'Drop Folders or Files Here': 'Déposez des dossiers ou des fichiers ici',
  '100% client-side ingestion • Nested folders & smart exclusions preserved':
    'Importation entièrement locale • Dossiers imbriqués et exclusions intelligentes conservés',
  'lockfiles, and binaries while calculating real-time LLM token budgets.':
    'les fichiers de verrouillage et binaires, tout en estimant les jetons LLM en temps réel.',
  'Choose Local Folder': 'Choisir un dossier local',
  'Choose Individual Files': 'Choisir des fichiers individuels',
  'Try Sample Codebase': 'Essayer un projet exemple',
  'Smart Exclusions': 'Exclusions intelligentes',
  'Interactive tri-state file tree with instant glob filters, binary skipping & size guards.':
    'Arborescence interactive, filtres glob instantanés, exclusion des binaires et limite de taille.',
  'Markdown, XML & JSON': 'Markdown, XML et JSON',
  'Optimized structured templates including Claude CDATA XML and custom prompt wrappers.':
    'Formats structurés optimisés, dont le XML CDATA pour Claude et les prompts personnalisés.',
  'Token Estimates': 'Estimation des jetons',
  'Code-aware token estimates update as you select files to help track bundle size.':
    'L’estimation des jetons s’actualise lors de la sélection des fichiers.',
  'Your codebase is ready': 'Votre projet est prêt',
  'files selected': 'fichiers sélectionnés',
  'estimated tokens': 'jetons estimés',
  format: 'format',
  'Download': 'Télécharger',
  'Advance': 'Options avancées',
  'Reading local files...': 'Lecture des fichiers locaux...',
  'Smart Exclusions & Filters': 'Exclusions et filtres intelligents',
  'Dependencies (node_modules, venv, vendor)': 'Dépendances (node_modules, venv, vendor)',
  'Version Control (.git, .svn, .hg)': 'Contrôle de version (.git, .svn, .hg)',
  'Build & Cache (dist, build, .next, coverage)': 'Compilation et cache (dist, build, .next, coverage)',
  'Lockfiles (package-lock.json, yarn.lock, etc.)': 'Fichiers de verrouillage (package-lock.json, yarn.lock, etc.)',
  'Environment & Secrets (.env*, *.pem, *.key)': 'Environnement et secrets (.env*, *.pem, *.key)',
  'Minified & Source Maps (*.min.js, *.map)': 'Fichiers minifiés et source maps (*.min.js, *.map)',
  'Test Suites (*.test.*, *.spec.*, __tests__)': 'Tests (*.test.*, *.spec.*, __tests__)',
  'Hidden Dotfiles & IDE (.vscode, .idea, .DS_Store)': 'Fichiers cachés et IDE (.vscode, .idea, .DS_Store)',
  active: 'actifs',
  'Skip files larger than': 'Ignorer les fichiers de plus de',
  'Custom Exclude Patterns (comma-separated)': 'Motifs d’exclusion personnalisés (séparés par des virgules)',
  'Reset manual checkbox overrides to match rules': 'Réinitialiser les choix manuels selon les règles',
  'Sync rules': 'Appliquer les règles',
  'e.g. *.svg, migrations/, *.stories.tsx': 'ex. *.svg, migrations/, *.stories.tsx',
  'Project Files': 'Fichiers du projet',
  'Show excluded': 'Afficher les fichiers exclus',
  'Filter files by name or path...': 'Filtrer par nom ou chemin...',
  'Select All': 'Tout sélectionner',
  'Deselect All': 'Tout désélectionner',
  Expand: 'Développer',
  Collapse: 'Réduire',
  'No matching files found.': 'Aucun fichier correspondant.',
  'Click any file to inspect': 'Cliquez sur un fichier pour l’inspecter',
  'binary skipped': 'fichiers binaires ignorés',
  'Token Estimate': 'Estimation des jetons',
  'estimated tokens across': 'jetons estimés pour',
  files: 'fichiers',
  lines: 'lignes',
  'Largest Files': 'Fichiers les plus volumineux',
  'Format:': 'Format :',
  'Directory Tree': 'Arborescence',
  'File Metadata': 'Métadonnées des fichiers',
  'Line Numbers': 'Numéros de ligne',
  'Strip Blank Lines': 'Supprimer les lignes vides',
  'Prompt Instructions:': 'Instructions du prompt :',
  'None (Raw Context)': 'Aucune (contexte brut)',
  'Code Review & Bug Hunt': 'Revue de code et recherche de bugs',
  'Architecture & Refactoring': 'Architecture et refactorisation',
  'Generate README & Docs': 'Générer le README et la documentation',
  'Implement New Feature': 'Implémenter une fonctionnalité',
  'Placement:': 'Position :',
  'Prepend (Top)': 'Au début',
  'Append (Bottom)': 'À la fin',
  'Enter custom system instructions or prompt task to wrap around your codebase...':
    'Saisissez des instructions système ou une tâche à ajouter autour du code...',
  'Generated Context Output': 'Contexte généré',
  'Copied!': 'Copié !',
  'Copy to Clipboard': 'Copier dans le presse-papiers',
  'Download Bundle': 'Télécharger le contexte',
  'Showing first': 'Affichage des premiers',
  'characters for smooth UI performance. Copy & Download include the full':
    'caractères pour préserver les performances. La copie et le téléchargement incluent les',
  chars: 'caractères',
  'Render Full Preview': 'Afficher l’aperçu complet',
  'Full preview rendered': 'Aperçu complet affiché',
  'Truncate preview': 'Réduire l’aperçu',
  'No files selected for output': 'Aucun fichier sélectionné pour la sortie',
  'Check files or folders in the left project tree, or adjust your Smart Exclusion filters to include source files.':
    'Sélectionnez des fichiers ou dossiers dans l’arborescence, ou modifiez les exclusions pour inclure les fichiers source.',
  'Language:': 'Langue :',
  'Size:': 'Taille :',
  tokens: 'jetons',
  'Included in Bundle': 'Inclus dans le contexte',
  'Excluded (Click to Include)': 'Exclu (cliquer pour inclure)',
  'Top Token-Heavy Selected Files': 'Fichiers sélectionnés les plus volumineux en jetons',
  'of bundle tokens': 'des jetons du contexte',
  Exclude: 'Exclure',
  'Toggle all files in folder': 'Modifier la sélection du dossier',
  'Binary file automatically skipped': 'Fichier binaire ignoré automatiquement',
  'Exclude file': 'Exclure le fichier',
  'Include file': 'Inclure le fichier',
  'Large file': 'Fichier volumineux',
  'Preview file': 'Aperçu du fichier',
  'Loaded 1 file into workspace': '1 fichier chargé dans l’espace de travail',
  'Loaded {count} files into workspace': '{count} fichiers chargés dans l’espace de travail',
  'Some files could not be read.': 'Certains fichiers n’ont pas pu être lus.',
  'Loaded sample TypeScript project (acme-analytics)': 'Projet TypeScript exemple chargé (acme-analytics)',
  'Re-applied smart exclusion rules to all files': 'Règles d’exclusion réappliquées à tous les fichiers',
  'Copied {count} tokens to clipboard!': '{count} jetons copiés dans le presse-papiers !',
  'Clipboard copy failed. Try downloading the bundle instead.':
    'Échec de la copie. Essayez plutôt de télécharger le contexte.',
  'Downloaded {filename} ({size})': '{filename} téléchargé ({size})',
  'Could not save settings in this browser.': 'Impossible d’enregistrer les paramètres dans ce navigateur.',
  'Your code never leaves your browser.': 'Votre code ne quitte jamais votre navigateur.',
  'Automatically skips': 'Ignore automatiquement',
  'You are a principal software engineer conducting a thorough code review. Analyze the attached codebase for:\n1. Critical bugs, race conditions, or edge-case crashes\n2. Security vulnerabilities or unsafe data handling\n3. Performance bottlenecks and unnecessary re-renders/allocations\n4. Actionable refactoring recommendations with concrete code examples.':
    'Vous êtes ingénieur logiciel principal et effectuez une revue de code approfondie. Analysez le projet fourni afin de repérer :\n1. Les bugs critiques, conditions de concurrence ou plantages aux limites\n2. Les failles de sécurité et traitements de données risqués\n3. Les problèmes de performance et rendus ou allocations inutiles\n4. Des recommandations concrètes de refactorisation avec exemples de code.',
  'Analyze the architecture, module boundaries, and data flow of this codebase. Identify tight coupling, duplicated logic, or scalability bottlenecks, and propose a clean, modular refactoring roadmap.':
    'Analysez l’architecture, les frontières entre modules et les flux de données de ce projet. Repérez le couplage fort, la logique dupliquée et les limites de montée en charge, puis proposez une feuille de route de refactorisation modulaire.',
  'Based strictly on the provided codebase, write a comprehensive, developer-friendly README.md covering: Project Overview, Architecture Diagram (Mermaid), Folder Structure, Setup & Installation, Configuration, and Key APIs/Components.':
    'À partir du code fourni uniquement, rédigez un README.md complet et pratique couvrant : présentation du projet, diagramme d’architecture (Mermaid), structure des dossiers, installation, configuration et composants ou API principaux.',
  '\n---\nTask: Using the existing conventions, types, and architecture from the codebase above, implement the following feature cleanly without breaking existing functionality:\n[DESCRIBE YOUR FEATURE HERE]':
    '\n---\nTâche : en respectant les conventions, types et l’architecture du code ci-dessus, implémentez proprement la fonctionnalité suivante sans régression :\n[DÉCRIVEZ LA FONCTIONNALITÉ ICI]'
};

function loadSavedSettings() {
  const defaults = {
    language: 'en',
    exclusionPresets: DEFAULT_EXCLUSION_PRESETS,
    customPatterns: '',
    excludeLargeFiles: true,
    maxFileSizeKB: 500,
    showExcludedInTree: true,
    outputFormat: 'markdown',
    promptPresetId: 'none',
    promptPosition: 'prepend',
    customPromptText: '',
    includeTree: true,
    includeLineNumbers: false,
    includeMetadata: true,
    stripEmptyLines: false
  };

  try {
    const stored = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!stored) return defaults;

    const saved = JSON.parse(stored);
    if (!saved || typeof saved !== 'object') return defaults;

    const validOutputFormats = ['markdown', 'xml', 'json'];
    const validPromptPositions = ['prepend', 'append'];
    const savedPresets = Array.isArray(saved.exclusionPresets) ? saved.exclusionPresets : [];

    return {
      ...defaults,
      language: saved.language === 'fr' ? 'fr' : 'en',
      exclusionPresets: DEFAULT_EXCLUSION_PRESETS.map((preset) => {
        const savedPreset = savedPresets.find(
          (candidate) => candidate && typeof candidate === 'object' && candidate.id === preset.id
        );
        return {
          ...preset,
          enabled:
            typeof savedPreset?.enabled === 'boolean' ? savedPreset.enabled : preset.enabled
        };
      }),
      customPatterns: typeof saved.customPatterns === 'string' ? saved.customPatterns : defaults.customPatterns,
      excludeLargeFiles: typeof saved.excludeLargeFiles === 'boolean' ? saved.excludeLargeFiles : defaults.excludeLargeFiles,
      maxFileSizeKB:
        typeof saved.maxFileSizeKB === 'number' && Number.isFinite(saved.maxFileSizeKB) && saved.maxFileSizeKB >= 10
          ? saved.maxFileSizeKB
          : defaults.maxFileSizeKB,
      showExcludedInTree:
        typeof saved.showExcludedInTree === 'boolean' ? saved.showExcludedInTree : defaults.showExcludedInTree,
      outputFormat: validOutputFormats.includes(saved.outputFormat) ? saved.outputFormat : defaults.outputFormat,
      promptPresetId: PROMPT_PRESETS.some((preset) => preset.id === saved.promptPresetId)
        ? saved.promptPresetId
        : defaults.promptPresetId,
      promptPosition: validPromptPositions.includes(saved.promptPosition)
        ? saved.promptPosition
        : defaults.promptPosition,
      customPromptText: typeof saved.customPromptText === 'string' ? saved.customPromptText : defaults.customPromptText,
      includeTree: typeof saved.includeTree === 'boolean' ? saved.includeTree : defaults.includeTree,
      includeLineNumbers:
        typeof saved.includeLineNumbers === 'boolean' ? saved.includeLineNumbers : defaults.includeLineNumbers,
      includeMetadata: typeof saved.includeMetadata === 'boolean' ? saved.includeMetadata : defaults.includeMetadata,
      stripEmptyLines: typeof saved.stripEmptyLines === 'boolean' ? saved.stripEmptyLines : defaults.stripEmptyLines
    };
  } catch (error) {
    console.error('Failed to load saved settings:', error);
    return defaults;
  }
}

const SAMPLE_PROJECT_FILES = [
  {
    path: 'acme-analytics/package.json',
    content: JSON.stringify({
      name: 'acme-realtime-analytics',
      version: '2.4.0',
      private: true,
      scripts: {
        dev: 'vite --port 3000',
        build: 'tsc && vite build',
        test: 'vitest run'
      },
      dependencies: {
        react: '^19.0.0',
        'react-dom': '^19.0.0',
        zustand: '^5.0.2',
        zod: '^3.24.1'
      },
      devDependencies: {
        typescript: '^5.7.2',
        vite: '^6.0.3',
        vitest: '^2.1.8'
      }
    }, null, 2)
  },
  {
    path: 'acme-analytics/README.md',
    content: `# Acme Realtime Analytics Engine\n\nHigh-throughput browser event ingestion and live aggregation pipeline.\n\n## Features\n- Batched event queue with exponential backoff\n- Schema validation via Zod\n- Live metrics store powered by Zustand\n`
  },
  {
    path: 'acme-analytics/.env.example',
    content: `VITE_INGEST_ENDPOINT=https://ingest.acme.dev/v2/events\nVITE_FLUSH_INTERVAL_MS=2500\n`
  },
  {
    path: 'acme-analytics/.env.local',
    content: `VITE_INGEST_ENDPOINT=http://localhost:8787/v2/events\nVITE_API_SECRET=sk_live_998877665544332211\n`
  },
  {
    path: 'acme-analytics/src/types/events.ts',
    content: `import { z } from 'zod';\n\nexport const EventCategorySchema = z.enum([\n  'pageview',\n  'interaction',\n  'conversion',\n  'performance',\n  'error'\n]);\n\nexport type EventCategory = z.infer<typeof EventCategorySchema>;\n\nexport interface TelemetryEvent {\n  id: string;\n  category: EventCategory;\n  name: string;\n  timestamp: number;\n  sessionId: string;\n  properties: Record<string, string | number | boolean>;\n}\n\nexport interface BatchPayload {\n  batchId: string;\n  sentAt: number;\n  events: TelemetryEvent[];\n}\n`
  },
  {
    path: 'acme-analytics/src/core/EventQueue.ts',
    content: `import { BatchPayload, TelemetryEvent } from '../types/events';\n\nexport interface QueueOptions {\n  endpoint: string;\n  maxBatchSize?: number;\n  flushIntervalMs?: number;\n  maxRetries?: number;\n}\n\nexport class EventQueue {\n  private buffer: TelemetryEvent[] = [];\n  private timer: ReturnType<typeof setInterval> | null = null;\n  private readonly maxBatchSize: number;\n  private readonly flushIntervalMs: number;\n  private readonly maxRetries: number;\n  private readonly endpoint: string;\n\n  constructor(options: QueueOptions) {\n    this.endpoint = options.endpoint;\n    this.maxBatchSize = options.maxBatchSize ?? 25;\n    this.flushIntervalMs = options.flushIntervalMs ?? 2500;\n    this.maxRetries = options.maxRetries ?? 3;\n  }\n\n  public start(): void {\n    if (this.timer) return;\n    this.timer = setInterval(() => {\n      void this.flush();\n    }, this.flushIntervalMs);\n  }\n\n  public stop(): void {\n    if (this.timer) {\n      clearInterval(this.timer);\n      this.timer = null;\n    }\n  }\n\n  public enqueue(event: TelemetryEvent): void {\n    this.buffer.push(event);\n    if (this.buffer.length >= this.maxBatchSize) {\n      void this.flush();\n    }\n  }\n\n  public async flush(): Promise<boolean> {\n    if (this.buffer.length === 0) return true;\n\n    const batch = this.buffer.splice(0, this.maxBatchSize);\n    const payload: BatchPayload = {\n      batchId: crypto.randomUUID(),\n      sentAt: Date.now(),\n      events: batch,\n    };\n\n    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {\n      try {\n        const response = await fetch(this.endpoint, {\n          method: 'POST',\n          headers: { 'Content-Type': 'application/json' },\n          body: JSON.stringify(payload),\n          keepalive: true,\n        });\n\n        if (response.ok) return true;\n        if (response.status >= 400 && response.status < 500) break;\n      } catch {\n        // Network failure; retry with exponential backoff\n      }\n      await new Promise((res) => setTimeout(res, Math.pow(2, attempt) * 250));\n    }\n\n    // Re-queue failed events at the front\n    this.buffer.unshift(...batch);\n    return false;\n  }\n}\n`
  },
  {
    path: 'acme-analytics/src/store/useMetricsStore.ts',
    content: `import { create } from 'zustand';\nimport { TelemetryEvent } from '../types/events';\n\ninterface MetricsState {\n  totalEvents: number;\n  errorCount: number;\n  recentEvents: TelemetryEvent[];\n  recordEvent: (event: TelemetryEvent) => void;\n  reset: () => void;\n}\n\nexport const useMetricsStore = create<MetricsState>((set) => ({\n  totalEvents: 0,\n  errorCount: 0,\n  recentEvents: [],\n  recordEvent: (event) =>\n    set((state) => ({\n      totalEvents: state.totalEvents + 1,\n      errorCount: state.errorCount + (event.category === 'error' ? 1 : 0),\n      recentEvents: [event, ...state.recentEvents].slice(0, 50),\n    })),\n  reset: () => set({ totalEvents: 0, errorCount: 0, recentEvents: [] }),\n}));\n`
  },
  {
    path: 'acme-analytics/src/core/EventQueue.test.ts',
    content: `import { describe, it, expect, vi } from 'vitest';\nimport { EventQueue } from './EventQueue';\n\ndescribe('EventQueue', () => {\n  it('flushes immediately when maxBatchSize is reached', async () => {\n    const fetchMock = vi.fn().mockResolvedValue({ ok: true });\n    vi.stubGlobal('fetch', fetchMock);\n\n    const queue = new EventQueue({ endpoint: 'https://test.local', maxBatchSize: 2 });\n    queue.enqueue({ id: '1', category: 'pageview', name: '/home', timestamp: 1, sessionId: 's1', properties: {} });\n    expect(fetchMock).not.toHaveBeenCalled();\n\n    queue.enqueue({ id: '2', category: 'pageview', name: '/docs', timestamp: 2, sessionId: 's1', properties: {} });\n    expect(fetchMock).toHaveBeenCalledTimes(1);\n  });\n});\n`
  },
  {
    path: 'acme-analytics/package-lock.json',
    content: `{\n  "name": "acme-realtime-analytics",\n  "lockfileVersion": 3,\n  "requires": true,\n  "packages": {\n    "": { "name": "acme-realtime-analytics", "version": "2.4.0" }\n  }\n}\n`
  }
];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Estimates LLM token count using a calibrated code-aware heuristic.
 * Code tends to tokenize at ~3.5-3.8 chars per token due to punctuation & operators.
 */
function estimateTokens(text) {
  if (!text) return 0;
  const charCount = text.length;
  // Count punctuation/brackets/newlines which often form standalone tokens in BPE
  const symbolMatches = text.match(/[{}()[\].,:;=<>/\\|&!?+\-*~^%$#@`"'\n]/g);
  const symbolCount = symbolMatches ? symbolMatches.length : 0;
  return Math.max(1, Math.ceil((charCount + symbolCount * 0.45) / 3.85));
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatNumber(num) {
  if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
}

function getLanguageFromPath(filepath) {
  const name = filepath.split('/').pop()?.toLowerCase() || '';
  if (name === 'dockerfile') return 'dockerfile';
  if (name === 'makefile') return 'makefile';
  const ext = name.includes('.') ? name.split('.').pop() : '';
  const map = {
    js: 'javascript', jsx: 'jsx', mjs: 'javascript', cjs: 'javascript',
    ts: 'typescript', tsx: 'tsx', mts: 'typescript',
    py: 'python', pyw: 'python',
    rs: 'rust', go: 'go', java: 'java', kt: 'kotlin', swift: 'swift',
    c: 'c', h: 'c', cpp: 'cpp', cc: 'cpp', hpp: 'cpp', cs: 'csharp',
    rb: 'ruby', php: 'php', lua: 'lua', r: 'r', scala: 'scala', dart: 'dart',
    html: 'html', htm: 'html', css: 'css', scss: 'scss', sass: 'sass', less: 'less',
    json: 'json', jsonc: 'json', yaml: 'yaml', yml: 'yaml', toml: 'toml', xml: 'xml',
    md: 'markdown', mdx: 'markdown', txt: 'text',
    sh: 'bash', bash: 'bash', zsh: 'bash', ps1: 'powershell',
    sql: 'sql', graphql: 'graphql', gql: 'graphql', prisma: 'prisma',
    vue: 'vue', svelte: 'svelte', astro: 'astro', env: 'dotenv'
  };
  return map[ext] || ext || 'text';
}

function isBinaryFilename(filepath) {
  const name = filepath.split('/').pop()?.toLowerCase() || '';
  const ext = name.includes('.') ? name.split('.').pop() : '';
  return BINARY_EXTENSIONS.has(ext);
}

function hasBinaryBytes(buffer) {
  const bytes = new Uint8Array(buffer.slice(0, 4096));
  let suspicious = 0;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 0) return true; // Null byte is definitive for binary
    if (b < 7 || (b > 14 && b < 32)) suspicious++;
  }
  return bytes.length > 0 && suspicious / bytes.length > 0.15;
}

/**
 * Checks whether a file path matches active exclusion rules.
 */
function matchesExclusion(file, presets, customPatternsRaw, excludeLargeFiles, maxFileSizeBytes) {
  if (file.isBinary) return { excluded: true, reason: 'Binary file' };
  if (excludeLargeFiles && file.size > maxFileSizeBytes) {
    return { excluded: true, reason: `Exceeds ${formatBytes(maxFileSizeBytes)}` };
  }

  const lowerPath = file.path.toLowerCase();
  const segments = lowerPath.split('/');
  const fileName = segments[segments.length - 1];

  // Check preset rules
  for (const preset of presets) {
    if (!preset.enabled) continue;
    for (const pat of preset.patterns) {
      const p = pat.toLowerCase();
      if (p.endsWith('/')) {
        const dirName = p.slice(0, -1);
        if (segments.slice(0, -1).includes(dirName)) {
          return { excluded: true, reason: preset.label };
        }
      } else if (p.startsWith('.env')) {
        if (fileName === p || fileName.startsWith('.env.')) {
          return { excluded: true, reason: preset.label };
        }
      } else if (p.startsWith('.')) {
        if (fileName.endsWith(p) || fileName === p || fileName.includes(p)) {
          return { excluded: true, reason: preset.label };
        }
      } else {
        if (fileName === p || lowerPath.includes(p)) {
          return { excluded: true, reason: preset.label };
        }
      }
    }
  }

  // Check user custom comma/newline separated patterns
  if (customPatternsRaw.trim()) {
    const customList = customPatternsRaw
      .split(/[\n,]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    for (const rawPat of customList) {
      const cleanPat = rawPat.replace(/^\*+/, '');
      if (!cleanPat) continue;
      if (cleanPat.endsWith('/')) {
        const dir = cleanPat.slice(0, -1);
        if (segments.slice(0, -1).includes(dir)) {
          return { excluded: true, reason: `Custom: ${rawPat}` };
        }
      } else if (lowerPath.includes(cleanPat) || fileName.endsWith(cleanPat)) {
        return { excluded: true, reason: `Custom: ${rawPat}` };
      }
    }
  }

  return { excluded: false, reason: null };
}

/**
 * Generates an ASCII directory tree string from a list of included file paths.
 */
function buildAsciiTree(paths) {
  if (paths.length === 0) return '(empty)';
  const root = {};

  for (const fullPath of paths) {
    const parts = fullPath.split('/').filter(Boolean);
    let curr = root;
    parts.forEach((part, idx) => {
      if (!curr[part]) {
        curr[part] = idx === parts.length - 1 ? null : {};
      }
      if (curr[part] !== null) {
        curr = curr[part];
      }
    });
  }

  const lines = [];
  function renderNode(node, prefix = '') {
    const entries = Object.keys(node).sort((a, b) => {
      const aIsDir = node[a] !== null;
      const bIsDir = node[b] !== null;
      if (aIsDir !== bIsDir) return aIsDir ? -1 : 1;
      return a.localeCompare(b);
    });

    entries.forEach((key, index) => {
      const isLast = index === entries.length - 1;
      const connector = isLast ? '└── ' : '├── ';
      const isDir = node[key] !== null;
      lines.push(`${prefix}${connector}${key}${isDir ? '/' : ''}`);
      if (isDir) {
        renderNode(node[key], prefix + (isLast ? '    ' : '│   '));
      }
    });
  }

  renderNode(root);
  return lines.join('\n');
}

/**
 * Builds a hierarchical tree structure for the interactive UI file explorer.
 */
function buildHierarchicalTree(files, searchQuery) {
  const query = searchQuery.trim().toLowerCase();
  const filteredFiles = query
    ? files.filter((f) => f.path.toLowerCase().includes(query))
    : files;

  const root = {
    name: 'root',
    path: '',
    type: 'folder',
    children: {},
    files: []
  };

  for (const file of filteredFiles) {
    const parts = file.path.split('/').filter(Boolean);
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isFile = i === parts.length - 1;
      const currentPath = parts.slice(0, i + 1).join('/');

      if (isFile) {
        current.files.push(file);
      } else {
        if (!current.children[part]) {
          current.children[part] = {
            name: part,
            path: currentPath,
            type: 'folder',
            children: {},
            files: []
          };
        }
        current = current.children[part];
      }
    }
  }

  // Compute aggregated stats & tri-state selection recursively
  function finalizeNode(node) {
    const subFolders = Object.values(node.children)
      .map(finalizeNode)
      .sort((a, b) => a.name.localeCompare(b.name));

    const sortedFiles = [...node.files].sort((a, b) => a.name.localeCompare(b.name));

    let totalFiles = 0;
    let selectedFiles = 0;
    let totalTokens = 0;
    let selectedTokens = 0;
    let totalSize = 0;

    for (const folder of subFolders) {
      totalFiles += folder.totalFiles;
      selectedFiles += folder.selectedFiles;
      totalTokens += folder.totalTokens;
      selectedTokens += folder.selectedTokens;
      totalSize += folder.totalSize;
    }

    for (const f of sortedFiles) {
      if (!f.isBinary) {
        totalFiles += 1;
        totalTokens += f.tokens;
        totalSize += f.size;
        if (f.selected) {
          selectedFiles += 1;
          selectedTokens += f.tokens;
        }
      }
    }

    let checkState = 'unchecked';
    if (totalFiles > 0 && selectedFiles === totalFiles) {
      checkState = 'checked';
    } else if (selectedFiles > 0) {
      checkState = 'indeterminate';
    }

    return {
      ...node,
      subFolders,
      sortedFiles,
      totalFiles,
      selectedFiles,
      totalTokens,
      selectedTokens,
      totalSize,
      checkState
    };
  }

  return finalizeNode(root);
}

/**
 * Recursively extracts files from dropped DataTransferItems (supports nested directories).
 */
type FileSystemEntryLike = {
  name: string;
  isFile: boolean;
  isDirectory: boolean;
  file?: (successCallback: (file: File) => void, errorCallback?: () => void) => void;
  createReader?: () => {
    readEntries: (
      successCallback: (entries: FileSystemEntryLike[]) => void,
      errorCallback?: () => void,
    ) => void;
  };
};

type DataTransferItemWithEntry = DataTransferItem & {
  webkitGetAsEntry?: () => FileSystemEntryLike | null;
};

function getFilePath(file: File): string {
  return (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
}

async function extractFilesFromDataTransfer(
  dataTransfer: DataTransfer,
): Promise<Array<{ file: File; path: string }>> {
  const items = Array.from(dataTransfer.items);
  const collected: Array<{ file: File; path: string }> = [];

  async function traverseEntry(entry: FileSystemEntryLike, basePath = ''): Promise<void> {
    if (!entry) return;
    if (entry.isFile && entry.file) {
      await new Promise<void>((resolve) => {
        entry.file?.(
          (file) => {
            const relPath = basePath ? `${basePath}/${file.name}` : file.name;
            collected.push({ file, path: relPath });
            resolve();
          },
          () => resolve()
        );
      });
    } else if (entry.isDirectory && entry.createReader) {
      const reader = entry.createReader();
      const dirPath = basePath ? `${basePath}/${entry.name}` : entry.name;

      const readAllEntries = async () => {
        const batch = await new Promise<FileSystemEntryLike[]>((resolve) => {
          reader.readEntries((entries) => resolve(entries), () => resolve([]));
        });
        if (batch.length > 0) {
          for (const child of batch) {
            await traverseEntry(child, dirPath);
          }
          await readAllEntries();
        }
      };

      await readAllEntries();
    }
  }

  const entries = items
    .map((item) => (item as DataTransferItemWithEntry).webkitGetAsEntry?.() ?? null)
    .filter((entry): entry is FileSystemEntry => entry !== null);

  if (entries.length > 0) {
    for (const entry of entries) {
      await traverseEntry(entry, '');
    }
  } else {
    for (const file of Array.from(dataTransfer.files || [])) {
      collected.push({
        file,
        path: getFilePath(file)
      });
    }
  }

  return collected;
}

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  // Workspace file state: array of { id, path, name, size, content, tokens, language, isBinary, manualOverride }
  const [files, setFiles] = useState([]);
  const [showAdvancedControls, setShowAdvancedControls] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isIngesting, setIsIngesting] = useState(false);

  const [savedSettings] = useState(loadSavedSettings);
  const [language, setLanguage] = useState(savedSettings.language);
  const t = useCallback(
    (text) => (language === 'fr' ? FRENCH_TRANSLATIONS[text] ?? text : text),
    [language]
  );

  const handleLanguageChange = (nextLanguage) => {
    const preset = PROMPT_PRESETS.find((item) => item.id === promptPresetId);
    if (preset) {
      const currentPresetText =
        language === 'fr' ? FRENCH_TRANSLATIONS[preset.text] ?? preset.text : preset.text;
      if (customPromptText === currentPresetText) {
        setCustomPromptText(
          nextLanguage === 'fr' ? FRENCH_TRANSLATIONS[preset.text] ?? preset.text : preset.text
        );
      }
    }
    setLanguage(nextLanguage);
  };

  // Exclusion & filter rules
  const [exclusionPresets, setExclusionPresets] = useState(savedSettings.exclusionPresets);
  const [customPatterns, setCustomPatterns] = useState(savedSettings.customPatterns);
  const [excludeLargeFiles, setExcludeLargeFiles] = useState(savedSettings.excludeLargeFiles);
  const [maxFileSizeKB, setMaxFileSizeKB] = useState(savedSettings.maxFileSizeKB);
  const [showExcludedInTree, setShowExcludedInTree] = useState(savedSettings.showExcludedInTree);
  const [treeSearch, setTreeSearch] = useState('');
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [exclusionsExpanded, setExclusionsExpanded] = useState(true);

  // Output format & prompt engineering options
  const [outputFormat, setOutputFormat] = useState(savedSettings.outputFormat);
  const [promptPresetId, setPromptPresetId] = useState(savedSettings.promptPresetId);
  const [promptPosition, setPromptPosition] = useState(savedSettings.promptPosition);
  const [customPromptText, setCustomPromptText] = useState(savedSettings.customPromptText);
  const [includeTree, setIncludeTree] = useState(savedSettings.includeTree);
  const [includeLineNumbers, setIncludeLineNumbers] = useState(savedSettings.includeLineNumbers);
  const [includeMetadata, setIncludeMetadata] = useState(savedSettings.includeMetadata);
  const [stripEmptyLines, setStripEmptyLines] = useState(savedSettings.stripEmptyLines);

  // UI modals, previews & notifications
  const [previewFile, setPreviewFile] = useState(null);
  const [showTopFilesModal, setShowTopFilesModal] = useState(false);
  const [showFullOutput, setShowFullOutput] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);

  const showToast = useCallback((msg, type = 'success') => {
    setToastMessage({ msg, type });
    setTimeout(() => {
      setToastMessage((prev) => (prev?.msg === msg ? null : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title =
      language === 'fr'
        ? 'RepoFuse — Générateur de contexte de code'
        : 'RepoFuse — Codebase Context Bundler';
  }, [language]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({
          language,
          exclusionPresets,
          customPatterns,
          excludeLargeFiles,
          maxFileSizeKB,
          showExcludedInTree,
          outputFormat,
          promptPresetId,
          promptPosition,
          customPromptText,
          includeTree,
          includeLineNumbers,
          includeMetadata,
          stripEmptyLines
        })
      );
    } catch (error) {
      console.error('Failed to save settings:', error);
      showToast(t('Could not save settings in this browser.'), 'error');
    }
  }, [
    language,
    exclusionPresets,
    customPatterns,
    excludeLargeFiles,
    maxFileSizeKB,
    showExcludedInTree,
    outputFormat,
    promptPresetId,
    promptPosition,
    customPromptText,
    includeTree,
    includeLineNumbers,
    includeMetadata,
    stripEmptyLines,
    t,
    showToast
  ]);

  // Re-evaluate exclusion rules whenever rules or files change (respecting manual user overrides)
  const evaluatedFiles = useMemo(() => {
    const maxBytes = maxFileSizeKB * 1024;
    return files.map((f) => {
      const ruleCheck = matchesExclusion(f, exclusionPresets, customPatterns, excludeLargeFiles, maxBytes);
      const selected = f.isBinary
        ? false
        : f.manualOverride !== null && f.manualOverride !== undefined
        ? f.manualOverride
        : !ruleCheck.excluded;

      return {
        ...f,
        selected,
        excludedByRule: ruleCheck.excluded,
        exclusionReason: ruleCheck.reason
      };
    });
  }, [files, exclusionPresets, customPatterns, excludeLargeFiles, maxFileSizeKB]);

  // Process uploaded File objects
  const ingestFileItems = useCallback(
    async (items) => {
      if (!items || items.length === 0) return;
      setIsIngesting(true);

      try {
        const processed = [];
        const newFolders = new Set(expandedFolders);

        for (const { file, path } of items) {
          const cleanPath = path.replace(/^\/+/, '');
          const name = cleanPath.split('/').pop() || file.name;
          const byExtBinary = isBinaryFilename(cleanPath);

          // Track folder paths to auto-expand top levels
          const parts = cleanPath.split('/');
          if (parts.length > 1) {
            newFolders.add(parts[0]);
            if (parts.length > 2) {
              newFolders.add(`${parts[0]}/${parts[1]}`);
            }
          }

          if (byExtBinary) {
            processed.push({
              id: cleanPath,
              path: cleanPath,
              name,
              size: file.size,
              content: '',
              tokens: 0,
              language: 'binary',
              isBinary: true,
              manualOverride: null
            });
            continue;
          }

          // Read up to 2MB safely; inspect bytes for null/binary content
          const buffer = await file.arrayBuffer();
          const binaryContent = hasBinaryBytes(buffer);

          if (binaryContent) {
            processed.push({
              id: cleanPath,
              path: cleanPath,
              name,
              size: file.size,
              content: '',
              tokens: 0,
              language: 'binary',
              isBinary: true,
              manualOverride: null
            });
          } else {
            const decoder = new TextDecoder('utf-8', { fatal: false });
            const text = decoder.decode(buffer);
            processed.push({
              id: cleanPath,
              path: cleanPath,
              name,
              size: file.size,
              content: text,
              tokens: estimateTokens(text),
              language: getLanguageFromPath(cleanPath),
              isBinary: false,
              manualOverride: null
            });
          }
        }

        setFiles((prev) => {
          const map = new Map(prev.map((f) => [f.path, f]));
          for (const item of processed) {
            map.set(item.path, item);
          }
          return Array.from(map.values());
        });

        setExpandedFolders(newFolders);
        showToast(
          processed.length === 1
            ? t('Loaded 1 file into workspace')
            : t('Loaded {count} files into workspace').replace('{count}', String(processed.length))
        );
      } catch (err) {
        console.error('Error ingesting files:', err);
        showToast(t('Some files could not be read.'), 'error');
      } finally {
        setIsIngesting(false);
      }
    },
    [expandedFolders, showToast]
  );

  // Load built-in sample project
  const handleLoadSample = useCallback(() => {
    const sampleItems = SAMPLE_PROJECT_FILES.map((item) => {
      const name = item.path.split('/').pop();
      return {
        id: item.path,
        path: item.path,
        name,
        size: new Blob([item.content]).size,
        content: item.content,
        tokens: estimateTokens(item.content),
        language: getLanguageFromPath(item.path),
        isBinary: false,
        manualOverride: null
      };
    });

    setFiles(sampleItems);
    setExpandedFolders(
      new Set([
        'acme-analytics',
        'acme-analytics/src',
        'acme-analytics/src/core',
        'acme-analytics/src/store',
        'acme-analytics/src/types'
      ])
    );
    showToast(t('Loaded sample TypeScript project (acme-analytics)'));
  }, [showToast, t]);

  // File input change handlers
  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList: File[] = Array.from(e.target.files ?? []);
    const mapped = fileList.map((file) => ({
      file,
      path: getFilePath(file)
    }));
    await ingestFileItems(mapped);
    e.target.value = '';
  };

  // Drag and drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const items = await extractFilesFromDataTransfer(e.dataTransfer);
    await ingestFileItems(items);
  };

  // Toggle single file inclusion
  const toggleFileSelection = useCallback((filePath) => {
    setFiles((prev) =>
      prev.map((f) => {
        if (f.path !== filePath || f.isBinary) return f;
        // Compute current effective selection
        const currentSelected = evaluatedFiles.find((ef) => ef.path === filePath)?.selected ?? false;
        return {
          ...f,
          manualOverride: !currentSelected
        };
      })
    );
  }, [evaluatedFiles]);

  // Toggle all files inside a folder path
  const toggleFolderSelection = useCallback((folderPath, currentCheckState) => {
    const targetSelected = currentCheckState !== 'checked';
    const prefix = `${folderPath}/`;
    setFiles((prev) =>
      prev.map((f) => {
        if (f.isBinary) return f;
        if (f.path.startsWith(prefix)) {
          return {
            ...f,
            manualOverride: targetSelected
          };
        }
        return f;
      })
    );
  }, []);

  // Bulk select / deselect all
  const handleSelectAll = (selectValue) => {
    setFiles((prev) =>
      prev.map((f) => (f.isBinary ? f : { ...f, manualOverride: selectValue }))
    );
  };

  // Reset overrides so smart exclusions apply cleanly
  const handleReapplyRules = () => {
    setFiles((prev) => prev.map((f) => ({ ...f, manualOverride: null })));
    showToast(t('Re-applied smart exclusion rules to all files'));
  };

  // Expand / collapse folders
  const toggleFolderExpand = (folderPath) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderPath)) next.delete(folderPath);
      else next.add(folderPath);
      return next;
    });
  };

  const handleExpandAllFolders = () => {
    const allDirs = new Set();
    files.forEach((f) => {
      const parts = f.path.split('/');
      for (let i = 1; i < parts.length; i++) {
        allDirs.add(parts.slice(0, i).join('/'));
      }
    });
    setExpandedFolders(allDirs);
  };

  const handleCollapseAllFolders = () => {
    setExpandedFolders(new Set());
  };

  // Handle prompt preset selection
  const handleSelectPromptPreset = (presetId) => {
    setPromptPresetId(presetId);
    const found = PROMPT_PRESETS.find((p) => p.id === presetId);
    if (found) {
      setPromptPosition(found.position);
      setCustomPromptText(t(found.text));
    }
  };

  // Visible files in tree (optionally hiding excluded files)
  const visibleTreeFiles = useMemo(() => {
    return showExcludedInTree
      ? evaluatedFiles
      : evaluatedFiles.filter((f) => f.selected);
  }, [evaluatedFiles, showExcludedInTree]);

  // Hierarchical tree model
  const fileTree = useMemo(
    () => buildHierarchicalTree(visibleTreeFiles, treeSearch),
    [visibleTreeFiles, treeSearch]
  );

  // Selected files for bundling
  const selectedFiles = useMemo(
    () =>
      evaluatedFiles
        .filter((f) => f.selected && !f.isBinary)
        .sort((a, b) => a.path.localeCompare(b.path)),
    [evaluatedFiles]
  );

  // Transform individual file content according to user options
  const formatFileBody = useCallback(
    (rawContent) => {
      let lines = rawContent.split(/\r?\n/);
      if (stripEmptyLines) {
        lines = lines.filter((line) => line.trim().length > 0);
      }
      if (includeLineNumbers) {
        const padWidth = String(lines.length).length;
        lines = lines.map((line, idx) => `${String(idx + 1).padStart(padWidth, ' ')} | ${line}`);
      }
      return lines.join('\n');
    },
    [stripEmptyLines, includeLineNumbers]
  );

  // Generate the concatenated bundle output
  const bundledOutput = useMemo(() => {
    if (selectedFiles.length === 0) return '';

    const asciiTree = includeTree ? buildAsciiTree(selectedFiles.map((f) => f.path)) : '';
    const totalTokensRaw = selectedFiles.reduce((acc, f) => acc + f.tokens, 0);
    const totalBytes = selectedFiles.reduce((acc, f) => acc + f.size, 0);
    const trimmedPrompt = customPromptText.trim();

    let body = '';

    if (outputFormat === 'markdown') {
      const sections = [];

      if (includeTree) {
        sections.push(`## Repository Structure\n\n\`\`\`text\n${asciiTree}\n\`\`\``);
      }

      const fileBlocks = selectedFiles.map((file) => {
        const processed = formatFileBody(file.content);
        const lineCount = file.content.split(/\r?\n/).length;
        const meta = includeMetadata
          ? `\n> *Language: \`${file.language}\` • Lines: ${lineCount} • Size: ${formatBytes(file.size)} • ~${formatNumber(file.tokens)} tokens*\n`
          : '';
        // Use 4 backticks if content contains triple backticks
        const fence = processed.includes('```') ? '````' : '```';
        return `### \`${file.path}\`${meta}\n${fence}${file.language}\n${processed}\n${fence}`;
      });

      sections.push(`## Source Files (${selectedFiles.length})\n\n${fileBlocks.join('\n\n')}`);
      body = sections.join('\n\n---\n\n');
    } else if (outputFormat === 'xml') {
      const xmlLines = ['<codebase>'];

      if (includeMetadata) {
        xmlLines.push(
          `  <summary files="${selectedFiles.length}" total_bytes="${totalBytes}" estimated_tokens="${totalTokensRaw}" />`
        );
      }

      if (includeTree) {
        xmlLines.push('  <directory_tree><![CDATA[');
        xmlLines.push(asciiTree);
        xmlLines.push('  ]]></directory_tree>');
      }

      xmlLines.push('  <files>');
      for (const file of selectedFiles) {
        const processed = formatFileBody(file.content);
        // Safely escape any accidental ]]> inside CDATA
        const safeCdata = processed.replace(/\]\]>/g, ']]]]><![CDATA[>');
        const attrs = includeMetadata
          ? ` path="${file.path.replace(/"/g, '&quot;')}" language="${file.language}" tokens="${file.tokens}"`
          : ` path="${file.path.replace(/"/g, '&quot;')}"`;
        xmlLines.push(`    <file${attrs}><![CDATA[`);
        xmlLines.push(safeCdata);
        xmlLines.push('    ]]></file>');
      }
      xmlLines.push('  </files>');
      xmlLines.push('</codebase>');
      body = xmlLines.join('\n');
    } else if (outputFormat === 'json') {
      const payload = {
        generatedAt: new Date().toISOString(),
        stats: {
          selectedFiles: selectedFiles.length,
          totalBytes,
          estimatedTokens: totalTokensRaw
        },
        ...(includeTree ? { directoryTree: asciiTree } : {}),
        files: selectedFiles.map((file) => ({
          path: file.path,
          language: file.language,
          ...(includeMetadata
            ? {
                sizeBytes: file.size,
                lines: file.content.split(/\r?\n/).length,
                estimatedTokens: file.tokens
              }
            : {}),
          content: formatFileBody(file.content)
        }))
      };
      body = JSON.stringify(payload, null, 2);
    }

    if (trimmedPrompt) {
      if (promptPosition === 'prepend') {
        return `${trimmedPrompt}\n\n${body}`;
      } else {
        return `${body}\n\n${trimmedPrompt}`;
      }
    }

    return body;
  }, [
    selectedFiles,
    outputFormat,
    includeTree,
    includeMetadata,
    customPromptText,
    promptPosition,
    formatFileBody
  ]);

  // Output statistics
  const outputStats = useMemo(() => {
    const chars = bundledOutput.length;
    const lines = bundledOutput ? bundledOutput.split('\n').length : 0;
    const tokens = estimateTokens(bundledOutput);
    const binaryCount = evaluatedFiles.filter((f) => f.isBinary).length;
    const excludedCount = evaluatedFiles.filter((f) => !f.isBinary && !f.selected).length;

    return {
      chars,
      lines,
      tokens,
      selectedCount: selectedFiles.length,
      totalCount: evaluatedFiles.length,
      binaryCount,
      excludedCount
    };
  }, [bundledOutput, evaluatedFiles, selectedFiles]);

  // Top token-heavy selected files
  const topHeavyFiles = useMemo(() => {
    return [...selectedFiles]
      .sort((a, b) => b.tokens - a.tokens)
      .slice(0, 10);
  }, [selectedFiles]);

  // Preview slice to keep UI ultra-responsive on massive repositories
  const PREVIEW_CHAR_LIMIT = 45000;
  const isTruncatedPreview = bundledOutput.length > PREVIEW_CHAR_LIMIT && !showFullOutput;
  const displayedOutput = isTruncatedPreview
    ? bundledOutput.slice(0, PREVIEW_CHAR_LIMIT)
    : bundledOutput;

  // Copy to clipboard handler
  const handleCopyOutput = async () => {
    if (!bundledOutput) return;
    try {
      await navigator.clipboard.writeText(bundledOutput);
      setCopied(true);
      showToast(t('Copied {count} tokens to clipboard!').replace('{count}', formatNumber(outputStats.tokens)));
      setTimeout(() => setCopied(false), 2200);
    } catch {
      showToast(t('Clipboard copy failed. Try downloading the bundle instead.'), 'error');
    }
  };

  // Download single bundled file handler
  const handleDownloadBundle = () => {
    if (!bundledOutput) return;
    const extMap = { markdown: 'md', xml: 'xml', json: 'json' };
    const mimeMap = {
      markdown: 'text/markdown;charset=utf-8',
      xml: 'application/xml;charset=utf-8',
      json: 'application/json;charset=utf-8'
    };

    const rootName =
      files.length > 0 && files[0].path.includes('/')
        ? files[0].path.split('/')[0].replace(/[^a-zA-Z0-9-_]/g, '_')
        : 'repo';

    const filename = `${rootName}-context.${extMap[outputFormat]}`;
    const blob = new Blob([bundledOutput], { type: mimeMap[outputFormat] });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast(
      t('Downloaded {filename} ({size})')
        .replace('{filename}', filename)
        .replace('{size}', formatBytes(blob.size))
    );
  };

  // ==========================================================================
  // RECURSIVE FILE TREE NODE RENDERER
  // ==========================================================================
  const renderTreeNodes = (node, depth = 0) => {
    return (
      <>
        {node.subFolders.map((folder) => {
          const isExpanded = expandedFolders.has(folder.path) || treeSearch.trim().length > 0;
          return (
            <div key={folder.path}>
              <div
                className="group flex items-center justify-between py-1 px-2 rounded-md hover:bg-slate-100/70 cursor-pointer select-none transition-colors"
                style={{ paddingLeft: `${depth * 14 + 8}px` }}
                onClick={() => toggleFolderExpand(folder.path)}
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <span className="text-slate-500 hover:text-slate-700 shrink-0">
                    {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFolderSelection(folder.path, folder.checkState);
                    }}
                    className="text-slate-600 hover:text-indigo-600 shrink-0 focus:outline-none"
                    title={t('Toggle all files in folder')}
                  >
                    {folder.checkState === 'checked' && <CheckSquare className="w-4 h-4 text-indigo-600" />}
                    {folder.checkState === 'indeterminate' && <MinusSquare className="w-4 h-4 text-indigo-600" />}
                    {folder.checkState === 'unchecked' && <Square className="w-4 h-4 text-slate-600" />}
                  </button>

                  {isExpanded ? (
                    <FolderOpen className="w-4 h-4 text-indigo-600/90 shrink-0" />
                  ) : (
                    <Folder className="w-4 h-4 text-indigo-600/80 shrink-0" />
                  )}

                  <span className="text-xs font-medium text-slate-800 truncate">{folder.name}</span>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-2 text-[11px] font-mono text-slate-500">
                  <span>
                    {folder.selectedFiles}/{folder.totalFiles}
                  </span>
                  {folder.selectedTokens > 0 && (
                    <span className="text-emerald-700/80">{formatNumber(folder.selectedTokens)}t</span>
                  )}
                </div>
              </div>

              {isExpanded && <div>{renderTreeNodes(folder, depth + 1)}</div>}
            </div>
          );
        })}

        {node.sortedFiles.map((file) => {
          const isLarge = file.size > maxFileSizeKB * 1024;
          return (
            <div
              key={file.path}
              className={`group flex items-center justify-between py-1 px-2 rounded-md transition-colors ${
                file.selected
                  ? 'hover:bg-slate-100/70 text-slate-800'
                  : 'hover:bg-slate-100/40 text-slate-500'
              }`}
              style={{ paddingLeft: `${depth * 14 + 26}px` }}
            >
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                {file.isBinary ? (
                  <span title={t('Binary file automatically skipped')} className="shrink-0">
                    <FileImage className="w-3.5 h-3.5 text-slate-600" />
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleFileSelection(file.path)}
                    className="shrink-0 focus:outline-none"
                    title={t(file.selected ? 'Exclude file' : 'Include file')}
                  >
                    {file.selected ? (
                      <CheckSquare className="w-4 h-4 text-emerald-700" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-600 hover:text-slate-600" />
                    )}
                  </button>
                )}

                <FileCode
                  className={`w-3.5 h-3.5 shrink-0 ${
                    file.isBinary
                      ? 'text-slate-600'
                      : file.selected
                      ? 'text-slate-600'
                      : 'text-slate-600'
                  }`}
                />

                <button
                  type="button"
                  disabled={file.isBinary}
                  onClick={() => !file.isBinary && setPreviewFile(file)}
                  className={`text-xs truncate text-left ${
                    file.isBinary
                      ? 'cursor-default line-through text-slate-600'
                      : 'hover:text-indigo-700 hover:underline cursor-pointer'
                  }`}
                  title={
                    file.isBinary
                      ? `${file.path} (Binary skipped)`
                      : `${file.path} — ${t('Click any file to inspect')}`
                  }
                >
                  {file.name}
                </button>

                {file.isBinary && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-500 border border-slate-300/70 shrink-0">
                    BIN
                  </span>
                )}
                {!file.isBinary && isLarge && (
                  <span
                    className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-700 border border-amber-500/30 shrink-0"
                    title={`${t('Large file')} (${formatBytes(file.size)})`}
                  >
                    LARGE
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 ml-2 font-mono text-[11px]">
                {!file.isBinary && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPreviewFile(file)}
                      className="opacity-0 group-hover:opacity-100 text-slate-600 hover:text-indigo-600 transition-opacity p-0.5"
                      title={t('Preview file')}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <span className={file.selected ? 'text-slate-600' : 'text-slate-600'}>
                      {formatNumber(file.tokens)}t
                    </span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </>
    );
  };

  // ==========================================================================
  // RENDER UI
  // ==========================================================================
  return (
    <div
      className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-indigo-500/30 selection:text-indigo-700"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden native inputs for file & nested directory selection */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileInputChange}
      />
      <input
        ref={folderInputRef}
        type="file"
        webkitdirectory=""
        multiple
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Fullscreen Drag-and-Drop Overlay */}
      {isDragging && (
        <div className="fixed inset-0 z-50 bg-indigo-50/95 backdrop-blur-sm border-2 border-dashed border-indigo-300 m-3 rounded-2xl flex flex-col items-center justify-center pointer-events-none">
          <div className="p-5 rounded-2xl bg-indigo-100 border border-indigo-300 mb-4 animate-bounce">
            <Upload className="w-12 h-12 text-indigo-700" />
          </div>
          <h2 className="text-2xl font-bold text-indigo-900 tracking-tight">{t('Drop Folders or Files Here')}</h2>
          <p className="text-indigo-700/80 text-sm mt-1">
            100% client-side ingestion • Nested folders & smart exclusions preserved
          </p>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-slate-50 border border-slate-300/80 shadow-2xl text-sm text-slate-900 animate-fade-in">
          {toastMessage.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <Check className="w-4 h-4 text-emerald-700 shrink-0" />
          )}
          <span>{toastMessage.msg}</span>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TOP NAVIGATION HEADER                                                */}
      {/* ==================================================================== */}
      <header className="sticky top-0 z-30 bg-slate-50/90 backdrop-blur-md border-b border-slate-200/90 px-4 lg:px-6 py-3">
        <div className="max-w-[1800px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-500 p-[1px] shadow-lg shadow-indigo-500/20">
              <div className="w-full h-full bg-slate-50 rounded-[11px] flex items-center justify-center">
                <Layers className="w-5 h-5 text-indigo-600" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900">
                  RepoFuse <span className="text-indigo-600 font-mono text-xs font-semibold">LOCAL</span>
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 font-medium">
                  {t('100% Browser-Local')}
                </span>
              </div>
              <p className="text-xs text-slate-600 hidden sm:block">
                {t('Bundle local folders & codebases into clean, token-optimized LLM prompts')}
              </p>
            </div>
          </div>

          {/* Primary Workspace Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <label className="sr-only" htmlFor="language-select">{t('Language')}</label>
            <select
              id="language-select"
              aria-label={t('Language')}
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="px-2 py-1.5 rounded-lg bg-white border border-slate-300 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
            >
              <option value="en">English</option>
              <option value="fr">Français</option>
            </select>

            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors shadow-sm shadow-indigo-600/20 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>{t(files.length > 0 ? 'Add Folder' : 'Select Folder')}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-medium transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{t(files.length > 0 ? 'Add Files' : 'Select Files')}</span>
            </button>

            {files.length > 0 && showAdvancedControls && (
              <button
                type="button"
                onClick={() => setShowAdvancedControls(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-medium transition-colors cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>{t('Simple View')}</span>
              </button>
            )}

            {files.length === 0 ? (
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 border border-emerald-500/30 text-xs font-medium transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t('Load Sample Project')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setFiles([]);
                  setPreviewFile(null);
                  showToast(t('Workspace cleared'));
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-rose-950/50 text-slate-600 hover:text-rose-600 border border-slate-200 hover:border-rose-800/50 text-xs font-medium transition-colors cursor-pointer"
                title={t('Clear all files from workspace')}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t('Clear')}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* EMPTY STATE DROPZONE (WHEN NO FILES LOADED)                          */}
      {/* ==================================================================== */}
      {files.length === 0 ? (
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-2xl w-full">
            <div
              onClick={() => folderInputRef.current?.click()}
              className="group relative rounded-2xl border-2 border-dashed border-slate-300/80 hover:border-indigo-500/70 bg-slate-50/40 hover:bg-slate-50/70 p-8 sm:p-12 text-center transition-all cursor-pointer"
            >
              <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Upload className="w-8 h-8 text-indigo-600" />
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
                {t('Drop a project folder or files here')}
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
                {t('Your code never leaves your browser.')} {t('Automatically skips')}{' '}
                <code className="text-slate-700">node_modules</code>, <code className="text-slate-700">.git</code>,{' '}
                {t('lockfiles, and binaries while calculating real-time LLM token budgets.')}
              </p>

              <div
                className="flex flex-wrap items-center justify-center gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => folderInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/25 transition-all cursor-pointer"
                >
                  <FolderPlus className="w-4 h-4" />
                  <span>{t('Choose Local Folder')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-sm font-semibold transition-all cursor-pointer"
                >
                  <FileCode className="w-4 h-4" />
                  <span>{t('Choose Individual Files')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 border border-emerald-500/30 text-sm font-semibold transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{t('Try Sample Codebase')}</span>
                </button>
              </div>
            </div>

            {/* Feature Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
              <div className="p-4 rounded-xl bg-slate-50/50 border border-slate-200/80">
                <div className="flex items-center gap-2 text-indigo-600 font-semibold text-xs mb-1">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{t('Smart Exclusions')}</span>
                </div>
                <p className="text-xs text-slate-600">
                  {t('Interactive tri-state file tree with instant glob filters, binary skipping & size guards.')}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50/50 border border-slate-200/80">
                <div className="flex items-center gap-2 text-emerald-700 font-semibold text-xs mb-1">
                  <Code2 className="w-3.5 h-3.5" />
                  <span>{t('Markdown, XML & JSON')}</span>
                </div>
                <p className="text-xs text-slate-600">
                  {t('Optimized structured templates including Claude CDATA XML and custom prompt wrappers.')}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50/50 border border-slate-200/80">
                <div className="flex items-center gap-2 text-amber-700 font-semibold text-xs mb-1">
                  <Cpu className="w-3.5 h-3.5" />
                  <span>{t('Token Estimates')}</span>
                </div>
                <p className="text-xs text-slate-600">
                  {t('Code-aware token estimates update as you select files to help track bundle size.')}
                </p>
              </div>
            </div>
          </div>
        </main>
      ) : !showAdvancedControls ? (
        <main className="flex-1 flex items-center justify-center p-6">
          <section className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-sm p-6 sm:p-8">
            <div className="w-12 h-12 mb-5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Check className="w-6 h-6 text-emerald-700" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              {t('Your codebase is ready')}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {outputStats.selectedCount.toLocaleString()} {t('files selected')} ·{' '}
              {outputStats.tokens.toLocaleString()} {t('estimated tokens')} ·{' '}
              {outputFormat.toUpperCase()} {t('format')}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={!bundledOutput || isIngesting}
                onClick={handleDownloadBundle}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm font-semibold shadow-lg shadow-indigo-600/20 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{t('Download')}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAdvancedControls(true)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-sm font-semibold transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>{t('Advance')}</span>
              </button>
            </div>

            {isIngesting && (
              <p className="mt-4 text-xs text-slate-500">{t('Reading local files...')}</p>
            )}
          </section>
        </main>
      ) : (
        /* ================================================================== */
        /* MAIN SPLIT-PANE WORKSPACE                                          */
        /* ================================================================== */
        <main className="flex-1 max-w-[1800px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 lg:p-5 items-start">
          {/* ================================================================ */}
          {/* LEFT SIDEBAR: SMART EXCLUSIONS & INTERACTIVE FILE TREE           */}
          {/* ================================================================ */}
          <aside className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4">
            {/* Smart Exclusions Card */}
            <section className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-sm">
              <button
                type="button"
                onClick={() => setExclusionsExpanded(!exclusionsExpanded)}
                className="w-full px-4 py-3 flex items-center justify-between bg-slate-50/60 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    {t('Smart Exclusions & Filters')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-slate-600">
                    {exclusionPresets.filter((p) => p.enabled).length} {t('active')}
                  </span>
                  {exclusionsExpanded ? (
                    <ChevronDown className="w-4 h-4 text-slate-600" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-600" />
                  )}
                </div>
              </button>

              {exclusionsExpanded && (
                <div className="p-4 border-t border-slate-200/80 space-y-3.5">
                  {/* Toggleable Preset Chips */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
                    {exclusionPresets.map((preset) => (
                      <label
                        key={preset.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50/50 hover:bg-slate-100/70 border border-slate-200/80 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={preset.enabled}
                            onChange={() =>
                              setExclusionPresets((prev) =>
                                prev.map((p) =>
                                  p.id === preset.id ? { ...p, enabled: !p.enabled } : p
                                )
                              )
                            }
                            className="rounded border-slate-300 bg-slate-100 text-indigo-500 focus:ring-indigo-500/40"
                          />
                          <span className="text-xs text-slate-700 truncate">{t(preset.label)}</span>
                        </div>
                      </label>
                    ))}
                  </div>

                  {/* Large File Safeguard */}
                  <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-slate-50/50 border border-slate-200/80">
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={excludeLargeFiles}
                        onChange={(e) => setExcludeLargeFiles(e.target.checked)}
                        className="rounded border-slate-300 bg-slate-100 text-indigo-500 focus:ring-indigo-500/40"
                      />
                      <span>{t('Skip files larger than')}</span>
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={10}
                        max={10000}
                        step={50}
                        value={maxFileSizeKB}
                        disabled={!excludeLargeFiles}
                        onChange={(e) => setMaxFileSizeKB(Math.max(10, Number(e.target.value) || 500))}
                        className="w-16 px-2 py-0.5 text-right font-mono text-xs rounded bg-white border border-slate-300 text-slate-800 disabled:opacity-40 focus:outline-none focus:border-indigo-500"
                      />
                      <span className="text-xs font-mono text-slate-600">KB</span>
                    </div>
                  </div>

                  {/* Custom Glob / Path Exclusions */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-medium text-slate-600">
                        {t('Custom Exclude Patterns (comma-separated)')}
                      </label>
                      <button
                        type="button"
                        onClick={handleReapplyRules}
                        className="inline-flex items-center gap-1 text-[11px] text-indigo-600 hover:text-indigo-700 cursor-pointer"
                        title={t('Reset manual checkbox overrides to match rules')}
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>{t('Sync rules')}</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      value={customPatterns}
                      onChange={(e) => setCustomPatterns(e.target.value)}
                      placeholder={t('e.g. *.svg, migrations/, *.stories.tsx')}
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-800 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}
            </section>

            {/* Interactive File Explorer Card */}
            <section className="rounded-xl bg-white border border-slate-200 flex flex-col overflow-hidden shadow-sm">
              {/* Explorer Header */}
              <div className="px-4 py-3 bg-slate-50/60 border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-emerald-700" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    {t('Project Files')}
                  </h2>
                  <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-100 text-emerald-700 border border-slate-300/80">
                    {outputStats.selectedCount}/{outputStats.totalCount - outputStats.binaryCount}
                  </span>
                </div>

                <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showExcludedInTree}
                    onChange={(e) => setShowExcludedInTree(e.target.checked)}
                    className="rounded border-slate-300 bg-slate-100 text-indigo-500"
                  />
                  <span>{t('Show excluded')}</span>
                </label>
              </div>

              {/* Search & Bulk Actions */}
              <div className="p-3 border-b border-slate-200/80 space-y-2.5 bg-slate-50/30">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={treeSearch}
                    onChange={(e) => setTreeSearch(e.target.value)}
                    placeholder={t('Filter files by name or path...')}
                    className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                  {treeSearch && (
                    <button
                      type="button"
                      onClick={() => setTreeSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSelectAll(true)}
                      className="px-2 py-1 rounded bg-slate-100/80 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                    >
                      {t('Select All')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectAll(false)}
                      className="px-2 py-1 rounded bg-slate-100/80 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                    >
                      {t('Deselect All')}
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleExpandAllFolders}
                      className="px-2 py-1 rounded bg-slate-100/50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
                    >
                      {t('Expand')}
                    </button>
                    <button
                      type="button"
                      onClick={handleCollapseAllFolders}
                      className="px-2 py-1 rounded bg-slate-100/50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
                    >
                      {t('Collapse')}
                    </button>
                  </div>
                </div>
              </div>

              {/* Scrollable Tree View */}
              <div className="p-2 max-h-[540px] overflow-y-auto custom-scrollbar">
                {isIngesting ? (
                  <div className="py-12 text-center text-xs text-slate-600">
                    {t('Reading local files...')}
                  </div>
                ) : fileTree.subFolders.length === 0 && fileTree.sortedFiles.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    {t('No matching files found.')}
                  </div>
                ) : (
                  renderTreeNodes(fileTree, 0)
                )}
              </div>

              {/* Tree Footer Legend */}
              <div className="px-4 py-2 bg-white/60 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-slate-500">
                <span>{t('Click any file to inspect')}</span>
                <span>{outputStats.binaryCount} {t('binary skipped')}</span>
              </div>
            </section>
          </aside>

          {/* ================================================================ */}
          {/* RIGHT MAIN PANE: TOKEN ESTIMATE, PROMPT TEMPLATES & OUTPUT      */}
          {/* ================================================================ */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
            {/* Token Estimate */}
            <section className="rounded-xl bg-white border border-slate-200 p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
                    <Cpu className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        {t('Token Estimate')}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-600">
                      <span className="font-mono font-semibold text-emerald-700">
                        {outputStats.tokens.toLocaleString()}
                      </span>{' '}
                      {t('estimated tokens across')}{' '}
                      <span className="font-mono text-slate-800">{outputStats.selectedCount}</span> {t('files')} (
                      <span className="font-mono text-slate-700">
                        {outputStats.lines.toLocaleString()}
                      </span>{' '}
                      {t('lines')} • {formatBytes(outputStats.chars)})
                    </p>
                  </div>
                </div>

                {selectedFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowTopFilesModal(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs text-slate-700 transition-colors cursor-pointer"
                  >
                    <BarChart3 className="w-3.5 h-3.5 text-amber-700" />
                    <span>{t('Largest Files')}</span>
                  </button>
                )}
              </div>
            </section>

            {/* Output Format & Prompt Engineering Controls */}
            <section className="rounded-xl bg-white border border-slate-200 p-4 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Format Tabs */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600 mr-1">
                    {t('Format:')}
                  </span>
                  <div className="inline-flex p-1 rounded-lg bg-white border border-slate-200">
                    {[
                      { id: 'markdown', label: 'Markdown (.md)', icon: FileText },
                      { id: 'xml', label: 'Claude XML (.xml)', icon: FileCode },
                      { id: 'json', label: 'JSON (.json)', icon: FileJson }
                    ].map((fmt) => {
                      const Icon = fmt.icon;
                      const active = outputFormat === fmt.id;
                      return (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => setOutputFormat(fmt.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                            active
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-800'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{t(fmt.label)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Formatting Checkboxes */}
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeTree}
                      onChange={(e) => setIncludeTree(e.target.checked)}
                      className="rounded border-slate-300 bg-slate-100 text-indigo-500"
                    />
                    <span>{t('Directory Tree')}</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeMetadata}
                      onChange={(e) => setIncludeMetadata(e.target.checked)}
                      className="rounded border-slate-300 bg-slate-100 text-indigo-500"
                    />
                    <span>{t('File Metadata')}</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeLineNumbers}
                      onChange={(e) => setIncludeLineNumbers(e.target.checked)}
                      className="rounded border-slate-300 bg-slate-100 text-indigo-500"
                    />
                    <span>{t('Line Numbers')}</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={stripEmptyLines}
                      onChange={(e) => setStripEmptyLines(e.target.checked)}
                      className="rounded border-slate-300 bg-slate-100 text-indigo-500"
                    />
                    <span>{t('Strip Blank Lines')}</span>
                  </label>
                </div>
              </div>

              {/* Prompt Wrapper / System Instruction Builder */}
              <div className="pt-3 border-t border-slate-200/80 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5 text-emerald-700" />
                      {t('Prompt Instructions:')}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {PROMPT_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPromptPreset(preset.id)}
                          className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                            promptPresetId === preset.id
                              ? 'bg-emerald-500/15 text-emerald-700 border border-emerald-500/40 font-medium'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {t(preset.name)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-slate-500">{t('Placement:')}</span>
                    <select
                      value={promptPosition}
                      onChange={(e) => setPromptPosition(e.target.value)}
                      className="bg-white border border-slate-200 rounded-md px-2 py-1 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="prepend">{t('Prepend (Top)')}</option>
                      <option value="append">{t('Append (Bottom)')}</option>
                    </select>
                  </div>
                </div>

                {(promptPresetId !== 'none' || customPromptText.length > 0) && (
                  <textarea
                    rows={3}
                    value={customPromptText}
                    onChange={(e) => setCustomPromptText(e.target.value)}
                    placeholder={t('Enter custom system instructions or prompt task to wrap around your codebase...')}
                    className="w-full p-2.5 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-800 placeholder-slate-500 focus:outline-none focus:border-indigo-500 leading-relaxed"
                  />
                )}
              </div>
            </section>

            {/* Live Concatenated Output Preview & Export Bar */}
            <section className="rounded-xl bg-white border border-slate-200 flex flex-col overflow-hidden shadow-sm">
              {/* Output Action Toolbar */}
              <div className="px-4 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-indigo-600" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    {t('Generated Context Output')}
                  </h2>
                  <span className="hidden sm:inline-block text-[11px] font-mono text-slate-600">
                    ({outputFormat.toUpperCase()})
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!bundledOutput}
                    onClick={handleCopyOutput}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-900 border border-slate-300 text-xs font-semibold transition-all cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                        <span className="text-emerald-700">{t('Copied!')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{t('Copy to Clipboard')}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={!bundledOutput}
                    onClick={handleDownloadBundle}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {t('Download Bundle')} (.{outputFormat === 'markdown' ? 'md' : outputFormat})
                    </span>
                  </button>
                </div>
              </div>

              {/* Truncation Banner if Output is Huge */}
              {isTruncatedPreview && (
                <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/25 flex items-center justify-between gap-2 text-xs text-amber-700">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 shrink-0" />
                    <span>
                      {t('Showing first')} {PREVIEW_CHAR_LIMIT.toLocaleString()}{' '}
                      {t('characters for smooth UI performance. Copy & Download include the full')}{' '}
                      <strong>{bundledOutput.length.toLocaleString()}</strong> {t('chars')}.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFullOutput(true)}
                    className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-700 font-medium shrink-0 cursor-pointer"
                  >
                    {t('Render Full Preview')}
                  </button>
                </div>
              )}

              {showFullOutput && bundledOutput.length > PREVIEW_CHAR_LIMIT && (
                <div className="px-4 py-2 bg-slate-100/70 border-b border-slate-300 flex items-center justify-between text-xs text-slate-700">
                  <span>
                    {t('Full preview rendered')} ({bundledOutput.length.toLocaleString()} {t('chars')}).
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowFullOutput(false)}
                    className="text-indigo-600 hover:underline cursor-pointer"
                  >
                    {t('Truncate preview')}
                  </button>
                </div>
              )}

              {/* Code Preview Area */}
              {selectedFiles.length === 0 ? (
                <div className="p-12 text-center">
                  <FileWarning className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                  <h3 className="text-sm font-semibold text-slate-700">{t('No files selected for output')}</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    {t('Check files or folders in the left project tree, or adjust your Smart Exclusion filters to include source files.')}
                  </p>
                </div>
              ) : (
                <pre className="p-4 bg-slate-50 text-slate-800 font-mono text-xs leading-relaxed overflow-x-auto max-h-[620px] overflow-y-auto whitespace-pre">
                  {displayedOutput}
                </pre>
              )}
            </section>
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* SINGLE FILE INSPECTOR MODAL                                          */}
      {/* ==================================================================== */}
      {previewFile && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewFile(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[85vh] rounded-2xl bg-white border border-slate-300 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-mono font-semibold text-slate-900 truncate">
                  {previewFile.path}
                </h3>
                <p className="text-xs text-slate-600 font-mono mt-0.5">
                  {t('Language:')} {previewFile.language} • {t('Size:')} {formatBytes(previewFile.size)} • ~
                  {previewFile.tokens.toLocaleString()} {t('tokens')}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    toggleFileSelection(previewFile.path);
                    setPreviewFile((prev) => ({ ...prev, selected: !prev.selected }));
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    evaluatedFiles.find((f) => f.path === previewFile.path)?.selected
                      ? 'bg-emerald-500/15 text-emerald-700 border-emerald-500/40'
                      : 'bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  {evaluatedFiles.find((f) => f.path === previewFile.path)?.selected
                    ? t('Included in Bundle')
                    : t('Excluded (Click to Include)')}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewFile(null)}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <pre className="p-4 bg-slate-50 text-slate-800 font-mono text-xs leading-relaxed overflow-auto flex-1">
              {previewFile.content}
            </pre>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TOP TOKEN-HEAVY FILES MODAL                                          */}
      {/* ==================================================================== */}
      {showTopFilesModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowTopFilesModal(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white border border-slate-300 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-amber-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  {t('Top Token-Heavy Selected Files')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTopFilesModal(false)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 max-h-[65vh] overflow-y-auto divide-y divide-slate-200/80">
              {topHeavyFiles.map((file) => {
                const share =
                  outputStats.tokens > 0 ? ((file.tokens / outputStats.tokens) * 100).toFixed(1) : 0;
                return (
                  <div
                    key={file.path}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-slate-800 truncate">{file.path}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {formatBytes(file.size)} • {share}% {t('of bundle tokens')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono font-semibold text-amber-700">
                        {file.tokens.toLocaleString()}t
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleFileSelection(file.path)}
                        className="px-2.5 py-1 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 border border-rose-500/30 text-[11px] font-medium cursor-pointer"
                      >
                        {t('Exclude')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}