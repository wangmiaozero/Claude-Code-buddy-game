/**
 * CodeLife 通用服务
 */

import { CODELIFE_BASE_URL, CODELIFE_PRESETS, CODELIFE_USER_AGENT } from '../config/codelife.config.js';

function getPreset(kind) {
  const preset = CODELIFE_PRESETS[kind];
  if (!preset) {
    throw new Error(`未知的工具技能类型：${kind}`);
  }
  return preset;
}

function resolveFp(kind, preset) {
  return process.env[`CODELIFE_FP_${kind.toUpperCase()}`]
    || process.env.CODELIFE_FP
    || preset.fp;
}

function resolveSignatureKey(kind, preset) {
  return process.env[`CODELIFE_SIG_${kind.toUpperCase()}`]
    || process.env.CODELIFE_SIG
    || preset.signaturekey;
}

function buildHeaders(kind) {
  const preset = getPreset(kind);
  const headers = {
    accept: 'application/json, text/plain, */*',
    fp: resolveFp(kind, preset),
    mode: 'itab',
    'user-agent': CODELIFE_USER_AGENT,
    signaturekey: resolveSignatureKey(kind, preset),
  };

  const token = process.env[`CODELIFE_TOKEN_${kind.toUpperCase()}`] || process.env.CODELIFE_TOKEN;
  if (token) {
    headers.token = token;
  }

  return headers;
}

export function getCodeLifeLabel(kind) {
  return getPreset(kind).label;
}

export async function fetchCodeLifeData(kind) {
  const preset = getPreset(kind);
  const response = await fetch(`${CODELIFE_BASE_URL}${preset.path}`, {
    headers: buildHeaders(kind),
  });

  if (!response.ok) {
    throw new Error(`请求失败（HTTP ${response.status}）`);
  }

  const json = await response.json();
  if (json.code !== 200) {
    throw new Error(json.msg || '接口返回异常');
  }

  return json.data;
}

export async function fetchCodeLifeDataWithUrl(kind, url) {
  const response = await fetch(url, { headers: buildHeaders(kind) });

  if (!response.ok) {
    throw new Error(`请求失败（HTTP ${response.status}）`);
  }

  const json = await response.json();
  if (json.code !== 200) {
    throw new Error(json.msg || '接口返回异常');
  }

  return json.data;
}
