/**
 * 战技点 SP（敌我各一队共享）与战斗级资源上下文
 */

import { createBattleEventBus } from './battleEventBus.js';

export const DEFAULT_MAX_SP = 5;
export const DEFAULT_START_SP = 3;

export function createBattleResourceContext(overrides = {}) {
  return {
    playerSp: overrides.playerSp ?? DEFAULT_START_SP,
    maxPlayerSp: overrides.maxPlayerSp ?? DEFAULT_MAX_SP,
    enemySp: overrides.enemySp ?? DEFAULT_START_SP,
    maxEnemySp: overrides.maxEnemySp ?? DEFAULT_MAX_SP,
    events: overrides.events ?? createBattleEventBus(),
  };
}

export function getSp(attacker, ctx) {
  return attacker.isPlayer ? ctx.playerSp : ctx.enemySp;
}

export function getMaxSp(attacker, ctx) {
  return attacker.isPlayer ? ctx.maxPlayerSp : ctx.maxEnemySp;
}

export function addSp(attacker, ctx, amount) {
  if (attacker.isPlayer) {
    ctx.playerSp = Math.min(ctx.maxPlayerSp, ctx.playerSp + amount);
  } else {
    ctx.enemySp = Math.min(ctx.maxEnemySp, ctx.enemySp + amount);
  }
}

export function consumeSp(attacker, ctx, amount) {
  if (amount <= 0) return true;
  if (getSp(attacker, ctx) < amount) return false;
  if (attacker.isPlayer) ctx.playerSp -= amount;
  else ctx.enemySp -= amount;
  return true;
}
