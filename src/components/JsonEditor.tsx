import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ClipboardPaste,
  Code2,
  FileUp,
  Sparkles,
} from 'lucide-react';
import { JsonErrorInfo, JsonToken } from '../types/json';
import { tokenizeJsonLine } from '../utils/jsonUtils';

interface JsonEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  error?: JsonErrorInfo;
  isEmpty: boolean;
  onLoadSample: () => void;
  onUploadFile: (file: File) => void;
}

const MAX_HIGHLIGHT_LINES = 2500;
const MAX_HIGHLIGHT_CHARS = 180000;

function getTokenClassName(type: JsonToken['type']): string {
  switch (type) {
    case 'key':
      return 'text-sky-700 dark:text-sky-300 font-medium';
    case 'string':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'number':
      return 'text-amber-700 dark:text-amber-300';
    case 'boolean':
      return 'text-purple-700 dark:text-purple-300 font-semibold';
    case 'null':
      return 'text-rose-600 dark:text-rose-400 italic';
    case 'punctuation':
      return 'text-zinc-500 dark:text-zinc-400';
    case 'invalid':
      return 'text-rose-600 underline decoration-wavy dark:text-rose-400';
    default:
      return '';
  }
}

export const JsonEditor: React.FC<JsonEditorProps> = ({
  value,
  onChange,
  error,
  isEmpty,
  onLoadSample,
  onUploadFile,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const preRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [cursorPos, setCursorPos] = useState<{ line: number; col: number }>({
    line: 1,
    col: 1,
  });

  const lines = useMemo(() => {
    if (!value) return [''];
    return value.split('\n');
  }, [value]);

  const shouldHighlight =
    value.length <= MAX_HIGHLIGHT_CHARS && lines.length <= MAX_HIGHLIGHT_LINES;

  const tokenizedLines = useMemo(() => {
    if (!shouldHighlight || !value) return null;
    return lines.map((line) => tokenizeJsonLine(line));
  }, [lines, shouldHighlight, value]);

  const handleScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const updateCursorMetrics = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    const selStart = ta.selectionStart ?? 0;
    const uptoCursor = ta.value.slice(0, selStart);
    const splitLines = uptoCursor.split('\n');
    setCursorPos({
      line: splitLines.length,
      col: (splitLines[splitLines.length - 1]?.length ?? 0) + 1,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const next = value.substring(0, start) + '  ' + value.substring(end);
      onChange(next);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  };

  const handleJumpToErrorLine = () => {
    if (!error || !textareaRef.current) return;
    const ta = textareaRef.current;
    const targetLine = Math.max(1, error.line);
    const lineHeight = 24; // leading-6 = 24px
    ta.focus();
    ta.scrollTop = Math.max(0, (targetLine - 4) * lineHeight);
    handleScroll();
  };

  const handlePasteFromClipboard = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      if (clipText) {
        onChange(clipText);
      }
    } catch {
      textareaRef.current?.focus();
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDraggingOver) setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onUploadFile(file);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex h-full min-h-[340px] flex-col bg-white dark:bg-zinc-950"
    >
      {/* Pane Subheader */}
      <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50/70 px-3.5 py-2 dark:border-zinc-800/80 dark:bg-zinc-900/40">
        <div className="flex items-center gap-2">
          <Code2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="text-xs font-semibold tracking-tight text-zinc-800 dark:text-zinc-200">
            JSON Input
          </span>
          <span className="rounded bg-zinc-200/70 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
            {lines.length} {lines.length === 1 ? 'line' : 'lines'}
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
          <span>
            Ln {cursorPos.line}, Col {cursorPos.col}
          </span>
          {!shouldHighlight && (
            <span
              className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-600 dark:text-amber-400"
              title="Large payload performance mode active"
            >
              Fast Mode
            </span>
          )}
        </div>
      </div>

      {/* Main Editor Canvas */}
      <div className="relative flex flex-1 overflow-hidden">
        {/* Line Numbers Gutter */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-12 shrink-0 overflow-hidden border-r border-zinc-200/80 bg-zinc-50/60 py-3 text-right font-mono text-[12px] leading-6 text-zinc-400 select-none tabular-nums dark:border-zinc-800/80 dark:bg-zinc-900/30 dark:text-zinc-600"
        >
          {lines.map((_, idx) => {
            const lineNumber = idx + 1;
            const isErrorLine = error?.line === lineNumber;
            return (
              <div
                key={lineNumber}
                className={`px-2.5 ${
                  isErrorLine
                    ? 'bg-rose-500/20 font-bold text-rose-600 dark:bg-rose-500/25 dark:text-rose-400'
                    : ''
                }`}
              >
                {lineNumber}
              </div>
            );
          })}
        </div>

        {/* Synchronized Highlight Layer + Editable Textarea */}
        <div className="relative flex-1 overflow-hidden">
          {shouldHighlight && tokenizedLines && (
            <pre
              ref={preRef}
              aria-hidden="true"
              data-testid="syntax-highlight-layer"
              className="pointer-events-none absolute inset-0 m-0 overflow-hidden p-3 font-mono text-[13px] leading-6 whitespace-pre"
            >
              {tokenizedLines.map((lineTokens, idx) => {
                const lineNumber = idx + 1;
                const isErrorLine = error?.line === lineNumber;
                return (
                  <div
                    key={lineNumber}
                    className={`min-h-6 ${
                      isErrorLine ? 'bg-rose-500/10 dark:bg-rose-500/15' : ''
                    }`}
                  >
                    {lineTokens.length === 0 ? (
                      '\n'
                    ) : (
                      lineTokens.map((tok, tIdx) => (
                        <span key={tIdx} className={getTokenClassName(tok.type)}>
                          {tok.value}
                        </span>
                      ))
                    )}
                  </div>
                );
              })}
            </pre>
          )}

          <textarea
            ref={textareaRef}
            aria-label="JSON input editor"
            data-testid="json-input-textarea"
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onScroll={handleScroll}
            onKeyUp={updateCursorMetrics}
            onClick={updateCursorMetrics}
            onKeyDown={handleKeyDown}
            placeholder="Paste or type raw JSON here, or drag & drop a .json file..."
            className={`absolute inset-0 h-full w-full resize-none overflow-auto bg-transparent p-3 font-mono text-[13px] leading-6 whitespace-pre focus:outline-none ${
              shouldHighlight
                ? 'text-transparent caret-zinc-900 selection:bg-emerald-500/25 dark:caret-emerald-400'
                : 'text-zinc-900 caret-zinc-900 dark:text-zinc-100 dark:caret-emerald-400'
            }`}
          />

          {/* Thoughtful Empty State Quick Actions */}
          {isEmpty && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              <div className="pointer-events-auto max-w-xs rounded-xl border border-dashed border-zinc-300 bg-zinc-50/90 p-5 shadow-xs backdrop-blur-xs dark:border-zinc-800 dark:bg-zinc-900/80">
                <p className="text-xs font-medium text-zinc-700 dark:text-zinc-200">
                  No JSON loaded
                </p>
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Type or paste raw JSON directly in the editor, drop a local{' '}
                  <code className="text-emerald-600 dark:text-emerald-400">.json</code> file, or start with sample data.
                </p>
                <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={onLoadSample}
                    className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-500/25 dark:text-emerald-300"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Load Sample JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePasteFromClipboard}
                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                  >
                    <ClipboardPaste className="h-3.5 w-3.5" />
                    <span>Paste</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Drag & Drop File Overlay */}
        {isDraggingOver && (
          <div className=" absolute inset-0 z-20 flex flex-col items-center justify-center bg-emerald-950/80 text-emerald-200 backdrop-blur-xs">
            <FileUp className="mb-2 h-8 w-8 animate-bounce text-emerald-400" />
            <p className="text-sm font-semibold">Drop JSON file to load locally</p>
            <p className="text-xs text-emerald-300/80">Processed 100% in your browser</p>
          </div>
        )}
      </div>

      {/* Inline Validation Error Diagnostic Banner */}
      {error && (
        <div
          role="alert"
          data-testid="json-error-banner"
          className="border-t border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs dark:border-rose-500/30 dark:bg-rose-950/60"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <div>
                <div className="font-semibold text-rose-800 dark:text-rose-200">
                  Syntax Error at Line {error.line}, Column {error.column}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-rose-700 dark:text-rose-300">
                  {error.message}
                </div>
                <div className="mt-1 text-[11px] text-rose-700/90 dark:text-rose-300/80">
                  💡 {error.hint}
                </div>
                {error.errorLineText && (
                  <pre className="mt-1.5 overflow-x-auto rounded border border-rose-500/20 bg-rose-950/30 px-2 py-1 font-mono text-[11px] text-rose-900 dark:text-rose-200">
                    {error.line}: {error.errorLineText}
                  </pre>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleJumpToErrorLine}
              className="shrink-0 rounded-md border border-rose-500/30 bg-rose-500/15 px-2.5 py-1 text-[11px] font-medium text-rose-800 transition hover:bg-rose-500/25 dark:text-rose-200"
            >
              Jump to Line {error.line}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
