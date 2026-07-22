/**
 * 存档完整性服务
 *
 * 职责：
 * 1. 检测严重篡改/异常
 * 2. 备份被标记的原始存档
 * 3. 返回原始存档继续读取，由上层决定是否提示
 */

import fs from 'fs';
import path from 'path';
import { validateSave, VERDICT } from '../utils/saveValidation.js';
import { getDataDir, ensureDataDir } from '../utils/path.js';

/**
 * 备份被篡改的存档到 ~/.pet-cli/save.tampered-<timestamp>.json
 * @param {string} rawContent - 原始文件内容（字符串）
 */
function backupTamperedSave(rawContent) {
  try {
    ensureDataDir();
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(getDataDir(), `save.tampered-${ts}.json`);
    fs.writeFileSync(backupPath, rawContent, 'utf-8');
    return backupPath;
  } catch {
    return null;
  }
}

/**
 * 检查存档完整性，返回处理结果
 *
 * @param {object} saveData - 已 normalize 的存档
 * @param {string|null} rawContent - 原始文件内容（用于备份），可为 null
 * @param {string} savePath - 存档路径（用于备份）
 * @param {number} nowTs - 当前时间戳（默认 Date.now()）
 * @returns {{
 *   saveData: object,       // 最终使用的存档（不会被自动重置）
 *   verdict: string,        // CLEAN / SUSPICIOUS / SEVERE
 *   reasons: string[],      // 检测到的问题
 *   wasReset: boolean,      // 保持兼容，永远 false
 *   wasFlagged: boolean,    // 是否被标记并备份
 *   backupPath: string|null // 备份路径
 * }}
 */
export function checkIntegrity(saveData, rawContent, savePath, nowTs = Date.now()) {
  const { verdict, reasons } = validateSave(saveData, nowTs);

  if (verdict === VERDICT.CLEAN) {
    return { saveData, verdict, reasons, wasReset: false, wasFlagged: false, backupPath: null };
  }

  const shouldBackup = verdict === VERDICT.SEVERE;
  const backupPath = shouldBackup && rawContent ? backupTamperedSave(rawContent) : null;

  return {
    saveData,
    verdict,
    reasons,
    wasReset: false,
    wasFlagged: verdict !== VERDICT.CLEAN,
    backupPath,
  };
}
