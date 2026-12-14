import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  Folder,
  FolderOpen,
  FileCode,
  FileImage,
  Upload,
  FolderPlus,
  Trash2,
  CheckSquare,
  Square,
  MinusSquare,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Check,
  Eye,
  AlertTriangle,
  Layers,
  Minimize2,
} from 'lucide-react';
import { generateBundleOutput } from './core/bundle';
import { formatBytes, isBinaryFilename, matchesExclusion } from './core/exclusions';
import { estimateTokens, formatNumber, getLanguageFromPath, hasBinaryBytes } from './core/files';
import { translate } from './core/i18n';
import { PROMPT_PRESETS } from './core/presets';
import { loadSavedSettings, saveSettings } from './core/settings';
import { FRENCH_TRANSLATIONS } from './core/translations';
import type {
  AppSettings,
  EvaluatedFile,
  FileTreeCheckState,
  FileTreeNode,
  FinalizedFileTreeNode,
  Locale,
  OutputFormat,
  PromptPosition,
  WorkspaceFile,
} from './core/types';
import { LandingScreen, ReadyScreen } from './components/EntryScreens';
import { ProjectExplorerPanel, SmartExclusionsPanel } from './components/ProjectPanels';
import { OutputPreviewPanel, OutputSettingsPanel } from './components/OutputPanels';
import { FilePreviewDialog, LargestFilesDialog } from './components/Dialogs';

// ============================================================================
// CONSTANTS & SAMPLE PROJECT DATA
// ============================================================================

