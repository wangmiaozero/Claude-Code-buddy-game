/**
 * 弱点击破：韧性、减韧、击破效果、行动延后
 * 统一入口供标准战 / 编队战 / Boss 调用
 */

import { migrateElement } from './elementRegistry.js';
import { applyActionDelay } from './battleActionTimeline.js';
import { addBleedDot } from './battleDotSystem.js';
import { BATTLE_EVENT_TYPES } from './battleEventBus.js';
import { t } from '../i18n/index.js';
import { getElementLabel } from '../config/elements.config.js';

const SR7 = ['physical', 'fire', 'ice', 'thunder', 'wind', 'quantum', 'imaginary'];

function pickWeaknesses(excludeEl, count = 3) {
  return SR7.filter(e => e !== excludeEl).slice(0, count);
}

/**
 * 从实体生成敌方韧性字段（战斗单位用）
 */
export function buildEnemyToughnessFields(entity) {
  const el = migrateElement(entity.element || 'fire');
  const maxT = entity.maxToughness != null
    ? entity.maxToughness
    : Math.max(20, 24 + Math.floor((entity.level || 1) * 2));
  const weaknesses = Array.isArray(entity.weaknesses) && entity.weaknesses.length
    ? entity.weaknesses.map(migrateElement)
    : pickWeaknesses(el, 3);
  const initTough = entity.toughness != null ? entity.toughness : maxT;
  return {
    element: el,
    maxToughness: maxT,
    toughness: Math.min(maxT, initTough),
    weaknesses,
    isBroken: false,
    breakJustApplied: false,
  };
}

function formatWeakList(weaknesses) {
  return (weaknesses || []).map(w => getElementLabel(w) || w).join('/');
}

/**
 * 单次攻击段结算减韧 / 击破（仅敌方为目标）
 */
export function applyToughnessOnHit(attacker, defender, skill, logs, applyIncomingDamage, ctx = {}, battleCtx = null) {
  if (defender.isPlayer || (defender.maxToughness || 0) <= 0) return;

  const rawEl = skill?.element || (attacker.isPlayer ? attacker.element : null);
  if (!rawEl) return;

  const skillEl = migrateElement(rawEl);
  const weak = (defender.weaknesses || []).includes(skillEl);
  const effHit = (attacker.effectHit || 0) / 100;
  const effRes = (defender.effectRes || 0) / 100;
  const hitFactor = Math.max(0.5, Math.min(1.5, 1 + effHit - effRes));

  const base = 7 + Math.floor((attacker.atk || 0) / 85);
  const tEff = (attacker.toughnessEff || 0);
  let red = Math.floor(base * (1 + tEff) * hitFactor * (weak ? 1.55 : 1));

  const prev = defender.toughness;
  defender.toughness = Math.max(0, prev - red);
  logs.push(
    t('battle.tgh.line', {
      name: defender.name,
      b: prev,
      a: defender.toughness,
      max: defender.maxToughness,
      tag: weak ? t('battle.tgh.weakHit') : t('battle.tgh.notWeak'),
      red,
    }),
  );

  if (prev > 0 && defender.toughness <= 0 && !defender.breakJustApplied) {
    defender.breakJustApplied = true;
    defender.isBroken = true;
    const br = (attacker.breakDmg || 0);
    const breakDmg = Math.max(1, Math.floor(defender.maxHp * (0.07 + br * 0.12)));
    const r = applyIncomingDamage(defender, breakDmg);
    logs.push(t('battle.break.core', { name: defender.name, dmg: r.hpDamage }));
    if (battleCtx?.events) {
      const line = battleCtx.events.emit(BATTLE_EVENT_TYPES.WEAKNESS_BREAK, {
        attacker: attacker.name,
        defender: defender.name,
        dmg: r.hpDamage,
      });
      if (line) logs.push(line);
    }

    const delayAmt = Math.min(0.45, 0.18 + (attacker.actionDelay || 0) + (ctx.extraDelay || 0));
    applyActionDelay(defender, delayAmt, logs);
    if (battleCtx?.events) {
      const dl = battleCtx.events.emit(BATTLE_EVENT_TYPES.ACTION_DELAY, { target: defender.name, ratio: delayAmt });
      if (dl) logs.push(dl);
    }

    applyBreakEffectByElement(skillEl, attacker, defender, logs, applyIncomingDamage, battleCtx);
  }
}

