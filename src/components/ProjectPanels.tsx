import {
  ChevronDown,
  ChevronRight,
  FolderOpen,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { ExclusionPreset } from '../core/types';

type Translate = (text: string) => string;

interface SmartExclusionsPanelProps {
  t: Translate;
  presets: ExclusionPreset[];
  onTogglePreset: (id: string) => void;
  excludeLargeFiles: boolean;
  onSetExcludeLargeFiles: (value: boolean) => void;
  maxFileSizeKB: number;
  onSetMaxFileSizeKB: (value: number) => void;
  customPatterns: string;
  onSetCustomPatterns: (value: string) => void;
  onReapplyRules: () => void;
  expanded: boolean;
  onToggleExpanded: () => void;
}

export function SmartExclusionsPanel({
  t,
  presets,
  onTogglePreset,
  excludeLargeFiles,
  onSetExcludeLargeFiles,
  maxFileSizeKB,
  onSetMaxFileSizeKB,
  customPatterns,
  onSetCustomPatterns,
  onReapplyRules,
  expanded,
  onToggleExpanded,
}: SmartExclusionsPanelProps) {
  return (
    <section className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-sm">
      <button
        type="button"
        onClick={onToggleExpanded}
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
            {presets.filter((preset) => preset.enabled).length} {t('active')}
          </span>
          {expanded ? (
            <ChevronDown className="w-4 h-4 text-slate-600" />
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-600" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="p-4 border-t border-slate-200/80 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
            {presets.map((preset) => (
              <label
                key={preset.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50/50 hover:bg-slate-100/70 border border-slate-200/80 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    checked={preset.enabled}
                    onChange={() => onTogglePreset(preset.id)}
                    className="rounded border-slate-300 bg-slate-100 text-indigo-500 focus:ring-indigo-500/40"
                  />
                  <span className="text-xs text-slate-700 truncate">{t(preset.label)}</span>
                </div>
              </label>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-slate-50/50 border border-slate-200/80">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={excludeLargeFiles}
                onChange={(event) => onSetExcludeLargeFiles(event.target.checked)}
                className="rounded border-slate-300 bg-slate-100 text-indigo-500 focus:ring-indigo-500/40"
              />
              <span>{t('Skip files larger than')}</span>
            </label>
            <div className="flex items-center gap-1">
              <label className="sr-only" htmlFor="max-file-size-kb">
                {t('Maximum file size (KB)')}
              </label>
              <input
                id="max-file-size-kb"
                name="maxFileSizeKB"
                type="number"
                min={10}
                max={10000}
                step={50}
                value={maxFileSizeKB}
                disabled={!excludeLargeFiles}
                onChange={(event) =>
                  onSetMaxFileSizeKB(Math.max(10, Number(event.target.value) || 500))
                }
                className="w-16 px-2 py-0.5 text-right font-mono text-xs rounded bg-white border border-slate-300 text-slate-800 disabled:opacity-40 focus:outline-none focus:border-indigo-500"
              />
              <span className="text-xs font-mono text-slate-600">KB</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="custom-exclude-patterns"
                className="text-[11px] font-medium text-slate-600"
              >
                {t('Custom Exclude Patterns (comma-separated)')}
              </label>
              <button
                type="button"
                onClick={onReapplyRules}
                className="inline-flex items-center gap-1 text-[11px] text-indigo-600 hover:text-indigo-700 cursor-pointer"
                title={t('Reset manual checkbox overrides to match rules')}
              >
                <RefreshCw className="w-3 h-3" />
                <span>{t('Sync rules')}</span>
              </button>
            </div>
            <input
              id="custom-exclude-patterns"
              name="customExcludePatterns"
              type="text"
              value={customPatterns}
              onChange={(event) => onSetCustomPatterns(event.target.value)}
              placeholder={t('e.g. *.svg, migrations/, *.stories.tsx')}
              className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-800 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      )}
    </section>
  );
}

interface ProjectExplorerPanelProps {
  t: Translate;
  selectedCount: number;
  nonBinaryCount: number;
  binaryCount: number;
  showExcludedInTree: boolean;
  onSetShowExcluded: (value: boolean) => void;
  treeSearch: string;
  onSetTreeSearch: (value: string) => void;
  onSelectAll: (selected: boolean) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  isIngesting: boolean;
  hasMatchingFiles: boolean;
  treeContent: ReactNode;
}

export function ProjectExplorerPanel({
  t,
  selectedCount,
  nonBinaryCount,
  binaryCount,
  showExcludedInTree,
  onSetShowExcluded,
  treeSearch,
  onSetTreeSearch,
  onSelectAll,
  onExpandAll,
  onCollapseAll,
  isIngesting,
  hasMatchingFiles,
  treeContent,
}: ProjectExplorerPanelProps) {
  return (
    <section className="rounded-xl bg-white border border-slate-200 flex flex-col overflow-hidden shadow-sm">
      <div className="px-4 py-3 bg-slate-50/60 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FolderOpen className="w-4 h-4 text-emerald-700" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
            {t('Project Files')}
          </h2>
          <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-100 text-emerald-700 border border-slate-300/80">
            {selectedCount}/{nonBinaryCount}
          </span>
        </div>

        <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showExcludedInTree}
            onChange={(event) => onSetShowExcluded(event.target.checked)}
            className="rounded border-slate-300 bg-slate-100 text-indigo-500"
          />
          <span>{t('Show excluded')}</span>
        </label>
      </div>

      <div className="p-3 border-b border-slate-200/80 space-y-2.5 bg-slate-50/30">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <label className="sr-only" htmlFor="project-file-search">
            {t('Filter files by name or path...')}
          </label>
          <input
            id="project-file-search"
            name="projectFileSearch"
            type="text"
            value={treeSearch}
            onChange={(event) => onSetTreeSearch(event.target.value)}
            placeholder={t('Filter files by name or path...')}
            className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          {treeSearch && (
            <button
              type="button"
              onClick={() => onSetTreeSearch('')}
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
              onClick={() => onSelectAll(true)}
              className="px-2 py-1 rounded bg-slate-100/80 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
            >
              {t('Select All')}
            </button>
            <button
              type="button"
              onClick={() => onSelectAll(false)}
              className="px-2 py-1 rounded bg-slate-100/80 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
            >
              {t('Deselect All')}
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onExpandAll}
              className="px-2 py-1 rounded bg-slate-100/50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
            >
              {t('Expand')}
            </button>
            <button
              type="button"
              onClick={onCollapseAll}
              className="px-2 py-1 rounded bg-slate-100/50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
            >
              {t('Collapse')}
            </button>
          </div>
        </div>
      </div>

      <div className="p-2 max-h-[540px] overflow-y-auto custom-scrollbar">
        {isIngesting ? (
          <div className="py-12 text-center text-xs text-slate-600">
            {t('Reading local files...')}
          </div>
        ) : !hasMatchingFiles ? (
          <div className="py-10 text-center text-xs text-slate-500">
            {t('No matching files found.')}
          </div>
        ) : (
          treeContent
        )}
      </div>

      <div className="px-4 py-2 bg-white/60 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-slate-500">
        <span>{t('Click any file to inspect')}</span>
        <span>
          {binaryCount} {t('binary skipped')}
        </span>
      </div>
    </section>
  );
}
