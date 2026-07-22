/**
 * 技能执行与 AI 选招（SP/能量模式与纯 MP 兼容）
 */

import { t } from '../i18n/index.js';
import { calcDamage } from './stats.js';
import { getElementMultiplier } from '../config/elements.config.js';
import { SKILLS } from '../config/skills.config.js';
import {
  getCombatStats,
  applyPrimaryModifier,
  applySecondaryModifiers,
  applyStun,
  applyDamageOverTime,
  resolveStatusChance,
} from './battleModifiers.js';
import { detonateDotsOnTarget, addBleedDot } from './battleDotSystem.js';
import { getEffectiveSkill } from '../services/SkillGrowthService.js';
import { triggerLastStand } from './battleBoss.js';
import { applyElementalAnomaly, processElementalStatuses } from './battleElemental.js';
import { applyToughnessOnHit, recoverEnemyToughnessAfterBreak } from './battleToughness.js';
import { applyIncomingDamage } from './battleIncoming.js';
import {
  canAffordSkill,
  commitSkillCost,
  grantSpOnNormal,
  grantEnergyFromAction,
  grantEnergyOnKill,
  ensureCombatantEnergy,
} from './battleSpEnergy.js';
import { getSp, getMaxSp } from './battleResourceContext.js';
import { PATH_IDS } from '../config/paths.config.js';
import { BATTLE_EVENT_TYPES } from './battleEventBus.js';
import {
  SUPER_BREAK_BREAK_DMG_COEFF,
  SUPER_BREAK_TOUGH_EFF_COEFF,
  SUMMON_SYNERGY_RATIO,
  COUNTER_CHANCE_PRESERVATION,
  COUNTER_CHANCE_DESTRUCTION,
} from './battleSkillArchetypeCoeffs.js';
import { runSkillScriptBefore, runSkillScriptAfter } from './skillScriptRuntime.js';
import { applyEnvOutgoingDamage } from './battleEnvironment.js';
import { computeWarpCrit, computeWarpHitCount } from './battleSkillWarp.js';

function applySkillMpRegen(attacker, skill, logs) {
  if (skill.type === 'normal' || !attacker.skillMpRegen) return;
  const prevMp = attacker.currentMp;
  attacker.currentMp = Math.min(attacker.maxMp, attacker.currentMp + attacker.skillMpRegen);
  if (attacker.currentMp > prevMp) {
    logs.push(t('battle.lc.mpRegen', { name: attacker.name, n: attacker.currentMp - prevMp }));
  }
}

export function getAvailableSkills(combatant, battleCtx = null) {
  const available = [];
  const uniqueSkillIds = [...new Set([
    ...combatant.skills,
    ...(combatant.ultimateSkill ? [combatant.ultimateSkill] : []),
  ])];
  for (const skillId of uniqueSkillIds) {
    const skill = getEffectiveSkill(skillId, combatant) || SKILLS[skillId];
    if (!skill || skill.type === 'passive') continue;
    const cd = combatant.skillCooldowns[skillId] || 0;
    if (cd > 0) continue;
    if (battleCtx) {
      ensureCombatantEnergy(combatant);
      if (!canAffordSkill(combatant, skill, battleCtx)) continue;
    } else if (combatant.currentMp < skill.mpCost) {
      continue;
    }
    available.push({ ...skill, currentCooldown: 0 });
  }
  return available;
}

/**
 * @param {{ skipEnergyGain?: boolean }} [execOpts] — 插队终结技等为 true 时不触发本段技能的回能/击杀回能/普攻回点
 */
