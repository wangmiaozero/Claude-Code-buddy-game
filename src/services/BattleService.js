/**
 * 战斗服务：启动战斗 / 结算 / 连战调度
 * 子模块：battleRunner（主回合循环）
 */

import { createCombatant, getAvailableSkills, getBossOpeningLogs } from '../core/battle.js';
import { createBattleResourceContext } from '../core/battleResourceContext.js';
import { applyBattleTechnique } from '../core/battleTechnique.js';
import { BATTLE_STAMINA_COST, ELITE_STAMINA_COST, BOSS_STAMINA_COST } from '../config/game.config.js';
import { ResourceService } from './ResourceService.js';
import { calcLevelFromExpForPet } from '../core/experience.js';
import { pickRandom, chance, randInt } from '../utils/random.js';
import { getEnemiesForLevel, getEliteEnemiesForLevel, getRareEncounterForLevel } from '../config/enemies.config.js';
import { PET_TEMPLATES } from '../config/pets.config.js';
import { settleBattle, settleBossBattle, rollDropTable } from './BattleSettlement.js';
import { runChainBattle as _runChainBattle } from './ChainBattleService.js';
import { runBattle as _runBattle } from './battleRunner.js';
import { t } from '../i18n/index.js';

const RARE_ENCOUNTER_CHANCE = 0.05;

export class BattleService {
  static startBattle(pet, resources, battleType = 'wild', options = {}) {
    const { inventory = null, carryState = null, chainRound = 1, allPets = null, teamBondPets = null } = options;
    const staminaCost = battleType === 'elite' ? ELITE_STAMINA_COST : BATTLE_STAMINA_COST;
    if (!ResourceService.hasEnough(resources, { stamina: staminaCost })) {
      return { success: false, message: t('battle.svc.stamina', { n: staminaCost }) };
    }

    const { level } = calcLevelFromExpForPet(pet);
    const isTraining = battleType === 'training';
    const isElite = battleType === 'elite';
    let candidates, isRareEncounter = false;

    if (isTraining) {
      candidates = getEnemiesForLevel(level, true);
    } else if (isElite) {
      candidates = getEliteEnemiesForLevel(level);
    } else {
      if (chance(RARE_ENCOUNTER_CHANCE)) {
        const rareCandidates = getRareEncounterForLevel(level);
        if (rareCandidates?.length > 0) { candidates = rareCandidates; isRareEncounter = true; }
      }
      if (!candidates) candidates = getEnemiesForLevel(level, false);
    }

    if (!candidates?.length) return { success: false, message: t('battle.svc.noOpponent') };

    const enemyTemplate = pickRandom(candidates);
    const [minLv, maxLv] = enemyTemplate.levelRange;
    const enemyLevel = isTraining
      ? Math.max(1, level - 5)
      : isElite ? Math.min(maxLv, Math.max(minLv, level + randInt(0, 8)))
               : Math.min(maxLv, Math.max(minLv, level + randInt(-3, 5)));

    const enemy = { ...enemyTemplate, level: enemyLevel, rarity: 'common' };
    const template = PET_TEMPLATES[pet.speciesId];
    const playerCombatant = createCombatant({ ...pet, template, inventory }, true, {
      allPets, teamBondPets: teamBondPets || undefined, chainRound,
    });
    const enemyCombatant = createCombatant(enemy, false);
    const startLogs = [];

    if (carryState) {
      playerCombatant.currentHp = Math.max(1, Math.min(playerCombatant.maxHp, carryState.currentHp ?? playerCombatant.maxHp));
      playerCombatant.currentMp = Math.max(0, Math.min(playerCombatant.maxMp, carryState.currentMp ?? playerCombatant.currentMp));
      if (chainRound > 1 && playerCombatant.chainHealRate > 0) {
        const healAmount = Math.max(1, Math.floor(playerCombatant.maxHp * playerCombatant.chainHealRate));
        const prevHp = playerCombatant.currentHp;
        playerCombatant.currentHp = Math.min(playerCombatant.maxHp, playerCombatant.currentHp + healAmount);
        if (playerCombatant.currentHp > prevHp) {
          startLogs.push(t('battle.svc.lcCarryHeal', { name: playerCombatant.name, n: playerCombatant.currentHp - prevHp }));
        }
      }
    }

    if (playerCombatant.awakeningPassive === 'battle_shield') {
      const shieldAmt = Math.max(1, Math.floor(playerCombatant.maxHp * 0.15));
      playerCombatant.shield = (playerCombatant.shield || 0) + shieldAmt;
      startLogs.push(t('battle.svc.awakeShield', { name: playerCombatant.name, n: shieldAmt }));
    }
    if (playerCombatant.specializationBonuses?.startingMp) {
      startLogs.push(t('battle.svc.specMp', { name: playerCombatant.name, n: playerCombatant.specializationBonuses.startingMp }));
    }
    if (playerCombatant.awakeningPassive === 'chain_momentum' && chainRound > 1 && playerCombatant.chainMomentumBonus > 0) {
      startLogs.push(t('battle.svc.chainMom', {
        name: playerCombatant.name,
        p: (playerCombatant.chainMomentumBonus * 100).toFixed(0),
      }));
    }
    startLogs.push(...getBossOpeningLogs(enemyCombatant));

    const battleCtx = createBattleResourceContext(options.battleContextOverrides);
    if (options.techniqueId) {
      applyBattleTechnique([playerCombatant], [enemyCombatant], options.techniqueId, battleCtx, startLogs);
    }

    return { success: true, enemy, playerCombatant, enemyCombatant, isRareEncounter, startLogs, battleCtx };
  }

