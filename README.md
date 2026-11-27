# JSON Lens

> **Make sense of your JSON.**  
> A modern, privacy-first visual JSON explorer, validator, formatter, and interactive tree inspector that runs 100% locally in your browser.

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff.svg)](https://vite.dev/)

## Live Demo

- **Live Application URL:** [https://json-lens-inky.vercel.app](https://json-lens-inky.vercel.app)
- **GitHub Repository:** [https://github.com/vijaykumarperiketi/json-lens](https://github.com/vijaykumarperiketi/json-lens)

---

## 1. Product Overview

**JSON Lens** is a zero-telemetry developer utility designed to transform raw, deeply nested JSON payloads into an interactive, navigable visual representation. Inspired by high-craft developer tools like Linear, Raycast, and Vercel, JSON Lens opens directly into a responsive two-pane workspace combining a syntax-highlighted code editor with a real-time collapsible tree explorer.

---

## 2. Features

- **Syntax-Highlighted JSON Input Editor**: Synchronized line-numbered code editor with distinct semantic coloring for keys, strings, numbers, booleans, and `null`, plus automatic fast-mode fallback for large payloads.
- **Automatic JSON Validation & Diagnostics**: Real-time parsing with exact `Line` and `Column` calculation, offending line preview, one-click **Jump to Line**, and human-friendly suggestions for common syntax errors (trailing commas, single quotes, unquoted keys, unexpected EOF).
- **Formatting, Beautification & Key Sorting**: Single-click formatting with configurable `2-space` or `4-space` indentation and recursive alphabetical key sorting.
- **One-Click JSON Minification**: Strip whitespace into a compact single-line payload.
- **Interactive Collapsible Tree Visualization**: Explore nested objects `{}` and arrays `[]` with item counts, type color tokens, keyboard navigation (`ArrowRight`, `ArrowLeft`, `Enter`), **Expand All**, and **Collapse All**.
- **Search Across Keys & Values**: Instant case-insensitive search across all keys and primitive values with live match count badge, `<mark>` substring highlighting, automatic ancestor branch expansion, and a **Filter** mode to isolate matching branches.
- **Click Any Node to Copy JSONPath**: Click any tree row to copy its canonical JSONPath (e.g., `$.cluster.autoscaling.targetCpuUtilization` or `$.upstreams[0].protocol`) to the clipboard and inspect its type and value in the footer inspector bar.
- **Clipboard & File Operations**: Copy formatted or minified JSON, upload local `.json` files via button or drag-and-drop, and download processed JSON.
- **Live Payload Statistics**: Real-time counter strip displaying **Total Keys**, **Objects**, **Arrays**, **Max Nesting Depth**, and **UTF-8 Payload Size**.
- **Built-In Realistic Sample Presets**: Instant switching between realistic developer payloads (*Cloud Edge & Service Telemetry*, *E-Commerce Checkout Event*, and *AI Workflow Execution Trace*), plus one-click Reset and Clear actions.
- **Dark & Light Themes**: High-contrast dark theme by default with seamless light mode toggle persisted in `localStorage`.
- **Responsive Desktop & Mobile Layouts**: Two-pane side-by-side workspace on desktop (`lg+`) and clean stacked layout on mobile and tablet viewports.

---

## 3. Technology Stack

| Layer | Technology |
| :--- | :--- |
| **UI Framework** | React 19 + TypeScript 5.8 (Strict mode) |
| **Build Tool** | Vite 6 |
| **Styling** | Tailwind CSS v4 |
| **Icons** | Lucide React (`lucide-react`) |
| **Testing** | Vitest + React Testing Library + JSDOM |
| **Browser APIs** | Clipboard API, FileReader API, Blob / Object URL, `localStorage`, `TextEncoder` |
| **Hosting** | Static hosting (Vercel) — Zero recurring infrastructure cost |

---

## 4. Architecture Explanation

```text
json-lens/
├── public/
│   └── favicon.svg                # Original SVG optical lens & braces emblem
├── src/
│   ├── components/
│   │   ├── Header.tsx             # Brand header, privacy badge, preset switcher, theme toggle
│   │   ├── Toolbar.tsx            # Format, Minify, Sort Keys, Copy, Upload, Download, Reset, Clear
│   │   ├── StatsBar.tsx           # Validation status pill & real-time structural metrics
│   │   ├── JsonEditor.tsx         # Line-numbered syntax-highlighted JSON editor & error banner
│   │   └── JsonTreeView.tsx       # Recursive collapsible tree, search & JSONPath inspector
│   ├── data/
│   │   └── sampleJson.ts          # Realistic developer JSON presets
│   ├── hooks/
│   │   └── useLocalStorageTheme.ts# Dark/light theme state persisted in localStorage
│   ├── test/
│   │   ├── setup.ts               # Vitest & jest-dom test environment setup
│   │   ├── jsonUtils.test.ts      # Unit tests for validation, formatting, JSONPath, tree & stats
│   │   └── App.test.tsx           # End-to-end component integration tests
│   ├── types/
│   │   └── json.ts                # Strict TypeScript interfaces for AST, stats, tokens & errors
│   ├── utils/
│   │   └── jsonUtils.ts           # Pure functions for parsing, formatting, traversal & search
│   ├── App.tsx                    # Workspace state orchestration
│   ├── index.css                  # Tailwind CSS v4 imports & developer scrollbar rules
│   └── main.tsx                   # Application entry point
├── index.html
├── package.json
├── tsconfig.json
├── vercel.json
└── vite.config.ts
```

All core transformations (`validateAndParseJson`, `formatJson`, `minifyJson`, `buildJsonPath`, `collectExpandablePaths`, `searchJsonTree`, `calculateJsonStats`, and `tokenizeJsonLine`) are implemented as pure, deterministic functions in `src/utils/jsonUtils.ts`, making them fast, predictable, and independently unit-tested.

---

## 5. Local Development Instructions

### Prerequisites
- **Node.js** `>= 20.x`
- **npm** `>= 10.x`

### Setup & Run

```bash
# 1. Clone the repository
git clone https://github.com/vijaykumarperiketi/json-lens.git
cd json-lens

# 2. Install dependencies
npm install

# 3. Start the local development server
npm run dev
```

### Run Automated Tests & Type Checks

```bash
# Run unit and integration tests
npm test

# Run strict TypeScript check
npm run lint
```

---

## 6. Build and Deployment Instructions

```bash
# Create an optimized production bundle in dist/
npm run build

# Preview the production build locally
npm run preview

# Deploy to Vercel
npx vercel --prod
```

---

## 7. Privacy Guarantees

- **100% Client-Side Execution**: Every JSON parse, format, search, file read, and download happens exclusively inside your browser's JavaScript runtime.
- **Zero External Network Calls**: User JSON payloads are never transmitted to any backend server, API, analytics collector, or third-party service.
- **Safe Rendering**: All keys and values are rendered as React text nodes without executing user input or injecting raw HTML.

---

## 8. License

Released under the [MIT License](./LICENSE).
