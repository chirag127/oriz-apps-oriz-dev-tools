// Post-build steps for the static export (basePath /dev-tools, Worker assets.base_path /dev-tools):
// 1. Flatten Next.js 16 RSC segment prefetch folders into the flat dotted names the client router requests.
// 2. Fail if any HTML points at an unprefixed /_next/ URL (basePath must be on every asset URL).
// 3. Build the Pagefind search index into out/pagefind/ (served at /dev-tools/pagefind/).
// 4. Fail above 19,000 output files (Workers Free allows 20,000 per version).
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const out = resolve(process.cwd(), 'out');
const MAX_FILES = 19_000;

if (!existsSync(out)) {
  console.error('Missing out/. Run next build first.');
  process.exit(1);
}

function flattenSegments(dir: string): number {
  let moved = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = join(dir, entry.name);
    if (entry.name.startsWith('__next.')) {
      const walk = (current: string, prefix: string): void => {
        for (const child of readdirSync(current, { withFileTypes: true })) {
          const childPath = join(current, child.name);
          const name = `${prefix}.${child.name}`;
          if (child.isDirectory()) walk(childPath, name);
          else {
            renameSync(childPath, join(dir, name));
            moved += 1;
          }
        }
      };
      walk(full, entry.name);
      rmSync(full, { recursive: true, force: true });
    } else if (entry.name !== '_next' && entry.name !== 'pagefind') {
      moved += flattenSegments(full);
    }
  }
  return moved;
}

function allFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? allFiles(full) : [full];
  });
}

const flattened = flattenSegments(out);

const bad = allFiles(out)
  .filter((file) => file.endsWith('.html'))
  .filter((file) => /(?:src|href)="\/_next\//.test(readFileSync(file, 'utf8')));
if (bad.length > 0) {
  console.error(`Unprefixed /_next/ URLs in: ${bad.join(', ')}`);
  process.exit(1);
}

const pagefindBin = resolve(process.cwd(), 'node_modules', 'pagefind', 'lib', 'runner', 'bin.cjs');
if (!existsSync(pagefindBin)) {
  console.error(`Missing ${pagefindBin}. Run pnpm install first.`);
  process.exit(1);
}
execFileSync(process.execPath, [pagefindBin, '--site', out, '--output-subdir', 'pagefind'], {
  stdio: 'inherit',
});

const count = allFiles(out).length;
if (count > MAX_FILES) {
  console.error(`postbuild: ${count} output files is above the ${MAX_FILES} limit.`);
  process.exit(1);
}
console.log(`postbuild: flattened ${flattened} RSC segment files.`);
console.log(`postbuild: ${count} output files (limit ${MAX_FILES}), no unprefixed /_next/ URLs.`);
