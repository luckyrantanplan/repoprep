export type OutputFormat = 'markdown' | 'xml' | 'json';
export type PromptPosition = 'prepend' | 'append';
export type Locale = 'en' | 'fr';

export interface ExclusionPreset {
  id: string;
  label: string;
  enabled: boolean;
  patterns: string[];
}

export interface WorkspaceFile {
  id: string;
  path: string;
  name: string;
  size: number;
  content: string;
  tokens: number;
  language: string;
  isBinary: boolean;
  manualOverride: boolean | null;
}

export interface EvaluatedFile extends WorkspaceFile {
  selected: boolean;
  excludedByRule: boolean;
  exclusionReason: string | null;
}

export type FileTreeCheckState = 'checked' | 'unchecked' | 'indeterminate';

export interface FileTreeNode {
  name: string;
  path: string;
  type: 'folder';
  children: Record<string, FileTreeNode>;
  files: EvaluatedFile[];
}

export interface FinalizedFileTreeNode {
  name: string;
  path: string;
  type: 'folder';
  subFolders: FinalizedFileTreeNode[];
  sortedFiles: EvaluatedFile[];
  totalFiles: number;
  selectedFiles: number;
  totalTokens: number;
  selectedTokens: number;
  totalSize: number;
  checkState: FileTreeCheckState;
}

export interface PromptPreset {
  id: string;
  name: string;
  position: PromptPosition;
  text: string;
}

export interface AppSettings {
  language: Locale;
  exclusionPresets: ExclusionPreset[];
  customPatterns: string;
  excludeLargeFiles: boolean;
  maxFileSizeKB: number;
  showExcludedInTree: boolean;
  outputFormat: OutputFormat;
  promptPresetId: string;
  promptPosition: PromptPosition;
  customPromptText: string;
  includeTree: boolean;
  includeLineNumbers: boolean;
  includeMetadata: boolean;
  stripEmptyLines: boolean;
}

export interface BundleFile {
  path: string;
  content: string;
  language: string;
  size: number;
  tokens: number;
}

export interface ExclusionResult {
  excluded: boolean;
  reason: string | null;
}
