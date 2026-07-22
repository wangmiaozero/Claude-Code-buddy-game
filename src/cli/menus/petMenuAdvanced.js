/**
 * 宠物进阶操作：进化 / 突破 / 觉醒
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { printSuccess, printError, printEvolution, colorRarity, colorPetRarity } from '../display.js';
import { EvolutionService } from '../../services/EvolutionService.js';
import {
  getBreakthroughInfo, breakthrough,
  checkAwakeningCondition, awaken,
  getAwakeningPassive, BREAKTHROUGH_STAGES,
} from '../../services/BreakthroughService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu } from '../menuUtils.js';
import { t } from '../../i18n/index.js';

export async function handleEvolve(saveData, pet) {
  const { canEvolve, missing, nextRarity } = EvolutionService.check(pet);

  if (!canEvolve) {
    if (missing[0]?.includes('最高稀有度') || missing[0]?.includes('max rarity')) {
      printSuccess(t('petAdv.maxRarity'));
    } else {
      printError(t('petAdv.evolveNotMet'));
      missing.forEach(m => console.log(chalk.red(`  · ${m}`)));
    }
    return saveData;
  }

  const crystalCost = EvolutionService.getCrystalCost(pet.rarity);
  console.log(chalk.cyan(`\n${t('petAdv.evolveReady')}`));
  console.log(t('petAdv.evolveFrom', { from: colorPetRarity(pet), to: colorRarity(nextRarity) }));
  if (crystalCost > 0) {
    console.log(chalk.yellow(t('petAdv.evolveCost', { cost: crystalCost, have: saveData.player.resources.crystals || 0 })));
  }

  const { confirm } = await inquirer.prompt([{
    type: 'confirm', name: 'confirm', message: t('petAdv.evolveConfirm'), default: true,
  }]);
  if (!confirm) return saveData;

  const result = EvolutionService.evolve(pet, saveData.player.resources);
  if (!result.success) { printError(result.message); return saveData; }

  printEvolution(pet.name, result.oldRarity, result.newRarity);
  console.log(chalk.cyan(result.message));

  return {
    ...saveData,
    pets: saveData.pets.map(p => p.id === pet.id ? result.updatedPet : p),
    player: { ...saveData.player, resources: result.newResources },
  };
}

export async function handleBreakthrough(saveData, pet) {
  const { stage, next, maxStage } = getBreakthroughInfo(pet);
  const awakening = getAwakeningPassive(pet);

  console.log(chalk.bold.cyan(`\n${t('petAdv.breakTitle')}`));
  console.log(t('petAdv.breakStage', { stage: chalk.yellow(stage), max: maxStage }));
  if (stage > 0) {
    const cur = BREAKTHROUGH_STAGES.find(s => s.stage === stage);
    console.log(chalk.green(`  ${t('petAdv.breakCurrent', { desc: cur.desc })}`));
  }
  if (awakening) {
    console.log(chalk.magenta(`  ${t('petAdv.awakePassive', { name: awakening.name, desc: awakening.desc })}`));
  }
  console.log();

  const choices = [];
  if (next) {
    const r = saveData.player.resources;
    const costStr = Object.entries(next.cost)
      .map(([k, v]) => {
        const have = r[k] || 0;
        return `${t(`petAdv.mat${k.charAt(0).toUpperCase() + k.slice(1)}`)} ${have >= v ? chalk.yellow(`${have}/${v}`) : chalk.red(`${have}/${v}`)}`;
      })
      .join('  ');
    choices.push({
      name: `${t('petAdv.breakTo', { stage: stage + 1 })}  ${chalk.gray(next.desc)}  ${costStr}`,
      value: 'breakthrough',
    });
  } else {
    choices.push({ name: chalk.gray(t('petAdv.breakMax')), value: 'none', disabled: true });
  }

  if (!awakening) {
    const stats = { levelBossWins: pet.levelBossWins || 0, chainWins: pet.chainWins || 0 };
    const { eligible, reason } = checkAwakeningCondition(pet, saveData.inventory, stats);
    const r = saveData.player.resources;
    const coreHave = r.awakeningCores || 0;
    const label = eligible
      ? `${t('petAdv.awakeBtn')}  ${chalk.gray(t('petAdv.awakeCost'))}  ${coreHave >= 1 ? chalk.yellow(`${t('res.awakeningCores')} ${coreHave}`) : chalk.red(`${t('res.awakeningCores')} ${coreHave}/1`)}`
      : `${t('petAdv.awakeBtn')}  ${chalk.gray(`(${reason})`)}`;
    choices.push({ name: label, value: 'awaken', disabled: !eligible || coreHave < 1 });
  } else {
    choices.push({ name: chalk.gray(t('petAdv.awaked')), value: 'none2', disabled: true });
  }

  choices.push({ name: '← 返回', value: 'back' });

  const action = await promptActionMenu(t('common.selectAction'), choices.filter(c => !c.disabled));
  if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
  if (action === 'back' || action === 'none' || action === 'none2') return saveData;

  if (action === 'breakthrough') {
    const result = breakthrough(pet, saveData.player.resources);
    if (!result.success) { printError(result.message); return saveData; }
    printSuccess(result.message);
    return {
      ...saveData,
      pets: saveData.pets.map(p => p.id === pet.id ? result.updatedPet : p),
      player: { ...saveData.player, resources: result.newResources },
    };
  }

  if (action === 'awaken') {
    const stats = { levelBossWins: pet.levelBossWins || 0, chainWins: pet.chainWins || 0 };
    const result = awaken(pet, saveData.player.resources, saveData.inventory, stats);
    if (!result.success) { printError(result.message); return saveData; }
    printSuccess(result.message);
    console.log(chalk.magenta(`  ${t('petAdv.awakeResult', { desc: result.passive.desc })}`));
    return {
      ...saveData,
      pets: saveData.pets.map(p => p.id === pet.id ? result.updatedPet : p),
      player: { ...saveData.player, resources: result.newResources },
    };
  }

  return saveData;
}
