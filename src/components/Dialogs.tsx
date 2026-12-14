import { BarChart3, X } from 'lucide-react';
import { formatBytes } from '../core/exclusions';
import type { EvaluatedFile } from '../core/types';

type Translate = (text: string) => string;

interface FilePreviewDialogProps {
  t: Translate;
  file: EvaluatedFile;
  included: boolean;
  onToggleSelection: () => void;
  onClose: () => void;
}

export function FilePreviewDialog({
  t,
  file,
  included,
  onToggleSelection,
  onClose,
}: FilePreviewDialogProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[85vh] rounded-2xl bg-white border border-slate-300 shadow-2xl flex flex-col overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-mono font-semibold text-slate-900 truncate">{file.path}</h3>
            <p className="text-xs text-slate-600 font-mono mt-0.5">
              {t('Language:')} {file.language} • {t('Size:')} {formatBytes(file.size)} • ~
              {file.tokens.toLocaleString()} {t('tokens')}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleSelection}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                included
                  ? 'bg-emerald-500/15 text-emerald-700 border-emerald-500/40'
                  : 'bg-slate-100 text-slate-700 border-slate-300'
              }`}
            >
              {included ? t('Included in Bundle') : t('Excluded (Click to Include)')}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer"
              aria-label={t('Close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <pre className="p-4 bg-slate-50 text-slate-800 font-mono text-xs leading-relaxed overflow-auto flex-1">
          {file.content}
        </pre>
      </div>
    </div>
  );
}

interface LargestFilesDialogProps {
  t: Translate;
  files: EvaluatedFile[];
  totalTokens: number;
  onToggleFile: (path: string) => void;
  onClose: () => void;
}

export function LargestFilesDialog({
  t,
  files,
  totalTokens,
  onToggleFile,
  onClose,
}: LargestFilesDialogProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white border border-slate-300 shadow-2xl overflow-hidden"
        onClick={(event) => event.stopPropagation()}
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
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer"
            aria-label={t('Close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 max-h-[65vh] overflow-y-auto divide-y divide-slate-200/80">
          {files.map((file) => {
            const share = totalTokens > 0 ? ((file.tokens / totalTokens) * 100).toFixed(1) : 0;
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
                    onClick={() => onToggleFile(file.path)}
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
  );
}
