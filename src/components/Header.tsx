import React from 'react';
import { Moon, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import { ThemeMode } from '../hooks/useLocalStorageTheme';
import { JsonSamplePreset } from '../types/json';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  presets: JsonSamplePreset[];
  activePresetId: string;
  onSelectPreset: (preset: JsonSamplePreset) => void;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  onToggleTheme,
  presets,
  activePresetId,
  onSelectPreset,
}) => {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white/95 px-4 py-2.5 backdrop-blur-md transition-colors dark:border-zinc-800/90 dark:bg-zinc-950/95">
      {/* Brand + Tagline */}
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-gradient-to-br from-emerald-500/15 via-cyan-500/10 to-blue-500/15 shadow-xs">
          <svg
            viewBox="0 0 24 24"
            className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M8 4H6a2 2 0 0 0-2 2v3a2 2 0 0 1-2 2 2 2 0 0 1 2 2v3a2 2 0 0 0 2 2h2" />
            <path d="M16 4h2a2 2 0 0 1 2 2v3a2 2 0 0 0 2 2 2 2 0 0 0-2 2v3a2 2 0 0 1-2 2h-2" />
            <circle cx="12" cy="12" r="2.5" />
          </svg>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2.5">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              JSON Lens
            </h1>
            <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
              v1.0
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Make sense of your JSON.
          </p>
        </div>
      </div>

      {/* Right controls: Privacy badge, Preset switcher, Theme toggle */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        <div
          className="hidden items-center gap-1.5 rounded-md border border-zinc-200/80 bg-zinc-100/80 px-2.5 py-1 text-[11px] font-medium text-zinc-600 md:flex dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-400"
          title="100% client-side execution. Your JSON never leaves your browser."
        >
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Local-Only · Zero Telemetry</span>
        </div>

        {/* Sample Preset Selector */}
        <div className="flex items-center gap-1.5">
          <label htmlFor="sample-preset-select" className="sr-only">
            Load Sample JSON Preset
          </label>
          <div className="relative flex items-center">
            <Sparkles className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <select
              id="sample-preset-select"
              aria-label="Sample JSON preset"
              value={activePresetId}
              onChange={(e) => {
                const found = presets.find((p) => p.id === e.target.value);
                if (found) onSelectPreset(found);
              }}
              className="h-8 cursor-pointer appearance-none rounded-md border border-zinc-200 bg-zinc-50 pr-7 pl-7 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/90"
            >
              {presets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  Sample: {preset.name}
                </option>
              ))}
            </select>
            <svg
              className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-zinc-400"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        </div>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="flex h-8 items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 focus:ring-2 focus:ring-emerald-500/40 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-zinc-700" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