  static startBossBattle(pet, resources, bossTemplate, playerLevel, options = {}) {
    const { inventory = null, allPets = null, teamBondPets = null } = options;
    if (!ResourceService.hasEnough(resources, { stamina: BOSS_STAMINA_COST })) {
      return { success: false, message: t('battle.svc.staminaBoss', { n: BOSS_STAMINA_COST }) };
    }
    const bossLevel = Math.floor(playerLevel * (bossTemplate.levelScale || 1.2));
    const enemy = { ...bossTemplate, level: bossLevel, rarity: 'legendary', isBoss: true };
    const template = PET_TEMPLATES[pet.speciesId];
    const playerCombatant = createCombatant({ ...pet, template, inventory }, true, {
      allPets, teamBondPets: teamBondPets || undefined, chainRound: 1,
    });
    const enemyCombatant = createCombatant(enemy, false);
    const startLogs = [];
    if (playerCombatant.awakeningPassive === 'battle_shield') {
      const shieldAmt = Math.max(1, Math.floor(playerCombatant.maxHp * 0.15));
      playerCombatant.shield = (playerCombatant.shield || 0) + shieldAmt;
      startLogs.push(t('battle.svc.awakeShield', { name: playerCombatant.name, n: shieldAmt }));
    }
    if (playerCombatant.specializationBonuses?.startingMp) {
      startLogs.push(t('battle.svc.specMp', { name: playerCombatant.name, n: playerCombatant.specializationBonuses.startingMp }));
    }
    startLogs.push(...getBossOpeningLogs(enemyCombatant));

    const battleCtx = createBattleResourceContext(options.battleContextOverrides);
    if (options.techniqueId) {
      applyBattleTechnique([playerCombatant], [enemyCombatant], options.techniqueId, battleCtx, startLogs);
    }

    return { success: true, enemy, playerCombatant, enemyCombatant, startLogs, battleCtx };
  }

  static async runBattle(playerCombatant, enemyCombatant, onTurn = null, battleCtx = null) {
    return _runBattle(playerCombatant, enemyCombatant, onTurn, BattleService.autoSelectSkill.bind(BattleService), battleCtx);
  }

  static settleBattle = settleBattle;
  static settleBossBattle = settleBossBattle;

  static async runChainBattle(pet, resources, battleType, count, onRound = null, options = {}) {
    return _runChainBattle(pet, resources, battleType, count, onRound, BattleService.startBattle.bind(BattleService), BattleService.runBattle.bind(BattleService), options);
  }

  static autoSelectSkill(player, enemy, battleCtx = null) {
    const available = getAvailableSkills(player, battleCtx);
    if (available.length === 0) return 'basic_attack';
    const spec = player.specialization || 'balanced';

    const heal = available.find(s => s.type === 'heal');
    if (heal && player.currentHp / player.maxHp < (spec === 'sustain' ? 0.58 : 0.4)) return heal.id;

    const buff = available.find(s => s.type === 'buff');
    if (buff && player.turnsTaken < (spec === 'tempo' ? 2 : 1) && !player.buffs.some(item => item.duration > 0 && item.value > 0)) return buff.id;

    const debuff = available.find(s => s.type === 'debuff');
    if (debuff && (spec === 'control' || enemy.currentHp / enemy.maxHp > 0.45) && !enemy.debuffs.some(item => item.duration > 0)) return debuff.id;

    const ult = available.find(s => s.type === 'ultimate');
    if (ult && (spec === 'burst' || player.turnsTaken >= 2 || enemy.currentHp / enemy.maxHp < 0.55)) return ult.id;

    const actives = available.filter(s => s.type === 'active');
    if (actives.length > 0) {
      if (spec === 'control') {
        const cs = actives.find(s => s.effect?.stunChance || s.effect?.burnChance || s.effect?.stat);
        if (cs) return cs.id;
      }
      return BattleService._pickHighestImpactSkill(actives).id;
    }
    return BattleService._pickHighestImpactSkill(available).id;
  }

  static _pickHighestImpactSkill(skills) {
    return [...skills].sort((a, b) => {
      const score = s => (s.damageMult || 0) + ((s.effect?.hits || 1) - 1) * 0.4 + (s.type === 'ultimate' ? 2 : 0);
      return score(b) - score(a);
    })[0];
  }

  static _rollDropTable = rollDropTable;
}
