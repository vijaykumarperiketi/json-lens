import {
  JsonErrorInfo,
  JsonStats,
  JsonToken,
  JsonValue,
  JsonValueType,
  SearchResult,
  ValidationResult,
} from '../types/json';

/**
 * Determines the specific JSON value type for any parsed JSON value.
 */
export function getJsonValueType(value: JsonValue): JsonValueType {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  switch (typeof value) {
    case 'object':
      return 'object';
    case 'string':
      return 'string';
    case 'number':
      return 'number';
    case 'boolean':
      return 'boolean';
    default:
      return 'null';
  }
}

/**
 * Converts a character offset in a multi-line string into 1-based line and column numbers.
 */
export function offsetToLineColumn(text: string, offset: number): { line: number; column: number } {
  const safeOffset = Math.max(0, Math.min(offset, text.length));
  let line = 1;
  let lastNewlineIndex = -1;

  for (let i = 0; i < safeOffset; i++) {
    if (text.charCodeAt(i) === 10) {
      line++;
      lastNewlineIndex = i;
    }
  }

  return {
    line,
    column: safeOffset - lastNewlineIndex,
  };
}

/**
 * Generates an actionable hint for common JSON syntax mistakes.
 */
function buildHelpfulErrorHint(raw: string, errorMessage: string, lineText?: string): string {
  const trimmed = raw.trim();

  if (/,\s*[}\]]/.test(raw)) {
    return 'Trailing commas are not allowed in standard JSON. Remove the comma before the closing } or ].';
  }
  if (lineText && /'[^']*'/.test(lineText)) {
    return 'JSON requires double quotes (") for keys and string values instead of single quotes (\').';
  }
  if (lineText && /[{,]\s*[a-zA-Z_$][a-zA-Z0-9_$]*\s*:/.test(lineText)) {
    return 'Property names in JSON must be wrapped in double quotes, e.g. "key": value.';
  }
  if (/Unexpected end of JSON input|end of data/i.test(errorMessage)) {
    return 'The JSON payload ended prematurely. Check for an unclosed brace }, bracket ], or quote ".';
  }
  if (/Unexpected token/i.test(errorMessage) && trimmed.startsWith('<')) {
    return 'The input starts with "<" (likely HTML or XML) rather than valid JSON.';
  }
  if (/undefined|NaN|Infinity/.test(raw)) {
    return 'JavaScript keywords like undefined, NaN, or Infinity are not valid in JSON. Use null instead.';
  }
  return 'Check syntax near the highlighted line for missing commas, quotes, or mismatched brackets.';
}

/**
 * Parses and validates raw JSON input, returning either the parsed value or structured error diagnostics.
 */
export function validateAndParseJson(raw: string): ValidationResult {
  if (!raw || raw.trim().length === 0) {
    return {
      isValid: false,
      isEmpty: true,
    };
  }

  try {
    const parsed = JSON.parse(raw) as JsonValue;
    return {
      isValid: true,
      isEmpty: false,
      value: parsed,
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Invalid JSON syntax';
    const lines = raw.split(/\r?\n/);

    let line = 1;
    let column = 1;
    let offset: number | undefined;

    // Match explicit line/column first (e.g., Firefox or newer V8 "at line X column Y")
    const lineColMatch = rawMsg.match(/line\s+(\d+)\s+column\s+(\d+)/i);
    const posMatch = rawMsg.match(/position\s+(\d+)/i);

    if (lineColMatch) {
      line = Math.max(1, parseInt(lineColMatch[1], 10));
      column = Math.max(1, parseInt(lineColMatch[2], 10));
    } else if (posMatch) {
      offset = parseInt(posMatch[1], 10);
      const computed = offsetToLineColumn(raw, offset);
      line = computed.line;
      column = computed.column;
    } else {
      // Fallback heuristic if engine did not provide position
      if (/end of JSON input/i.test(rawMsg)) {
        line = lines.length;
        column = (lines[lines.length - 1]?.length ?? 0) + 1;
      }
    }

    const safeLine = Math.min(Math.max(1, line), Math.max(1, lines.length));
    const errorLineText = lines[safeLine - 1] ?? '';
    const hint = buildHelpfulErrorHint(raw, rawMsg, errorLineText);

    const errorInfo: JsonErrorInfo = {
      message: rawMsg,
      hint,
      line: safeLine,
      column,
      offset,
      errorLineText: errorLineText.trim().slice(0, 120),
    };

    return {
      isValid: false,
      isEmpty: false,
      error: errorInfo,
    };
  }
}

/**
 * Recursively sorts object keys alphabetically while preserving array order.
 */
export function sortJsonKeysRecursively(value: JsonValue): JsonValue {
  if (Array.isArray(value)) {
    return value.map(sortJsonKeysRecursively);
  }
  if (value !== null && typeof value === 'object') {
    const sortedObj: Record<string, JsonValue> = {};
    const keys = Object.keys(value).sort((a, b) => a.localeCompare(b));
    for (const key of keys) {
      sortedObj[key] = sortJsonKeysRecursively(value[key]);
    }
    return sortedObj;
  }
  return value;
}

/**
 * Formats and beautifies valid JSON with configurable indentation and optional key sorting.
 * Throws if input is not valid JSON.
 */
export function formatJson(raw: string, indent = 2, sortKeys = false): string {
  const parsed = JSON.parse(raw) as JsonValue;
  const target = sortKeys ? sortJsonKeysRecursively(parsed) : parsed;
  return JSON.stringify(target, null, indent);
}

/**
 * Minifies valid JSON by stripping unnecessary whitespace.
 * Throws if input is not valid JSON.
 */
export function minifyJson(raw: string): string {
  const parsed = JSON.parse(raw) as JsonValue;
  return JSON.stringify(parsed);
}

/**
 * Builds a standard JSONPath string for a child node.
 * Examples:
 * - Root: "$"
 * - Simple object key: "$.service"
 * - Special object key: "$['first-name']"
 * - Array index: "$.upstreams[0]"
 */
export function buildJsonPath(
  parentPath: string,
  keyOrIndex: string | number,
  isArrayItem: boolean
): string {
  if (isArrayItem || typeof keyOrIndex === 'number') {
    return `${parentPath}[${keyOrIndex}]`;
  }
  const keyStr = String(keyOrIndex);
  if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(keyStr)) {
    return `${parentPath}.${keyStr}`;
  }
  const escaped = keyStr.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  return `${parentPath}['${escaped}']`;
}

