import React from 'react';
import {
  AlertCircle,
  Braces,
  Brackets,
  CheckCircle2,
  CircleDashed,
  HardDrive,
  KeyRound,
  Layers,
} from 'lucide-react';
import { JsonErrorInfo, JsonStats } from '../types/json';
import { formatBytes } from '../utils/jsonUtils';

interface StatsBarProps {
  isValid: boolean;
  isEmpty: boolean;
  error?: JsonErrorInfo;
  stats: JsonStats | null;
  copiedPathBanner: string | null;
}

export const StatsBar: React.FC<StatsBarProps> = ({
  isValid,
  isEmpty,
  error,
  stats,
  copiedPathBanner,
}) => {
  return (
    <section
      aria-label="Validation status and JSON payload statistics"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-white px-4 py-1.5 text-xs dark:border-zinc-800/90 dark:bg-zinc-950"
    >
      {/* Left: Live Validation Status Pill */}
      <div className="flex items-center gap-2.5">
        {isEmpty ? (
          <span
            data-testid="validation-status"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300/80 bg-zinc-100 px-2.5 py-0.5 font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
          >
            <CircleDashed className="h-3.5 w-3.5 text-zinc-400" />
            <span>Awaiting JSON Input</span>
          </span>
        ) : isValid ? (
          <span
            data-testid="validation-status"
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Valid JSON</span>
          </span>
        ) : (
          <span
            data-testid="validation-status"
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
          >
            <AlertCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
            <span>
              Invalid JSON · Line {error?.line ?? 1}, Col {error?.column ?? 1}
            </span>
          </span>
        )}

        {/* Copied Path Toast Pill */}
        {copiedPathBanner && (
          <div
            role="status"
            data-testid="copied-path-banner"
            className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-cyan-700 dark:text-cyan-300"
          >
            <span>Copied path:</span>
            <code className="font-semibold">{copiedPathBanner}</code>
          </div>
        )}
      </div>

      {/* Right: Metrics Strip */}
      <div
        data-testid="stats-panel"
        className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-zinc-600 tabular-nums dark:text-zinc-400"
      >
        <div className="flex items-center gap-1" title="Total object keys across the payload">
          <KeyRound className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
          <span className="text-zinc-500 dark:text-zinc-500">Keys:</span>
          <strong
            data-testid="stat-keys"
            className="font-semibold text-zinc-900 dark:text-zinc-200"
          >
            {stats ? stats.totalKeys.toLocaleString() : 0}
          </strong>
        </div>

        <span className="text-zinc-300 dark:text-zinc-800">·</span>

        <div className="flex items-center gap-1" title="Total JSON objects">
          <Braces className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
          <span className="text-zinc-500 dark:text-zinc-500">Objects:</span>
          <strong
            data-testid="stat-objects"
            className="font-semibold text-zinc-900 dark:text-zinc-200"
          >
            {stats ? stats.objects.toLocaleString() : 0}
          </strong>
        </div>

        <span className="text-zinc-300 dark:text-zinc-800">·</span>

        <div className="flex items-center gap-1" title="Total JSON arrays">
          <Brackets className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
          <span className="text-zinc-500 dark:text-zinc-500">Arrays:</span>
          <strong
            data-testid="stat-arrays"
            className="font-semibold text-zinc-900 dark:text-zinc-200"
          >
            {stats ? stats.arrays.toLocaleString() : 0}
          </strong>
        </div>

        <span className="text-zinc-300 dark:text-zinc-800">·</span>

        <div className="flex items-center gap-1" title="Maximum nesting depth">
          <Layers className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
          <span className="text-zinc-500 dark:text-zinc-500">Max Depth:</span>
          <strong
            data-testid="stat-depth"
            className="font-semibold text-zinc-900 dark:text-zinc-200"
          >
            {stats ? stats.maxDepth : 0}
          </strong>
        </div>

        <span className="text-zinc-300 dark:text-zinc-800">·</span>

        <div className="flex items-center gap-1" title="UTF-8 payload size">
          <HardDrive className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
          <span className="text-zinc-500 dark:text-zinc-500">Size:</span>
          <strong
            data-testid="stat-size"
            className="font-semibold text-zinc-900 dark:text-zinc-200"
          >
            {stats ? formatBytes(stats.byteSize) : '0 B'}
          </strong>
        </div>
      </div>
    </section>
  );
};
