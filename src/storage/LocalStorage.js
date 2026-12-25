/**
 * 本地 JSON 文件存储实现
 */

import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { StorageAdapter } from './StorageAdapter.js';
import { getSavePath, getLegacySaveCandidates } from '../utils/path.js';
import { normalizeSaveData, SAVE_VERSION } from '../models/SaveData.js';
import { encryptSave, decryptSave } from '../utils/saveCrypto.js';
import { writeSaveFile } from '../utils/saveFile.js';
import { checkIntegrity } from '../services/SaveIntegrityService.js';

export class LocalStorage extends StorageAdapter {
  constructor(savePath = getSavePath()) {
    super();
    this.savePath = savePath;
    this.previousPath = `${savePath}.previous`;
  }

  async load({ readOnly = false } = {}) {
    if (readOnly) {
      try {
        return parseSave(fs.readFileSync(this.savePath, 'utf-8'));
      } catch {
        return null;
      }
    }

    if (!fs.existsSync(this.savePath) && !fs.existsSync(this.previousPath)) {
      const migratedFrom = hydrateLegacySaveIfNeeded(this.savePath);
      if (migratedFrom) {
        console.error(`检测到旧存档位置，已迁移到稳定目录：${this.savePath}`);
      }
    }
    if (!fs.existsSync(this.savePath) && !fs.existsSync(this.previousPath)) return null;

    let raw;
    let normalized;
    try {
      // 恢复时按字节保留损坏文件，避免 UTF-8 解码替换原始内容。
      raw = fs.readFileSync(this.savePath);
      normalized = parseSave(raw.toString('utf-8'));
    } catch (err) {
      // 版本不匹配或文件访问失败时，应保留原档。
      if (err.code === 'SAVE_VERSION_MISMATCH' || (raw === undefined && err.code !== 'ENOENT')) throw err;
      let previousRaw;
      try {
        previousRaw = fs.readFileSync(this.previousPath, 'utf-8');
        normalized = parseSave(previousRaw);
      } catch {
        throw new Error(`${err.message}；没有可恢复的自动备份。`);
      }
      if (raw !== undefined) {
        const backupPath = `${this.savePath}.broken-${randomUUID()}.json`;
        writeSaveFile(backupPath, raw);
        console.error(`原始存档已备份至：${backupPath}`);
      }
      writeSaveFile(this.savePath, previousRaw);
      raw = previousRaw;
      console.error('⚠️  存档读取失败，已恢复上一次有效存档。');
    }

    // 合理性校验（异常只告警，不自动重置）
    const { saveData: finalSave, verdict, wasFlagged, reasons, backupPath } = checkIntegrity(
      normalized, raw, this.savePath
    );
    if (wasFlagged) {
      const title = verdict === 'severe'
        ? '\n⚠️  检测到高风险存档异常，已保留原存档并继续读取。'
        : '\n⚠️  检测到存档异常，当前仅提示，不会自动重置。';
      console.error(title);
      if (backupPath) console.error(`   原始存档已备份至：${backupPath}`);
      if (reasons.length) console.error(`   原因：${reasons[0]}`);
    }
    return finalSave;
  }

  async save(data) {
    try {
      const normalized = normalizeSaveData(data);
      if (!normalized) throw new Error('存档结构无效');
      const encrypted = encryptSave(normalized);
      if (fs.existsSync(this.savePath)) {
        const previousRaw = fs.readFileSync(this.savePath, 'utf-8');
        parseSave(previousRaw);
        writeSaveFile(this.previousPath, previousRaw);
      } else {
        // 首次保存也保留一份可恢复的副本。
        writeSaveFile(this.previousPath, encrypted);
      }
      writeSaveFile(this.savePath, encrypted);
      return true;
    } catch (err) {
      console.error('存档保存失败：', err.message);
      return false;
    }
  }

  async delete() {
    try {
      if (fs.existsSync(this.previousPath)) fs.unlinkSync(this.previousPath);
      if (fs.existsSync(this.savePath)) fs.unlinkSync(this.savePath);
      return true;
    } catch (err) {
      console.error('存档删除失败：', err.message);
      return false;
    }
  }

  async exists() {
    return fs.existsSync(this.savePath);
  }

  getPath() {
    return this.savePath;
  }
}

function parseSave(raw) {
  const { data, tampered } = decryptSave(raw);
  if (tampered) throw new Error('存档完整性校验失败（HMAC 或解密失败）');
  if (!data || data.saveVersion == null) throw new Error('存档内容无法解析');
  if (data.saveVersion !== SAVE_VERSION) {
    const error = new Error(`存档版本不匹配（需 ${SAVE_VERSION}，当前 ${data.saveVersion ?? '无'}）`);
    error.code = 'SAVE_VERSION_MISMATCH';
    throw error;
  }
  const normalized = normalizeSaveData(data);
  if (!normalized) throw new Error('存档结构无效');
  return normalized;
}

function hydrateLegacySaveIfNeeded(savePath) {
  if (fs.existsSync(savePath)) return null;

  const profileName = extractProfileName(savePath);
  const candidates = getLegacySaveCandidates(profileName)
    .filter(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile())
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);

  if (!candidates.length) return null;

  writeSaveFile(savePath, fs.readFileSync(candidates[0], 'utf-8'));
  return candidates[0];
}

function extractProfileName(savePath) {
  const baseName = path.basename(savePath, '.json');
  if (baseName === 'save') return '';
  if (baseName.startsWith('save.')) return baseName.slice(5);
  return '';
}
