/**
 * 宠物工具技能菜单
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import { printDivider, printError } from '../display.js';
import { t } from '../../i18n/index.js';
import { renderTime, calculate } from '../../services/UtilityService.js';
import { fetchLocationInfo, renderLocationInfo, fetchWeatherInfo, renderWeatherInfo } from '../../services/LocationService.js';
import {
  addTodayEatChoice,
  getTodayEatChoices,
  pickTodayEat,
  removeTodayEatChoice,
} from '../../services/TodayEatService.js';
import { handleStocks } from './stockMenu.js';
import { handleNews } from './newsMenu.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';

export async function showUtilityMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    const pet = saveData.pets.find(p => p.id === saveData.activePetId);
    if (!pet) return saveData;

    console.log(chalk.bold.cyan(`\n── ${t('utility.title', { name: pet.name })} ──`));
    printDivider();

    const skill = await promptActionMenu(t('utility.chooseSkill'), [
      { name: t('utility.time'), value: 'time' },
      { name: t('utility.calc'), value: 'calc' },
      { name: t('utility.eat'), value: 'eat' },
      { name: t('utility.stocks'), value: 'stocks' },
      { name: t('utility.news'), value: 'news' },
      { name: t('utility.location'), value: 'location' },
    ]);

    if (isMainMenuSignal(skill)) return MAIN_MENU_SIGNAL;
    if (skill === 'back') return saveData;

    if (skill === 'time') {
      console.log();
      console.log(renderTime(pet.name));
    } else if (skill === 'calc') {
      saveData = await handleCalculator(saveData, pet);
    } else if (skill === 'eat') {
      saveData = await handleTodayEat(saveData, pet);
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    } else if (skill === 'stocks') {
      saveData = await handleStocks(saveData, pet);
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    } else if (skill === 'news') {
      saveData = await handleNews(saveData, pet);
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    } else if (skill === 'location') {
      saveData = await handleLocation(saveData, pet);
    }

    await pressEnterToContinue();
    return showUtilityMenu(saveData);
  });
}

// ── 计算器 ──────────────────────────────────────────────────────────────────

async function handleCalculator(saveData, pet) {
  console.log(chalk.bold.cyan(`\n${t('utility.calcTitle')}`));
  console.log(chalk.gray(t('utility.calcHint')));
  printDivider();

  while (true) {
    const { expr } = await inquirer.prompt([{
      type: 'input',
      name: 'expr',
      message: chalk.cyan(t('utility.calcPrompt')),
    }]);

    if (expr.trim().toLowerCase() === 'q' || expr.trim() === '') break;

    const { result, error } = calculate(expr);
    if (error) {
      printError(error);
    } else {
      console.log(
        chalk.gray(`  ${expr} = `) + chalk.bold.yellow(
          Number.isInteger(result) ? result : result.toFixed(6).replace(/\.?0+$/, '')
        )
      );
      console.log(chalk.gray(t('utility.calcPetSays', { name: pet.name })));
    }
  }

  return saveData;
}

// ── 今天吃什么 ──────────────────────────────────────────────────────────────

async function handleTodayEat(saveData, pet) {
  return withPromptSaveContext(() => saveData, async () => {
    while (true) {
      const choices = getTodayEatChoices(saveData);
      console.log(chalk.bold.cyan(`\n${t('utility.eatTitle')}`));
      console.log(chalk.gray(t('utility.eatCurrent', { choices: choices.join(' / ') })));
      console.log(chalk.gray(t('utility.eatMinHint')));
      printDivider();

      const action = await promptActionMenu(t('utility.eatAction'), [
        { name: t('utility.eatPick'), value: 'pick' },
        { name: t('utility.eatAdd'), value: 'add' },
        { name: t('utility.eatRemove'), value: 'remove' },
      ]);

      if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
      if (action === 'back') return saveData;

      if (action === 'pick') {
        const result = pickTodayEat(saveData);
        if (!result.ok) {
          printError(result.reason);
        } else {
          console.log();
          console.log(chalk.bold.yellow(t('utility.eatResult', { name: result.picked })));
          console.log(chalk.gray(t('utility.eatPetSays', { name: pet.name })));
        }
        continue;
      }

      if (action === 'add') {
        const { name } = await inquirer.prompt([{
          type: 'input',
          name: 'name',
          message: t('utility.eatAddPrompt'),
          validate: (value) => value.trim() ? true : t('utility.eatAddEmpty'),
          filter: (value) => value.trim(),
        }]);
        const result = addTodayEatChoice(saveData, name);
        if (!result.added) printError(result.reason);
        else {
          saveData = result.saveData;
          console.log(chalk.green(t('utility.eatAdded', { name: result.name })));
        }
        continue;
      }

      if (action === 'remove') {
        const current = getTodayEatChoices(saveData);
        if (current.length <= 2) {
          printError(t('utility.eatRemoveMin'));
          continue;
        }
        const { target } = await inquirer.prompt([{
          type: 'list',
          name: 'target',
          message: t('utility.eatRemovePrompt'),
          choices: [...current.map(item => ({ name: item, value: item })), { name: t('utility.eatBack'), value: 'back' }],
        }]);
        if (target === 'back') continue;
        const result = removeTodayEatChoice(saveData, target);
        if (!result.removed) printError(result.reason);
        else {
          saveData = result.saveData;
          console.log(chalk.green(t('utility.eatRemoved', { name: result.name })));
        }
      }
    }
  });
}

// ── 定位 ────────────────────────────────────────────────────────────────────

async function handleLocation(saveData, pet) {
  const spinner = ora(t('utility.locating', { name: pet.name })).start();

  try {
    const location = await fetchLocationInfo();
    spinner.stop();
    console.log();
    console.log(renderLocationInfo(location));

    const cityId = location?.id || process.env.CODELIFE_WEATHER_LOCATION;
    if (cityId) {
      const weatherSpinner = ora(t('utility.weather', { name: pet.name })).start();
      try {
        const weather = await fetchWeatherInfo(cityId);
        weatherSpinner.stop();
        console.log(renderWeatherInfo(weather));
      } catch {
        weatherSpinner.fail(t('utility.weatherFail'));
      }
    }

    console.log(chalk.gray(t('utility.locationPetSays', { name: pet.name })));
  } catch (error) {
    spinner.fail(t('utility.locationFail', { msg: error.message }));
  }

  return saveData;
}

// ── 工具 ────────────────────────────────────────────────────────────────────

async function pressEnterToContinue() {
  await inquirer.prompt([{
    type: 'input',
    name: '_',
    message: chalk.gray(t('utility.pressEnter')),
  }]);
}
