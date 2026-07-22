/**
 * 跨平台路径工具
 */
import os from 'os';
import path from 'path';
import fs from 'fs';

function getSaveFileName(profileName = '') {
  const suffix = profileName ? `.${profileName}` : '';
  return `save${suffix}.json`;
}

/** 游戏数据根目录 ~/.pet-cli */
export function getDataDir() {
  return path.join(os.homedir(), '.pet-cli');
}

/** 存档文件路径 */
export function getSavePath(profileName = '') {
  return path.join(getDataDir(), getSaveFileName(profileName));
}

/** 确保数据目录存在 */
export function ensureDataDir() {
  const dir = getDataDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function collectLegacyBaseDirs() {
  const dirs = new Set([process.cwd()]);

  if (process.argv[1]) {
    try {
      const scriptPath = fs.realpathSync(process.argv[1]);
      const scriptDir = path.dirname(scriptPath);
      dirs.add(scriptDir);
      dirs.add(path.dirname(scriptDir));
    } catch {
      dirs.add(path.dirname(process.argv[1]));
    }
  }

  return [...dirs].map(dir => path.resolve(dir));
}

/**
 * 旧版本/旧安装方式可能遗留的存档候选路径
 */
export function getLegacySaveCandidates(profileName = '') {
  const fileName = getSaveFileName(profileName);
  const currentPath = path.resolve(getSavePath(profileName));
  const candidates = new Set();

  for (const baseDir of collectLegacyBaseDirs()) {
    candidates.add(path.join(baseDir, fileName));
    candidates.add(path.join(baseDir, '.pet-cli', fileName));
  }

  return [...candidates]
    .map(candidate => path.resolve(candidate))
    .filter(candidate => candidate !== currentPath);
}
