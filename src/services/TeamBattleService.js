/**
 * 编队同场战斗服务（普通 / 训练 / 精英 / Boss 前台）
 */

import { createCombatant, getAvailableSkills, getBossOpeningLogs } from '../core/battle.js';
import { buildSkillDeclaration } from './BattleLogger.js';
import { BATTLE_STAMINA_COST, ELITE_STAMINA_COST, BOSS_STAMINA_COST } from '../config/game.config.js';
import { ResourceService } from './ResourceService.js';
import { calcLevelFromExpForPet } from '../core/experience.js';
import { pickRandom, chance, randInt } from '../utils/random.js';
import { getEnemiesForLevel, getEliteEnemiesForLevel, getRareEncounterForLevel } from '../config/enemies.config.js';
import { PET_TEMPLATES } from '../config/pets.config.js';
import { runTeamBattle as _runTeamBattle } from './teamBattleRunner.js';
import { applyTeamCarryState } from './teamBattleCarry.js';
import { createBattleResourceContext } from '../core/battleResourceContext.js';
import { applyBattleTechnique } from '../core/battleTechnique.js';
import { t } from '../i18n/index.js';

const MAX_FRONT_ENEMIES = 5;
const RARE_ENCOUNTER_CHANCE = 0.05;

function getStaminaCost(battleType) {
  return battleType === 'elite' ? ELITE_STAMINA_COST : BATTLE_STAMINA_COST;
}

function getReferenceLevel(teamPets) {
  const levels = teamPets.map(pet => calcLevelFromExpForPet(pet).level);
  return Math.max(...levels, 1);
}

function getEnemyCount(teamSize, battleType) {
  if (battleType === 'training') return randInt(Math.max(2, teamSize - 1), Math.max(2, teamSize));
  if (battleType === 'elite') return randInt(Math.max(3, teamSize), Math.min(6, teamSize + 2));
  return randInt(Math.max(2, teamSize), Math.min(5, teamSize + 1));
}

function createEnemy(template, level, battleType, index) {
  const [minLv, maxLv] = template.levelRange;
  const enemyLevel = battleType === 'training'
    ? Math.max(1, Math.min(maxLv, Math.max(minLv, level - randInt(4, 8))))
    : battleType === 'elite'
      ? Math.min(maxLv, Math.max(minLv, level + randInt(0, 8)))
      : Math.min(maxLv, Math.max(minLv, level + randInt(-3, 5)));

  return {
    ...template,
    id: `${template.id}_team_${index}_${Date.now()}`,
    level: enemyLevel,
    rarity: 'common',
  };
}

function buildEnemyWave(level, battleType, teamSize) {
  const isTraining = battleType === 'training';
  const isElite = battleType === 'elite';
  const enemyCount = getEnemyCount(teamSize, battleType);
  let rareTemplate = null;

  if (!isTraining && !isElite && chance(RARE_ENCOUNTER_CHANCE)) {
    const rareCandidates = getRareEncounterForLevel(level);
    if (rareCandidates?.length) rareTemplate = pickRandom(rareCandidates);
  }

  const baseCandidates = isTraining
    ? getEnemiesForLevel(level, true)
    : isElite
      ? getEliteEnemiesForLevel(level)
      : getEnemiesForLevel(level, false);

  if (!baseCandidates?.length) return { enemies: [], isRareEncounter: false };

  const enemies = [];
  for (let i = 0; i < enemyCount; i++) {
    const template = i === 0 && rareTemplate ? rareTemplate : pickRandom(baseCandidates);
    enemies.push(createEnemy(template, level, battleType, i));
  }
  return { enemies, isRareEncounter: Boolean(rareTemplate) };
}

function buildOpeningLogs(combatant) {
  const logs = [];
  if (combatant.awakeningPassive === 'battle_shield') {
    const shieldAmt = Math.max(1, Math.floor(combatant.maxHp * 0.15));
    combatant.shield = (combatant.shield || 0) + shieldAmt;
    logs.push(t('battle.svc.awakeShield', { name: combatant.name, n: shieldAmt }));
  }
  if (combatant.specializationBonuses?.startingMp) {
    logs.push(t('battle.svc.specMp', { name: combatant.name, n: combatant.specializationBonuses.startingMp }));
  }
  if (combatant.awakeningPassive === 'chain_momentum' && combatant.chainMomentumBonus > 0) {
    logs.push(t('battle.svc.chainMom', {
      name: combatant.name,
      p: (combatant.chainMomentumBonus * 100).toFixed(0),
    }));
  }
  return logs;
}

