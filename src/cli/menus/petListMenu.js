/**
 * 宠物列表菜单 — 查看所有宠物、筛选排序、切换出战或针对某宠打开遗器/光锥/行迹
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { colorRarity, colorPetRarity, colorElement, printSuccess } from '../display.js';
import { PET_TEMPLATES } from '../../config/pets.config.js';
import { calcLevelFromExpForPet } from '../../core/experience.js';
import { getPetPrimaryTitle } from '../../services/CollectionService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice, withPromptSaveContext } from '../menuUtils.js';
import { showRelicMenu } from '../../ui/relicMenu.js';
import { showLightConeMenu } from '../../ui/lightConeMenu.js';
import { showBuildMenu } from './buildMenu.js';
import { getTeamSlotIndex } from '../../services/TeamService.js';
import { t } from '../../i18n/index.js';

const RARITY_ORDER = { common: 0, rare: 1, sr: 2, epic: 3, legendary: 4, mythic: 5 };

export async function showPetListMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    while (true) {
      const result = await renderPetList(saveData);
      if (isMainMenuSignal(result)) return MAIN_MENU_SIGNAL;
      if (result === 'back') return saveData;
      if (result?.saveData) saveData = result.saveData;
      if (result?.switched) {
        saveData = result.saveData;
      printSuccess(t('petList.switchSuccess', { name: result.petName }));
        await pause();
      }
    }
  });
}

async function renderPetList(saveData) {
  const allPets = saveData.pets;

  if (allPets.length === 0) {
    console.log(chalk.gray(`\n${t('petList.noPets')}`));
    await pause();
    return 'back';
  }

  // ── 第一步：选筛选条件 ──
  const filterChoices = buildFilterChoices(allPets, saveData.activePetId);
  const { filterBy } = await inquirer.prompt([{
    type: 'list',
    name: 'filterBy',
    message: chalk.bold(t('petList.filterPrompt', { total: allPets.length })),
    choices: filterChoices,
    pageSize: 16,
  }]);

  if (isMainMenuSignal(filterBy)) return MAIN_MENU_SIGNAL;
  if (filterBy === 'back') return 'back';

  // 应用筛选
  const filtered = applyFilter(allPets, filterBy, saveData.activePetId);

  if (filtered.length === 0) {
    console.log(chalk.yellow(`\n${t('petList.noResult')}`));
    await pause();
    return { switched: false };
  }

  // ── 第二步：选排序方式 ──
  const { sortBy } = await inquirer.prompt([{
    type: 'list',
    name: 'sortBy',
    message: chalk.gray(t('petList.sortPrompt', { count: filtered.length })),
    choices: [
      { name: t('petList.sortLevel'), value: 'level' },
      { name: t('petList.sortRarity'), value: 'rarity' },
      { name: t('petList.sortIntimacy'), value: 'intimacy' },
      { name: t('petList.sortName'), value: 'name' },
      mainMenuChoice(),
    ],
    pageSize: 6,
  }]);
  if (isMainMenuSignal(sortBy)) return MAIN_MENU_SIGNAL;

  const sorted = sortPets([...filtered], sortBy);

  // ── 第三步：展示列表，选择切换 ──
  const choices = sorted.map(pet => {
    const { level } = calcLevelFromExpForPet(pet);
    const slotIdx = getTeamSlotIndex(saveData.team, pet.id);
    const slotMark = slotIdx >= 0 ? chalk.gray(` [#${slotIdx + 1}]`) : '';
    const isActive = pet.id === saveData.activePetId;
    const activeMark = isActive ? chalk.green(t('petList.activeMark')) : '';
    const awakenMark = pet.awakeningPassive ? chalk.magenta(t('petList.awakenMark')) : '';
    const btMark = (pet.breakthroughStage || 0) > 0 ? chalk.cyan(t('petList.btMark', { stage: pet.breakthroughStage })) : '';
    const title = getPetPrimaryTitle(pet);
    const titleMark = title ? chalk.yellow(` [${title}]`) : '';
    return {
      name: `${chalk.cyan(pet.name.padEnd(8))}  Lv.${chalk.yellow(String(level).padStart(3))}  ${colorPetRarity(pet).padEnd(12)}  ${colorElement(pet.element).padEnd(8)}  ${t('petList.intimacyLabel')}${chalk.magenta(pet.intimacy || 0)}${slotMark}${activeMark}${awakenMark}${btMark}${titleMark}`,
      value: pet.id,
      short: pet.name,
    };
  });

  choices.push(new inquirer.Separator());
  choices.push({ name: t('petList.refilter'), value: 'back' });
  choices.push(mainMenuChoice());

  const { petId } = await inquirer.prompt([{
    type: 'list',
    name: 'petId',
    message: t('petList.choosePrompt'),
    choices,
    pageSize: 12,
  }]);

  if (isMainMenuSignal(petId)) return MAIN_MENU_SIGNAL;
  if (petId === 'back') return { switched: false };

  const selected = allPets.find(p => p.id === petId);
  if (!selected) return { switched: false };

  const subChoices = [
    ...(selected.id !== saveData.activePetId
      ? [{ name: t('petList.switchBtn'), value: 'switch' }]
      : []),
    { name: t('petList.relicBtn'), value: 'relic' },
    { name: t('petList.lcBtn'), value: 'lc' },
    { name: t('petList.traceBtn'), value: 'trace' },
    { name: t('petList.cancelBtn'), value: 'cancel' },
    mainMenuChoice(),
  ];

  const { sub } = await inquirer.prompt([{
    type: 'list',
    name: 'sub',
    message: chalk.bold(t('petList.selectedPrompt', { name: selected.name })),
    choices: subChoices,
    pageSize: 10,
  }]);

  if (isMainMenuSignal(sub)) return MAIN_MENU_SIGNAL;
  if (sub === 'cancel') return { switched: false };

  if (sub === 'relic') {
    const sd = await showRelicMenu(saveData, { targetPetId: selected.id });
    if (isMainMenuSignal(sd)) return MAIN_MENU_SIGNAL;
    return { saveData: sd };
  }
  if (sub === 'lc') {
    const sd = await showLightConeMenu(saveData, { targetPetId: selected.id });
    if (isMainMenuSignal(sd)) return MAIN_MENU_SIGNAL;
    return { saveData: sd };
  }
  if (sub === 'trace') {
    const sd = await showBuildMenu(saveData, { targetPetId: selected.id });
    if (isMainMenuSignal(sd)) return MAIN_MENU_SIGNAL;
    return { saveData: sd };
  }

  if (sub === 'switch') {
    const { confirm } = await inquirer.prompt([{
      type: 'confirm',
      name: 'confirm',
      message: t('petList.switchConfirm', { name: chalk.cyan(selected.name) }),
      default: true,
    }]);
    if (!confirm) return { switched: false };
    return {
      switched: true,
      petName: selected.name,
      saveData: { ...saveData, activePetId: selected.id },
    };
  }

  return { switched: false };
}

/**
 * 构建筛选选项，动态统计各维度数量
 */
