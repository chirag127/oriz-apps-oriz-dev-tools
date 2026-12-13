import type { FaqItem, HowToStep } from '@/lib/site';

export type DevToolGroupId = 'data' | 'crypto' | 'code' | 'net';

export interface DevToolGroup {
  readonly id: DevToolGroupId;
  readonly title: string;
  readonly description: string;
}

export const DEV_TOOL_GROUPS: readonly DevToolGroup[] = [
  {
    id: 'data',
    title: 'JSON & Data',
    description: 'Format, repair, infer schemas, convert structured data and compare diffs locally.',
  },
  {
    id: 'crypto',
    title: 'Encoding & Security',
    description: 'Decode JWTs, hash text or files, encode Base64/URL/HTML and generate UUIDs or passwords.',
  },
  {
    id: 'code',
    title: 'Patterns, SQL & Cron',
    description: 'Test regexes, build cron schedules and format SQL queries with optional AI assist.',
  },
  {
    id: 'net',
    title: 'Network, Time & Diagrams',
    description: 'Convert Unix timestamps, calculate IPv4 CIDR subnets and draw Mermaid diagrams.',
  },
];

export type DevToolSlug =
  | 'json'
  | 'json-to-ts'
  | 'convert'
  | 'diff'
  | 'value-score'
  | 'jwt'
  | 'hash'
  | 'base64'
  | 'url-encode'
  | 'uuid'
  | 'regex'
  | 'cron'
  | 'sql'
  | 'timestamp'
  | 'subnet'
  | 'diagram';

export interface DevToolMeta {
  readonly slug: DevToolSlug;
  readonly name: string;
  readonly shortName: string;
  readonly group: DevToolGroupId;
  readonly tagline: string;
  readonly description: string;
  readonly hasAi?: boolean;
  readonly howToTitle: string;
  readonly steps: readonly HowToStep[];
  readonly faqs: readonly FaqItem[];
  readonly related: readonly DevToolSlug[];
}

