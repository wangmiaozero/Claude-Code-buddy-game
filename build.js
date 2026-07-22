/**
 * Build script
 *
 * Pipeline:
 *   1. esbuild  — bundle src/ + bin/ into a single JS file (npm packages stay external)
 *   2. javascript-obfuscator — obfuscate the bundle to prevent decompilation / data tampering
 *   3. Inject integrity hash (SHA-256 of obfuscated source) into the file header
 *   4. Write dist/package.json with full npm publish metadata
 *
 * Publish from `dist/` only.
 */

import { build } from 'esbuild';
import JavaScriptObfuscator from 'javascript-obfuscator';
import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const pkg = require('./package.json');

const DIST_DIR = 'dist';
const OUT_FILE = path.join(DIST_DIR, 'pet-game.js');
const TMP_FILE = path.join(DIST_DIR, '_bundle_tmp.js');
const PUBLISH_README = 'README.user.md';
const DIST_BIN = Object.keys(pkg.bin || {}).length > 0
  ? Object.fromEntries(Object.keys(pkg.bin).map(command => [command, './pet-game.js']))
  : { [pkg.name]: './pet-game.js' };

fs.mkdirSync(DIST_DIR, { recursive: true });
for (const entry of fs.readdirSync(DIST_DIR)) {
  if (entry === path.basename(TMP_FILE) || entry.endsWith('.tgz')) {
    fs.rmSync(path.join(DIST_DIR, entry), { force: true });
  }
}

// ── 1. Bundle with esbuild ────────────────────────────────────────────────────
console.log('▶ Step 1/4  Bundling with esbuild...');

await build({
  entryPoints: ['bin/pet-game.js'],
  bundle: true,
  minify: true,
  platform: 'node',
  target: 'node18',
  outfile: TMP_FILE,
  // No shebang here — we add it after obfuscation
  packages: 'external',
  format: 'esm',
});

// ── 2. Obfuscate ──────────────────────────────────────────────────────────────
console.log('▶ Step 2/4  Obfuscating...');

const bundleSource = fs.readFileSync(TMP_FILE, 'utf-8').replace(/^#!.*\r?\n/, '');

const obfuscationResult = JavaScriptObfuscator.obfuscate(bundleSource, {
  // Transformation strength
  compact: true,
  simplify: true,
  transformObjectKeys: true,
  stringArray: true,
  stringArrayEncoding: ['rc4'],
  stringArrayThreshold: 0.85,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  splitStrings: true,
  splitStringsChunkLength: 8,
  unicodeEscapeSequence: false,

  // Control-flow obfuscation
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.5,
  deadCodeInjection: true,
  deadCodeInjectionThreshold: 0.2,

  // Identifier mangling
  identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false,   // keep top-level exports intact for ESM

  // Self-defending: detects tampering and breaks execution
  selfDefending: true,

  // Disable source maps — never expose original source
  sourceMap: false,

  // Target environment
  target: 'node',
});

const obfuscated = obfuscationResult.getObfuscatedCode();
fs.unlinkSync(TMP_FILE);

// ── 3. Inject shebang + integrity hash ───────────────────────────────────────
console.log('▶ Step 3/4  Injecting version & integrity hash...');

const hash = createHash('sha256').update(obfuscated).digest('hex');
const buildTime = new Date().toISOString();

const header = [
  '#!/usr/bin/env node',
  `// wangmiao Pet Game v${pkg.version}`,
  `// Build: ${buildTime}`,
  `// Integrity: sha256-${hash}`,
  `// DO NOT MODIFY — self-defending code will break on tampering`,
  '',
].join('\n');

fs.writeFileSync(OUT_FILE, header + obfuscated, 'utf-8');
fs.chmodSync(OUT_FILE, 0o755);

// ── 4. Write dist/package.json ────────────────────────────────────────────────
console.log('▶ Step 4/4  Writing dist/package.json...');

const distPkg = {
  name: pkg.name,
  version: pkg.version,
  description: pkg.description,
  type: 'module',
  bin: DIST_BIN,
  files: [
    'pet-game.js',
    'package.json',
    'README.md',
    'changelog.json',
  ],
  engines: pkg.engines,
  homepage: pkg.homepage,
  repository: pkg.repository,
  bugs: pkg.bugs,
  keywords: pkg.keywords,
  license: pkg.license,
  dependencies: pkg.dependencies,
};

fs.writeFileSync(
  path.join(DIST_DIR, 'package.json'),
  JSON.stringify(distPkg, null, 2),
  'utf-8'
);

// Copy publish README into dist
if (!fs.existsSync(PUBLISH_README)) {
  throw new Error(`缺少发布 README：${PUBLISH_README}`);
}
fs.copyFileSync(PUBLISH_README, path.join(DIST_DIR, 'README.md'));

// Copy changelog into dist (required for in-game version info menu)
fs.copyFileSync('src/config/changelog.json', path.join(DIST_DIR, 'changelog.json'));

console.log(`\n✅ Build complete`);
console.log(`   Output  : ${OUT_FILE}`);
console.log(`   Version : ${pkg.version}`);
console.log(`   Hash    : sha256-${hash.slice(0, 16)}...`);
console.log(`\n   To publish: cd dist && npm publish`);
