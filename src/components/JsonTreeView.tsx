import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  Filter,
  FolderTree,
  Network,
  Search,
  X,
} from 'lucide-react';
import {
  JsonErrorInfo,
  JsonValue,
  SelectedNodeInfo,
} from '../types/json';
import {
  buildJsonPath,
  collectExpandablePaths,
  getJsonValueType,
  getValuePreview,
  searchJsonTree,
  toJsPropertyPath,
} from '../utils/jsonUtils';

interface JsonTreeViewProps {
  isValid: boolean;
  isEmpty: boolean;
  data?: JsonValue;
  error?: JsonErrorInfo;
  onCopyPath: (path: string) => void;
  onLoadSample: () => void;
}

/**
 * Highlights all case-insensitive occurrences of `query` inside `text`.
 */
function renderHighlightedText(text: string, query: string): React.ReactNode {
  if (!query) return text;
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const qLen = lowerQuery.length;

  if (qLen === 0 || !lowerText.includes(lowerQuery)) {
    return text;
  }

  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let matchIdx = lowerText.indexOf(lowerQuery, lastIdx);

  while (matchIdx !== -1) {
    if (matchIdx > lastIdx) {
      parts.push(text.slice(lastIdx, matchIdx));
    }
    parts.push(
      <mark
        key={matchIdx}
        className="rounded-xs bg-amber-400/35 px-0.5 font-semibold text-amber-950 ring-1 ring-amber-400/60 dark:bg-amber-400/25 dark:text-amber-200"
      >
        {text.slice(matchIdx, matchIdx + qLen)}
      </mark>
    );
    lastIdx = matchIdx + qLen;
    matchIdx = lowerText.indexOf(lowerQuery, lastIdx);
  }

  if (lastIdx < text.length) {
    parts.push(text.slice(lastIdx));
  }

  return parts;
}

interface TreeNodeRowProps {
  nodeKey: string | number | null;
  value: JsonValue;
  path: string;
  depth: number;
  isLast: boolean;
  expandedPaths: Set<string>;
  onToggleExpand: (path: string) => void;
  onSelectAndCopyNode: (info: SelectedNodeInfo) => void;
  selectedPath: string | null;
  justCopiedPath: string | null;
  searchQuery: string;
  matchedPaths: Set<string>;
  ancestorPaths: Set<string>;
  filterMatchesOnly: boolean;
}

