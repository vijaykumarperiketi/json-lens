import { describe, expect, it } from 'vitest';
import {
  buildJsonPath,
  calculateJsonStats,
  collectExpandablePaths,
  formatBytes,
  formatJson,
  minifyJson,
  searchJsonTree,
  tokenizeJsonLine,
  toJsPropertyPath,
  validateAndParseJson,
} from '../utils/jsonUtils';

describe('JSON Validation (validateAndParseJson)', () => {
  it('marks empty or whitespace-only input as empty and invalid', () => {
    expect(validateAndParseJson('')).toEqual({ isValid: false, isEmpty: true });
    expect(validateAndParseJson('   \n\t  ')).toEqual({ isValid: false, isEmpty: true });
  });

  it('validates and parses objects, arrays, and primitive JSON values', () => {
    const objRes = validateAndParseJson('{"name":"JSON Lens","active":true,"count":42}');
    expect(objRes.isValid).toBe(true);
    expect(objRes.isEmpty).toBe(false);
    expect(objRes.value).toEqual({ name: 'JSON Lens', active: true, count: 42 });

    const arrRes = validateAndParseJson('[1, "two", false, null]');
    expect(arrRes.isValid).toBe(true);
    expect(arrRes.value).toEqual([1, 'two', false, null]);

    const nullRes = validateAndParseJson('null');
    expect(nullRes.isValid).toBe(true);
    expect(nullRes.value).toBeNull();
  });

  it('returns structured error diagnostics with line numbers and helpful hints for invalid JSON', () => {
    const trailingCommaJson = '{\n  "a": 1,\n  "b": 2,\n}';
    const result = validateAndParseJson(trailingCommaJson);
    expect(result.isValid).toBe(false);
    expect(result.isEmpty).toBe(false);
    expect(result.error).toBeDefined();
    expect(result.error?.line).toBeGreaterThanOrEqual(1);
    expect(result.error?.hint).toContain('Trailing commas');

    const singleQuoteJson = "{\n  'key': 'value'\n}";
    const sqResult = validateAndParseJson(singleQuoteJson);
    expect(sqResult.isValid).toBe(false);
    expect(sqResult.error?.hint).toContain('double quotes');
  });
});

describe('Formatting and Minification (formatJson & minifyJson)', () => {
  const sampleRaw = '{"z":1,"a":{"d":4,"c":[3,2,1]},"b":true}';

  it('formats and beautifies JSON with 2-space and 4-space indentation', () => {
    const formatted2 = formatJson(sampleRaw, 2, false);
    expect(formatted2).toContain('\n  "z": 1,');
    expect(formatted2.split('\n').length).toBeGreaterThan(5);

    const formatted4 = formatJson(sampleRaw, 4, false);
    expect(formatted4).toContain('\n    "z": 1,');
  });

  it('recursively sorts keys alphabetically when sortKeys is true', () => {
    const sorted = formatJson(sampleRaw, 2, true);
    const parsedKeys = Object.keys(JSON.parse(sorted));
    expect(parsedKeys).toEqual(['a', 'b', 'z']);
  });

  it('minifies formatted JSON by removing all insignificant whitespace', () => {
    const formatted = '{\n  "service": "api",\n  "ports": [\n    80,\n    443\n  ]\n}';
    const minified = minifyJson(formatted);
    expect(minified).toBe('{"service":"api","ports":[80,443]}');
  });
});

describe('JSONPath Generation (buildJsonPath & toJsPropertyPath)', () => {
  it('generates dot notation for valid identifier keys', () => {
    expect(buildJsonPath('$', 'cluster', false)).toBe('$.cluster');
    expect(buildJsonPath('$.cluster', 'region_name', false)).toBe('$.cluster.region_name');
  });

  it('generates bracket notation for array indices', () => {
    expect(buildJsonPath('$.upstreams', 0, true)).toBe('$.upstreams[0]');
    expect(buildJsonPath('$.matrix[0]', 2, true)).toBe('$.matrix[0][2]');
  });

  it('generates quoted bracket notation for keys with spaces, hyphens, or special characters', () => {
    expect(buildJsonPath('$', 'content-type', false)).toBe("$['content-type']");
    expect(buildJsonPath('$.headers', 'x.request.id', false)).toBe("$.headers['x.request.id']");
  });

  it('converts JSONPath to clean JS property paths', () => {
    expect(toJsPropertyPath('$')).toBe('$');
    expect(toJsPropertyPath('$.cluster.zones[0]')).toBe('cluster.zones[0]');
  });
});

