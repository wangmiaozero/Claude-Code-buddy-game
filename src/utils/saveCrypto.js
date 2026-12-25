/**
 * 存档加密工具
 *
 * 方案：AES-256-GCM 加密 + 内嵌 HMAC-SHA256 完整性校验
 * - 密钥由机器标识派生（hostname + platform + 固定盐），不存储密钥本身
 * - 格式：JSON envelope { v, iv, tag, data, hmac }
 * - 旧明文 JSON 存档自动识别并透明升级
 */

import crypto from 'crypto';
import os from 'os';

const ALGO = 'aes-256-gcm';
const SALT = 'pet-cli-v1-integrity-salt-2026';
const ENVELOPE_VERSION = 1;

/**
 * 派生加密密钥（32 bytes）
 * 基于机器特征，不可跨机器直接复制存档（但离线单机可接受）
 */
function deriveKey() {
  const machineId = `${os.hostname()}::${os.platform()}::${os.arch()}`;
  return crypto.scryptSync(machineId, SALT, 32);
}

/**
 * 加密存档对象，返回 envelope 字符串
 * @param {object} saveData
 * @returns {string}
 */
export function encryptSave(saveData) {
  const key = deriveKey();
  const iv = crypto.randomBytes(12);
  const plaintext = JSON.stringify(saveData);

  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  const envelope = {
    v: ENVELOPE_VERSION,
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    data: encrypted.toString('base64'),
  };

  // HMAC 覆盖整个 envelope（防止 iv/tag 被篡改）
  const hmac = crypto.createHmac('sha256', key)
    .update(JSON.stringify({ v: envelope.v, iv: envelope.iv, tag: envelope.tag, data: envelope.data }))
    .digest('base64');

  return JSON.stringify({ ...envelope, hmac });
}

/**
 * 解密存档 envelope，返回原始对象
 * 若输入是旧明文 JSON，直接 parse 返回（兼容旧档）
 * @param {string} raw
 * @returns {{ data: object|null, wasPlaintext: boolean, tampered: boolean }}
 */
export function decryptSave(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { data: null, wasPlaintext: false, tampered: false };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { data: null, wasPlaintext: false, tampered: false };
  }

  // 旧明文存档：没有 envelope 字段
  if (!parsed.v || !parsed.iv || !parsed.data) {
    return { data: parsed, wasPlaintext: true, tampered: false };
  }

  const key = deriveKey();

  // 验证 HMAC
  const { hmac, ...envelopeBody } = parsed;
  const expectedHmac = crypto.createHmac('sha256', key)
    .update(JSON.stringify({ v: envelopeBody.v, iv: envelopeBody.iv, tag: envelopeBody.tag, data: envelopeBody.data }))
    .digest('base64');

  const actual = typeof hmac === 'string' ? Buffer.from(hmac, 'base64') : Buffer.alloc(0);
  const expected = Buffer.from(expectedHmac, 'base64');
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
    return { data: null, wasPlaintext: false, tampered: true };
  }

  try {
    const iv = Buffer.from(parsed.iv, 'base64');
    const tag = Buffer.from(parsed.tag, 'base64');
    const encrypted = Buffer.from(parsed.data, 'base64');

    const decipher = crypto.createDecipheriv(ALGO, key, iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
    return { data: JSON.parse(plaintext), wasPlaintext: false, tampered: false };
  } catch {
    return { data: null, wasPlaintext: false, tampered: true };
  }
}