/**
 * Converts a JSONPath (e.g. "$.cluster.zones[0]") into a clean JS property chain ("cluster.zones[0]").
 */
export function toJsPropertyPath(jsonPath: string): string {
  if (jsonPath === '$') return '$';
  if (jsonPath.startsWith('$.')) return jsonPath.slice(2);
  if (jsonPath.startsWith('$')) return jsonPath.slice(1);
  return jsonPath;
}

/**
 * Calculates comprehensive structural statistics for a parsed JSON value and raw string.
 */
export function calculateJsonStats(value: JsonValue, rawInput: string): JsonStats {
  let totalKeys = 0;
  let objects = 0;
  let arrays = 0;
  let primitives = 0;
  let strings = 0;
  let numbers = 0;
  let booleans = 0;
  let nulls = 0;
  let maxDepth = 0;

  function traverse(node: JsonValue, currentDepth: number): void {
    if (currentDepth > maxDepth) {
      maxDepth = currentDepth;
    }

    if (node === null) {
      primitives++;
      nulls++;
      return;
    }

    if (Array.isArray(node)) {
      arrays++;
      if (node.length === 0) {
        return;
      }
      for (let i = 0; i < node.length; i++) {
        traverse(node[i], currentDepth + 1);
      }
      return;
    }

    if (typeof node === 'object') {
      objects++;
      const keys = Object.keys(node);
      totalKeys += keys.length;
      for (let i = 0; i < keys.length; i++) {
        traverse(node[keys[i]], currentDepth + 1);
      }
      return;
    }

    primitives++;
    switch (typeof node) {
      case 'string':
        strings++;
        break;
      case 'number':
        numbers++;
        break;
      case 'boolean':
        booleans++;
        break;
    }
  }

  traverse(value, 0);

  const byteSize = new TextEncoder().encode(rawInput).length;
  const lineCount = rawInput.length === 0 ? 0 : rawInput.split(/\r?\n/).length;

  return {
    totalKeys,
    objects,
    arrays,
    primitives,
    strings,
    numbers,
    booleans,
    nulls,
    maxDepth,
    byteSize,
    lineCount,
  };
}

/**
 * Formats byte count into a concise human-readable string (B, KB, MB).
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Collects all expandable container (object/array) JSONPaths up to an optional maximum depth.
 */
export function collectExpandablePaths(value: JsonValue, maxDepth = Infinity): Set<string> {
  const paths = new Set<string>();

  function visit(node: JsonValue, path: string, depth: number): void {
    if (depth >= maxDepth) return;

    if (Array.isArray(node)) {
      if (node.length > 0) {
        paths.add(path);
        for (let i = 0; i < node.length; i++) {
          visit(node[i], buildJsonPath(path, i, true), depth + 1);
        }
      }
    } else if (node !== null && typeof node === 'object') {
      const keys = Object.keys(node);
      if (keys.length > 0) {
        paths.add(path);
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i];
          visit(node[k], buildJsonPath(path, k, false), depth + 1);
        }
      }
    }
  }

  visit(value, '$', 0);
  return paths;
}

/**
 * Searches keys and primitive values across the JSON tree (case-insensitive).
 * Returns matched node paths, all ancestor container paths (for automatic tree expansion),
 * ordered match paths, and total match count.
 */