describe('Nested Tree Traversal (collectExpandablePaths)', () => {
  const sampleTree = {
    meta: {
      requestId: 'req_1',
      nested: {
        deep: {
          flag: true,
        },
      },
    },
    items: [{ id: 1 }, { id: 2 }],
    emptyObj: {},
    emptyArr: [],
  };

  it('collects all non-empty expandable object and array paths when maxDepth is Infinity', () => {
    const paths = collectExpandablePaths(sampleTree, Infinity);
    expect(paths.has('$')).toBe(true);
    expect(paths.has('$.meta')).toBe(true);
    expect(paths.has('$.meta.nested')).toBe(true);
    expect(paths.has('$.meta.nested.deep')).toBe(true);
    expect(paths.has('$.items')).toBe(true);
    expect(paths.has('$.items[0]')).toBe(true);
    expect(paths.has('$.items[1]')).toBe(true);
    // Empty containers should not be marked expandable
    expect(paths.has('$.emptyObj')).toBe(false);
    expect(paths.has('$.emptyArr')).toBe(false);
  });

  it('respects maxDepth limit during traversal', () => {
    const depth1 = collectExpandablePaths(sampleTree, 1);
    expect(depth1.has('$')).toBe(true);
    expect(depth1.has('$.meta')).toBe(false);

    const depth2 = collectExpandablePaths(sampleTree, 2);
    expect(depth2.has('$')).toBe(true);
    expect(depth2.has('$.meta')).toBe(true);
    expect(depth2.has('$.items')).toBe(true);
    expect(depth2.has('$.meta.nested')).toBe(false);
  });
});

describe('Search Functionality (searchJsonTree)', () => {
  const payload = {
    service: 'billing-ledger',
    status: 'healthy',
    metrics: {
      latencyMs: 42.5,
      errorCount: 0,
    },
    tags: ['pci-dss', 'production'],
    fallback: null,
  };

  it('matches both keys and values case-insensitively and collects ancestor paths', () => {
    const keySearch = searchJsonTree(payload, 'LATENCY');
    expect(keySearch.matchCount).toBe(1);
    expect(keySearch.matchedPaths.has('$.metrics.latencyMs')).toBe(true);
    expect(keySearch.ancestorPaths.has('$')).toBe(true);
    expect(keySearch.ancestorPaths.has('$.metrics')).toBe(true);

    const valSearch = searchJsonTree(payload, 'pci-dss');
    expect(valSearch.matchCount).toBe(1);
    expect(valSearch.matchedPaths.has('$.tags[0]')).toBe(true);
    expect(valSearch.ancestorPaths.has('$.tags')).toBe(true);

    const nullSearch = searchJsonTree(payload, 'null');
    expect(nullSearch.matchedPaths.has('$.fallback')).toBe(true);
  });

  it('returns zero matches for empty or non-matching queries', () => {
    expect(searchJsonTree(payload, '   ').matchCount).toBe(0);
    expect(searchJsonTree(payload, 'nonexistent_xyz_token').matchCount).toBe(0);
  });
});

describe('Statistics Calculation (calculateJsonStats & formatBytes)', () => {
  it('computes accurate total keys, objects, arrays, max nesting depth, and payload size', () => {
    const raw = JSON.stringify(
      {
        a: 'hello',
        b: 123,
        c: true,
        d: null,
        nestedObj: {
          innerArr: [1, { deepKey: 'val' }],
        },
      },
      null,
      2
    );
    const parsed = JSON.parse(raw);
    const stats = calculateJsonStats(parsed, raw);

    // Root has 5 keys (a, b, c, d, nestedObj) + nestedObj has 1 key (innerArr) + innerArr[1] has 1 key (deepKey) = 7 keys
    expect(stats.totalKeys).toBe(7);
    // Objects: root, nestedObj, innerArr[1] = 3 objects
    expect(stats.objects).toBe(3);
    // Arrays: innerArr = 1 array
    expect(stats.arrays).toBe(1);
    // Max depth: root (0) -> nestedObj (1) -> innerArr (2) -> innerArr[1] (3) -> 'val' (4)
    expect(stats.maxDepth).toBe(4);
    expect(stats.strings).toBe(2);
    expect(stats.numbers).toBe(2);
    expect(stats.booleans).toBe(1);
    expect(stats.nulls).toBe(1);
    expect(stats.byteSize).toBeGreaterThan(50);
  });

  it('formats byte sizes cleanly', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
  });
});

describe('Syntax Tokenizer (tokenizeJsonLine)', () => {
  it('distinguishes keys from string values and highlights numbers, booleans, and null', () => {
    const tokens = tokenizeJsonLine('  "active": true, "name": "lens", "count": 10, "empty": null');
    const types = tokens.filter((t) => t.type !== 'whitespace' && t.type !== 'punctuation');
    expect(types).toEqual([
      { type: 'key', value: '"active"' },
      { type: 'boolean', value: 'true' },
      { type: 'key', value: '"name"' },
      { type: 'string', value: '"lens"' },
      { type: 'key', value: '"count"' },
      { type: 'number', value: '10' },
      { type: 'key', value: '"empty"' },
      { type: 'null', value: 'null' },
    ]);
  });
});
