import {
  BarChart3,
  Check,
  Code2,
  Copy,
  Cpu,
  Download,
  FileCode,
  FileJson,
  FileText,
  FileWarning,
  Info,
  Terminal,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PromptPreset, OutputFormat, PromptPosition } from '../core/types';
import { formatBytes } from '../core/exclusions';

type Translate = (text: string) => string;

const FORMAT_OPTIONS: { id: OutputFormat; label: string; icon: LucideIcon }[] = [
  { id: 'markdown', label: 'Markdown (.md)', icon: FileText },
  { id: 'xml', label: 'Claude XML (.xml)', icon: FileCode },
  { id: 'json', label: 'JSON (.json)', icon: FileJson },
];

interface OutputSettingsPanelProps {
  t: Translate;
  selectedCount: number;
  tokens: number;
  lines: number;
  chars: number;
  onShowTopFiles: () => void;
  outputFormat: OutputFormat;
  onSetOutputFormat: (format: OutputFormat) => void;
  includeTree: boolean;
  onSetIncludeTree: (value: boolean) => void;
  includeMetadata: boolean;
  onSetIncludeMetadata: (value: boolean) => void;
  includeLineNumbers: boolean;
  onSetIncludeLineNumbers: (value: boolean) => void;
  stripEmptyLines: boolean;
  onSetStripEmptyLines: (value: boolean) => void;
  promptPresets: PromptPreset[];
  promptPresetId: string;
  onSelectPromptPreset: (id: string) => void;
  promptPosition: PromptPosition;
  onSetPromptPosition: (position: PromptPosition) => void;
  customPromptText: string;
  onSetCustomPromptText: (value: string) => void;
}

