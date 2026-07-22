/**
 * 战斗日志构建器 - 格式化战斗状态文本
 */

import { SKILLS } from '../config/skills.config.js';
import { formatEnemyToughnessBrief } from '../core/battleToughness.js';
import { getSpCost, ensureCombatantEnergy } from '../core/battleSpEnergy.js';
import { getPathLabel } from '../config/paths.config.js';
import { getWarpSkillVoiceLines } from '../config/warp/ultimateCallouts.js';
import { t } from '../i18n/index.js';

export function buildInitiativeLine(player, enemy, playerFirst, playerSpeed, enemySpeed) {
  const first = playerFirst ? player.name : enemy.name;
  return t('battle.initiative', {
    first,
    p: player.name,
    ps: playerSpeed,
    e: enemy.name,
    es: enemySpeed,
  });
}

export function buildBattleStateLine(player, enemy, battleCtx = null) {
  const enExtra = formatEnemyToughnessBrief(enemy);
  let pEn = '';
  let eEn = '';
  if (battleCtx) {
    ensureCombatantEnergy(player);
    ensureCombatantEnergy(enemy);
    pEn = t('battle.war.energy', { cur: player.currentEnergy, max: player.maxEnergy });
    eEn = t('battle.war.energy', { cur: enemy.currentEnergy, max: enemy.maxEnergy });
  }
  const spLine = battleCtx
    ? t('battle.res.spLineWithSep', {
      pSp: battleCtx.playerSp,
      pMax: battleCtx.maxPlayerSp,
      eSp: battleCtx.enemySp,
      eMax: battleCtx.maxEnemySp,
    })
    : '';
  const pPath = player.battlePath ? t('battle.war.path', { label: getPathLabel(player.battlePath) }) : '';
  const ePath = enemy.battlePath ? t('battle.war.path', { label: getPathLabel(enemy.battlePath) }) : '';
  const pSh = player.shield ? t('battle.war.shield', { n: player.shield }) : '';
  const eSh = enemy.shield ? t('battle.war.shield', { n: enemy.shield }) : '';
  return t('battle.war.hud', {
    sp: spLine,
    ally: t('battle.side.ally'),
    foe: t('battle.side.enemy'),
    pName: player.name,
    pPath,
    pHp: player.currentHp,
    pMaxHp: player.maxHp,
    pSh,
    pMp: player.currentMp,
    pMaxMp: player.maxMp,
    pEn,
    eName: enemy.name,
    ePath,
    eHp: enemy.currentHp,
    eMaxHp: enemy.maxHp,
    eSh,
    eMp: enemy.currentMp,
    eMaxMp: enemy.maxMp,
    eEn,
    eEx: enExtra || '',
  });
}

export function buildStatusLine(player, enemy) {
  return t('battle.statusLine', { p: describeStatuses(player), e: describeStatuses(enemy) });
}

export function buildCooldownLine(player, enemy) {
  return t('battle.cooldownLine', { p: describeCooldowns(player), e: describeCooldowns(enemy) });
}

function skillTypeLabel(type) {
  const key = {
    normal: 'battle.skill.type.normal',
    active: 'battle.skill.type.active',
    ultimate: 'battle.skill.type.ultimate',
    buff: 'battle.skill.type.buff',
    debuff: 'battle.skill.type.debuff',
    heal: 'battle.skill.type.heal',
  }[type];
  return key ? t(key) : t('battle.skill.type.fallback');
}

