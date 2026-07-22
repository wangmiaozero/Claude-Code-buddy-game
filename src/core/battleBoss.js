/**
 * Boss 阶段机制：构建阶段 / 阶段切换 / 技能轮转 / 最后防线
 */

import { SKILLS } from '../config/skills.config.js';
import { t } from '../i18n/index.js';

const PHASE_NAME_KEY = new Map([
  ['试探阶段', 'boss.phase.trial'],
  ['压制阶段', 'boss.phase.serious'],
  ['狂怒阶段', 'boss.phase.fury'],
  ['绝境阶段', 'boss.phase.desperate'],
]);

const PHASE_TEXT_KEY = new Map([
  ['先用试探技能摸清你的节奏。', 'boss.phaseText.trial'],
  ['轮转提速，开始连续施压。', 'boss.phaseText.serious'],
  ['高倍率技能与控制开始交替压上。', 'boss.phaseText.fury'],
]);

function localizeBossPhaseName(name) {
  const key = PHASE_NAME_KEY.get(name);
  return key ? t(key) : name;
}

function localizeBossPhaseText(text) {
  const key = PHASE_TEXT_KEY.get(text);
  return key ? t(key) : text;
}

export function buildBossPhases(entity) {
  const skillPool = [...new Set((entity.skills || []).filter(id => id !== 'basic_attack'))];
  const ultimate = skillPool.find(id => (SKILLS[id]?.type || '') === 'ultimate') || skillPool.at(-1) || 'basic_attack';
  const buff = skillPool.find(id => ['buff', 'debuff'].includes(SKILLS[id]?.type)) || skillPool[0] || 'basic_attack';
  const pressure = skillPool.find(id => (SKILLS[id]?.damageMult || 0) >= 2) || ultimate;
  const opener = skillPool.slice(0, 2);

  return [
    {
      threshold: 1,
      name: '试探阶段',
      announcement: '先用试探技能摸清你的节奏。',
      rotation: [...new Set([buff, ...opener])].filter(Boolean),
    },
    {
      threshold: 0.7,
      name: '压制阶段',
      announcement: '轮转提速，开始连续施压。',
      rotation: [...new Set([pressure, buff, opener[0], ultimate])].filter(Boolean),
      onEnter: { atkBuff: 0.15, spdBuff: 0.1 },
    },
    {
      threshold: 0.35,
      name: '狂怒阶段',
      announcement: '高倍率技能与控制开始交替压上。',
      rotation: [...new Set([ultimate, pressure, buff, skillPool.at(-1), opener[0]])].filter(Boolean),
      onEnter: { atkBuff: 0.25, critBuff: 8, shieldPct: 0.12 },
    },
  ];
}

export function getBossOpeningLogs(combatant) {
  if (!combatant?.isBoss || !combatant.bossPhases?.length) return [];
  const phase = combatant.bossPhases[0];
  return [t('battle.boss.open', { name: combatant.name, phase: localizeBossPhaseName(phase.name) })];
}

export function checkBossPhaseTransition(combatant) {
  if (!combatant?.isBoss || !combatant.bossPhases?.length || combatant.currentHp <= 0) return [];
  const ratio = combatant.currentHp / combatant.maxHp;
  let nextIndex = 0;
  for (let i = combatant.bossPhases.length - 1; i >= 0; i--) {
    if (ratio <= combatant.bossPhases[i].threshold) { nextIndex = i; break; }
  }
  if (nextIndex <= combatant.bossPhaseIndex) return [];

  const phase = combatant.bossPhases[nextIndex];
  combatant.bossPhaseIndex = nextIndex;
  combatant.bossPhaseRotationIndex = 0;
  const logs = [t('battle.boss.phaseShift', {
    name: combatant.name,
    phase: localizeBossPhaseName(phase.name),
    text: localizeBossPhaseText(phase.announcement),
  })];

  if (phase.onEnter?.atkBuff) {
    combatant.buffs.push({ stat: 'atk', value: phase.onEnter.atkBuff, duration: 99 });
    logs.push(t('battle.boss.buff.atk', {
      name: combatant.name,
      n: Math.round(phase.onEnter.atkBuff * 100),
    }));
  }
  if (phase.onEnter?.spdBuff) {
    combatant.buffs.push({ stat: 'spd', value: phase.onEnter.spdBuff, duration: 99 });
    logs.push(t('battle.boss.buff.spd', {
      name: combatant.name,
      n: Math.round(phase.onEnter.spdBuff * 100),
    }));
  }
  if (phase.onEnter?.critBuff) {
    combatant.buffs.push({ stat: 'crit', value: phase.onEnter.critBuff, duration: 99, mode: 'flat' });
    logs.push(t('battle.boss.buff.crit', {
      name: combatant.name,
      n: phase.onEnter.critBuff,
    }));
  }
  if (phase.onEnter?.shieldPct) {
    const shield = Math.max(1, Math.floor(combatant.maxHp * phase.onEnter.shieldPct * (1 + (combatant.specializationBonuses?.shieldPower || 0))));
    combatant.shield += shield;
    logs.push(t('battle.boss.phaseShield', { name: combatant.name, n: shield }));
  }
  return logs;
}

export function pickBossRotationSkill(enemy, available) {
  if (!enemy?.isBoss || !enemy.bossPhases?.length) return null;
  const phase = enemy.bossPhases[enemy.bossPhaseIndex] || enemy.bossPhases[0];
  const availableIds = new Set(available.map(skill => skill.id));
  const rotation = phase.rotation || [];
  if (!rotation.length) return null;
  for (let offset = 0; offset < rotation.length; offset++) {
    const idx = (enemy.bossPhaseRotationIndex + offset) % rotation.length;
    const skillId = rotation[idx];
    if (availableIds.has(skillId)) {
      enemy.bossPhaseRotationIndex = (idx + 1) % rotation.length;
      return skillId;
    }
  }
  return null;
}

export function triggerLastStand(combatant, logs) {
  if (
    combatant.currentHp <= 0 ||
    combatant.lastStandUsed ||
    !combatant.lastStandRate ||
    combatant.currentHp / combatant.maxHp > 0.2
  ) return;

  const shieldAmount = Math.max(1, Math.floor(combatant.maxHp * combatant.lastStandRate));
  combatant.lastStandUsed = true;
  combatant.shield += shieldAmount;
  logs.push(t('battle.lc.lastStand', { name: combatant.name, n: shieldAmount }));
}
