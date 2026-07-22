/**
 * 统一 DoT 语义：灼烧 / 中毒 / 感电 / 裂伤（风化）
 */

import { t } from '../i18n/index.js';
import { triggerLastStand } from './battleBoss.js';
import { BATTLE_EVENT_TYPES } from './battleEventBus.js';

function dotKey(type, sourceId) {
  return `${type}::${sourceId || 'env'}`;
}

export function ensureDotStacks(combatant) {
  if (!combatant.dotStacks) combatant.dotStacks = [];
  return combatant.dotStacks;
}

/** 从 legacy 灼烧/中毒 同步到栈（applyDamageOverTime 后调用） */
export function registerBurnLikeDot(defender, attacker) {
  if (!defender.isBurning || (defender.burnDuration || 0) <= 0) return;
  const type = (defender.burnLabel || '').includes('毒') ? 'poison' : 'burn';
  const stacks = ensureDotStacks(defender);
  const k = dotKey(type, attacker?.entityId);
  let row = stacks.find(s => s.key === k && s.type === type);
  if (!row) {
    row = { key: k, type, sourceId: attacker?.entityId, sourceName: attacker?.name, maxHpRatio: defender.burnDamageRate || 0.05, duration: defender.burnDuration || 1, stacks: 1 };
    stacks.push(row);
  } else {
    row.maxHpRatio = Math.max(row.maxHpRatio, defender.burnDamageRate || 0.05);
    row.duration = Math.max(row.duration, defender.burnDuration || 1);
    row.stacks = Math.min(5, (row.stacks || 1) + 1);
  }
}

export function addShockDot(defender, attacker, duration = 2) {
  const stacks = ensureDotStacks(defender);
  const k = dotKey('shock', attacker?.entityId);
  let row = stacks.find(s => s.key === k && s.type === 'shock');
  if (!row) {
    row = { key: k, type: 'shock', sourceId: attacker?.entityId, sourceName: attacker?.name, maxHpRatio: 0.03, duration, stacks: 1 };
    stacks.push(row);
  } else {
    row.duration = Math.max(row.duration, duration);
    row.stacks = Math.min(4, (row.stacks || 1) + 1);
  }
}

export function addBleedDot(defender, attacker, ratio = 0.04, duration = 3) {
  const stacks = ensureDotStacks(defender);
  const k = dotKey('bleed', attacker?.entityId);
  stacks.push({ key: k, type: 'bleed', sourceId: attacker?.entityId, sourceName: attacker?.name, maxHpRatio: ratio, duration, stacks: 1 });
}

export function tickDotsAtTurnStart(combatant, applyIncomingDamage, logs) {
  const bonus = combatant.debuffs?.some(d => d.stat === 'def' && d.value < 0) ? 1.08 : 1;

  if (combatant.isBurning && (!combatant.dotStacks || combatant.dotStacks.length === 0)) {
    ensureDotStacks(combatant).push({
      key: dotKey('burn', 'legacy'),
      type: 'burn',
      sourceName: t('battle.dot.legacy'),
      maxHpRatio: combatant.burnDamageRate || 0.05,
      duration: combatant.burnDuration || 1,
      stacks: 1,
    });
  }

  const next = [];
  for (const row of ensureDotStacks(combatant)) {
    if (row.duration <= 0) continue;
    const windshearBonus = combatant.elementalStatuses?.windshear > 0 ? 1.25 : 1;
    const mult = row.maxHpRatio * (row.stacks || 1) * bonus * windshearBonus;
    const raw = Math.max(1, Math.floor(combatant.maxHp * mult));
    const result = applyIncomingDamage(combatant, raw);
    logs.push(t('battle.dot.line', {
      label: labelDot(row.type),
      name: combatant.name,
      src: row.sourceName || '?',
      dmg: result.hpDamage,
      abs: result.absorbed ? t('battle.shieldAbsorb', { n: result.absorbed }) : '',
    }));
    triggerLastStand(combatant, logs);
    row.duration -= 1;
    if (row.duration > 0) next.push(row);
  }
  combatant.dotStacks = next;

  if (!combatant.dotStacks?.some(s => s.type === 'burn' || s.type === 'poison')) {
    if (combatant.isBurning) {
      combatant.isBurning = false;
      combatant.burnDamageRate = 0.05;
      combatant.burnLabel = t('battle.label.burn');
      logs.push(t('battle.dot.cleared', { name: combatant.name }));
    }
  }
}

function labelDot(type) {
  const key = { burn: 'battle.dot.label.burn', poison: 'battle.dot.label.poison', shock: 'battle.dot.label.shock', bleed: 'battle.dot.label.bleed' }[type];
  return key ? t(key) : type;
}

export function detonateDotsOnTarget(defender, attacker, mult, applyIncomingDamage, logs, battleCtx = null) {
  const stacks = ensureDotStacks(defender);
  let sum = 0;
  for (const row of stacks) {
    sum += defender.maxHp * (row.maxHpRatio || 0.05) * (row.stacks || 1);
  }
  if (sum <= 0) {
    logs.push(t('battle.detonate.empty'));
    return 0;
  }
  const dmg = Math.max(1, Math.floor(sum * mult));
  const result = applyIncomingDamage(defender, dmg);
  logs.push(t('battle.detonate.dmg', { att: attacker.name, def: defender.name, dmg: result.hpDamage }));
  if (battleCtx?.events) {
    const ev = battleCtx.events.emit(BATTLE_EVENT_TYPES.DOT_DETONATE, { dmg: result.hpDamage });
    if (ev) logs.push(ev);
  }
  defender.dotStacks = [];
  defender.isBurning = false;
  defender.burnDuration = 0;
  return result.hpDamage;
}
