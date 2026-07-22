/**
 * Boss 战斗菜单：每日 / 周本 / 等级 Boss
 * 子模块：bossMenuUtils
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { BossService } from '../../services/BossService.js';
import { challengeDailyBossTeam, challengeWeeklyBossTeam, challengeLevelBossTeam } from '../../services/bossTeamChallenges.js';
import { printError, printInfo, printLevelUp, printDivider } from '../display.js';
import { recordMonsterEncounter } from '../../services/CollectionService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice, withPromptSaveContext } from '../menuUtils.js';
import {
  getBossDifficulty, printBossDifficulty,
  printBattleOutcome, printBossSettlement, printDropsSummary,
  showChallengeStatus, pressEnterToContinue,
} from './bossMenuUtils.js';
import {
  addPlayerExp,
  calcPlayerBattleExp,
  formatAdventurerExpLine,
  formatAdventurerLevelUpLine,
} from '../../services/PlayerProgressionService.js';
import { getTeamPets } from '../../services/TeamService.js';
import { printTeamArchetypeBossHint } from './printTeamArchetype.js';
import { printWarpVictoryVoices } from './battleVoiceUtils.js';
import { t } from '../../i18n/index.js';
import { getDisplayUnitName } from '../../i18n/displayUnits.js';

function getBossDisplayName(boss) {
  const key = `boss.name.${boss.id}`;
  const translated = t(key);
  return translated === key ? (getDisplayUnitName(boss) || boss.name) : translated;
}

function getBossDisplayDesc(boss) {
  const key = `boss.desc.${boss.id}`;
  const translated = t(key);
  return translated === key ? boss.description : translated;
}

function getSquadDisplayNames(teamPets) {
  return teamPets.map(p => getDisplayUnitName(p)).join(' / ');
}

export { printBattleOutcome, printDropsSummary, printBossSettlement, showChallengeStatus };

function settlePlayerExp(saveData, settlement) {
  const playerExpGained = calcPlayerBattleExp(settlement.expGained);
  const playerExpResult = addPlayerExp(saveData.player.playerTotalExp || 0, playerExpGained);
  if (playerExpGained > 0) console.log(chalk.gray(formatAdventurerExpLine(playerExpGained)));
  if (playerExpResult.leveledUp) {
    console.log(chalk.yellow.bold(formatAdventurerLevelUpLine(
      saveData.player, saveData.pets, playerExpResult.oldLevel, playerExpResult.newLevel,
    )));
  }
  return { playerTotalExp: playerExpResult.newTotalExp, playerLevel: playerExpResult.newLevel };
}

function mergePetsFromSettlement(saveData, settlement) {
  const map = new Map((settlement.updatedPets || []).map(p => [p.id, p]));
  return saveData.pets.map(p => map.get(p.id) || p);
}

function printPetLevelUps(settlement) {
  for (const pr of settlement.petResults || []) {
    if (pr.leveledUp) printLevelUp(getDisplayUnitName(pr.updatedPet), pr.newLevel - 1, pr.newLevel);
  }
}

export async function handleDailyBoss(saveData, pet, level, bossRecord, createTurnRenderer) {
  let stagedSaveData = saveData;
  return withPromptSaveContext(() => stagedSaveData, async () => {
    if (!BossService.canChallengeDailyBoss(bossRecord)) {
      printInfo(t('printInfo.dailyWait', { until: BossService.formatCooldown(BossService.dailyBossCooldownRemaining(bossRecord)) }));
      await pressEnterToContinue();
      return stagedSaveData;
    }
    const boss = BossService.getDailyBoss(bossRecord);
    const bossName = getBossDisplayName(boss);
    const teamPets = getTeamPets(saveData.team, saveData.pets);
    console.log(chalk.bold.red(`\n${t('bossUi.daily', { name: bossName })}`));
    console.log(chalk.gray(getBossDisplayDesc(boss)));
    if (teamPets.length > 1) console.log(chalk.gray(t('bossUi.squad', { names: getSquadDisplayNames(teamPets) })));
    printBossDifficulty(level, boss, 'daily');
    printTeamArchetypeBossHint(saveData);
    console.log(chalk.gray(t('bossUi.coolInfoDaily')));
    printDivider();

    const { confirm } = await inquirer.prompt([{ type: 'confirm', name: 'confirm', message: t('bossUi.confirm'), default: true }]);
    if (!confirm) return stagedSaveData;

    const result = teamPets.length > 1
      ? await challengeDailyBossTeam(teamPets, saveData.player.resources, bossRecord, createTurnRenderer(), saveData.inventory, saveData.pets)
      : await BossService.challengeDailyBoss(pet, saveData.player.resources, bossRecord, createTurnRenderer(), saveData.inventory, saveData.pets);
    if (!result.success) { printError(result.message); await pressEnterToContinue(); return stagedSaveData; }

    printDivider();
    printBattleOutcome(result.battleResult.winner);
    printWarpVictoryVoices(teamPets.length > 1 ? teamPets : [pet], result.battleResult.winner);
    printBossSettlement(result.settlement, bossName);
    if (result.settlement.petResults?.length) printPetLevelUps(result.settlement);
    else if (result.settlement.leveledUp) printLevelUp(getDisplayUnitName(pet), result.settlement.newLevel - 1, result.settlement.newLevel);
    const dailyPl = settlePlayerExp(saveData, result.settlement);

    stagedSaveData = {
      ...saveData,
      pets: result.settlement.petResults?.length ? mergePetsFromSettlement(saveData, result.settlement) : saveData.pets.map(p => p.id === pet.id ? result.settlement.updatedPet : p),
      player: { ...saveData.player, resources: result.settlement.newResources, ...dailyPl },
      bossRecord: result.updatedBossRecord,
      monsterDex: recordMonsterEncounter(saveData.monsterDex || {}, result.enemy, result.battleResult.winner === 'player'),
    };
    await pressEnterToContinue();
    return stagedSaveData;
  });
}

export async function handleWeeklyBoss(saveData, pet, level, bossRecord, createTurnRenderer) {
  let stagedSaveData = saveData;
  return withPromptSaveContext(() => stagedSaveData, async () => {
    if (!BossService.canChallengeWeeklyBoss(bossRecord)) {
      printInfo(t('printInfo.weeklyWait', { until: BossService.formatCooldown(BossService.weeklyBossCooldownRemaining(bossRecord)) }));
      await pressEnterToContinue();
      return stagedSaveData;
    }
    const boss = BossService.getWeeklyBoss(bossRecord);
    const bossName = getBossDisplayName(boss);
    const teamPets = getTeamPets(saveData.team, saveData.pets);
    console.log(chalk.bold.magenta(`\n${t('bossUi.weekly', { name: bossName })}`));
    console.log(chalk.gray(getBossDisplayDesc(boss)));
    if (teamPets.length > 1) console.log(chalk.gray(t('bossUi.squad', { names: getSquadDisplayNames(teamPets) })));
    printBossDifficulty(level, boss, 'weekly');
    printTeamArchetypeBossHint(saveData);
    console.log(chalk.gray(t('bossUi.coolInfoWeekly')));
    printDivider();

    const { confirm } = await inquirer.prompt([{ type: 'confirm', name: 'confirm', message: t('bossUi.confirm'), default: true }]);
    if (!confirm) return stagedSaveData;

    const result = teamPets.length > 1
      ? await challengeWeeklyBossTeam(teamPets, saveData.player.resources, bossRecord, createTurnRenderer(), saveData.inventory, saveData.pets)
      : await BossService.challengeWeeklyBoss(pet, saveData.player.resources, bossRecord, createTurnRenderer(), saveData.inventory, saveData.pets);
    if (!result.success) { printError(result.message); await pressEnterToContinue(); return stagedSaveData; }

    printDivider();
    printBattleOutcome(result.battleResult.winner);
    printWarpVictoryVoices(teamPets.length > 1 ? teamPets : [pet], result.battleResult.winner);
    printBossSettlement(result.settlement, bossName);
    if (result.settlement.petResults?.length) printPetLevelUps(result.settlement);
    else if (result.settlement.leveledUp) printLevelUp(getDisplayUnitName(pet), result.settlement.newLevel - 1, result.settlement.newLevel);
    const weeklyPl = settlePlayerExp(saveData, result.settlement);

    stagedSaveData = {
      ...saveData,
      pets: result.settlement.petResults?.length ? mergePetsFromSettlement(saveData, result.settlement) : saveData.pets.map(p => p.id === pet.id ? result.settlement.updatedPet : p),
      player: { ...saveData.player, resources: result.settlement.newResources, ...weeklyPl },
      bossRecord: result.updatedBossRecord,
      monsterDex: recordMonsterEncounter(saveData.monsterDex || {}, result.enemy, result.battleResult.winner === 'player'),
    };
    await pressEnterToContinue();
    return stagedSaveData;
  });
}

export async function handleLevelBoss(saveData, pet, level, bossRecord, createTurnRenderer) {
  let stagedSaveData = saveData;
  return withPromptSaveContext(() => stagedSaveData, async () => {
    const available = BossService.getLevelBossStatus(level, bossRecord);
    if (available.length === 0) {
      printInfo(t('bossUi.levelLock'));
      await pressEnterToContinue();
      return stagedSaveData;
    }

    const choices = available.map(b => {
      const stars = getBossDifficulty(level, b, 'level').stars;
      const meta = chalk.gray(t('bossUi.levelLineMeta', {
        req: b.requiredLevel, tok: b.tokenCost, c: b.clearCount, stars,
      }));
      return {
        name: `${b.unlocked ? '🏆' : '🔒'} ${getBossDisplayName(b)}  ${meta}`,
        value: b.id, disabled: !b.unlocked,
      };
    });
    choices.push({ name: t('common.back'), value: 'back' });
    choices.push(mainMenuChoice());

    const { bossId } = await inquirer.prompt([{ type: 'list', name: 'bossId', message: t('bossUi.pickLevel'), choices }]);
    if (isMainMenuSignal(bossId)) return MAIN_MENU_SIGNAL;
    if (bossId === 'back') return stagedSaveData;

    const boss = available.find(b => b.id === bossId);
    const bossName = getBossDisplayName(boss);
    const tokens = saveData.player.resources.bossTokens || 0;
    const teamPets = getTeamPets(saveData.team, saveData.pets);
    console.log(chalk.bold.yellow(`\n${t('bossUi.level', { name: bossName })}`));
    console.log(chalk.gray(getBossDisplayDesc(boss)));
    if (teamPets.length > 1) console.log(chalk.gray(t('bossUi.squad', { names: getSquadDisplayNames(teamPets) })));
    console.log(chalk.gray(t('bossUi.costLine', { n: boss.tokenCost, cur: tokens })));
    printBossDifficulty(level, boss, 'level');
    printTeamArchetypeBossHint(saveData);
    printDivider();

    const { confirm } = await inquirer.prompt([{ type: 'confirm', name: 'confirm', message: t('bossUi.confirm'), default: true }]);
    if (!confirm) return stagedSaveData;

    const result = teamPets.length > 1
      ? await challengeLevelBossTeam(teamPets, saveData.player.resources, bossRecord, bossId, createTurnRenderer(), saveData.inventory, saveData.pets)
      : await BossService.challengeLevelBoss(pet, saveData.player.resources, bossRecord, bossId, createTurnRenderer(), saveData.inventory, saveData.pets);
    if (!result.success) { printError(result.message); await pressEnterToContinue(); return stagedSaveData; }

    printDivider();
    printBattleOutcome(result.battleResult.winner);
    printWarpVictoryVoices(teamPets.length > 1 ? teamPets : [pet], result.battleResult.winner);
    printBossSettlement(result.settlement, bossName);
    if (result.settlement.petResults?.length) printPetLevelUps(result.settlement);
    else if (result.settlement.leveledUp) printLevelUp(getDisplayUnitName(pet), result.settlement.newLevel - 1, result.settlement.newLevel);
    const levelPl = settlePlayerExp(saveData, result.settlement);

    stagedSaveData = {
      ...saveData,
      pets: result.settlement.petResults?.length ? mergePetsFromSettlement(saveData, result.settlement) : saveData.pets.map(p => p.id === pet.id ? result.settlement.updatedPet : p),
      player: { ...saveData.player, resources: result.settlement.newResources, ...levelPl },
      bossRecord: result.updatedBossRecord,
      monsterDex: recordMonsterEncounter(saveData.monsterDex || {}, result.enemy, result.battleResult.winner === 'player'),
    };
    await pressEnterToContinue();
    return stagedSaveData;
  });
}
