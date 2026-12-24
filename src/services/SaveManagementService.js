/**
 * 存档管理服务：备份 / 恢复 / 导出
 */

import fs from 'fs';
import path from 'path';
import { getDataDir, ensureDataDir } from '../utils/path.js';
import { decryptSave, encryptSave } from '../utils/saveCrypto.js';
import { normalizeSaveData } from '../models/SaveData.js';
import { writeSaveFile } from '../utils/saveFile.js';
import { t } from '../i18n/index.js';

export class SaveManagementService {
  static createBackup(savePath) {
    if (!fs.existsSync(savePath)) {
      return { success: false, message: t('svc.save.noSave') };
    }
    ensureDataDir();
    const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const backupPath = path.join(getDataDir(), `save.backup-${ts}.json`);
    fs.copyFileSync(savePath, backupPath);
    return { success: true, backupPath };
  }

  static listBackups() {
    const dir = getDataDir();
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir)
      .filter(f => f.startsWith('save.backup-') && f.endsWith('.json'))
      .sort()
      .reverse()
      .map(f => {
        const fullPath = path.join(dir, f);
        const stat = fs.statSync(fullPath);
        const match = f.match(/save\.backup-(.+)\.json/);
        return {
          filename: f,
          path: fullPath,
          timestamp: match ? match[1].replace(/-/g, ':').replace('T', ' ').slice(0, 19) : f,
          size: Math.round(stat.size / 1024) + ' KB',
        };
      });
  }

  static restoreBackup(backupPath, savePath) {
    if (!fs.existsSync(backupPath)) {
      return { success: false, message: t('svc.save.backupNotExist') };
    }
    const raw = fs.readFileSync(backupPath, 'utf-8');
    const { data } = decryptSave(raw);
    if (!data) {
      return { success: false, message: t('svc.save.backupParseFail') };
    }
    const normalized = normalizeSaveData(data);
    if (!normalized) {
      return { success: false, message: t('svc.save.backupInvalid') };
    }
    // 先备份当前档
    if (fs.existsSync(savePath)) {
      this.createBackup(savePath);
    }
    // 写入恢复的存档
    writeSaveFile(savePath, encryptSave(normalized));
    return { success: true, saveData: normalized };
  }

  static exportSave(savePath) {
    if (!fs.existsSync(savePath)) {
      return { success: false, message: t('svc.save.noSaveExport') };
    }
    const raw = fs.readFileSync(savePath, 'utf-8');
    const { data } = decryptSave(raw);
    if (!data) {
      return { success: false, message: t('svc.save.exportParseFail') };
    }
    const exportPath = path.join(getDataDir(), 'save-export.json');
    fs.writeFileSync(exportPath, JSON.stringify(data, null, 2), 'utf-8');
    return { success: true, exportPath };
  }

  static getSaveInfo(saveData) {
    if (!saveData) return null;
    const player = saveData.player || {};
    const pets = saveData.pets || [];
    const created = player.createdAt ? new Date(player.createdAt).toLocaleDateString() : t('svc.save.unknown');
    return {
      version: saveData.saveVersion || '?',
      playerName: player.name || t('svc.save.unknown'),
      createdAt: created,
      petCount: pets.length,
      totalLoginDays: player.totalLoginDays || 0,
    };
  }
}