function buildFilterChoices(pets, activePetId) {
  const elements = [...new Set(pets.map(p => p.element))];
  const rarities = [...new Set(pets.map(p => p.rarity))].sort((a, b) => RARITY_ORDER[b] - RARITY_ORDER[a]);
  const hasZodiac = pets.some(p => PET_TEMPLATES[p.speciesId]?.series === 'zodiac');
  const hasCute   = pets.some(p => PET_TEMPLATES[p.speciesId]?.series === 'cute');
  const hasDivine = pets.some(p => PET_TEMPLATES[p.speciesId]?.series === 'divine');
  const hasWarpLane = pets.some(p => PET_TEMPLATES[p.speciesId]?.series === 'warp_lane');
  const hasAwakened   = pets.some(p => p.awakeningPassive);
  const hasBreakthrough = pets.some(p => (p.breakthroughStage || 0) > 0);

  const choices = [
    { name: t('petList.filterAll', { count: pets.length }), value: 'all' },
    { name: t('petList.filterActive'), value: 'active' },
    new inquirer.Separator(chalk.gray(t('petList.sepElement'))),
    ...elements.map(elem => {
      const cnt = pets.filter(p => p.element === elem).length;
      return { name: `${colorElement(elem)}  ${chalk.gray(`${cnt} ${t('common.unit.count')}`)}`, value: `elem:${elem}` };
    }),
    new inquirer.Separator(chalk.gray(t('petList.sepRarity'))),
    ...rarities.map(r => {
      const cnt = pets.filter(p => p.rarity === r).length;
      return { name: `${colorRarity(r)}  ${chalk.gray(`${cnt} ${t('common.unit.count')}`)}`, value: `rarity:${r}` };
    }),
  ];

  if (hasZodiac || hasCute || hasDivine || hasWarpLane) {
    choices.push(new inquirer.Separator(chalk.gray(t('petList.sepSeries'))));
    if (hasWarpLane) {
      const cnt = pets.filter(p => PET_TEMPLATES[p.speciesId]?.series === 'warp_lane').length;
      choices.push({ name: t('petList.seriesWarpLane', { count: cnt }), value: 'series:warp_lane' });
    }
    if (hasZodiac) {
      const cnt = pets.filter(p => PET_TEMPLATES[p.speciesId]?.series === 'zodiac').length;
      choices.push({ name: t('petList.seriesZodiac', { count: cnt }), value: 'series:zodiac' });
    }
    if (hasCute) {
      const cnt = pets.filter(p => PET_TEMPLATES[p.speciesId]?.series === 'cute').length;
      choices.push({ name: t('petList.seriesCute', { count: cnt }), value: 'series:cute' });
    }
    if (hasDivine) {
      const cnt = pets.filter(p => PET_TEMPLATES[p.speciesId]?.series === 'divine').length;
      choices.push({ name: t('petList.seriesDivine', { count: cnt }), value: 'series:divine' });
    }
  }

  if (hasAwakened || hasBreakthrough) {
    choices.push(new inquirer.Separator(chalk.gray(t('petList.sepGrowth'))));
    if (hasAwakened) {
      const cnt = pets.filter(p => p.awakeningPassive).length;
      choices.push({ name: t('petList.filterAwakened', { count: cnt }), value: 'awakened' });
    }
    if (hasBreakthrough) {
      const cnt = pets.filter(p => (p.breakthroughStage || 0) > 0).length;
      choices.push({ name: t('petList.filterBreakthrough', { count: cnt }), value: 'breakthrough' });
    }
  }

  choices.push(new inquirer.Separator());
  choices.push({ name: t('petList.back'), value: 'back' });
  choices.push(mainMenuChoice());

  return choices;
}