const SAMPLE_PROJECT_FILES = [
  {
    path: 'acme-analytics/package.json',
    content: JSON.stringify(
      {
        name: 'acme-realtime-analytics',
        version: '2.4.0',
        private: true,
        scripts: {
          dev: 'vite --port 3000',
          build: 'tsc && vite build',
          test: 'vitest run',
        },
        dependencies: {
          react: '^19.0.0',
          'react-dom': '^19.0.0',
          zustand: '^5.0.2',
          zod: '^3.24.1',
        },
        devDependencies: {
          typescript: '^5.7.2',
          vite: '^6.0.3',
          vitest: '^2.1.8',
        },
      },
      null,
      2
    ),
  },
  {
    path: 'acme-analytics/README.md',
    content: `# Acme Realtime Analytics Engine\n\nHigh-throughput browser event ingestion and live aggregation pipeline.\n\n## Features\n- Batched event queue with exponential backoff\n- Schema validation via Zod\n- Live metrics store powered by Zustand\n`,
  },
  {
    path: 'acme-analytics/.env.example',
    content: `VITE_INGEST_ENDPOINT=https://ingest.acme.dev/v2/events\nVITE_FLUSH_INTERVAL_MS=2500\n`,
  },
  {
    path: 'acme-analytics/.env.local',
    content: `VITE_INGEST_ENDPOINT=http://localhost:8787/v2/events\nVITE_API_SECRET=sk_live_998877665544332211\n`,
  },
  {
    path: 'acme-analytics/src/types/events.ts',
    content: `import { z } from 'zod';\n\nexport const EventCategorySchema = z.enum([\n  'pageview',\n  'interaction',\n  'conversion',\n  'performance',\n  'error'\n]);\n\nexport type EventCategory = z.infer<typeof EventCategorySchema>;\n\nexport interface TelemetryEvent {\n  id: string;\n  category: EventCategory;\n  name: string;\n  timestamp: number;\n  sessionId: string;\n  properties: Record<string, string | number | boolean>;\n}\n\nexport interface BatchPayload {\n  batchId: string;\n  sentAt: number;\n  events: TelemetryEvent[];\n}\n`,
  },
  {
    path: 'acme-analytics/src/core/EventQueue.ts',
    content: `import { BatchPayload, TelemetryEvent } from '../types/events';\n\nexport interface QueueOptions {\n  endpoint: string;\n  maxBatchSize?: number;\n  flushIntervalMs?: number;\n  maxRetries?: number;\n}\n\nexport class EventQueue {\n  private buffer: TelemetryEvent[] = [];\n  private timer: ReturnType<typeof setInterval> | null = null;\n  private readonly maxBatchSize: number;\n  private readonly flushIntervalMs: number;\n  private readonly maxRetries: number;\n  private readonly endpoint: string;\n\n  constructor(options: QueueOptions) {\n    this.endpoint = options.endpoint;\n    this.maxBatchSize = options.maxBatchSize ?? 25;\n    this.flushIntervalMs = options.flushIntervalMs ?? 2500;\n    this.maxRetries = options.maxRetries ?? 3;\n  }\n\n  public start(): void {\n    if (this.timer) return;\n    this.timer = setInterval(() => {\n      void this.flush();\n    }, this.flushIntervalMs);\n  }\n\n  public stop(): void {\n    if (this.timer) {\n      clearInterval(this.timer);\n      this.timer = null;\n    }\n  }\n\n  public enqueue(event: TelemetryEvent): void {\n    this.buffer.push(event);\n    if (this.buffer.length >= this.maxBatchSize) {\n      void this.flush();\n    }\n  }\n\n  public async flush(): Promise<boolean> {\n    if (this.buffer.length === 0) return true;\n\n    const batch = this.buffer.splice(0, this.maxBatchSize);\n    const payload: BatchPayload = {\n      batchId: crypto.randomUUID(),\n      sentAt: Date.now(),\n      events: batch,\n    };\n\n    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {\n      try {\n        const response = await fetch(this.endpoint, {\n          method: 'POST',\n          headers: { 'Content-Type': 'application/json' },\n          body: JSON.stringify(payload),\n          keepalive: true,\n        });\n\n        if (response.ok) return true;\n        if (response.status >= 400 && response.status < 500) break;\n      } catch {\n        // Network failure; retry with exponential backoff\n      }\n      await new Promise((res) => setTimeout(res, Math.pow(2, attempt) * 250));\n    }\n\n    // Re-queue failed events at the front\n    this.buffer.unshift(...batch);\n    return false;\n  }\n}\n`,
  },
  {
    path: 'acme-analytics/src/store/useMetricsStore.ts',
    content: `import { create } from 'zustand';\nimport { TelemetryEvent } from '../types/events';\n\ninterface MetricsState {\n  totalEvents: number;\n  errorCount: number;\n  recentEvents: TelemetryEvent[];\n  recordEvent: (event: TelemetryEvent) => void;\n  reset: () => void;\n}\n\nexport const useMetricsStore = create<MetricsState>((set) => ({\n  totalEvents: 0,\n  errorCount: 0,\n  recentEvents: [],\n  recordEvent: (event) =>\n    set((state) => ({\n      totalEvents: state.totalEvents + 1,\n      errorCount: state.errorCount + (event.category === 'error' ? 1 : 0),\n      recentEvents: [event, ...state.recentEvents].slice(0, 50),\n    })),\n  reset: () => set({ totalEvents: 0, errorCount: 0, recentEvents: [] }),\n}));\n`,
  },
  {
    path: 'acme-analytics/src/core/EventQueue.test.ts',
    content: `import { describe, it, expect, vi } from 'vitest';\nimport { EventQueue } from './EventQueue';\n\ndescribe('EventQueue', () => {\n  it('flushes immediately when maxBatchSize is reached', async () => {\n    const fetchMock = vi.fn().mockResolvedValue({ ok: true });\n    vi.stubGlobal('fetch', fetchMock);\n\n    const queue = new EventQueue({ endpoint: 'https://test.local', maxBatchSize: 2 });\n    queue.enqueue({ id: '1', category: 'pageview', name: '/home', timestamp: 1, sessionId: 's1', properties: {} });\n    expect(fetchMock).not.toHaveBeenCalled();\n\n    queue.enqueue({ id: '2', category: 'pageview', name: '/docs', timestamp: 2, sessionId: 's1', properties: {} });\n    expect(fetchMock).toHaveBeenCalledTimes(1);\n  });\n});\n`,
  },
  {
    path: 'acme-analytics/package-lock.json',
    content: `{\n  "name": "acme-realtime-analytics",\n  "lockfileVersion": 3,\n  "requires": true,\n  "packages": {\n    "": { "name": "acme-realtime-analytics", "version": "2.4.0" }\n  }\n}\n`,
  },
];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Builds a hierarchical tree structure for the interactive UI file explorer.
 */
