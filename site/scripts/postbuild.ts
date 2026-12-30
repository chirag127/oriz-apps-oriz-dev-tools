// Post-build steps for the static export (basePath /dev-tools, Worker assets.base_path /dev-tools):
// 1. Flatten Next.js 16 RSC segment prefetch folders into the flat dotted names the client router requests.
// 2. Fail if any HTML points at an unprefixed /_next/ URL (basePath must be on every asset URL).
// 3. Build the Pagefind search index into out/pagefind/ (served at /dev-tools/pagefind/).
// 4. Retain installed production dependency notices alongside the export.
// 5. Fail above 19,000 output files (Workers Free allows 20,000 per version).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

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

// Include the production dependency closure conservatively, including dependencies that
// may be tree-shaken. Copy original notice files without altering their text.
const noticeRoot = join(out, 'third-party-notices');
rmSync(noticeRoot, { recursive: true, force: true });
mkdirSync(noticeRoot, { recursive: true });
const rootPackage = JSON.parse(readFileSync(resolve('package.json'), 'utf8'));
const queue: Array<{ name: string; from: string }> = Object.keys(rootPackage.dependencies).map((name) => ({
  name,
  from: process.cwd(),
}));
const seen = new Set<string>();
const noticeIndex: Array<{ name: string; version: string; path: string; files: string[]; noticeMissing: boolean; disposition?: string }> = [];
const markerFiles = {
  'index.js': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  'error.js': '7d211552731db17e1ff8635eea0970ef57ecc91b04b95536b9fa5abbfafaec26',
  'package.json': '4d6342705767832f299b9a59c28e4275bcf02db19472732f93f67d979441df8f',
};
const matchesHash = (file: string, expected: string): boolean =>
  existsSync(file) && createHash('sha256').update(readFileSync(file)).digest('hex') === expected;
// Reconsider this exclusion if the pinned Next aliases, loaders or marker bytes change.
const nextRoot = resolve('node_modules/next');
const markerPipelineMatches =
  JSON.parse(readFileSync(join(nextRoot, 'package.json'), 'utf8')).version === '16.5.1' &&
  matchesHash(join(nextRoot, 'dist/build/create-compiler-aliases.js'), 'dfb370bce0d08b7f9a45d9299f6421f3d3618728f926fbfee3c276b348f49657') &&
  matchesHash(join(nextRoot, 'dist/build/webpack-config.js'), '1aee9ec4048e0ec06ae3622c9a956c5ec1bbb27ac1177702da5acbd52decf420') &&
  Object.entries(markerFiles).every(([file, hash]) => matchesHash(join(nextRoot, 'dist/compiled/client-only', file), hash));
while (queue.length) {
  const { name, from } = queue.shift()!;
  let directory = from;
  let packageFile: string;
  for (;;) {
    packageFile = join(directory, 'node_modules', name, 'package.json');
    if (existsSync(packageFile)) break;
    const parent = dirname(directory);
    if (parent === directory) throw new Error(`Missing installed production dependency: ${name}`);
    directory = parent;
  }
  const packageDir = realpathSync(dirname(packageFile));
  const pkg = JSON.parse(readFileSync(packageFile, 'utf8'));
  const key = `${pkg.name}@${pkg.version}`;
  if (seen.has(key)) continue;
  seen.add(key);
  const notices = readdirSync(packageDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^(license|licence|copying|notice)(\.|$)/i.test(entry.name))
    .map((entry) => entry.name);
  const path = `${pkg.name}/${pkg.version}`;
  const target = join(noticeRoot, path);
  if (key === 'client-only@0.0.1' && notices.length === 0 && markerPipelineMatches &&
      Object.entries(markerFiles).every(([file, hash]) => matchesHash(join(packageDir, file), hash))) {
    noticeIndex.push({ name: pkg.name, version: pkg.version, path, files: [], noticeMissing: true,
      disposition: 'Build-only marker: pinned Next client target is empty and server target is an invalid-import guard; no runtime notice clearance asserted.' });
    for (const dependency of Object.keys(pkg.dependencies ?? {})) queue.push({ name: dependency, from: packageDir });
    continue;
  }
  mkdirSync(target, { recursive: true });
  // Metadata and, when supplied, README preserve the evidence for packages whose
  // installed archive contains no separate license notice; they do not replace one.
  const files = notices.length ? notices : ['package.json', ...(['README.md'].filter((file) => existsSync(join(packageDir, file))))];
  for (const file of files) copyFileSync(join(packageDir, file), join(target, file));
  const upstreamNotice = resolve('vendor', 'notice-sources', path, 'LICENSE');
  if (notices.length === 0 && existsSync(upstreamNotice)) {
    copyFileSync(upstreamNotice, join(target, 'LICENSE'));
    files.push('LICENSE');
  }
  noticeIndex.push({ name: pkg.name, version: pkg.version, path, files, noticeMissing: notices.length === 0 && !existsSync(upstreamNotice) });
  for (const dependency of Object.keys(pkg.dependencies ?? {})) queue.push({ name: dependency, from: packageDir });
}
// Pagefind is a build dependency, but its browser runtime is included in the export.
const pagefindDir = resolve('node_modules', 'pagefind');
const pagefindPackage = JSON.parse(readFileSync(join(pagefindDir, 'package.json'), 'utf8'));
const pagefindPath = `${pagefindPackage.name}/${pagefindPackage.version}`;
const pagefindNoticeDir = join(noticeRoot, pagefindPath);
mkdirSync(pagefindNoticeDir, { recursive: true });
const pagefindNotices = ['LICENSE', 'LICENSE-vscode-ripgrep'];
for (const file of pagefindNotices) copyFileSync(join(pagefindDir, 'LICENSE', file), join(pagefindNoticeDir, file));
noticeIndex.push({ name: pagefindPackage.name, version: pagefindPackage.version, path: pagefindPath, files: pagefindNotices, noticeMissing: false });
writeFileSync(join(noticeRoot, 'index.json'), `${JSON.stringify(noticeIndex, null, 2)}\n`);
console.log(`postbuild: retained notices for ${noticeIndex.length} packages; ${noticeIndex.filter((item) => item.noticeMissing).length} lack a separate notice.`);

const count = allFiles(out).length;
if (count > MAX_FILES) {
  console.error(`postbuild: ${count} output files is above the ${MAX_FILES} limit.`);
  process.exit(1);
}
console.log(`postbuild: flattened ${flattened} RSC segment files.`);
console.log(`postbuild: ${count} output files (limit ${MAX_FILES}), no unprefixed /_next/ URLs.`);