export function startTeamBattle(teamPets, resources, battleType = 'wild', options = {}) {
  const staminaCost = options.staminaCostOverride ?? getStaminaCost(battleType);
  if (!options.skipStaminaCheck) {
    if (!ResourceService.hasEnough(resources, { stamina: staminaCost })) {
      return { success: false, message: t('battle.svc.stamina', { n: staminaCost }) };
    }
  }

  let enemies;
  let isRareEncounter = false;
  if (options.enemies?.length) {
    enemies = options.enemies;
  } else {
    const wave = buildEnemyWave(getReferenceLevel(teamPets), battleType, teamPets.length);
    enemies = wave.enemies;
    isRareEncounter = wave.isRareEncounter;
  }
  if (enemies.length === 0) return { success: false, message: t('battle.svc.noOpponent') };

  const chainRound = options.chainRound || 1;
  const playerCombatants = teamPets.map(pet => {
    const template = PET_TEMPLATES[pet.speciesId];
    const combatant = createCombatant({ ...pet, template, inventory: options.inventory }, true, {
      allPets: options.allPets,
      teamBondPets: options.teamBondPets ?? teamPets,
      chainRound,
    });
    combatant.entityId = pet.id;
    return combatant;
  });

  const startLogs = playerCombatants.flatMap(buildOpeningLogs);
  applyTeamCarryState(playerCombatants, options.carryState, chainRound, startLogs);

  const enemyCombatants = enemies.map(enemy => {
    const combatant = createCombatant(enemy, false);
    combatant.entityId = enemy.id;
    if (enemy.summonAllyTemplate) combatant.summonAllyTemplate = enemy.summonAllyTemplate;
    return combatant;
  });

  const enemyFrontline = enemyCombatants.slice(0, MAX_FRONT_ENEMIES);
  const enemyReserve = enemyCombatants.slice(MAX_FRONT_ENEMIES);

  const battleCtx = createBattleResourceContext(options.battleContextOverrides);
  battleCtx.teamPets = teamPets;
  if (options.environment) battleCtx.environment = options.environment;
  if (options.trackFictionDamage) battleCtx.trackFictionDamage = true;
  if (options.techniqueId) {
    applyBattleTechnique(playerCombatants, enemyFrontline, options.techniqueId, battleCtx, startLogs);
  }

  return {
    success: true,
    enemies,
    playerCombatants,
    enemyFrontline,
    enemyReserve,
    isRareEncounter,
    startLogs,
    battleCtx,
  };
}

export async function runTeamBattle(playerCombatants, enemyFrontline, enemyReserve, onTurn = null, options = {}) {
  return _runTeamBattle(playerCombatants, enemyFrontline, enemyReserve, onTurn, { maxFrontEnemies: MAX_FRONT_ENEMIES, ...options });
}

/**
 * 编队 vs 单体 Boss（前台 1，多阶段机制沿用单 Boss 逻辑）
 */
export function startTeamBossBattle(teamPets, resources, bossTemplate, playerLevel, options = {}) {
  if (!options.skipStaminaCheck) {
    if (!ResourceService.hasEnough(resources, { stamina: BOSS_STAMINA_COST })) {
      return { success: false, message: t('battle.svc.staminaBoss', { n: BOSS_STAMINA_COST }) };
    }
  }

  const bossLevel = Math.floor(playerLevel * (bossTemplate.levelScale || 1.2));
  const enemy = { ...bossTemplate, level: bossLevel, rarity: 'legendary', isBoss: true };
  const chainRound = options.chainRound || 1;

  const playerCombatants = teamPets.map(pet => {
    const template = PET_TEMPLATES[pet.speciesId];
    const combatant = createCombatant({ ...pet, template, inventory: options.inventory }, true, {
      allPets: options.allPets,
      teamBondPets: options.teamBondPets ?? teamPets,
      chainRound,
    });
    combatant.entityId = pet.id;
    return combatant;
  });

  const startLogs = playerCombatants.flatMap(buildOpeningLogs);
  applyTeamCarryState(playerCombatants, options.carryState, chainRound, startLogs);

  const bossCombatant = createCombatant(enemy, false);
  bossCombatant.entityId = enemy.id;
  startLogs.push(...getBossOpeningLogs(bossCombatant));

  const battleCtx = createBattleResourceContext(options.battleContextOverrides);
  battleCtx.teamPets = teamPets;
  if (options.environment) battleCtx.environment = options.environment;
  if (options.trackFictionDamage) battleCtx.trackFictionDamage = true;
  if (options.techniqueId) {
    applyBattleTechnique(playerCombatants, [bossCombatant], options.techniqueId, battleCtx, startLogs);
  }

  return {
    success: true,
    enemy,
    playerCombatants,
    enemyFrontline: [bossCombatant],
    enemyReserve: [],
    startLogs,
    battleCtx,
  };
}

export { getAvailableSkills, buildSkillDeclaration };