function buildHierarchicalTree(files: EvaluatedFile[], searchQuery: string): FinalizedFileTreeNode {
  const query = searchQuery.trim().toLowerCase();
  const filteredFiles = query ? files.filter((f) => f.path.toLowerCase().includes(query)) : files;

  const root: FileTreeNode = {
    name: 'root',
    path: '',
    type: 'folder',
    children: {},
    files: [],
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
            files: [],
          };
        }
        current = current.children[part];
      }
    }
  }

  // Compute aggregated stats & tri-state selection recursively
  function finalizeNode(node: FileTreeNode): FinalizedFileTreeNode {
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

    let checkState: FileTreeCheckState = 'unchecked';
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
      checkState,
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
      errorCallback?: () => void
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
  dataTransfer: DataTransfer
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
          reader.readEntries(
            (entries) => resolve(entries),
            () => resolve([])
          );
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
        path: getFilePath(file),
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
  const [files, setFiles] = useState<WorkspaceFile[]>([]);
  const [showAdvancedControls, setShowAdvancedControls] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isIngesting, setIsIngesting] = useState(false);

  const [savedSettings] = useState(loadSavedSettings);
  const [language, setLanguage] = useState<Locale>(savedSettings.language);
  const t = useCallback((text: string) => translate(text, language), [language]);

  const handleLanguageChange = (nextLanguage: Locale) => {
    const preset = PROMPT_PRESETS.find((item) => item.id === promptPresetId);
    if (preset) {
      const currentPresetText =
        language === 'fr' ? (FRENCH_TRANSLATIONS[preset.text] ?? preset.text) : preset.text;
      if (customPromptText === currentPresetText) {
        setCustomPromptText(
          nextLanguage === 'fr' ? (FRENCH_TRANSLATIONS[preset.text] ?? preset.text) : preset.text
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
  const [outputFormat, setOutputFormat] = useState<OutputFormat>(savedSettings.outputFormat);
  const [promptPresetId, setPromptPresetId] = useState(savedSettings.promptPresetId);
  const [promptPosition, setPromptPosition] = useState<PromptPosition>(
    savedSettings.promptPosition
  );
  const [customPromptText, setCustomPromptText] = useState(savedSettings.customPromptText);
  const [includeTree, setIncludeTree] = useState(savedSettings.includeTree);
  const [includeLineNumbers, setIncludeLineNumbers] = useState(savedSettings.includeLineNumbers);
  const [includeMetadata, setIncludeMetadata] = useState(savedSettings.includeMetadata);
  const [stripEmptyLines, setStripEmptyLines] = useState(savedSettings.stripEmptyLines);

  // UI modals, previews & notifications
  const [previewFile, setPreviewFile] = useState<EvaluatedFile | null>(null);
  const [showTopFilesModal, setShowTopFilesModal] = useState(false);
  const [showFullOutput, setShowFullOutput] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<{
    msg: string;
    type: 'success' | 'error';
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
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
      const settings: AppSettings = {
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
      };
      saveSettings(window.localStorage, settings);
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
    showToast,
  ]);

  // Re-evaluate exclusion rules whenever rules or files change (respecting manual user overrides)
  const evaluatedFiles = useMemo(() => {
    const maxBytes = maxFileSizeKB * 1024;
    return files.map((f) => {
      const ruleCheck = matchesExclusion(
        f,
        exclusionPresets,
        customPatterns,
        excludeLargeFiles,
        maxBytes
      );
      const selected = f.isBinary
        ? false
        : f.manualOverride !== null && f.manualOverride !== undefined
          ? f.manualOverride
          : !ruleCheck.excluded;

      return {
        ...f,
        selected,
        excludedByRule: ruleCheck.excluded,
        exclusionReason: ruleCheck.reason,
      };
    });
  }, [files, exclusionPresets, customPatterns, excludeLargeFiles, maxFileSizeKB]);

  // Process uploaded File objects
  const ingestFileItems = useCallback(
    async (items: Array<{ file: File; path: string }>) => {
      if (!items || items.length === 0) return;
      setIsIngesting(true);

      try {
        const processed: WorkspaceFile[] = [];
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
              manualOverride: null,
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
              manualOverride: null,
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
              manualOverride: null,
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
    [expandedFolders, showToast, t]
  );

  // Load built-in sample project
  const handleLoadSample = useCallback(() => {
    const sampleItems = SAMPLE_PROJECT_FILES.map((item) => {
      const name = item.path.split('/').pop() || item.path;
      return {
        id: item.path,
        path: item.path,
        name,
        size: new Blob([item.content]).size,
        content: item.content,
        tokens: estimateTokens(item.content),
        language: getLanguageFromPath(item.path),
        isBinary: false,
        manualOverride: null,
      };
    });

    setFiles(sampleItems);
    setExpandedFolders(
      new Set([
        'acme-analytics',
        'acme-analytics/src',
        'acme-analytics/src/core',
        'acme-analytics/src/store',
        'acme-analytics/src/types',
      ])
    );
    showToast(t('Loaded sample TypeScript project (acme-analytics)'));
  }, [showToast, t]);

  // File input change handlers
  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList: File[] = Array.from(e.target.files ?? []);
    const mapped = fileList.map((file) => ({
      file,
      path: getFilePath(file),
    }));
    await ingestFileItems(mapped);
    e.target.value = '';
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const items = await extractFilesFromDataTransfer(e.dataTransfer);
    await ingestFileItems(items);
  };

  // Toggle single file inclusion
  const toggleFileSelection = useCallback(
    (filePath: string) => {
      setFiles((prev) =>
        prev.map((f) => {
          if (f.path !== filePath || f.isBinary) return f;
          // Compute current effective selection
          const currentSelected =
            evaluatedFiles.find((ef) => ef.path === filePath)?.selected ?? false;
          return {
            ...f,
            manualOverride: !currentSelected,
          };
        })
      );
    },
    [evaluatedFiles]
  );

  // Toggle all files inside a folder path
  const toggleFolderSelection = useCallback(
    (folderPath: string, currentCheckState: FileTreeCheckState) => {
      const targetSelected = currentCheckState !== 'checked';
      const prefix = `${folderPath}/`;
      setFiles((prev) =>
        prev.map((f) => {
          if (f.isBinary) return f;
          if (f.path.startsWith(prefix)) {
            return {
              ...f,
              manualOverride: targetSelected,
            };
          }
          return f;
        })
      );
    },
    []
  );

  // Bulk select / deselect all
  const handleSelectAll = (selectValue: boolean) => {
    setFiles((prev) => prev.map((f) => (f.isBinary ? f : { ...f, manualOverride: selectValue })));
  };

  // Reset overrides so smart exclusions apply cleanly
  const handleReapplyRules = () => {
    setFiles((prev) => prev.map((f) => ({ ...f, manualOverride: null })));
    showToast(t('Re-applied smart exclusion rules to all files'));
  };

  // Expand / collapse folders
  const toggleFolderExpand = (folderPath: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderPath)) next.delete(folderPath);
      else next.add(folderPath);
      return next;
    });
  };

  const handleExpandAllFolders = () => {
    const allDirs = new Set<string>();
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
  const handleSelectPromptPreset = (presetId: string) => {
    setPromptPresetId(presetId);
    const found = PROMPT_PRESETS.find((p) => p.id === presetId);
    if (found) {
      setPromptPosition(found.position);
      setCustomPromptText(t(found.text));
    }
  };

  // Visible files in tree (optionally hiding excluded files)
  const visibleTreeFiles = useMemo(() => {
    return showExcludedInTree ? evaluatedFiles : evaluatedFiles.filter((f) => f.selected);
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

  const bundledOutput = useMemo(
    () =>
      generateBundleOutput({
        files: selectedFiles,
        outputFormat,
        includeTree,
        includeMetadata,
        includeLineNumbers,
        stripEmptyLines,
        customPromptText,
        promptPosition,
      }),
    [
      selectedFiles,
      outputFormat,
      includeTree,
      includeMetadata,
      includeLineNumbers,
      stripEmptyLines,
      customPromptText,
      promptPosition,
    ]
  );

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
      excludedCount,
    };
  }, [bundledOutput, evaluatedFiles, selectedFiles]);

  // Top token-heavy selected files
  const topHeavyFiles = useMemo(() => {
    return [...selectedFiles].sort((a, b) => b.tokens - a.tokens).slice(0, 10);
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
      showToast(
        t('Copied {count} tokens to clipboard!').replace(
          '{count}',
          formatNumber(outputStats.tokens)
        )
      );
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
      json: 'application/json;charset=utf-8',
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
  const renderTreeNodes = (node: FinalizedFileTreeNode, depth = 0) => {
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
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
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
                    {folder.checkState === 'checked' && (
                      <CheckSquare className="w-4 h-4 text-indigo-600" />
                    )}
                    {folder.checkState === 'indeterminate' && (
                      <MinusSquare className="w-4 h-4 text-indigo-600" />
                    )}
                    {folder.checkState === 'unchecked' && (
                      <Square className="w-4 h-4 text-slate-600" />
                    )}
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
                    <span className="text-emerald-700/80">
                      {formatNumber(folder.selectedTokens)}t
                    </span>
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
      <label className="sr-only" htmlFor="file-upload-input">
        {t('Select Files')}
      </label>
      <input
        id="file-upload-input"
        name="files"
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileInputChange}
      />
      <label className="sr-only" htmlFor="folder-upload-input">
        {t('Select Folder')}
      </label>
      <input
        id="folder-upload-input"
        name="folder"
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
          <h2 className="text-2xl font-bold text-indigo-900 tracking-tight">
            {t('Drop Folders or Files Here')}
          </h2>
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
                  RepoFuse{' '}
                  <span className="text-indigo-600 font-mono text-xs font-semibold">LOCAL</span>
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
            <label className="sr-only" htmlFor="language-select">
              {t('Language')}
            </label>
            <select
              id="language-select"
              aria-label={t('Language')}
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value === 'fr' ? 'fr' : 'en')}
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

      {files.length === 0 ? (
        <LandingScreen
          t={t}
          onChooseFolder={() => folderInputRef.current?.click()}
          onChooseFiles={() => fileInputRef.current?.click()}
          onLoadSample={handleLoadSample}
        />
      ) : !showAdvancedControls ? (
        <ReadyScreen
          t={t}
          selectedCount={outputStats.selectedCount}
          tokenCount={outputStats.tokens}
          outputFormat={outputFormat}
          isIngesting={isIngesting}
          hasOutput={Boolean(bundledOutput)}
          onDownload={handleDownloadBundle}
          onAdvance={() => setShowAdvancedControls(true)}
        />
      ) : (
        /* ================================================================== */
        /* MAIN SPLIT-PANE WORKSPACE                                          */
        /* ================================================================== */
        <main className="flex-1 max-w-[1800px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 lg:p-5 items-start">
          {/* ================================================================ */}
          {/* LEFT SIDEBAR: SMART EXCLUSIONS & INTERACTIVE FILE TREE           */}
          {/* ================================================================ */}
          <aside className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4">
            <SmartExclusionsPanel
              t={t}
              presets={exclusionPresets}
              onTogglePreset={(id) =>
                setExclusionPresets((previous) =>
                  previous.map((preset) =>
                    preset.id === id ? { ...preset, enabled: !preset.enabled } : preset
                  )
                )
              }
              excludeLargeFiles={excludeLargeFiles}
              onSetExcludeLargeFiles={setExcludeLargeFiles}
              maxFileSizeKB={maxFileSizeKB}
              onSetMaxFileSizeKB={setMaxFileSizeKB}
              customPatterns={customPatterns}
              onSetCustomPatterns={setCustomPatterns}
              onReapplyRules={handleReapplyRules}
              expanded={exclusionsExpanded}
              onToggleExpanded={() => setExclusionsExpanded(!exclusionsExpanded)}
            />

            <ProjectExplorerPanel
              t={t}
              selectedCount={outputStats.selectedCount}
              nonBinaryCount={outputStats.totalCount - outputStats.binaryCount}
              binaryCount={outputStats.binaryCount}
              showExcludedInTree={showExcludedInTree}
              onSetShowExcluded={setShowExcludedInTree}
              treeSearch={treeSearch}
              onSetTreeSearch={setTreeSearch}
              onSelectAll={handleSelectAll}
              onExpandAll={handleExpandAllFolders}
              onCollapseAll={handleCollapseAllFolders}
              isIngesting={isIngesting}
              hasMatchingFiles={fileTree.subFolders.length > 0 || fileTree.sortedFiles.length > 0}
              treeContent={renderTreeNodes(fileTree, 0)}
            />
          </aside>

          {/* ================================================================ */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
            <OutputSettingsPanel
              t={t}
              selectedCount={outputStats.selectedCount}
              tokens={outputStats.tokens}
              lines={outputStats.lines}
              chars={outputStats.chars}
              onShowTopFiles={() => setShowTopFilesModal(true)}
              outputFormat={outputFormat}
              onSetOutputFormat={setOutputFormat}
              includeTree={includeTree}
              onSetIncludeTree={setIncludeTree}
              includeMetadata={includeMetadata}
              onSetIncludeMetadata={setIncludeMetadata}
              includeLineNumbers={includeLineNumbers}
              onSetIncludeLineNumbers={setIncludeLineNumbers}
              stripEmptyLines={stripEmptyLines}
              onSetStripEmptyLines={setStripEmptyLines}
              promptPresets={PROMPT_PRESETS}
              promptPresetId={promptPresetId}
              onSelectPromptPreset={handleSelectPromptPreset}
              promptPosition={promptPosition}
              onSetPromptPosition={setPromptPosition}
              customPromptText={customPromptText}
              onSetCustomPromptText={setCustomPromptText}
            />
            <OutputPreviewPanel
              t={t}
              outputFormat={outputFormat}
              bundledOutput={bundledOutput}
              selectedCount={selectedFiles.length}
              displayedOutput={displayedOutput}
              isTruncatedPreview={isTruncatedPreview}
              previewCharLimit={PREVIEW_CHAR_LIMIT}
              showFullOutput={showFullOutput}
              copied={copied}
              onCopy={handleCopyOutput}
              onDownload={handleDownloadBundle}
              onShowFullOutput={() => setShowFullOutput(true)}
              onHideFullOutput={() => setShowFullOutput(false)}
            />
          </div>
        </main>
      )}

      {previewFile && (
        <FilePreviewDialog
          t={t}
          file={previewFile}
          included={Boolean(
            evaluatedFiles.find((file) => file.path === previewFile.path)?.selected
          )}
          onToggleSelection={() => toggleFileSelection(previewFile.path)}
          onClose={() => setPreviewFile(null)}
        />
      )}

      {showTopFilesModal && (
        <LargestFilesDialog
          t={t}
          files={topHeavyFiles}
          totalTokens={outputStats.tokens}
          onToggleFile={toggleFileSelection}
          onClose={() => setShowTopFilesModal(false)}
        />
      )}
    </div>
  );
}
