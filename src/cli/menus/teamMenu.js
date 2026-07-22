/**
 * 编队管理菜单
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { calcLevelFromExpForPet } from '../../core/experience.js';
import { colorPetRarity, colorElement, printSuccess, printError, printDivider } from '../display.js';
import {
  TEAM_SIZE, getTeamPets, getTeamPetIds, isInTeam,
  addToTeam, removeFromTeam, swapPositions, setLeader,
} from '../../services/TeamService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { t, isZh } from '../../i18n/index.js';
import { showTeamResonancePanel, showTeamPresetMenu } from './teamMenuExtras.js';
import { getTeamDisplayName, promptTeamNameEdit } from './teamMenuName.js';
import { getDisplayUnitName } from '../../i18n/displayUnits.js';

function localizeTeamName(name) {
  if (isZh()) return name;
  if (name === '队伍1') return t('team.display.squad1');
  if (name === '跃迁满级队') return t('team.display.warpSquad');
  return name;
}

export async function showTeamMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    while (true) {
      const result = await renderTeamMenu(saveData);
      if (isMainMenuSignal(result)) return MAIN_MENU_SIGNAL;
      if (result === 'back') return saveData;
      saveData = result;
    }
  });
}

async function renderTeamMenu(saveData) {
  console.log(chalk.bold.cyan(`\n${t('title.team', { name: localizeTeamName(getTeamDisplayName(saveData)) })}`));
  printTeamOverview(saveData);
  printDivider();

  const teamPetIds = getTeamPetIds(saveData.team);
  const hasBench = saveData.pets.length > teamPetIds.length;
  const hasMembers = teamPetIds.length > 1;

  const action = await promptActionMenu(t('team.action'), [
    { name: t('team.editName'), value: 'name' },
    { name: t('team.resonance'), value: 'res' },
    { name: t('team.preset'), value: 'pre' },
    ...(hasBench ? [{ name: t('team.add'), value: 'add' }] : []),
    ...(hasMembers ? [{ name: t('team.remove'), value: 'remove' }] : []),
    ...(hasMembers ? [{ name: t('team.swap'), value: 'swap' }] : []),
    ...(hasMembers ? [{ name: t('team.leader'), value: 'leader' }] : []),
  ]);

  if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
  if (action === 'back') return 'back';

  if (action === 'name') return promptTeamNameEdit(saveData);

  if (action === 'res') {
    await showTeamResonancePanel(saveData);
    return saveData;
  }
  if (action === 'pre') return showTeamPresetMenu(saveData);

  if (action === 'add') return handleAdd(saveData);
  if (action === 'remove') return handleRemove(saveData);
  if (action === 'swap') return handleSwap(saveData);
  if (action === 'leader') return handleSetLeader(saveData);
  return saveData;
}

export function printTeamOverview(saveData) {
  const teamPets = getTeamPets(saveData.team, saveData.pets);
  const slots = saveData.team?.slots || [];

  for (let i = 0; i < TEAM_SIZE; i++) {
    const petId = slots[i];
    const pet = teamPets.find(p => p.id === petId);
    const slotLabel = chalk.yellow.bold(`#${i + 1}`);

    if (pet) {
      const { level } = calcLevelFromExpForPet(pet);
      const isActive = pet.id === saveData.activePetId;
      const activeMark = isActive ? chalk.green(t('team.activeMark')) : '';
      console.log(`  ${slotLabel}  ${chalk.cyan(getDisplayUnitName(pet))}  Lv.${chalk.yellow(level)}  ${colorPetRarity(pet)}  ${colorElement(pet.element)}${activeMark}`);
    } else {
      console.log(`  ${slotLabel}  ${chalk.gray(t('team.emptySlot'))}`);
    }
  }
}

export function printTeamCompact(saveData) {
  const teamPets = getTeamPets(saveData.team, saveData.pets);
  if (teamPets.length === 0) return;
  const title = localizeTeamName(getTeamDisplayName(saveData));
  const parts = teamPets.map((pet, i) => {
    const { level } = calcLevelFromExpForPet(pet);
    return `#${i + 1} ${getDisplayUnitName(pet)} Lv.${level}`;
  });
  console.log(chalk.gray(t('team.compact', { title, parts: parts.join(' / ') })));
}

async function handleAdd(saveData) {
  const teamPetIds = getTeamPetIds(saveData.team);
  const bench = saveData.pets.filter(p => !teamPetIds.includes(p.id));

  if (bench.length === 0) {
    printError(t('team.msg.noPetsToAdd'));
    return saveData;
  }

  const choices = bench.map(pet => {
    const { level } = calcLevelFromExpForPet(pet);
    return {
      name: `${chalk.cyan(getDisplayUnitName(pet))}  Lv.${chalk.yellow(level)}  ${colorPetRarity(pet)}  ${colorElement(pet.element)}`,
      value: pet.id,
    };
  });
  choices.push({ name: t('common.back'), value: 'back' });

  const { petId } = await inquirer.prompt([{
    type: 'list', name: 'petId', message: t('team.prompt.addPet'), choices, pageSize: 10,
  }]);
  if (petId === 'back') return saveData;

  const newTeam = addToTeam(saveData.team, petId);
  if (!newTeam) { printError(t('team.msg.fullOrInTeam')); return saveData; }

  const pet = saveData.pets.find(p => p.id === petId);
  printSuccess(t('team.msg.joinedSquad', { name: getDisplayUnitName(pet) }));
  return { ...saveData, team: newTeam };
}

async function handleRemove(saveData) {
  const teamPets = getTeamPets(saveData.team, saveData.pets);
  const removable = teamPets.filter((_, i) => i > 0); // slot 0 不可移除

  if (removable.length === 0) {
    printError(t('team.msg.onlyLeaderCannotRemove'));
    return saveData;
  }

  const choices = removable.map(pet => {
    const { level } = calcLevelFromExpForPet(pet);
    return {
      name: `${chalk.cyan(getDisplayUnitName(pet))}  Lv.${chalk.yellow(level)}  ${colorPetRarity(pet)}`,
      value: pet.id,
    };
  });
  choices.push({ name: t('common.back'), value: 'back' });

  const { petId } = await inquirer.prompt([{
    type: 'list', name: 'petId', message: t('team.prompt.removePet'), choices,
  }]);
  if (petId === 'back') return saveData;

  const newTeam = removeFromTeam(saveData.team, petId);
  if (!newTeam) { printError(t('team.msg.removeFailed')); return saveData; }

  const pet = saveData.pets.find(p => p.id === petId);
  printSuccess(t('team.msg.leftSquad', { name: getDisplayUnitName(pet) }));
  return { ...saveData, team: newTeam };
}
async function handleSwap(saveData) {
  const teamPets = getTeamPets(saveData.team, saveData.pets);
  const choices = teamPets.map((pet, i) => {
    const { level } = calcLevelFromExpForPet(pet);
    return {
      name: `[#${i + 1}] ${chalk.cyan(getDisplayUnitName(pet))}  Lv.${chalk.yellow(level)}`,
      value: i,
    };
  });

  const { idxA } = await inquirer.prompt([{
    type: 'list', name: 'idxA', message: t('team.prompt.firstSlot'), choices,
  }]);

  const { idxB } = await inquirer.prompt([{
    type: 'list', name: 'idxB', message: t('team.prompt.secondSlot'),
    choices: choices.filter(c => c.value !== idxA),
  }]);

  const newTeam = swapPositions(saveData.team, idxA, idxB);
  if (!newTeam) { printError(t('team.msg.swapFailed')); return saveData; }

  // 如果 slot 0 变了，同步 activePetId
  const newActivePetId = newTeam.slots[0] || saveData.activePetId;
  printSuccess(t('team.msg.swapped'));
  return { ...saveData, team: newTeam, activePetId: newActivePetId };
}

async function handleSetLeader(saveData) {
  const teamPets = getTeamPets(saveData.team, saveData.pets);
  const nonLeader = teamPets.filter((_, i) => i > 0);

  if (nonLeader.length === 0) {
    printError(t('team.msg.onePetOnly'));
    return saveData;
  }

  const choices = nonLeader.map(pet => {
    const { level } = calcLevelFromExpForPet(pet);
    return {
      name: `${chalk.cyan(getDisplayUnitName(pet))}  Lv.${chalk.yellow(level)}  ${colorPetRarity(pet)}`,
      value: pet.id,
    };
  });
  choices.push({ name: t('common.back'), value: 'back' });

  const { petId } = await inquirer.prompt([{
    type: 'list', name: 'petId', message: t('team.prompt.setLeader'), choices,
  }]);
  if (petId === 'back') return saveData;

  const result = setLeader(saveData.team, petId);
  if (!result) { printError(t('team.msg.setLeaderFailed')); return saveData; }

  const pet = saveData.pets.find(p => p.id === petId);
  printSuccess(t('team.msg.nowLeader', { name: getDisplayUnitName(pet) }));
  return { ...saveData, team: result.team, activePetId: result.activePetId };
}
