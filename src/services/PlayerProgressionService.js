/**
 * 玩家等级系统 — 数值在 core/playerExperience.js，本文件为游戏内入口与战斗换算
 */

import {
  calcPlayerLevelFromTotalExp,
  addPlayerExpFromTotal,
} from '../core/playerExperience.js';
import { MAX_PLAYER_LEVEL } from './PlayerProgressionConstants.js';
import { t } from '../i18n/index.js';

export { MAX_PLAYER_LEVEL };

export function calcPlayerLevel(totalExp) {
  return calcPlayerLevelFromTotalExp(totalExp);
}

/** 与 `core/playerExperience.addPlayerExpFromTotal` 相同，供菜单/战斗统一入口 */
export function addPlayerExp(currentTotalExp, gainedExp) {
  return addPlayerExpFromTotal(currentTotalExp, gainedExp);
}

/** 按 `playerTotalExp` 校正 `playerLevel`（存档 `normalizeSaveData` 也会做同样校正） */
export function syncPlayerLevelFromTotalExpField(player) {
  if (!player || typeof player !== 'object') return player;
  const lv = calcPlayerLevelFromTotalExp(player.playerTotalExp || 0).level;
  return { ...player, playerLevel: lv };
}

/**
 * 合并玩家快照：`playerTotalExp` 取较大值（唯一事实来源），再同步 `playerLevel`。
 * 用于 resolve 失败或部分覆盖时避免开拓者等级回退。
 */
export function mergePlayerProgressionSnapshots(currentPlayer, partialPlayer) {
  if (!currentPlayer || typeof currentPlayer !== 'object') {
    return syncPlayerLevelFromTotalExpField(partialPlayer || {});
  }
  if (!partialPlayer || typeof partialPlayer !== 'object') {
    return syncPlayerLevelFromTotalExpField(currentPlayer);
  }
  const a = Number(currentPlayer.playerTotalExp) || 0;
  const b = Number(partialPlayer.playerTotalExp);
  const maxExp = Number.isFinite(b) ? Math.max(a, b) : a;
  return syncPlayerLevelFromTotalExpField({
    ...currentPlayer,
    ...partialPlayer,
    playerTotalExp: maxExp,
  });
}

/**
 * 战斗结算：开拓者经验 = 宠物经验池的 30%（编队战为编队总经验池）
 */
export function calcPlayerBattleExp(petExpGained) {
  return Math.floor(petExpGained * 0.3);
}

export function calcPlayerOfflineExp(petExpGained) {
  return Math.floor(petExpGained * 0.3);
}

export function calcPlayerDailyActionExp(kind) {
  const table = { train: 12, feed: 8, chat: 5 };
  return table[kind] || 0;
}

export function playerNameCollidesWithPet(playerName, pets = []) {
  const n = typeof playerName === 'string' ? playerName.trim() : '';
  const ph = t('player.namePlaceholder');
  if (!n || n === '玩家' || n === ph) return false;
  return pets.some(p => p.name === n);
}

/**
 * 开拓者展示名：以 player.name 为准；若与任意宠物名冲突则显示「开拓者」避免误读。
 */
export function getPlayerDisplayName(player, pets = null) {
  const name = typeof player?.name === 'string' ? player.name.trim() : '';
  const ph = t('player.namePlaceholder');
  const trail = t('player.trailblazer');
  const base = name && name !== '玩家' && name !== ph ? name : trail;
  if (pets && pets.length && playerNameCollidesWithPet(base, pets)) {
    return trail;
  }
  return base;
}

export function formatAdventurerExpLine(gained) {
  return t('player.expGained', { n: gained });
}

export function formatAdventurerLevelUpLine(player, pets, oldLevel, newLevel) {
  const display = getPlayerDisplayName(player, pets);
  const trail = t('player.trailblazer');
  if (display === trail) {
    return t('player.lvUpTrail', { old: oldLevel, new: newLevel });
  }
  return t('player.lvUpNamed', { name: display, old: oldLevel, new: newLevel });
}
