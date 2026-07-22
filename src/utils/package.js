import { createRequire } from 'module';

const require = createRequire(import.meta.url);

const PACKAGE_FALLBACK = {
  name: 'wangmiao-pet-game',
  version: '1.0.72',
};

const CHANGELOG_FALLBACK = {
  versions: [],
};

function tryRequire(candidates, fallback) {
  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch {
      // Try next candidate.
    }
  }

  return fallback;
}

export function loadPackageJson() {
  return tryRequire([
    './package.json',
    '../package.json',
    '../../package.json',
  ], PACKAGE_FALLBACK);
}

export function loadChangelogJson() {
  return tryRequire([
    './changelog.json',
    '../config/changelog.json',
    './config/changelog.json',
    '../../src/config/changelog.json',
  ], CHANGELOG_FALLBACK);
}
