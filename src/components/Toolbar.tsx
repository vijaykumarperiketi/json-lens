import React, { useRef } from 'react';
import {
  ArrowDownAZ,
  Check,
  Copy,
  Download,
  Minimize2,
  RotateCcw,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';

interface ToolbarProps {
  isValid: boolean;
  isEmpty: boolean;
  indentSize: number;
  onChangeIndentSize: (size: number) => void;
  onFormat: () => void;
  onSortKeys: () => void;
  onMinify: () => void;
  onCopyFormatted: () => void;
  onCopyMinified: () => void;
  onUploadFile: (file: File) => void;
  onDownload: () => void;
  onLoadSample: () => void;
  onClear: () => void;
  copiedType: 'formatted' | 'minified' | null;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  isValid,
  isEmpty,
  indentSize,
  onChangeIndentSize,
  onFormat,
  onSortKeys,
  onMinify,
  onCopyFormatted,
  onCopyMinified,
  onUploadFile,
  onDownload,
  onLoadSample,
  onClear,
  copiedType,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
      e.target.value = '';
    }
  };

  const btnBase =
    'inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-40';
  const btnNeutral = `${btnBase} border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:bg-zinc-800`;
  const btnPrimary = `${btnBase} border-emerald-600/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25`;

  return (
    <div
      role="toolbar"
      aria-label="JSON transformation and file actions"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50/90 px-4 py-2 dark:border-zinc-800/90 dark:bg-zinc-900/60"
    >
      {/* Left group: Transform actions */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onFormat}
          disabled={!isValid}
          title="Format and beautify JSON"
          className={btnPrimary}
        >
          <Wand2 className="h-3.5 w-3.5" />
          <span>Format</span>
        </button>

        {/* Indent Selector */}
        <select
          aria-label="Indentation spaces"
          title="Indentation spaces"
          value={indentSize}
          onChange={(e) => onChangeIndentSize(Number(e.target.value))}
          className="h-7 cursor-pointer rounded-md border border-zinc-200 bg-white px-1.5 font-mono text-[11px] text-zinc-600 transition hover:border-zinc-300 focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
        >
          <option value={2}>2 sp</option>
          <option value={4}>4 sp</option>
        </select>

        <button
          type="button"
          onClick={onMinify}
          disabled={!isValid}
          title="Minify JSON to a single line"
          className={btnNeutral}
        >
          <Minimize2 className="h-3.5 w-3.5" />
          <span>Minify</span>
        </button>

        <button
          type="button"
          onClick={onSortKeys}
          disabled={!isValid}
          title="Sort object keys alphabetically"
          className={btnNeutral}
        >
          <ArrowDownAZ className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sort Keys</span>
        </button>

        <div className="mx-1 hidden h-4 w-px bg-zinc-300 sm:block dark:bg-zinc-800" />

        {/* Copy actions */}
        <button
          type="button"
          onClick={onCopyFormatted}
          disabled={!isValid}
          title="Copy formatted JSON to clipboard"
          className={btnNeutral}
        >
          {copiedType === 'formatted' ? (
            <Check className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span>{copiedType === 'formatted' ? 'Copied!' : 'Copy Formatted'}</span>
        </button>

        <button
          type="button"
          onClick={onCopyMinified}
          disabled={!isValid}
          title="Copy minified JSON to clipboard"
          className={btnNeutral}
        >
          {copiedType === 'minified' ? (
            <Check className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span>{copiedType === 'minified' ? 'Copied!' : 'Copy Minified'}</span>
        </button>
      </div>

      {/* Right group: File & workspace actions */}
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json,text/plain"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Upload JSON file input"
          data-testid="file-upload-input"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Upload a local JSON file"
          className={btnNeutral}
        >
          <Upload className="h-3.5 w-3.5" />
          <span>Upload</span>
        </button>

        <button
          type="button"
          onClick={onDownload}
          disabled={!isValid}
          title="Download processed JSON file"
          className={btnNeutral}
        >
          <Download className="h-3.5 w-3.5" />
          <span>Download</span>
        </button>

        <div className="mx-1 hidden h-4 w-px bg-zinc-300 sm:block dark:bg-zinc-800" />

        <button
          type="button"
          onClick={onLoadSample}
          title="Reset to built-in sample JSON"
          className={btnNeutral}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Sample JSON</span>
        </button>

        <button
          type="button"
          onClick={onClear}
          disabled={isEmpty}
          title="Clear JSON input"
          className={`${btnBase} border-zinc-200 bg-white text-rose-600 hover:border-rose-300 hover:bg-rose-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-rose-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-950/40`}
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Clear</span>
        </button>
      </div>
    </div>
  );
};