export function buildSkillDeclaration(actor, target, skillId, battleCtx = null) {
  const skill = SKILLS[skillId];
  if (!skill) return [t('battle.declare.fallback', { name: actor.name })];
  const skillLevel = actor.skillLevels?.[skillId] || 0;
  const skillName = skillLevel > 0 ? `${skill.name} Lv.${skillLevel}` : skill.name;

  const typeLabel = skillTypeLabel(skill.type);

  let costText = t('battle.skill.cost.mp', { n: skill.mpCost || 0 });
  if (battleCtx) {
    ensureCombatantEnergy(actor);
    if (skill.type === 'ultimate') {
      costText = t('battle.skill.cost.energy', { cur: actor.currentEnergy, max: actor.maxEnergy });
    } else if (getSpCost(skill) > 0) {
      costText = t('battle.skill.cost.sp', { n: getSpCost(skill) });
    } else {
      costText = t('battle.skill.cost.spFree');
    }
  }

  const cdText = skill.cooldown > 0
    ? t('battle.skill.cd', { n: skill.cooldown })
    : t('battle.skill.cd.none');
  const lines = getWarpSkillVoiceLines(actor, skillId, skill);

  if (skill.type === 'ultimate') {
    lines.push(t('battle.surge', { name: actor.name, skill: skillName }));
  } else if (skill.type === 'active' && ((skill.damageMult || 0) >= 1.8 || (skill.effect?.hits || 1) >= 3)) {
    lines.push(t('battle.gather', { name: actor.name, skill: skillName }));
  } else if (skill.type === 'buff' || skill.type === 'debuff' || skill.type === 'heal') {
    lines.push(t('battle.prep', { name: actor.name, skill: skillName }));
  }

  lines.push(t('battle.declare', {
    att: actor.name,
    def: target.name,
    skill: skillName,
    type: typeLabel,
    cost: costText,
    cd: cdText,
  }));
  return lines;
}

export function formatWinner(winner, playerName, enemyName) {
  if (winner === 'player') return t('battle.winner.playerWins', { name: playerName });
  if (winner === 'enemy') return t('battle.winner.enemyWins', { name: enemyName });
  return t('battle.winner.draw', { p: playerName, e: enemyName });
}

function describeStatuses(combatant) {
  const sep = t('battle.list.sep');
  const entries = [];

  for (const buff of combatant.buffs) {
    if (buff.duration > 0) entries.push(formatModifier(buff, true));
  }

  for (const debuff of combatant.debuffs) {
    if (debuff.duration > 0) entries.push(formatModifier(debuff, false));
  }

  if (combatant.isStunned && combatant.stunDuration > 0) {
    entries.push(t('battle.status.stun', { n: combatant.stunDuration }));
  }

  if (combatant.isBurning && combatant.burnDuration > 0) {
    entries.push(`${combatant.burnLabel}(${combatant.burnDuration})`);
  }

  if (combatant.shield > 0) {
    entries.push(t('battle.status.shield', { n: combatant.shield }));
  }

  const elemental = combatant.elementalStatuses || {};
  if (elemental.soaked > 0) entries.push(t('battle.e.soaked', { n: elemental.soaked }));
  if (elemental.windshear > 0) entries.push(t('battle.e.windshear', { n: elemental.windshear }));
  if (elemental.shocked > 0) entries.push(t('battle.e.shocked', { n: elemental.shocked }));
  if (elemental.radiance > 0) entries.push(t('battle.e.radiance', { n: elemental.radiance }));
  if (elemental.shadowblight > 0) entries.push(t('battle.e.shadowblight', { n: elemental.shadowblight }));
  if (elemental.entangled > 0) entries.push(t('battle.e.entangled', { n: elemental.entangled }));
  if (elemental.imprisoned > 0) entries.push(t('battle.e.imprisoned', { n: elemental.imprisoned }));

  if (!combatant.isPlayer && combatant.isBroken) entries.push(t('battle.broken'));

  return entries.length > 0 ? entries.join(sep) : t('battle.state.none');
}

function describeCooldowns(combatant) {
  const sep = t('battle.list.sep');
  const entries = Object.entries(combatant.skillCooldowns)
    .filter(([, remaining]) => remaining > 0)
    .map(([skillId, remaining]) => `${SKILLS[skillId]?.name || skillId}(${remaining})`);

  return entries.length > 0 ? entries.join(sep) : t('battle.state.none');
}

function formatModifier(modifier, positive) {
  const label = t(`battle.mod.${modifier.stat}`) || modifier.stat;
  const amount = modifier.mode === 'flat'
    ? `${Math.abs(modifier.value)}%`
    : `${Math.floor(Math.abs(modifier.value) * 100)}%`;
  return `${label}${positive ? '+' : '-'}${amount}(${modifier.duration})`;
}