const TreeNodeRow: React.FC<TreeNodeRowProps> = React.memo(
  ({
    nodeKey,
    value,
    path,
    depth,
    isLast,
    expandedPaths,
    onToggleExpand,
    onSelectAndCopyNode,
    selectedPath,
    justCopiedPath,
    searchQuery,
    matchedPaths,
    ancestorPaths,
    filterMatchesOnly,
  }) => {
    const valueType = getJsonValueType(value);
    const isContainer = valueType === 'object' || valueType === 'array';
    const isMatched = matchedPaths.has(path);
    const isAncestorOfMatch = ancestorPaths.has(path);

    if (
      filterMatchesOnly &&
      searchQuery &&
      !isMatched &&
      !isAncestorOfMatch &&
      path !== '$'
    ) {
      return null;
    }

    const isExpanded =
      expandedPaths.has(path) || (Boolean(searchQuery) && isAncestorOfMatch);

    const entries: Array<{ key: string | number; val: JsonValue; childPath: string }> =
      useMemo(() => {
        if (Array.isArray(value)) {
          return value.map((item, idx) => ({
            key: idx,
            val: item,
            childPath: buildJsonPath(path, idx, true),
          }));
        }
        if (value !== null && typeof value === 'object') {
          return Object.keys(value).map((k) => ({
            key: k,
            val: value[k],
            childPath: buildJsonPath(path, k, false),
          }));
        }
        return [];
      }, [value, path]);

    const hasChildren = entries.length > 0;
    const isSelected = selectedPath === path;
    const isJustCopied = justCopiedPath === path;

    const handleNodeClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      onSelectAndCopyNode({
        path,
        jsPath: toJsPropertyPath(path),
        keyOrIndex: nodeKey,
        type: valueType,
        valuePreview: getValuePreview(value),
        rawValue: value,
      });
    };

    const handleChevronClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (hasChildren) {
        onToggleExpand(path);
      }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        onSelectAndCopyNode({
          path,
          jsPath: toJsPropertyPath(path),
          keyOrIndex: nodeKey,
          type: valueType,
          valuePreview: getValuePreview(value),
          rawValue: value,
        });
      } else if (e.key === 'ArrowRight' && isContainer && hasChildren && !isExpanded) {
        e.preventDefault();
        e.stopPropagation();
        onToggleExpand(path);
      } else if (e.key === 'ArrowLeft' && isContainer && hasChildren && isExpanded) {
        e.preventDefault();
        e.stopPropagation();
        onToggleExpand(path);
      }
    };

    const renderPrimitiveValue = () => {
      switch (valueType) {
        case 'string': {
          const str = String(value);
          return (
            <span className="break-all text-emerald-700 dark:text-emerald-400">
              &quot;{renderHighlightedText(str, searchQuery)}&quot;
            </span>
          );
        }
        case 'number':
          return (
            <span className="font-semibold text-amber-700 dark:text-amber-300">
              {renderHighlightedText(String(value), searchQuery)}
            </span>
          );
        case 'boolean':
          return (
            <span className="font-semibold text-purple-700 dark:text-purple-300">
              {renderHighlightedText(String(value), searchQuery)}
            </span>
          );
        case 'null':
          return (
            <span className="rounded bg-rose-500/10 px-1 py-0.2 font-semibold text-rose-600 italic dark:text-rose-400">
              {renderHighlightedText('null', searchQuery)}
            </span>
          );
        default:
          return null;
      }
    };

    return (
      <div className="select-text">
        {/* Node Row */}
        <div
          role="treeitem"
          aria-expanded={isContainer && hasChildren ? isExpanded : undefined}
          aria-selected={isSelected}
          tabIndex={0}
          data-testid={`tree-node-${path}`}
          data-path={path}
          onClick={handleNodeClick}
          onKeyDown={handleKeyDown}
          title={`Click to copy JSONPath: ${path}`}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          className={`group flex cursor-pointer items-center justify-between gap-2 rounded-md py-1 pr-2.5 font-mono text-[12.5px] leading-5 transition ${
            isSelected
              ? 'bg-emerald-500/15 ring-1 ring-emerald-500/30 dark:bg-emerald-500/15'
              : isMatched
              ? 'bg-amber-500/10 hover:bg-amber-500/15 dark:bg-amber-500/10 dark:hover:bg-amber-500/20'
              : 'hover:bg-zinc-100 dark:hover:bg-zinc-900/90'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-1">
            {/* Expand / Collapse Trigger */}
            {isContainer && hasChildren ? (
              <button
                type="button"
                aria-label={isExpanded ? `Collapse ${path}` : `Expand ${path}`}
                onClick={handleChevronClick}
                className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded text-zinc-400 transition hover:bg-zinc-200/80 hover:text-zinc-700 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                {isExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
            ) : (
              <span className="inline-block h-4.5 w-4.5 shrink-0" />
            )}

            {/* Key or Index */}
            {nodeKey !== null ? (
              typeof nodeKey === 'number' ? (
                <span className="shrink-0 text-zinc-400 dark:text-zinc-500">
                  [{renderHighlightedText(String(nodeKey), searchQuery)}]
                  <span className="text-zinc-400 dark:text-zinc-500">: </span>
                </span>
              ) : (
                <span className="shrink-0 font-medium text-sky-700 dark:text-sky-300">
                  &quot;{renderHighlightedText(String(nodeKey), searchQuery)}&quot;
                  <span className="text-zinc-400 dark:text-zinc-500">: </span>
                </span>
              )
            ) : (
              <span className="shrink-0 rounded bg-zinc-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                root $
              </span>
            )}

            {/* Container summary or Primitive value */}
            {isContainer ? (
              <span className="inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                  {valueType === 'array' ? '[' : '{'}
                </span>
                {(!isExpanded || !hasChildren) && (
                  <>
                    <span className="rounded bg-zinc-200/70 px-1.5 py-0.2 text-[10.5px] text-zinc-600 dark:bg-zinc-800/90 dark:text-zinc-400">
                      {valueType === 'array'
                        ? `${entries.length} ${entries.length === 1 ? 'item' : 'items'}`
                        : `${entries.length} ${entries.length === 1 ? 'key' : 'keys'}`}
                    </span>
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                      {valueType === 'array' ? ']' : '}'}
                    </span>
                    {!isLast && <span className="text-zinc-400">,</span>}
                  </>
                )}
                {isExpanded && hasChildren && (
                  <span className="text-[10.5px] text-zinc-400 dark:text-zinc-500">
                    {valueType === 'array'
                      ? `${entries.length} ${entries.length === 1 ? 'item' : 'items'}`
                      : `${entries.length} ${entries.length === 1 ? 'key' : 'keys'}`}
                  </span>
                )}
              </span>
            ) : (
              <span className="min-w-0 truncate">
                {renderPrimitiveValue()}
                {!isLast && <span className="text-zinc-400">,</span>}
              </span>
            )}
          </div>

          {/* Right side: Path copy pill on hover or active copy */}
          <div className="flex shrink-0 items-center gap-1.5">
            {isJustCopied ? (
              <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                <Check className="h-3 w-3" />
                Copied {path}
              </span>
            ) : (
              <span className="hidden items-center gap-1 rounded border border-zinc-200/80 bg-white/90 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 group-hover:inline-flex dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <Copy className="h-2.5 w-2.5" />
                {path}
              </span>
            )}
          </div>
        </div>

        {/* Children if container and expanded */}
        {isContainer && hasChildren && isExpanded && (
          <div className="relative">
            {entries.map((entry, idx) => (
              <TreeNodeRow
                key={entry.childPath}
                nodeKey={entry.key}
                value={entry.val}
                path={entry.childPath}
                depth={depth + 1}
                isLast={idx === entries.length - 1}
                expandedPaths={expandedPaths}
                onToggleExpand={onToggleExpand}
                onSelectAndCopyNode={onSelectAndCopyNode}
                selectedPath={selectedPath}
                justCopiedPath={justCopiedPath}
                searchQuery={searchQuery}
                matchedPaths={matchedPaths}
                ancestorPaths={ancestorPaths}
                filterMatchesOnly={filterMatchesOnly}
              />
            ))}
            <div
              style={{ paddingLeft: `${depth * 16 + 28}px` }}
              className="py-0.5 font-mono text-[12.5px] leading-5 text-zinc-600 dark:text-zinc-400"
            >
              <span>{valueType === 'array' ? ']' : '}'}</span>
              {!isLast && <span className="text-zinc-400">,</span>}
            </div>
          </div>
        )}
      </div>
    );
  }
);

TreeNodeRow.displayName = 'TreeNodeRow';

export const JsonTreeView: React.FC<JsonTreeViewProps> = ({
  isValid,
  isEmpty,
  data,
  error,
  onCopyPath,
  onLoadSample,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMatchesOnly, setFilterMatchesOnly] = useState(false);
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(() => new Set(['$']));
  const [selectedNode, setSelectedNode] = useState<SelectedNodeInfo | null>(null);
  const [justCopiedPath, setJustCopiedPath] = useState<string | null>(null);
  const [copiedValueFeedback, setCopiedValueFeedback] = useState(false);

  // When valid JSON data changes, expand top 2 levels by default for immediate visibility
  useEffect(() => {
    if (isValid && data !== undefined) {
      const initialExpanded = collectExpandablePaths(data, 2);
      initialExpanded.add('$');
      setExpandedPaths(initialExpanded);
    }
  }, [isValid, data]);

  const searchResult = useMemo(() => {
    if (!isValid || data === undefined || !searchQuery.trim()) {
      return {
        query: '',
        matchedPaths: new Set<string>(),
        ancestorPaths: new Set<string>(),
        orderedMatches: [],
        matchCount: 0,
      };
    }
    return searchJsonTree(data, searchQuery);
  }, [isValid, data, searchQuery]);

  const handleToggleExpand = useCallback((path: string) => {
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  }, []);

  const handleExpandAll = useCallback(() => {
    if (!isValid || data === undefined) return;
    setExpandedPaths(collectExpandablePaths(data, Infinity));
  }, [isValid, data]);

  const handleCollapseAll = useCallback(() => {
    setExpandedPaths(new Set());
  }, []);

  const handleSelectAndCopyNode = useCallback(
    (info: SelectedNodeInfo) => {
      setSelectedNode(info);
      setJustCopiedPath(info.path);
      onCopyPath(info.path);
      setTimeout(() => {
        setJustCopiedPath((curr) => (curr === info.path ? null : curr));
      }, 1800);
    },
    [onCopyPath]
  );

  const handleCopySelectedValue = async () => {
    if (!selectedNode) return;
    const formattedValue =
      typeof selectedNode.rawValue === 'string'
        ? selectedNode.rawValue
        : JSON.stringify(selectedNode.rawValue, null, 2);
    try {
      await navigator.clipboard.writeText(formattedValue);
    } catch {
      // Fallback
    }
    setCopiedValueFeedback(true);
    setTimeout(() => setCopiedValueFeedback(false), 1600);
  };

  return (
    <div className="flex h-full min-h-[340px] flex-col bg-white dark:bg-zinc-950">
      {/* Tree Explorer Subheader + Search + Expand/Collapse controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50/70 px-3.5 py-2 dark:border-zinc-800/80 dark:bg-zinc-900/40">
        <div className="flex items-center gap-2">
          <FolderTree className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="text-xs font-semibold tracking-tight text-zinc-800 dark:text-zinc-200">
            Interactive Tree
          </span>
          <span className="hidden text-[11px] text-zinc-500 xl:inline dark:text-zinc-400">
            · Click any node to copy JSONPath
          </span>
        </div>

        {/* Search Input + Expand/Collapse Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Search Input */}
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="text"
              aria-label="Search keys and values"
              data-testid="tree-search-input"
              disabled={!isValid}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search keys or values..."
              className="h-7 w-44 rounded-md border border-zinc-200 bg-white pr-16 pl-7 text-xs text-zinc-800 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 sm:w-52 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
            {searchQuery && (
              <div className="absolute right-1.5 flex items-center gap-1">
                <span
                  data-testid="search-match-count"
                  className="rounded bg-amber-500/15 px-1 py-0.2 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300"
                >
                  {searchResult.matchCount}
                </span>
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="rounded p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>

          {/* Filter matches only toggle */}
          {searchQuery && (
            <button
              type="button"
              onClick={() => setFilterMatchesOnly((prev) => !prev)}
              title="Toggle showing only matching branches"
              aria-pressed={filterMatchesOnly}
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition ${
                filterMatchesOnly
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
              }`}
            >
              <Filter className="h-3 w-3" />
              <span>Filter</span>
            </button>
          )}

          {/* Expand All & Collapse All */}
          <button
            type="button"
            onClick={handleExpandAll}
            disabled={!isValid}
            aria-label="Expand all tree nodes"
            title="Expand all tree nodes"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <ChevronsUpDown className="h-3.5 w-3.5" />
            <span>Expand All</span>
          </button>

          <button
            type="button"
            onClick={handleCollapseAll}
            disabled={!isValid}
            aria-label="Collapse all tree nodes"
            title="Collapse all tree nodes"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <ChevronsDownUp className="h-3.5 w-3.5" />
            <span>Collapse All</span>
          </button>
        </div>
      </div>

      {/* Tree Content Area */}
      <div
        role="tree"
        aria-label="JSON Tree Explorer"
        data-testid="json-tree-container"
        className="flex-1 overflow-auto p-3"
      >
        {isEmpty ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-200 bg-zinc-50 text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-500">
              <Network className="h-5 w-5" />
            </div>
            <p className="mt-3 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Interactive Tree Ready
            </p>
            <p className="mt-1 max-w-xs text-[11px] text-zinc-500 dark:text-zinc-400">
              Enter valid JSON on the left to inspect nested hierarchies, search keys and values, and copy exact JSONPaths.
            </p>
          </div>
        ) : !isValid ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <div className="max-w-sm rounded-xl border border-rose-500/25 bg-rose-500/5 p-5 dark:bg-rose-950/20">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400">
                <AlertOctagon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Cannot Render Tree — Invalid JSON
              </h3>
              <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                Fix the syntax error at{' '}
                <strong className="text-rose-600 dark:text-rose-400">
                  Line {error?.line ?? 1}, Column {error?.column ?? 1}
                </strong>{' '}
                in the editor to restore the interactive tree.
              </p>
              <button
                type="button"
                onClick={onLoadSample}
                className="mt-3.5 inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Reset with Valid Sample JSON
              </button>
            </div>
          </div>
        ) : searchQuery.trim() && searchResult.matchCount === 0 ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              No keys or values match &ldquo;{searchQuery}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-2 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            >
              Clear Search
            </button>
          </div>
        ) : (
          data !== undefined && (
            <TreeNodeRow
              nodeKey={null}
              value={data}
              path="$"
              depth={0}
              isLast={true}
              expandedPaths={expandedPaths}
              onToggleExpand={handleToggleExpand}
              onSelectAndCopyNode={handleSelectAndCopyNode}
              selectedPath={selectedNode?.path ?? null}
              justCopiedPath={justCopiedPath}
              searchQuery={searchResult.query}
              matchedPaths={searchResult.matchedPaths}
              ancestorPaths={searchResult.ancestorPaths}
              filterMatchesOnly={filterMatchesOnly}
            />
          )
        )}
      </div>

      {/* Bottom Node Path & Value Inspector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 bg-zinc-50/80 px-3.5 py-2 text-xs dark:border-zinc-800/80 dark:bg-zinc-900/50">
        {selectedNode ? (
          <>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                JSONPath:
              </span>
              <code
                data-testid="selected-node-path"
                className="truncate rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-300"
              >
                {selectedNode.path}
              </code>
              <span className="hidden text-zinc-300 sm:inline dark:text-zinc-700">|</span>
              <span className="hidden truncate font-mono text-[11px] text-zinc-500 sm:inline dark:text-zinc-400">
                {selectedNode.type}: {selectedNode.valuePreview}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onCopyPath(selectedNode.path)}
                className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-white px-2 py-1 font-mono text-[11px] font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <Copy className="h-3 w-3" />
                <span>Copy Path</span>
              </button>
              <button
                type="button"
                onClick={handleCopySelectedValue}
                className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-white px-2 py-1 font-mono text-[11px] font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                {copiedValueFeedback ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500" />
                    <span>Value Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy Value</span>
                  </>
                )}
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between w-full text-[11px] text-zinc-500 dark:text-zinc-400">
            <span>
              Tip: Click any key or value in the tree to copy its exact JSONPath (e.g.{' '}
              <code className="font-mono text-zinc-700 dark:text-zinc-300">
                $.cluster.region
              </code>
              ).
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