export function searchJsonTree(value: JsonValue, rawQuery: string): SearchResult {
  const query = rawQuery.trim().toLowerCase();
  const matchedPaths = new Set<string>();
  const ancestorPaths = new Set<string>();
  const orderedMatches: string[] = [];
  let matchCount = 0;

  if (!query) {
    return {
      query: '',
      matchedPaths,
      ancestorPaths,
      orderedMatches,
      matchCount: 0,
    };
  }

  function walk(
    node: JsonValue,
    path: string,
    keyOrIndex: string | number | null,
    ancestors: string[]
  ): void {
    let nodeMatched = false;

    if (keyOrIndex !== null && String(keyOrIndex).toLowerCase().includes(query)) {
      nodeMatched = true;
    }

    if (node === null) {
      if ('null'.includes(query)) {
        nodeMatched = true;
      }
    } else if (typeof node === 'string' || typeof node === 'number' || typeof node === 'boolean') {
      if (String(node).toLowerCase().includes(query)) {
        nodeMatched = true;
      }
    }

    if (nodeMatched) {
      matchedPaths.add(path);
      orderedMatches.push(path);
      matchCount++;
      for (const anc of ancestors) {
        ancestorPaths.add(anc);
      }
    }

    if (Array.isArray(node)) {
      const nextAncestors = [...ancestors, path];
      for (let i = 0; i < node.length; i++) {
        walk(node[i], buildJsonPath(path, i, true), i, nextAncestors);
      }
    } else if (node !== null && typeof node === 'object') {
      const nextAncestors = [...ancestors, path];
      const keys = Object.keys(node);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        walk(node[k], buildJsonPath(path, k, false), k, nextAncestors);
      }
    }
  }

  walk(value, '$', null, []);

  return {
    query,
    matchedPaths,
    ancestorPaths,
    orderedMatches,
    matchCount,
  };
}

/**
 * Formats a concise human-readable preview of any JSON value for breadcrumbs and tooltips.
 */
export function getValuePreview(value: JsonValue): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return `Array(${value.length})`;
  if (typeof value === 'object') {
    const keys = Object.keys(value);
    return `Object(${keys.length} ${keys.length === 1 ? 'key' : 'keys'})`;
  }
  if (typeof value === 'string') {
    const truncated = value.length > 60 ? `${value.slice(0, 60)}…` : value;
    return JSON.stringify(truncated);
  }
  return String(value);
}

/**
 * Lightweight, safe single-line JSON tokenizer for syntax highlighting in the editor.
 * Distinguishes object keys from string values by checking for a trailing colon.
 */
export function tokenizeJsonLine(line: string): JsonToken[] {
  const tokens: JsonToken[] = [];
  let i = 0;
  const len = line.length;

  while (i < len) {
    const ch = line[i];

    // Whitespace
    if (ch === ' ' || ch === '\t' || ch === '\r') {
      let start = i;
      while (i < len && (line[i] === ' ' || line[i] === '\t' || line[i] === '\r')) {
        i++;
      }
      tokens.push({ type: 'whitespace', value: line.slice(start, i) });
      continue;
    }

    // Punctuation
    if (ch === '{' || ch === '}' || ch === '[' || ch === ']' || ch === ':' || ch === ',') {
      tokens.push({ type: 'punctuation', value: ch });
      i++;
      continue;
    }

    // String or Key
    if (ch === '"') {
      let start = i;
      i++; // skip opening quote
      while (i < len) {
        if (line[i] === '\\') {
          i += 2;
          continue;
        }
        if (line[i] === '"') {
          i++;
          break;
        }
        i++;
      }
      const strVal = line.slice(start, i);

      // Look ahead past spaces to see if followed by ':'
      let lookahead = i;
      while (lookahead < len && (line[lookahead] === ' ' || line[lookahead] === '\t')) {
        lookahead++;
      }
      const isKey = lookahead < len && line[lookahead] === ':';
      tokens.push({ type: isKey ? 'key' : 'string', value: strVal });
      continue;
    }

    // Number
    if (ch === '-' || (ch >= '0' && ch <= '9')) {
      let start = i;
      const numMatch = line.slice(start).match(/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
      if (numMatch) {
        const rawNum = numMatch[0];
        tokens.push({ type: 'number', value: rawNum });
        i += rawNum.length;
        continue;
      }
    }

    // Booleans and null
    if (line.startsWith('true', i) && !/[a-zA-Z0-9_$]/.test(line[i + 4] ?? '')) {
      tokens.push({ type: 'boolean', value: 'true' });
      i += 4;
      continue;
    }
    if (line.startsWith('false', i) && !/[a-zA-Z0-9_$]/.test(line[i + 5] ?? '')) {
      tokens.push({ type: 'boolean', value: 'false' });
      i += 5;
      continue;
    }
    if (line.startsWith('null', i) && !/[a-zA-Z0-9_$]/.test(line[i + 4] ?? '')) {
      tokens.push({ type: 'null', value: 'null' });
      i += 4;
      continue;
    }

    // Fallback for invalid/unrecognized tokens
    let start = i;
    while (
      i < len &&
      line[i] !== ' ' &&
      line[i] !== '\t' &&
      line[i] !== '{' &&
      line[i] !== '}' &&
      line[i] !== '[' &&
      line[i] !== ']' &&
      line[i] !== ':' &&
      line[i] !== ',' &&
      line[i] !== '"'
    ) {
      i++;
    }
    tokens.push({ type: 'invalid', value: line.slice(start, i) });
  }

  return tokens;
}