export function executeSkill(attacker, defender, skillId, battleCtx = null, execOpts = null) {
  const skill = getEffectiveSkill(skillId, attacker) || SKILLS[skillId];
  if (!skill) return { logs: [t('battle.skill.unknown')], damage: 0, hadCrit: false };

  const skipEnergyGain = Boolean(execOpts?.skipEnergyGain);
  const logs = [];
  let totalDamage = 0;
  let hadCrit = false;

  if (defender && !defender.isPlayer) defender.breakJustApplied = false;

  if (battleCtx) {
    ensureCombatantEnergy(attacker);
    if (!canAffordSkill(attacker, skill, battleCtx)) {
      const side = attacker.isPlayer ? t('battle.side.ally') : t('battle.side.enemy');
      if (skill.type === 'ultimate') {
        return {
          logs: [t('battle.skill.ultLowEnergy', {
            name: attacker.name,
            cur: attacker.currentEnergy,
            max: attacker.maxEnergy,
          })],
          damage: 0,
          hadCrit: false,
        };
      }
      return {
        logs: [t('battle.skill.spLow', {
          name: attacker.name,
          skill: skill.name,
          side,
          cur: getSp(attacker, battleCtx),
          max: getMaxSp(attacker, battleCtx),
        })],
        damage: 0,
        hadCrit: false,
      };
    }
    if (!commitSkillCost(attacker, skill, battleCtx)) {
      return { logs: [t('battle.skill.commitFail', { name: attacker.name })], damage: 0, hadCrit: false };
    }
  } else {
    if (attacker.currentMp < skill.mpCost) {
      return { logs: [t('battle.skill.mpLow', { name: attacker.name, skill: skill.name })], damage: 0, hadCrit: false };
    }
    attacker.currentMp = Math.max(0, attacker.currentMp - skill.mpCost);
  }

  if (skill.cooldown > 0) attacker.skillCooldowns[skillId] = skill.cooldown;

  const scriptPre = runSkillScriptBefore(skill, {
    attacker, defender, skill, skillId, battleCtx, execOpts,
  });
  if (scriptPre.length) logs.push(...scriptPre);

  const attackerStats = getCombatStats(attacker);
  const defenderStats = getCombatStats(defender);
  const elementMult = skill.element ? getElementMultiplier(skill.element, defender.element) : 1.0;
  const defPenetration = skill.effect?.defPenetration || 0;
  const hits = computeWarpHitCount(skill, battleCtx);
  const normalDamageBonus = skill.type === 'normal' ? (attacker.passiveEffects?.normalDmgBonus || 0) : 0;
  const damageReduction = defender.passiveEffects?.damageReduction || 0;
  const { critDmgUse, critRateUse } = computeWarpCrit(attacker, attackerStats, battleCtx);
  const aoeFromLord = !!skill.effect?.aoeFromLord;
  const enemyPoolForAoe = aoeFromLord
    ? [
      ...((battleCtx?._enemyFrontline || []).filter(u => u?.currentHp > 0 && !u.untargetable)),
      ...((battleCtx?._enemySummons || []).filter(u => u?.currentHp > 0 && !u.untargetable)),
    ]
    : null;

  switch (skill.type) {
    case 'normal':
    case 'active':
    case 'ultimate': {
      let energyHits = 0;
      for (let i = 0; i < hits; i++) {
        if (aoeFromLord && enemyPoolForAoe && enemyPoolForAoe.length) {
          const alive = enemyPoolForAoe.filter(u => u.currentHp > 0);
          if (alive.length) {
            defender = i === 0 ? (alive.includes(defender) ? defender : alive[0]) : alive[Math.floor(Math.random() * alive.length)];
          }
        }
        const toughBeforeHit = defender.toughness;
        const curDefenderStats = aoeFromLord ? getCombatStats(defender) : defenderStats;
        const curElementMult = aoeFromLord && skill.element
          ? getElementMultiplier(skill.element, defender.element)
          : elementMult;
        const damageBoost = 1
          + (skill.element ? attacker.elementDamageBonus || 0 : 0)
          + (defender.isBoss ? attacker.bossDamageBonus || 0 : 0);
        let dmgMult = skill.damageMult * (1 + normalDamageBonus);
        if ((skill.type === 'active' || skill.type === 'ultimate') && attacker.warpSkillUltMult) {
          dmgMult *= attacker.warpSkillUltMult;
        }
        if (attacker.summonTemplateId === 'lightning_lord' && battleCtx?.jingLord?.ownerCombatant) {
          dmgMult *= battleCtx.jingLord.ownerCombatant.warpLordFollowMult || 1;
        }
        const { damage, isCrit } = calcDamage(
          attackerStats.atk, curDefenderStats.def,
          dmgMult,
          critRateUse, critDmgUse,
          curElementMult * damageBoost, defPenetration
        );
        if (isCrit) hadCrit = true;
        let finalDamage = Math.max(1, Math.floor(damage * (1 - damageReduction)));
        finalDamage = applyEnvOutgoingDamage(attacker, defender, finalDamage, battleCtx);
        const result = applyIncomingDamage(defender, finalDamage);
        totalDamage += result.hpDamage;
        if (result.hpDamage > 0) energyHits++;
        const critText = isCrit ? t('battle.tag.crit') : '';
        const elemText = curElementMult > 1 ? t('battle.tag.advantage') : curElementMult < 1 ? t('battle.tag.disadvantage') : '';
        const shieldText = result.absorbed > 0 ? t('battle.shieldAbsorb', { n: result.absorbed }) : '';
        const lordTag = skill.id === 'warp_lord_strike' ? t('battle.lord.follow') : '';
        const tgtTag = aoeFromLord ? `→${defender.name}` : '';
        const seg = hits > 1
          ? t('battle.hit.seg', { i: i + 1, tag: tgtTag })
          : '';
        logs.push(t('battle.hit.line', {
          lord: lordTag,
          att: attacker.name,
          skill: skill.name,
          seg,
          crit: critText,
          elem: elemText,
          dmg: result.hpDamage,
          shield: shieldText,
        }));
        if (result.shieldBroken) logs.push(t('battle.shield.broken', { name: defender.name }));
        if (isCrit && attacker.awakeningPassive === 'crit_lifesteal' && result.hpDamage > 0) {
          const lifeSteal = Math.max(1, Math.floor(result.hpDamage * 0.08));
          attacker.currentHp = Math.min(attacker.maxHp, attacker.currentHp + lifeSteal);
          logs.push(t('battle.awaken.critLifesteal', { name: attacker.name, n: lifeSteal }));
        }
        triggerLastStand(defender, logs);
        applyToughnessOnHit(attacker, defender, skill, logs, applyIncomingDamage, {}, battleCtx);
        const brokeNow = !defender.isPlayer && (defender.maxToughness || 0) > 0
          && toughBeforeHit > 0 && defender.toughness === 0;
        if (!defender.isPlayer && defender.isBroken && (defender.maxToughness || 0) > 0
          && defender.toughness === 0 && !brokeNow) {
          const sbMult = Math.max(0, (attacker.breakDmg || 0) * SUPER_BREAK_BREAK_DMG_COEFF
            + (attacker.toughnessEff || 0) * SUPER_BREAK_TOUGH_EFF_COEFF);
          if (sbMult > 0) {
            const ex = Math.max(1, Math.floor(finalDamage * sbMult));
            const r2 = applyIncomingDamage(defender, ex);
            totalDamage += r2.hpDamage;
            if (battleCtx?.events) {
              const line = battleCtx.events.emit(BATTLE_EVENT_TYPES.SUPER_BREAK, { attacker: attacker.name, extra: r2.hpDamage });
              if (line) logs.push(line);
            }
          }
        }
        if (battleCtx?.events && attacker.battlePath === PATH_IDS.remembrance && skill.type === 'active'
          && !defender.isPlayer && i === 0 && finalDamage > 0) {
          const syn = Math.max(1, Math.floor(finalDamage * SUMMON_SYNERGY_RATIO));
          const r3 = applyIncomingDamage(defender, syn);
          totalDamage += r3.hpDamage;
          const ev = battleCtx.events.emit(BATTLE_EVENT_TYPES.SUMMON_SYNERGY, { name: attacker.name, bonus: r3.hpDamage });
          if (ev) logs.push(ev);
        }
      }
      if (battleCtx?.events && defender.isPlayer && !attacker.isPlayer && defender.currentHp > 0) {
        const path = defender.battlePath;
        const chance = path === PATH_IDS.preservation
          ? COUNTER_CHANCE_PRESERVATION
          : path === PATH_IDS.destruction ? COUNTER_CHANCE_DESTRUCTION : 0;
        if (chance > 0 && Math.random() < chance) {
          const ev = battleCtx.events.emit(BATTLE_EVENT_TYPES.COUNTER, { defender: defender.name, attacker: attacker.name });
          if (ev) logs.push(ev);
          defender._skipFollowUpChain = true;
          const sub = executeSkill(defender, attacker, 'basic_attack', battleCtx, { skipEnergyGain: true });
          defender._skipFollowUpChain = false;
          logs.push(...sub.logs);
          totalDamage += sub.damage || 0;
        }
      }
      if (battleCtx && !skipEnergyGain) {
        grantEnergyFromAction(attacker, defender, battleCtx, skill.type, totalDamage, logs);
      }
      if (skill.effect?.healPercent) {
        const healAmt = Math.floor(attacker.maxHp * skill.effect.healPercent);
        attacker.currentHp = Math.min(attacker.maxHp, attacker.currentHp + healAmt);
        logs.push(t('battle.heal.generic', { name: attacker.name, n: healAmt }));
      }
      applyDamageOverTime(attacker, defender, skill, logs);
      applyStun(attacker, defender, skill, logs);
      applyPrimaryModifier(attacker, defender, skill.effect, logs);
      applySecondaryModifiers(attacker, defender, skill.effect, logs);
      applyElementalAnomaly(attacker, defender, skill, logs, applyIncomingDamage);
      applySkillMpRegen(attacker, skill, logs);
      if (skill.effect?.bleedChance && Math.random() < resolveStatusChance(skill.effect.bleedChance, attacker, defender)) {
        addBleedDot(defender, attacker, skill.effect.bleedRatio || 0.04, skill.effect.bleedDuration || 3);
        logs.push(t('battle.tag.dotBleed', { name: defender.name }));
      }
      if (skill.effect?.detonateDots) {
        detonateDotsOnTarget(defender, attacker, skill.effect.detonateMult ?? 0.45, applyIncomingDamage, logs, battleCtx);
      }
      if (battleCtx && skill.type === 'normal' && !skipEnergyGain) {
        grantSpOnNormal(attacker, battleCtx, logs);
      }
      if (battleCtx && defender.currentHp <= 0 && totalDamage > 0 && !skipEnergyGain && skill.type === 'ultimate') {
        grantEnergyOnKill(attacker, battleCtx, logs);
      }
      if (skipEnergyGain && skill.type === 'ultimate') {
        logs.push(t('battle.ult.noEnergyGain'));
      }
      break;
    }
    case 'buff': {
      logs.push(t('battle.useSkill', { name: attacker.name, skill: skill.name }));
      applyPrimaryModifier(attacker, defender, skill.effect, logs);
      applySecondaryModifiers(attacker, defender, skill.effect, logs);
      applyElementalAnomaly(attacker, defender, skill, logs, applyIncomingDamage);
      if (skill.effect.healPercent) {
        const healAmt = Math.floor(attacker.maxHp * skill.effect.healPercent);
        attacker.currentHp = Math.min(attacker.maxHp, attacker.currentHp + healAmt);
        logs.push(t('battle.heal.generic', { name: attacker.name, n: healAmt }));
      }
      applySkillMpRegen(attacker, skill, logs);
      break;
    }
    case 'debuff': {
      logs.push(t('battle.useSkill', { name: attacker.name, skill: skill.name }));
      applyPrimaryModifier(attacker, defender, skill.effect, logs);
      applySecondaryModifiers(attacker, defender, skill.effect, logs);
      applyStun(attacker, defender, skill, logs);
      applySkillMpRegen(attacker, skill, logs);
      break;
    }
    case 'heal': {
      const healAmt = Math.floor(attacker.maxHp * (skill.effect?.healPercent || 0.2));
      attacker.currentHp = Math.min(attacker.maxHp, attacker.currentHp + healAmt);
      logs.push(t('battle.useSkillHeal', { name: attacker.name, skill: skill.name, n: healAmt }));
      applyPrimaryModifier(attacker, defender, skill.effect, logs);
      applySecondaryModifiers(attacker, defender, skill.effect, logs);
      applyElementalAnomaly(attacker, defender, skill, logs, applyIncomingDamage);
      applySkillMpRegen(attacker, skill, logs);
      break;
    }
    default:
      logs.push(t('battle.noEffect', { name: attacker.name, skill: skill.name }));
      break;
  }

  const scriptExtra = runSkillScriptAfter(skill, {
    attacker,
    defender,
    skill,
    battleCtx,
    totalDamage,
    hadCrit,
    logs,
    playerCombatants: battleCtx?._playerCombatants,
    playerSummons: battleCtx?._playerSummons,
  });
  if (scriptExtra.length) logs.push(...scriptExtra);

  if (battleCtx?.trackFictionDamage) {
    battleCtx.fictionDamageTotal = (battleCtx.fictionDamageTotal || 0) + totalDamage;
  }

  return { logs, damage: totalDamage, hadCrit };
}