export function OutputSettingsPanel({
  t,
  selectedCount,
  tokens,
  lines,
  chars,
  onShowTopFiles,
  outputFormat,
  onSetOutputFormat,
  includeTree,
  onSetIncludeTree,
  includeMetadata,
  onSetIncludeMetadata,
  includeLineNumbers,
  onSetIncludeLineNumbers,
  stripEmptyLines,
  onSetStripEmptyLines,
  promptPresets,
  promptPresetId,
  onSelectPromptPreset,
  promptPosition,
  onSetPromptPosition,
  customPromptText,
  onSetCustomPromptText,
}: OutputSettingsPanelProps) {
  return (
    <>
      <section className="rounded-xl bg-white border border-slate-200 p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
              <Cpu className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                {t('Token Estimate')}
              </h2>
              <p className="text-xs text-slate-600">
                <span className="font-mono font-semibold text-emerald-700">
                  {tokens.toLocaleString()}
                </span>{' '}
                {t('estimated tokens across')}{' '}
                <span className="font-mono text-slate-800">{selectedCount}</span> {t('files')} (
                <span className="font-mono text-slate-700">{lines.toLocaleString()}</span>{' '}
                {t('lines')} • {formatBytes(chars)})
              </p>
            </div>
          </div>
          {selectedCount > 0 && (
            <button
              type="button"
              onClick={onShowTopFiles}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs text-slate-700 transition-colors cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5 text-amber-700" />
              <span>{t('Largest Files')}</span>
            </button>
          )}
        </div>
      </section>

      <section className="rounded-xl bg-white border border-slate-200 p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 mr-1">
              {t('Format:')}
            </span>
            <div className="inline-flex p-1 rounded-lg bg-white border border-slate-200">
              {FORMAT_OPTIONS.map((format) => {
                const Icon = format.icon;
                const active = outputFormat === format.id;
                return (
                  <button
                    key={format.id}
                    type="button"
                    onClick={() => onSetOutputFormat(format.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t(format.label)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
            <FormatToggle
              checked={includeTree}
              label={t('Directory Tree')}
              onChange={onSetIncludeTree}
            />
            <FormatToggle
              checked={includeMetadata}
              label={t('File Metadata')}
              onChange={onSetIncludeMetadata}
            />
            <FormatToggle
              checked={includeLineNumbers}
              label={t('Line Numbers')}
              onChange={onSetIncludeLineNumbers}
            />
            <FormatToggle
              checked={stripEmptyLines}
              label={t('Strip Blank Lines')}
              onChange={onSetStripEmptyLines}
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200/80 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-emerald-700" />
                {t('Prompt Instructions:')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {promptPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPromptPreset(preset.id)}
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
              <label htmlFor="prompt-placement" className="text-slate-500">
                {t('Placement:')}
              </label>
              <select
                id="prompt-placement"
                name="promptPlacement"
                value={promptPosition}
                onChange={(event) =>
                  onSetPromptPosition(event.target.value === 'append' ? 'append' : 'prepend')
                }
                className="bg-white border border-slate-200 rounded-md px-2 py-1 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
              >
                <option value="prepend">{t('Prepend (Top)')}</option>
                <option value="append">{t('Append (Bottom)')}</option>
              </select>
            </div>
          </div>

          {(promptPresetId !== 'none' || customPromptText.length > 0) && (
            <>
              <label className="sr-only" htmlFor="custom-prompt-instructions">
                {t('Custom prompt instructions')}
              </label>
              <textarea
                id="custom-prompt-instructions"
                name="customPromptInstructions"
                rows={3}
                value={customPromptText}
                onChange={(event) => onSetCustomPromptText(event.target.value)}
                placeholder={t(
                  'Enter custom system instructions or prompt task to wrap around your codebase...'
                )}
                className="w-full p-2.5 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-800 placeholder-slate-500 focus:outline-none focus:border-indigo-500 leading-relaxed"
              />
            </>
          )}
        </div>
      </section>
    </>
  );
}

interface FormatToggleProps {
  checked: boolean;
  label: string;
  onChange: (value: boolean) => void;
}

function FormatToggle({ checked, label, onChange }: FormatToggleProps) {
  return (
    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="rounded border-slate-300 bg-slate-100 text-indigo-500"
      />
      <span>{label}</span>
    </label>
  );
}

interface OutputPreviewPanelProps {
  t: Translate;
  outputFormat: OutputFormat;
  bundledOutput: string;
  selectedCount: number;
  displayedOutput: string;
  isTruncatedPreview: boolean;
  previewCharLimit: number;
  showFullOutput: boolean;
  copied: boolean;
  onCopy: () => void;
  onDownload: () => void;
  onShowFullOutput: () => void;
  onHideFullOutput: () => void;
}

export function OutputPreviewPanel({
  t,
  outputFormat,
  bundledOutput,
  selectedCount,
  displayedOutput,
  isTruncatedPreview,
  previewCharLimit,
  showFullOutput,
  copied,
  onCopy,
  onDownload,
  onShowFullOutput,
  onHideFullOutput,
}: OutputPreviewPanelProps) {
  return (
    <section className="rounded-xl bg-white border border-slate-200 flex flex-col overflow-hidden shadow-sm">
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
            onClick={onCopy}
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
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {t('Download Bundle')} (.{outputFormat === 'markdown' ? 'md' : outputFormat})
            </span>
          </button>
        </div>
      </div>

      {isTruncatedPreview && (
        <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/25 flex items-center justify-between gap-2 text-xs text-amber-700">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0" />
            <span>
              {t('Showing first')} {previewCharLimit.toLocaleString()}{' '}
              {t('characters for smooth UI performance. Copy & Download include the full')}{' '}
              <strong>{bundledOutput.length.toLocaleString()}</strong> {t('chars')}.
            </span>
          </div>
          <button
            type="button"
            onClick={onShowFullOutput}
            className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-700 font-medium shrink-0 cursor-pointer"
          >
            {t('Render Full Preview')}
          </button>
        </div>
      )}

      {showFullOutput && bundledOutput.length > previewCharLimit && (
        <div className="px-4 py-2 bg-slate-100/70 border-b border-slate-300 flex items-center justify-between text-xs text-slate-700">
          <span>
            {t('Full preview rendered')} ({bundledOutput.length.toLocaleString()} {t('chars')}).
          </span>
          <button
            type="button"
            onClick={onHideFullOutput}
            className="text-indigo-600 hover:underline cursor-pointer"
          >
            {t('Truncate preview')}
          </button>
        </div>
      )}

      {selectedCount === 0 ? (
        <div className="p-12 text-center">
          <FileWarning className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-700">
            {t('No files selected for output')}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            {t(
              'Check files or folders in the left project tree, or adjust your Smart Exclusion filters to include source files.'
            )}
          </p>
        </div>
      ) : (
        <pre className="p-4 bg-slate-50 text-slate-800 font-mono text-xs leading-relaxed overflow-x-auto max-h-[620px] overflow-y-auto whitespace-pre">
          {displayedOutput}
        </pre>
      )}
    </section>
  );
}