function applyBreakEffectByElement(el, attacker, defender, logs, applyIncomingDamage, battleCtx = null) {
  switch (el) {
    case 'physical':
      addBleedDot(defender, attacker, 0.05, 3);
      logs.push(t('battle.break.bleed', { name: defender.name }));
      break;
    case 'fire':
      defender.isBurning = true;
      defender.burnDuration = Math.max(defender.burnDuration || 0, 3);
      defender.burnDamageRate = Math.max(defender.burnDamageRate || 0, 0.08);
      defender.burnLabel = t('battle.label.burn');
      logs.push(t('battle.break.burnSet', { name: defender.name }));
      break;
    case 'ice':
      defender.isStunned = true;
      defender.stunDuration = Math.max(defender.stunDuration || 0, 1);
      logs.push(t('battle.break.freeze', { name: defender.name }));
      if (battleCtx?.events) {
        const z = battleCtx.events.emit(BATTLE_EVENT_TYPES.FREEZE, { target: defender.name });
        if (z) logs.push(z);
      }
      break;
    case 'thunder':
      defender.elementalStatuses = defender.elementalStatuses || {};
      defender.elementalStatuses.shocked = Math.max(defender.elementalStatuses.shocked || 0, 2);
      logs.push(t('battle.break.shock', { name: defender.name }));
      break;
    case 'wind':
      defender.elementalStatuses = defender.elementalStatuses || {};
      defender.elementalStatuses.windshear = Math.max(defender.elementalStatuses.windshear || 0, 2);
      logs.push(t('battle.break.wind', { name: defender.name }));
      break;
    case 'quantum':
      defender.elementalStatuses = defender.elementalStatuses || {};
      defender.elementalStatuses.entangled = Math.max(defender.elementalStatuses.entangled || 0, 2);
      defender.debuffs.push({ stat: 'def', value: -0.12, duration: 2 });
      logs.push(t('battle.break.ent', { name: defender.name }));
      break;
    case 'imaginary':
      defender.elementalStatuses = defender.elementalStatuses || {};
      defender.elementalStatuses.imprisoned = Math.max(defender.elementalStatuses.imprisoned || 0, 1);
      applyActionDelay(defender, 0.12, logs);
      logs.push(t('battle.break.imp', { name: defender.name }));
      if (battleCtx?.events) {
        const im = battleCtx.events.emit(BATTLE_EVENT_TYPES.IMPRISON, { target: defender.name });
        if (im) logs.push(im);
        const ad = battleCtx.events.emit(BATTLE_EVENT_TYPES.ACTION_DELAY, { target: defender.name, ratio: 0.12 });
        if (ad) logs.push(ad);
      }
      break;
    default:
      break;
  }
}

/** 敌方回合开始：从击破恢复韧性 */
export function recoverEnemyToughnessAfterBreak(combatant, logs) {
  if (combatant.isPlayer || !combatant.isBroken || !combatant.maxToughness) return;
  combatant.toughness = combatant.maxToughness;
  combatant.isBroken = false;
  combatant.breakJustApplied = false;
  logs.push(t('battle.tgh.recover', { name: combatant.name }));
}

export function formatEnemyToughnessBrief(c) {
  if (c.isPlayer || !c.maxToughness) return '';
  const weaknesses = Array.isArray(c.weaknesses) && c.weaknesses.length
    ? c.weaknesses
    : pickWeaknesses(migrateElement(c.element || 'fire'), 3);
  const w = formatWeakList(weaknesses);
  const cur = c.toughness != null ? c.toughness : c.maxToughness;
  return t('battle.brief.enemyTough', {
    w,
    cur,
    max: c.maxToughness,
    brk: c.isBroken ? t('battle.env.brokenTag') : '',
  });
}

/** 图鉴：根据模板元素预览弱点与韧性（无战斗实例时） */
export function formatMonsterToughnessPreview(entry) {
  const fields = buildEnemyToughnessFields({
    element: entry.element,
    level: entry.recommendedLevel || 30,
    weaknesses: entry.weaknesses,
    maxToughness: entry.maxToughness,
  });
  return t('battle.preview.line', { w: formatWeakList(fields.weaknesses), tgh: fields.maxToughness });
}
