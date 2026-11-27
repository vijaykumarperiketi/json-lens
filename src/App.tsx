import React, { useCallback, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { Toolbar } from './components/Toolbar';
import { StatsBar } from './components/StatsBar';
import { JsonEditor } from './components/JsonEditor';
import { JsonTreeView } from './components/JsonTreeView';
import { useLocalStorageTheme } from './hooks/useLocalStorageTheme';
import { DEFAULT_SAMPLE_JSON, SAMPLE_PRESETS } from './data/sampleJson';
import {
  calculateJsonStats,
  formatJson,
  minifyJson,
  validateAndParseJson,
} from './utils/jsonUtils';
import { JsonSamplePreset } from './types/json';

export const App: React.FC = () => {
  const { theme, toggleTheme } = useLocalStorageTheme();
  const [rawJson, setRawJson] = useState<string>(DEFAULT_SAMPLE_JSON);
  const [activePresetId, setActivePresetId] = useState<string>(SAMPLE_PRESETS[0].id);
  const [indentSize, setIndentSize] = useState<number>(2);
  const [copiedType, setCopiedType] = useState<'formatted' | 'minified' | null>(null);
  const [copiedPathBanner, setCopiedPathBanner] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('json-lens-data.json');

  const validation = useMemo(() => validateAndParseJson(rawJson), [rawJson]);

  const stats = useMemo(() => {
    if (!validation.isValid || validation.value === undefined) {
      return null;
    }
    return calculateJsonStats(validation.value, rawJson);
  }, [validation, rawJson]);

  const handleFormat = useCallback(() => {
    if (!validation.isValid) return;
    try {
      const formatted = formatJson(rawJson, indentSize, false);
      setRawJson(formatted);
    } catch {
      // Ignored if invalid
    }
  }, [rawJson, indentSize, validation.isValid]);

  const handleSortKeys = useCallback(() => {
    if (!validation.isValid) return;
    try {
      const sorted = formatJson(rawJson, indentSize, true);
      setRawJson(sorted);
    } catch {
      // Ignored if invalid
    }
  }, [rawJson, indentSize, validation.isValid]);

  const handleMinify = useCallback(() => {
    if (!validation.isValid) return;
    try {
      const minified = minifyJson(rawJson);
      setRawJson(minified);
    } catch {
      // Ignored if invalid
    }
  }, [rawJson, validation.isValid]);

  const handleCopyFormatted = useCallback(async () => {
    if (!validation.isValid) return;
    setCopiedType('formatted');
    setTimeout(() => {
      setCopiedType((curr) => (curr === 'formatted' ? null : curr));
    }, 1800);
    try {
      const formatted = formatJson(rawJson, indentSize, false);
      await navigator.clipboard.writeText(formatted);
    } catch {
      // Clipboard API fallback not needed in modern environments or test mocks
    }
  }, [rawJson, indentSize, validation.isValid]);

  const handleCopyMinified = useCallback(async () => {
    if (!validation.isValid) return;
    setCopiedType('minified');
    setTimeout(() => {
      setCopiedType((curr) => (curr === 'minified' ? null : curr));
    }, 1800);
    try {
      const minified = minifyJson(rawJson);
      await navigator.clipboard.writeText(minified);
    } catch {
      // Ignore
    }
  }, [rawJson, validation.isValid]);

  const handleCopyPath = useCallback(async (path: string) => {
    setCopiedPathBanner(path);
    setTimeout(() => {
      setCopiedPathBanner((curr) => (curr === path ? null : curr));
    }, 2400);
    try {
      await navigator.clipboard.writeText(path);
    } catch {
      // Ignore
    }
  }, []);

  const handleUploadFile = useCallback((file: File) => {
    setFileName(file.name || 'uploaded.json');
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content === 'string') {
        setRawJson(content);
      }
    };
    reader.readAsText(file);
  }, []);

  const handleDownload = useCallback(() => {
    if (!validation.isValid) return;
    const blob = new Blob([rawJson], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const downloadName = fileName.endsWith('.json') ? fileName : `${fileName}.json`;
    link.download = downloadName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [rawJson, validation.isValid, fileName]);

  const handleSelectPreset = useCallback(
    (preset: JsonSamplePreset) => {
      setActivePresetId(preset.id);
      setFileName(`${preset.id}.json`);
      setRawJson(JSON.stringify(preset.data, null, indentSize));
    },
    [indentSize]
  );

  const handleLoadSample = useCallback(() => {
    const activePreset =
      SAMPLE_PRESETS.find((p) => p.id === activePresetId) ?? SAMPLE_PRESETS[0];
    setFileName(`${activePreset.id}.json`);
    setRawJson(JSON.stringify(activePreset.data, null, indentSize));
  }, [activePresetId, indentSize]);

  const handleClear = useCallback(() => {
    setRawJson('');
    setCopiedPathBanner(null);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-100 text-zinc-900 transition-colors lg:h-screen lg:overflow-hidden dark:bg-zinc-950 dark:text-zinc-100">
      {/* Top Navigation */}
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        presets={SAMPLE_PRESETS}
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
      />

      {/* Primary Action Toolbar */}
      <Toolbar
        isValid={validation.isValid}
        isEmpty={validation.isEmpty}
        indentSize={indentSize}
        onChangeIndentSize={(nextSize) => {
          setIndentSize(nextSize);
          if (validation.isValid) {
            try {
              setRawJson(formatJson(rawJson, nextSize, false));
            } catch {
              // ignore
            }
          }
        }}
        onFormat={handleFormat}
        onSortKeys={handleSortKeys}
        onMinify={handleMinify}
        onCopyFormatted={handleCopyFormatted}
        onCopyMinified={handleCopyMinified}
        onUploadFile={handleUploadFile}
        onDownload={handleDownload}
        onLoadSample={handleLoadSample}
        onClear={handleClear}
        copiedType={copiedType}
      />

      {/* Live Validation & Statistics Strip */}
      <StatsBar
        isValid={validation.isValid}
        isEmpty={validation.isEmpty}
        error={validation.error}
        stats={stats}
        copiedPathBanner={copiedPathBanner}
      />

      {/* Two-Pane Responsive Workspace (Stacked on mobile, Side-by-side on desktop) */}
      <main className="grid flex-1 grid-cols-1 divide-y divide-zinc-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0 lg:overflow-hidden dark:divide-zinc-800/90">
        <section
          aria-label="JSON Editor Pane"
          className="flex h-[480px] flex-col overflow-hidden lg:h-full"
        >
          <JsonEditor
            value={rawJson}
            onChange={setRawJson}
            error={validation.error}
            isEmpty={validation.isEmpty}
            onLoadSample={handleLoadSample}
            onUploadFile={handleUploadFile}
          />
        </section>

        <section
          aria-label="JSON Interactive Tree Pane"
          className="flex h-[520px] flex-col overflow-hidden lg:h-full"
        >
          <JsonTreeView
            isValid={validation.isValid}
            isEmpty={validation.isEmpty}
            data={validation.value}
            error={validation.error}
            onCopyPath={handleCopyPath}
            onLoadSample={handleLoadSample}
          />
        </section>
      </main>
    </div>
  );
};

export default App;
