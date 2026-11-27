export type JsonPrimitive = string | number | boolean | null;
export type JsonArray = JsonValue[];
export interface JsonObject {
  [key: string]: JsonValue;
}
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;

export type JsonValueType =
  | 'object'
  | 'array'
  | 'string'
  | 'number'
  | 'boolean'
  | 'null';

export interface JsonErrorInfo {
  message: string;
  hint: string;
  line: number;
  column: number;
  offset?: number;
  errorLineText?: string;
}

export interface ValidationResult {
  isValid: boolean;
  isEmpty: boolean;
  value?: JsonValue;
  error?: JsonErrorInfo;
}

export interface JsonStats {
  totalKeys: number;
  objects: number;
  arrays: number;
  primitives: number;
  strings: number;
  numbers: number;
  booleans: number;
  nulls: number;
  maxDepth: number;
  byteSize: number;
  lineCount: number;
}

export type JsonTokenType =
  | 'key'
  | 'string'
  | 'number'
  | 'boolean'
  | 'null'
  | 'punctuation'
  | 'whitespace'
  | 'invalid';

export interface JsonToken {
  type: JsonTokenType;
  value: string;
}

export interface SearchResult {
  query: string;
  matchedPaths: Set<string>;
  ancestorPaths: Set<string>;
  orderedMatches: string[];
  matchCount: number;
}

export interface SelectedNodeInfo {
  path: string;
  jsPath: string;
  keyOrIndex: string | number | null;
  type: JsonValueType;
  valuePreview: string;
  rawValue: JsonValue;
}

export interface JsonSamplePreset {
  id: string;
  name: string;
  badge: string;
  description: string;
  data: JsonValue;
}