function applyFilter(pets, filterBy, activePetId) {
  if (filterBy === 'all') return pets;
  if (filterBy === 'active') return pets.filter(p => p.id === activePetId);
  if (filterBy === 'awakened') return pets.filter(p => p.awakeningPassive);
  if (filterBy === 'breakthrough') return pets.filter(p => (p.breakthroughStage || 0) > 0);
  if (filterBy.startsWith('elem:')) return pets.filter(p => p.element === filterBy.slice(5));
  if (filterBy.startsWith('rarity:')) return pets.filter(p => p.rarity === filterBy.slice(7));
  if (filterBy.startsWith('series:')) {
    const series = filterBy.slice(7);
    return pets.filter(p => PET_TEMPLATES[p.speciesId]?.series === series);
  }
  return pets;
}

function sortPets(pets, sortBy) {
  switch (sortBy) {
    case 'level':
      return pets.sort((a, b) => calcLevelFromExpForPet(b).level - calcLevelFromExpForPet(a).level);
    case 'rarity':
      return pets.sort((a, b) => (RARITY_ORDER[b.rarity] || 0) - (RARITY_ORDER[a.rarity] || 0));
    case 'intimacy':
      return pets.sort((a, b) => (b.intimacy || 0) - (a.intimacy || 0));
    case 'name':
      return pets.sort((a, b) => a.name.localeCompare(b.name));
    default:
      return pets;
  }
}

async function pause() {
  await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('common.pressEnter')) }]);
}