export const DEV_TOOLS: readonly DevToolMeta[] = [
  {
    slug: 'json',
    name: 'JSON Studio',
    shortName: 'JSON Studio',
    group: 'data',
    tagline: 'Format, validate, repair broken JSON, infer JSON Schema and convert JSON/CSV in your browser.',
    description:
      'Free browser-only JSON formatter, validator, automatic jsonrepair fixer, key sorter, flattener, JSON Schema generator and JSON-to-CSV converter. Nothing leaves your device.',
    howToTitle: 'How to format, repair and validate JSON',
    steps: [
      {
        title: 'Paste or drop JSON',
        text: 'Paste raw, minified or broken JSON into the editor, or load a sample payload.',
      },
      {
        title: 'Choose an action',
        text: 'Format with 2 or 4 spaces, minify, repair trailing commas/single quotes, sort keys, infer JSON Schema or export CSV.',
      },
      {
        title: 'Copy or download',
        text: 'Copy the result to your clipboard or download it directly as a .json or .csv file.',
      },
    ],
    faqs: [
      {
        question: 'Does JSON Studio upload my payloads to a server?',
        answer:
          'No. Parsing, formatting, jsonrepair and JSON Schema inference run 100% locally inside your browser tab.',
      },
      {
        question: 'What broken JSON issues can Repair fix automatically?',
        answer:
          'Repair uses the deterministic jsonrepair library to fix trailing commas, single quotes, unquoted object keys, comments, missing brackets and Python-style literals.',
      },
      {
        question: 'Which JSON Schema draft does Infer Schema produce?',
        answer:
          'It generates a JSON Schema draft 2020-12 document with detected types, required properties and common string formats like date-time, email and URI.',
      },
    ],
    related: ['json-to-ts', 'convert', 'diff'],
  },
  {
    slug: 'json-to-ts',
    name: 'JSON to TypeScript',
    shortName: 'JSON to TS',
    group: 'data',
    tagline: 'Generate clean TypeScript interfaces and type aliases from any JSON payload.',
    description:
      'Convert JSON objects and arrays into strict TypeScript interfaces or type aliases with merged union types, optional properties and readonly modifiers — 100% client-side.',
    howToTitle: 'How to convert JSON to TypeScript types',
    steps: [
      {
        title: 'Paste a sample JSON response',
        text: 'Paste an API response, config object or array of records into the left panel.',
      },
      {
        title: 'Adjust type options',
        text: 'Pick a root name, choose interface or type alias, and toggle export or readonly modifiers.',
      },
      {
        title: 'Copy the generated types',
        text: 'Copy the TypeScript definitions straight into your project with zero runtime dependencies.',
      },
    ],
    faqs: [
      {
        question: 'How are arrays of objects with missing keys handled?',
        answer:
          'All object elements in an array are merged into one interface, and keys that appear in only some elements are marked optional with ?.',
      },
      {
        question: 'Can I generate readonly properties?',
        answer: 'Yes. Toggle the Readonly properties checkbox to prefix every generated field with readonly.',
      },
    ],
    related: ['json', 'convert', 'diff'],
  },
  {
    slug: 'convert',
    name: 'Format, cURL & Unit Converter',
    shortName: 'Converters',
    group: 'data',
    tagline:
      'Convert JSON/YAML/CSV/XML, turn cURL into fetch/Python/Go, and convert bases, units and colors.',
    description:
      'All-in-one browser developer converter: JSON, YAML, CSV and XML conversion, cURL to fetch/Python/Go, arbitrary number bases (2 to 36), engineering units and HEX/RGB/HSL/OKLCH colors.',
    howToTitle: 'How to convert data formats, cURL and units',
    steps: [
      {
        title: 'Pick a converter tab',
        text: 'Switch between Data Formats (JSON/YAML/CSV/XML), cURL to Code, Number Bases, Units or Colors.',
      },
      {
        title: 'Enter or paste your input',
        text: 'Paste structured data, a cURL command, a hex/binary value or any CSS color.',
      },
      {
        title: 'Copy the converted output',
        text: 'All parsing runs locally in your browser with lazy-loaded parsers.',
      },
    ],
    faqs: [
      {
        question: 'Are YAML, CSV and XML parsers loaded on every page?',
        answer:
          'No. js-yaml, PapaParse and fast-xml-parser load on demand only when you convert those formats.',
      },
      {
        question: 'Does the base converter handle 64-bit or larger integers?',
        answer:
          'Yes. It uses JavaScript BigInt arithmetic, so large 64-bit, 128-bit and 256-bit integers convert without precision loss.',
      },
      {
        question: 'Which color spaces are supported?',
        answer:
          'Powered by culori, it accepts HEX, RGB, HSL, OKLCH and named CSS colors and outputs all four formats with a live swatch.',
      },
    ],
    related: ['json', 'base64', 'url-encode'],
  },
  {
    slug: 'diff',
    name: 'Text & JSON Diff',
    shortName: 'Diff',
    group: 'data',
    tagline: 'Compare two text blocks line by line or run a structural JSON diff with exact paths.',
    description:
      'Free browser-based line diff (LCS) and deep structural JSON diff tool. Highlight added, removed and changed lines or JSON keys locally with no server upload.',
    howToTitle: 'How to compare text or JSON',
    steps: [
      {
        title: 'Choose Text or JSON mode',
        text: 'Use Text mode for source code, logs or config files, or JSON mode for semantic key-by-key comparison.',
      },
      {
        title: 'Paste left and right inputs',
        text: 'Paste the original content on the left and the modified content on the right.',
      },
      {
        title: 'Inspect additions, removals and edits',
        text: 'Review line numbers or dot-notation JSON paths with added, removed and changed counts.',
      },
    ],
    faqs: [
      {
        question: 'Why use JSON diff instead of text diff for API payloads?',
        answer:
          'Structural JSON diff ignores whitespace and key ordering differences, reporting only genuine value changes, added keys and removed keys by path.',
      },
      {
        question: 'Is there a server upload limit?',
        answer: 'There is no server at all. Comparison runs entirely in memory in your browser.',
      },
    ],
    related: ['json', 'json-to-ts', 'convert'],
  },
  {
    slug: 'value-score',
    name: 'Stock Value Score Ranker',
    shortName: 'Value Score',
    group: 'data',
    tagline:
      'Paste P/E, P/B, sales and dividend yield for a list of stocks and rank them by a multi-factor value score.',
    description:
      'Browser-only stock value screen: cross-sectional z-scores of E/P, B/P, S/P and dividend yield, combined with the NSE Nifty500 Value 50 transform, plus a 3-factor alternate ranking. Nothing leaves your device.',
    howToTitle: 'How to rank stocks by value score',
    steps: [
      {
        title: 'Paste a ratio table',
        text: 'Paste CSV or TSV with a ticker column and any of pe, pb, sales, market_cap and dividend_yield, or load the sample.',
      },
      {
        title: 'Pick the ranking method',
        text: 'Use the 4-factor Value 50 style score, or the 3-factor score that leaves out dividend yield.',
      },
      {
        title: 'Copy or download the ranking',
        text: 'Copy the ranked table as CSV or download it as a file.',
      },
    ],
    faqs: [
      {
        question: 'How is the value score calculated?',
        answer:
          'Each factor (1/PE, 1/PB, sales/market cap, dividend yield) becomes a z-score across the stocks you paste. The average z becomes 1 + z when z is above 0, or 1 / (1 - z) otherwise. A higher score means cheaper.',
      },
      {
        question: 'What happens when a ratio is missing or negative?',
        answer:
          'The stock is scored on the factors it has. A loss-making P/E or a negative P/B is treated as missing. A stock with no valid factor is dropped, never filled with invented numbers.',
      },
      {
        question: 'Is this investment advice?',
        answer:
          'No. It is a quantitative screen for general information. Scores are relative to the list you paste, and a low valuation can be a value trap.',
      },
    ],
    related: ['convert', 'json', 'diff'],
  },
  {
    slug: 'jwt',
    name: 'JWT Decoder & Verifier',
    shortName: 'JWT Decoder',
    group: 'crypto',
    tagline:
      'Inspect JWT headers, claims and expiry timestamps, and verify HS256/384/512 signatures locally.',
    description:
      'Decode JSON Web Tokens (JWT) in your browser without sending tokens over the network. View formatted header and payload claims, check exp/nbf/iat dates, and verify HMAC signatures via WebCrypto.',
    howToTitle: 'How to decode and inspect a JWT',
    steps: [
      {
        title: 'Paste your JWT',
        text: 'Paste a 3-part dot-separated JSON Web Token into the token box.',
      },
      {
        title: 'Inspect header, payload and claims',
        text: 'Read formatted JSON for the header and payload, plus human-readable timestamps for iat, nbf and exp.',
      },
      {
        title: 'Optionally verify HMAC signature',
        text: 'For HS256, HS384 or HS512 tokens, enter your secret locally to verify the signature via WebCrypto.',
      },
    ],
    faqs: [
      {
        question: 'Is it safe to paste a JWT here?',
        answer:
          'Decoding and HMAC verification run 100% inside your browser using native WebCrypto. Nothing is transmitted to any server. Still, treat production secrets with care.',
      },
      {
        question: 'Why does decoding work without a secret key?',
        answer:
          'JWT header and payload segments are Base64URL-encoded JSON, not encrypted (unless using JWE). The secret or public key is only needed to verify the signature.',
      },
    ],
    related: ['base64', 'hash', 'timestamp'],
  },
  {
    slug: 'hash',
    name: 'Hash & HMAC Generator',
    shortName: 'Hash & HMAC',
    group: 'crypto',
    tagline:
      'Compute SHA-256, SHA-512, SHA-384 and SHA-1 digests and HMAC signatures for text or local files.',
    description:
      'Generate cryptographic hashes (SHA-256, SHA-512, SHA-384, SHA-1) and HMAC signatures in hex or Base64 for strings or local files using the browser WebCrypto API.',
    howToTitle: 'How to hash text or verify a file checksum',
    steps: [
      {
        title: 'Enter text or drop a file',
        text: 'Type text for live digests, or select a local file to compute its checksum without uploading it.',
      },
      {
        title: 'Pick digest encoding or HMAC mode',
        text: 'Switch between Hex and Base64 output, or open the HMAC tab to sign with a secret key.',
      },
      {
        title: 'Copy or compare checksums',
        text: 'Copy any digest in one click or paste an expected checksum to verify an exact match.',
      },
    ],
    faqs: [
      {
        question: 'Which cryptographic engine computes the hashes?',
        answer:
          'All digests and HMAC signatures use the browser native WebCrypto API (crypto.subtle), backed by hardware-accelerated primitives.',
      },
      {
        question: 'Should I use SHA-1 for security?',
        answer:
          'No. SHA-1 has known collision attacks and is included only for verifying legacy checksums. Use SHA-256 or SHA-512 for security.',
      },
    ],
    related: ['jwt', 'base64', 'uuid'],
  },
  {
    slug: 'base64',
    name: 'Base64 & Hex Codec',
    shortName: 'Base64 & Hex',
    group: 'crypto',
    tagline: 'UTF-8 safe Base64, Base64URL and Hex encoding and decoding for text and files.',
    description:
      'Encode and decode UTF-8 text or local files to Base64, URL-safe Base64URL (RFC 4648) and hexadecimal strings locally in your browser.',
    howToTitle: 'How to encode or decode Base64 and Hex',
    steps: [
      {
        title: 'Select encoding mode',
        text: 'Choose standard Base64, URL-safe Base64URL (no padding) or Hex.',
      },
      {
        title: 'Type text or drop a file',
        text: 'Encode plain text or binary files, or paste an encoded string to decode it back to UTF-8.',
      },
      {
        title: 'Copy the output',
        text: 'Copy the encoded or decoded output with a single click.',
      },
    ],
    faqs: [
      {
        question: 'Does this handle emoji and Indic scripts safely?',
        answer:
          'Yes. Unlike plain window.btoa, this tool encodes strings through TextEncoder UTF-8 bytes before Base64 conversion.',
      },
      {
        question: 'What is the difference between Base64 and Base64URL?',
        answer:
          'Base64URL replaces + with -, / with _, and strips trailing = padding so tokens are safe in URLs and JWTs.',
      },
    ],
    related: ['url-encode', 'jwt', 'hash'],
  },
  {
    slug: 'url-encode',
    name: 'URL & HTML Encoder',
    shortName: 'URL & HTML',
    group: 'crypto',
    tagline: 'Percent-encode URLs, inspect query parameters and escape or unescape HTML entities.',
    description:
      'Free client-side URL encoder/decoder (encodeURIComponent), query string parser and HTML entity escaper for web developers.',
    howToTitle: 'How to encode URLs and parse query strings',
    steps: [
      {
        title: 'Pick URL, Query String or HTML mode',
        text: 'Choose percent-encoding for URL parts, query parameter breakdown, or HTML entity escaping.',
      },
      {
        title: 'Paste your string or URL',
        text: 'Type or paste the raw or encoded text into the input box.',
      },
      {
        title: 'Copy clean output',
        text: 'Copy the encoded/decoded result or inspect each decoded query parameter in a table.',
      },
    ],
    faqs: [
      {
        question: 'Why does URL encoding use encodeURIComponent?',
        answer:
          'encodeURIComponent safely escapes reserved query characters such as &, =, ? and / when embedding values inside URL parameters.',
      },
      {
        question: 'Which HTML entities are escaped?',
        answer: 'It escapes &, <, >, " and single quotes to prevent unintended HTML markup injection.',
      },
    ],
    related: ['base64', 'jwt', 'json'],
  },
  {
    slug: 'uuid',
    name: 'UUID & Password Generator',
    shortName: 'UUID & Passwords',
    group: 'crypto',
    tagline: 'Generate bulk UUID v4 values, random secret keys and CSPRNG passwords with entropy meters.',
    description:
      'Generate cryptographically random UUID v4 identifiers (1 to 1,000), random hex/Base64 byte keys, and bias-free CSPRNG passwords with entropy estimation in your browser.',
    howToTitle: 'How to generate UUIDs and strong passwords',
    steps: [
      {
        title: 'Pick UUID, Password or Secret Bytes',
        text: 'Choose bulk UUID v4 generation, a customizable password generator or raw random bytes.',
      },
      {
        title: 'Configure length and rules',
        text: 'Choose count, password length, character sets and optional exclusion of ambiguous glyphs (O0Il1|).',
      },
      {
        title: 'Copy generated values',
        text: 'Copy individual values or the entire batch locally — nothing is ever logged or transmitted.',
      },
    ],
    faqs: [
      {
        question: 'Are generated passwords and UUIDs cryptographically random?',
        answer:
          'Yes. UUIDs use crypto.randomUUID() and passwords use crypto.getRandomValues() with rejection sampling to avoid modulo bias.',
      },
      {
        question: 'Are generated secrets stored anywhere?',
        answer: 'Never. Values exist only in your current browser tab memory until you copy or clear them.',
      },
    ],
    related: ['hash', 'base64', 'jwt'],
  },
  {
    slug: 'regex',
    name: 'Regex Tester & Explainer',
    shortName: 'Regex Tester',
    group: 'code',
    tagline:
      'Test JavaScript regular expressions live, inspect every token deterministically, or draft patterns with AI.',
    description:
      'Live JavaScript regex tester with match highlights, capture and named groups, deterministic regex token breakdown, and optional client-side AI pattern generation.',
    hasAi: true,
    howToTitle: 'How to test and explain a regular expression',
    steps: [
      {
        title: 'Enter a regex pattern and flags',
        text: 'Type your pattern, toggle g/i/m/s/u flags, or describe a pattern in plain English using AI assist.',
      },
      {
        title: 'Paste sample text',
        text: 'See every match highlighted inline along with character offsets, numbered capture groups and named groups.',
      },
      {
        title: 'Read the deterministic breakdown',
        text: 'Inspect each regex token explained in plain English without needing any external service.',
      },
    ],
    faqs: [
      {
        question: 'Does Regex Explain require AI?',
        answer:
          'No. The token-by-token breakdown parses your JavaScript regular expression deterministically inside your browser. AI assist is optional and used only if you want to draft a new pattern from plain words.',
      },
      {
        question: 'Which regex flavor is used?',
        answer:
          'It runs your browser native ECMAScript (JavaScript) RegExp engine with support for named groups and lookbehinds.',
      },
    ],
    related: ['cron', 'diff', 'sql'],
  },
  {
    slug: 'cron',
    name: 'Cron Builder & Explainer',
    shortName: 'Cron Builder',
    group: 'code',
    tagline:
      'Build 5-field cron schedules visually, read instant cronstrue explanations and preview next run times.',
    description:
      'Interactive 5-field cron expression builder, deterministic cronstrue plain-English explainer, upcoming UTC run preview, and optional AI plain-English-to-cron helper.',
    hasAi: true,
    howToTitle: 'How to build and verify a cron expression',
    steps: [
      {
        title: 'Edit the 5 cron fields or pick a preset',
        text: 'Adjust minute, hour, day-of-month, month and day-of-week fields or click a common preset.',
      },
      {
        title: 'Verify the human-readable schedule',
        text: 'Check the deterministic cronstrue description and the next 5 scheduled UTC run timestamps.',
      },
      {
        title: 'Optional plain-English draft',
        text: 'Describe a schedule in words and use AI assist to draft the 5-field expression, then verify it live.',
      },
    ],
    faqs: [
      {
        question: 'How is the plain-English cron explanation generated?',
        answer:
          'It uses the open-source cronstrue library deterministically in your browser — no AI call needed.',
      },
      {
        question: 'What timezone are the next run times shown in?',
        answer:
          'Upcoming run previews are computed in UTC (ISO 8601) so they match Linux crontab, GitHub Actions and Cloudflare Cron Triggers.',
      },
    ],
    related: ['timestamp', 'regex', 'sql'],
  },
  {
    slug: 'sql',
    name: 'SQL Formatter & Explainer',
    shortName: 'SQL Formatter',
    group: 'code',
    tagline:
      'Format or minify SQL across PostgreSQL, MySQL, SQLite, T-SQL and BigQuery, plus optional AI explain.',
    description:
      'Deterministic browser SQL formatter and minifier supporting Standard SQL, PostgreSQL, MySQL, SQLite, SQL Server and BigQuery, with optional client-side AI query and error explanation.',
    hasAi: true,
    howToTitle: 'How to format or explain an SQL query',
    steps: [
      {
        title: 'Select your SQL dialect',
        text: 'Pick PostgreSQL, MySQL, SQLite, T-SQL, BigQuery or Standard SQL.',
      },
      {
        title: 'Format or minify locally',
        text: 'Click Format for clean indented SQL with uppercase keywords, or Minify for single-line output.',
      },
      {
        title: 'Optionally explain a query or error',
        text: 'Paste an unfamiliar SQL snippet or database error message and click AI assist for a plain-English walkthrough.',
      },
    ],
    faqs: [
      {
        question: 'Does SQL formatting send my queries anywhere?',
        answer:
          'No. Formatting and minifying use sql-formatter locally in your browser. Data is only sent to a third-party AI service if you explicitly click AI assist and accept consent.',
      },
      {
        question: 'Which SQL dialects are supported?',
        answer: 'Standard SQL, PostgreSQL, MySQL, SQLite, SQL Server (T-SQL) and BigQuery.',
      },
    ],
    related: ['json', 'diff', 'regex'],
  },
  {
    slug: 'timestamp',
    name: 'Timestamp Converter',
    shortName: 'Timestamps',
    group: 'net',
    tagline: 'Convert Unix epoch seconds or milliseconds to ISO 8601, UTC, IST and relative time.',
    description:
      'Instant browser-only Unix timestamp converter: convert 10-digit seconds, 13-digit milliseconds or ISO date strings to UTC, IST (Asia/Kolkata), local time and relative time.',
    howToTitle: 'How to convert a Unix timestamp',
    steps: [
      {
        title: 'Enter a Unix epoch or date string',
        text: 'Paste a 10-digit seconds timestamp, 13-digit millisecond timestamp, ISO 8601 date, or click Now.',
      },
      {
        title: 'Read every timezone representation',
        text: 'Inspect epoch seconds, epoch milliseconds, ISO 8601, UTC, IST (India Standard Time) and relative offset.',
      },
      {
        title: 'Copy any format',
        text: 'Use the copy button next to any row to copy the exact value to your clipboard.',
      },
    ],
    faqs: [
      {
        question: 'How does the tool distinguish seconds from milliseconds?',
        answer:
          'Integers with 10 or fewer digits are parsed as Unix seconds; integers with 11 or more digits are parsed as Unix milliseconds.',
      },
      {
        question: 'Can I convert human dates back to Unix epoch?',
        answer:
          'Yes. Paste any ISO 8601 or RFC 2822 date string (or pick a date) to get both epoch seconds and milliseconds.',
      },
    ],
    related: ['cron', 'jwt', 'subnet'],
  },
  {
    slug: 'subnet',
    name: 'IPv4 Subnet Calculator',
    shortName: 'Subnet Calc',
    group: 'net',
    tagline: 'Calculate CIDR network masks, wildcard masks, host ranges, RFC 1918 scope and subnet splits.',
    description:
      'Free client-side IPv4 CIDR subnet calculator: compute subnet mask, wildcard mask, network/broadcast addresses, usable host range, binary representation and subnet splits.',
    howToTitle: 'How to calculate an IPv4 CIDR subnet',
    steps: [
      {
        title: 'Enter an IPv4 address and prefix',
        text: 'Type a CIDR block such as 192.168.10.25/24 or use the prefix slider from /0 to /32.',
      },
      {
        title: 'Inspect network and host range',
        text: 'Review the network address, broadcast address, first and last usable host, mask, wildcard and binary octets.',
      },
      {
        title: 'Split into smaller subnets',
        text: 'Pick a longer prefix length to list evenly divided child CIDR blocks.',
      },
    ],
    faqs: [
      {
        question: 'How are /31 and /32 subnets counted?',
        answer:
          'Following RFC 3021, a /31 point-to-point subnet has 2 usable host addresses, and a /32 single-host route has 1 usable address.',
      },
      {
        question: 'Does it identify private and CGNAT ranges?',
        answer:
          'Yes. It labels RFC 1918 private blocks (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16), RFC 6598 CGNAT (100.64.0.0/10), loopback and link-local ranges.',
      },
    ],
    related: ['convert', 'timestamp', 'hash'],
  },
  {
    slug: 'diagram',
    name: 'Mermaid Diagram Studio',
    shortName: 'Mermaid Diagrams',
    group: 'net',
    tagline:
      'Write flowcharts, sequence, ER, Gantt and class diagrams in Mermaid and export crisp SVG or PNG.',
    description:
      'Browser-only Mermaid.js diagram editor with live SVG preview, starter templates, high-DPI PNG and SVG export, and optional AI diagram drafting or syntax fixing.',
    hasAi: true,
    howToTitle: 'How to create and export a Mermaid diagram',
    steps: [
      {
        title: 'Pick a template or write Mermaid code',
        text: 'Start from Flowchart, Sequence, ER, Gantt or Class templates, or draft one from plain English with AI assist.',
      },
      {
        title: 'Preview live in your browser',
        text: 'Mermaid renders locally to crisp SVG with strict security mode and syntax error feedback.',
      },
      {
        title: 'Export SVG or PNG',
        text: 'Download the vector SVG or a 2x rasterized PNG image directly from your browser.',
      },
    ],
    faqs: [
      {
        question: 'Are my architecture diagrams sent to a rendering server?',
        answer:
          'No. Mermaid.js loads lazily and renders inside your browser with securityLevel: strict. SVG and PNG exports happen locally on canvas.',
      },
      {
        question: 'Can AI assist fix a Mermaid syntax error?',
        answer:
          'Yes. If you opt in to AI assist, you can describe a diagram in plain English or ask AI assist to fix broken Mermaid syntax.',
      },
    ],
    related: ['json', 'sql', 'diff'],
  },
];

export function toolHref(slug: DevToolSlug): string {
  return `/${slug}/`;
}

export function getDevTool(slug: DevToolSlug): DevToolMeta {
  const found = DEV_TOOLS.find((t) => t.slug === slug);
  if (!found) throw new Error(`Unknown dev tool slug: ${slug}`);
  return found;
}

export function getRelatedTools(slug: DevToolSlug): readonly DevToolMeta[] {
  return getDevTool(slug).related.map(getDevTool);
}
