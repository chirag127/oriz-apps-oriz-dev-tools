# Oriz Dev Tools

Free, privacy-first developer utilities running locally in your browser at `https://oriz.in/dev-tools/`.

## Where this repo lives

This repo (`chirag127/oriz-dev-tools`) is a Git submodule of the
[`oriz-apps`](https://github.com/chirag127/oriz-apps) umbrella at `apps/oriz-dev-tools/`.
The umbrella only records which commit is current. Build, test and deploy run inside this repo.
The `@chirag127/*` kit packages are vendored as tarballs in `vendor/`, so the build needs no sibling checkout.

## Tools (15)

- **JSON & Data**: JSON Studio (format, validate, `jsonrepair`, key sort, flatten, JSON Schema draft 2020-12 inference, JSON/CSV), JSON to TypeScript, Format/cURL/Base/Unit/Color Converter, Text & JSON Diff, Stock Value Score Ranker (multi-factor z-score, ported from oriz-screen-watch).
- **Encoding & Security**: JWT Decoder & HS256/384/512 Verifier, Hash & HMAC Generator (text + local files via WebCrypto), Base64 / Base64URL / Hex Codec, URL & HTML Encoder + Query Parser, UUID v4 / CSPRNG Password / Secret Bytes Generator.
- **Patterns, SQL & Cron**: Regex Tester & deterministic token explainer (+ optional AI draft), Cron Builder & `cronstrue` explainer (+ optional AI draft), SQL Formatter & Minifier (+ optional AI explain).
- **Network, Time & Diagrams**: Unix Timestamp Converter (UTC + IST), IPv4 CIDR Subnet Calculator & Splitter, Mermaid Diagram Studio (SVG + 2x PNG export + optional AI draft/fix).

## Stack

- Next.js 16 static export (`output: 'export'`, `basePath: '/dev-tools'`, `trailingSlash: true`)
- Cloudflare Workers static assets (`assets.base_path: '/dev-tools'`, no Worker script)
- Tailwind CSS 4 + shadcn tokens + `@base-ui/react` + `@chirag127/layout` + `@chirag127/seo` + `@chirag127/oz-ai` + `@chirag127/ai-settings`
- Pagefind client-side search index (`Ctrl+K`)

## Commands

```sh
pnpm install --frozen-lockfile
pnpm check          # typecheck + biome lint + vitest unit tests
pnpm build          # next build --webpack + postbuild (RSC flatten + Pagefind + file cap)
pnpm check:budget   # enforces <= 220 KB gzip first-load JS per page
pnpm test:e2e       # Playwright smoke + axe WCAG 2.2 AA + interactive flows
pnpm deploy         # wrangler deploy (static assets only)
```

## License

AGPL-3.0-or-later
