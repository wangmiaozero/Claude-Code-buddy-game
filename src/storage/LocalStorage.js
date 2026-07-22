/**
 * 本地 JSON 文件存储实现
 */

import fs from 'fs';
import path from 'path';
import { StorageAdapter } from './StorageAdapter.js';
import { getSavePath, ensureDataDir, getLegacySaveCandidates } from '../utils/path.js';
import { normalizeSaveData, SAVE_VERSION } from '../models/SaveData.js';
import { encryptSave, decryptSave } from '../utils/saveCrypto.js';
import { checkIntegrity } from '../services/SaveIntegrityService.js';

export class LocalStorage extends StorageAdapter {
  constructor(savePath = getSavePath()) {
    super();
    this.savePath = savePath;
  }

  async load() {
    try {
      const migratedFrom = hydrateLegacySaveIfNeeded(this.savePath);
      if (migratedFrom) {
        console.error(`检测到旧存档位置，已迁移到稳定目录：${this.savePath}`);
      }
      if (!fs.existsSync(this.savePath)) return null;
      const raw = fs.readFileSync(this.savePath, 'utf-8');

      // 解密（兼容旧明文存档）
      const { data: parsed, tampered } = decryptSave(raw);

      if (tampered) {
        backupInvalidSave(this.savePath);
        console.error('存档完整性校验失败（HMAC 不匹配），已备份并重新开始。');
        return null;
      }
      if (!parsed) {
        backupInvalidSave(this.savePath);
        console.error('存档读取失败，已备份并重新开始。');
        return null;
      }

      if (parsed.saveVersion !== SAVE_VERSION) {
        backupInvalidSave(this.savePath);
        console.error(`存档版本不匹配（需 ${SAVE_VERSION}，当前 ${parsed.saveVersion ?? '无'}）。旧档已备份，请开始新游戏。`);
        return null;
      }

      const normalized = normalizeSaveData(parsed);
      if (!normalized) {
        backupInvalidSave(this.savePath);
        console.error('存档结构无效，已自动备份损坏存档并重新开始。');
        return null;
      }

      // 合理性校验（异常只告警，不再自动重置）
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
    } catch (err) {
      console.error('存档读取失败：', err.message);
      return null;
    }
  }

  async save(data) {
    try {
      ensureDataDir();
      const tmpPath = this.savePath + '.tmp';
      fs.writeFileSync(tmpPath, encryptSave(data), 'utf-8');
      fs.renameSync(tmpPath, this.savePath);
      return true;
    } catch (err) {
      console.error('存档保存失败：', err.message);
      return false;
    }
  }

  async delete() {
    try {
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

function backupInvalidSave(savePath) {
  if (!fs.existsSync(savePath)) return;

  ensureDataDir();

  const backupPath = `${savePath}.broken-${Date.now()}.json`;

  try {
    fs.renameSync(savePath, backupPath);
  } catch {
    const raw = fs.readFileSync(savePath, 'utf-8');
    fs.writeFileSync(backupPath, raw, 'utf-8');
    fs.unlinkSync(savePath);
  }
}

function hydrateLegacySaveIfNeeded(savePath) {
  if (fs.existsSync(savePath)) return null;

  const profileName = extractProfileName(savePath);
  const candidates = getLegacySaveCandidates(profileName)
    .filter(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile())
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);

  if (!candidates.length) return null;

  ensureDataDir();
  fs.copyFileSync(candidates[0], savePath);
  return candidates[0];
}

function extractProfileName(savePath) {
  const baseName = path.basename(savePath, '.json');
  if (baseName === 'save') return '';
  if (baseName.startsWith('save.')) return baseName.slice(5);
  return '';
}
