import {
  Check,
  Code2,
  Cpu,
  Download,
  FileCode,
  FolderPlus,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { OutputFormat } from '../core/types';

type Translate = (text: string) => string;

interface LandingScreenProps {
  t: Translate;
  onChooseFolder: () => void;
  onChooseFiles: () => void;
  onLoadSample: () => void;
}

export function LandingScreen({
  t,
  onChooseFolder,
  onChooseFiles,
  onLoadSample,
}: LandingScreenProps) {
  return (
    <main className="flex-1 flex items-center justify-center p-6">
      <div className="max-w-2xl w-full">
        <div
          onClick={onChooseFolder}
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
            <code className="text-slate-700">node_modules</code>,{' '}
            <code className="text-slate-700">.git</code>,{' '}
            {t('lockfiles, and binaries while calculating real-time LLM token budgets.')}
          </p>

          <div
            className="flex flex-wrap items-center justify-center gap-3"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={onChooseFolder}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/25 transition-all cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              <span>{t('Choose Local Folder')}</span>
            </button>

            <button
              type="button"
              onClick={onChooseFiles}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-sm font-semibold transition-all cursor-pointer"
            >
              <FileCode className="w-4 h-4" />
              <span>{t('Choose Individual Files')}</span>
            </button>

            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 border border-emerald-500/30 text-sm font-semibold transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{t('Try Sample Codebase')}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
          <div className="p-4 rounded-xl bg-slate-50/50 border border-slate-200/80">
            <div className="flex items-center gap-2 text-indigo-600 font-semibold text-xs mb-1">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{t('Smart Exclusions')}</span>
            </div>
            <p className="text-xs text-slate-600">
              {t(
                'Interactive tri-state file tree with instant glob filters, binary skipping & size guards.'
              )}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50/50 border border-slate-200/80">
            <div className="flex items-center gap-2 text-emerald-700 font-semibold text-xs mb-1">
              <Code2 className="w-3.5 h-3.5" />
              <span>{t('Markdown, XML & JSON')}</span>
            </div>
            <p className="text-xs text-slate-600">
              {t(
                'Optimized structured templates including Claude CDATA XML and custom prompt wrappers.'
              )}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50/50 border border-slate-200/80">
            <div className="flex items-center gap-2 text-amber-700 font-semibold text-xs mb-1">
              <Cpu className="w-3.5 h-3.5" />
              <span>{t('Token Estimates')}</span>
            </div>
            <p className="text-xs text-slate-600">
              {t(
                'Code-aware token estimates update as you select files to help track bundle size.'
              )}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

interface ReadyScreenProps {
  t: Translate;
  selectedCount: number;
  tokenCount: number;
  outputFormat: OutputFormat;
  isIngesting: boolean;
  hasOutput: boolean;
  onDownload: () => void;
  onAdvance: () => void;
}

export function ReadyScreen({
  t,
  selectedCount,
  tokenCount,
  outputFormat,
  isIngesting,
  hasOutput,
  onDownload,
  onAdvance,
}: ReadyScreenProps) {
  return (
    <main className="flex-1 flex items-center justify-center p-6">
      <section className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="w-12 h-12 mb-5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
          <Check className="w-6 h-6 text-emerald-700" />
        </div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          {t('Your codebase is ready')}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {selectedCount.toLocaleString()} {t('files selected')} · {tokenCount.toLocaleString()}{' '}
          {t('estimated tokens')} · {outputFormat.toUpperCase()} {t('format')}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={!hasOutput || isIngesting}
            onClick={onDownload}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm font-semibold shadow-lg shadow-indigo-600/20 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t('Download')}</span>
          </button>
          <button
            type="button"
            onClick={onAdvance}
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
  );
}
