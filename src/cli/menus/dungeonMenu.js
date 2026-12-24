/**
 * 副本主菜单（含 T1-T10 分层选择）
 * 子模块：dungeonUtils / dungeonChallengeMenu
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { DungeonService, DUNGEON_CONFIGS, DUNGEON_TIERS } from '../../services/DungeonService.js';
import { getTeamPets } from '../../services/TeamService.js';
import { getMaxDungeonTierForPlayerLevel } from '../../config/playerUnlocks.js';
import { printDivider, printError, printLevelUp } from '../display.js';
import { printBattleOutcome, printDropsSummary } from './bossMenu.js';
import { recordDungeonChallenge } from '../../services/ChallengeService.js';
import { recordMonsterEncounter } from '../../services/CollectionService.js';
import { calcLevelFromExpForPet } from '../../core/experience.js';
import {
  addPlayerExp,
  calcPlayerBattleExp,
  formatAdventurerExpLine,
  formatAdventurerLevelUpLine,
} from '../../services/PlayerProgressionService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, bubbleMainMenu, mainMenuChoice, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import {
  pressEnterToContinue, mergeInventoryWithRewards,
  printDungeonSettlement, printProgressGuide,
} from './dungeonUtils.js';
import { showRankingMenu, showEndlessTowerMenu, showEventDungeonMenu } from './dungeonChallengeMenu.js';
import { printWarpVictoryVoices } from './battleVoiceUtils.js';
import { t } from '../../i18n/index.js';

const DUNGEON_GROUPS = [
  { id: 'equip', dungeons: ['relic_realm', 'lightcone_tower'] },
  { id: 'material', dungeons: ['gold_ruins', 'exp_ruins', 'skill_ruins', 'material_ruins'] },
];

function groupLabel(id) {
  if (id === 'equip') return t('dungeon.groupEquip');
  if (id === 'material') return t('dungeon.groupMat');
  return id;
}
function groupHint(id) {
  if (id === 'equip') return t('dungeon.groupEquipHint');
  if (id === 'material') return t('dungeon.groupMatHint');
  return '';
}

export async function showDungeonMenu(saveData, pet, createTurnRenderer) {
  return withPromptSaveContext(() => saveData, async () => {
    pet = saveData.pets.find(item => item.id === saveData.activePetId) || pet;
    if (!pet) return saveData;
    const { level } = calcLevelFromExpForPet(pet);

    console.log(chalk.bold.cyan(`\n${t('dungeon.title')}`));
    console.log(chalk.gray(t('dungeon.petStamina', { name: pet.name, lv: level, stamina: saveData.player.resources.stamina || 0 })));
    printDivider();

    const action = await promptActionMenu(t('common.selectAction'), [
      ...DUNGEON_GROUPS.map(g => ({ name: `${groupLabel(g.id)}  ${chalk.gray(groupHint(g.id))}`, value: g.id })),
      { name: `${t('dungeon.rankingName')}  ${chalk.gray(t('dungeon.rankingHint'))}`, value: 'ranking' },
      { name: `${t('dungeon.towerName')}  ${chalk.gray(t('dungeon.towerHint'))}`, value: 'tower' },
      { name: `${t('dungeon.eventName')}  ${chalk.gray(t('dungeon.eventHint'))}`, value: 'event' },
      { name: t('dungeon.guideName'), value: 'guide' },
    ]);

    if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
    if (action === 'back') return saveData;

    if (action === 'guide') {
      printProgressGuide(level);
      await pressEnterToContinue();
      return showDungeonMenu(saveData, pet, createTurnRenderer);
    }
    if (action === 'ranking') {
      await showRankingMenu(saveData);
      return showDungeonMenu(saveData, pet, createTurnRenderer);
    }
    if (action === 'tower') {
      const next = await showEndlessTowerMenu(saveData, pet, createTurnRenderer);
      if (isMainMenuSignal(next)) return bubbleMainMenu(next, saveData);
      saveData = next;
      return showDungeonMenu(saveData, pet, createTurnRenderer);
    }
    if (action === 'event') {
      const next = await showEventDungeonMenu(saveData, pet, createTurnRenderer);
      if (isMainMenuSignal(next)) return bubbleMainMenu(next, saveData);
      saveData = next;
      return showDungeonMenu(saveData, pet, createTurnRenderer);
    }

    const group = DUNGEON_GROUPS.find(g => g.id === action);
    if (!group) return saveData;

    const next = await showDungeonGroupMenu(saveData, pet, level, group, createTurnRenderer);
    if (isMainMenuSignal(next)) return bubbleMainMenu(next, saveData);
    saveData = next;
    return showDungeonMenu(saveData, pet, createTurnRenderer);
  });
}

async function showDungeonGroupMenu(saveData, pet, petLevel, group, createTurnRenderer) {
  let stagedSaveData = saveData;
  return withPromptSaveContext(() => stagedSaveData, async () => {
    pet = stagedSaveData.pets.find(item => item.id === stagedSaveData.activePetId) || pet;
    if (!pet) return stagedSaveData;

    const dungeonChoices = group.dungeons.map(id => {
      const d = DUNGEON_CONFIGS[id];
      return { name: `${d.icon} ${d.name}  ${chalk.gray(d.description)}`, value: id };
    });

    const { dungeonId } = await inquirer.prompt([{
      type: 'list', name: 'dungeonId', message: t('dungeon.pickDungeon'),
      choices: [...dungeonChoices, { name: t('common.back'), value: 'back' }, mainMenuChoice()],
    }]);
    if (isMainMenuSignal(dungeonId)) return MAIN_MENU_SIGNAL;
    if (dungeonId === 'back') return stagedSaveData;

    const dungeon = DUNGEON_CONFIGS[dungeonId];
    const stamina = saveData.player.resources.stamina || 0;

    const playerLv = saveData.player.playerLevel || 1;
    const maxTierByPlayer = getMaxDungeonTierForPlayerLevel(playerLv);
    const tierChoices = Object.entries(DUNGEON_TIERS).map(([tierKey, cfg]) => {
      const totalStamina = dungeon.staminaCost + cfg.staminaExtra;
      const canAfford = stamina >= totalStamina;
      const tierNum = Number(tierKey);
      const recommended = petLevel >= cfg.minLevel && (tierNum === 10 || petLevel < (DUNGEON_TIERS[tierNum + 1]?.minLevel ?? 999));
      const recMark = recommended ? chalk.green(t('dungeon.recommended')) : '';
      const staminaStr = canAfford
        ? chalk.gray(t('dungeon.staminaOk', { n: totalStamina }))
        : chalk.red(t('dungeon.staminaShort', { n: totalStamina }));
      const lockedByAccount = tierNum > maxTierByPlayer;
      const lockNote = lockedByAccount ? chalk.red(t('dungeon.tierLockTrail', { max: maxTierByPlayer })) : '';
      return {
        name: `T${tierNum}  ${cfg.desc}  ${staminaStr}${recMark}${lockNote}`,
        value: tierNum,
        disabled: !canAfford || lockedByAccount,
      };
    });

    console.log(chalk.bold(`\n${dungeon.icon} ${dungeon.name}`));
    console.log(chalk.gray(dungeon.description));
    printDivider();

    const { tier } = await inquirer.prompt([{
      type: 'list', name: 'tier', message: t('dungeon.pickTier'),
      choices: [...tierChoices, { name: t('common.back'), value: 0 }, mainMenuChoice()],
      pageSize: 12,
    }]);
    if (isMainMenuSignal(tier)) return MAIN_MENU_SIGNAL;
    if (!tier) return stagedSaveData;

    const tierCfg = DUNGEON_TIERS[tier];
    const totalStamina = dungeon.staminaCost + tierCfg.staminaExtra;
    console.log(chalk.gray(`\n${t('dungeon.tierDesc', { desc: tierCfg.desc })}`));
    console.log(chalk.gray(t('dungeon.staminaCost', { n: totalStamina })));

    const { confirm } = await inquirer.prompt([{ type: 'confirm', name: 'confirm', message: t('dungeon.confirm'), default: true }]);
    if (!confirm) return stagedSaveData;

    const teamPets = getTeamPets(saveData.team, saveData.pets);
    const result = teamPets.length > 1
      ? await DungeonService.challengeDungeonTeam(teamPets, saveData.player.resources, dungeonId, tier, {
        inventory: saveData.inventory, allPets: saveData.pets, teamBondPets: teamPets, onTurn: createTurnRenderer(),
      })
      : await DungeonService.challengeDungeon(pet, saveData.player.resources, dungeonId, tier, {
        inventory: saveData.inventory, allPets: saveData.pets, onTurn: createTurnRenderer(),
      });

    if (!result.success) { printError(result.message); await pressEnterToContinue(); return stagedSaveData; }

    printDivider();
    printBattleOutcome(result.battleResult.winner);
    printWarpVictoryVoices(teamPets.length > 1 ? teamPets : [pet], result.battleResult.winner);
    printDungeonSettlement(result.dungeon, result.tier, result.settlement, printDropsSummary);

    if (result.settlement.petResults?.length) {
      for (const pr of result.settlement.petResults) {
        if (pr.leveledUp) printLevelUp(pr.updatedPet.name, pr.newLevel - 1, pr.newLevel);
      }
    } else if (result.settlement.leveledUp) {
      printLevelUp(pet.name, result.settlement.newLevel - 1, result.settlement.newLevel);
    }

    // 开拓者经验结算
    const dungeonPlExp = calcPlayerBattleExp(result.settlement.expGained);
    const dungeonPlResult = addPlayerExp(saveData.player.playerTotalExp || 0, dungeonPlExp);
    if (dungeonPlExp > 0) console.log(chalk.gray(formatAdventurerExpLine(dungeonPlExp)));
    if (dungeonPlResult.leveledUp) {
      console.log(chalk.yellow.bold(formatAdventurerLevelUpLine(
        saveData.player, saveData.pets, dungeonPlResult.oldLevel, dungeonPlResult.newLevel,
      )));
    }

    const updatedChallengeRecords = recordDungeonChallenge(
      saveData.challengeRecords, dungeonId, tier, result.battleResult.winner === 'player'
    );

    const petMap = result.settlement.petResults?.length
      ? new Map((result.settlement.updatedPets || []).map(p => [p.id, p]))
      : null;
    stagedSaveData = {
      ...saveData,
      pets: petMap
        ? saveData.pets.map(item => petMap.get(item.id) || item)
        : saveData.pets.map(item => item.id === pet.id ? result.settlement.updatedPet : item),
      player: { ...saveData.player, resources: result.settlement.newResources, playerTotalExp: dungeonPlResult.newTotalExp, playerLevel: dungeonPlResult.newLevel },
      inventory: mergeInventoryWithRewards(saveData.inventory, result.settlement?.extraRewards, result.newInventory),
      challengeRecords: updatedChallengeRecords,
      monsterDex: recordMonsterEncounter(saveData.monsterDex || {}, result.enemy, result.battleResult.winner === 'player'),
    };

    await pressEnterToContinue();
    return stagedSaveData;
  });
}
