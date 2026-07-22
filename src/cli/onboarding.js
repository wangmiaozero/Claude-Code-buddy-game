/**
 * 新手引导流程：开拓者起名 → 直接获得 4 只随机宠物并入队
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import { printBanner, colorPetRarity, printDivider } from './display.js';
import { createPlayer, createPet, createSaveDataFromPets } from '../models/SaveData.js';
import { runOnboardingGuide } from './onboardingGuide.js';
import { pickStarterTemplates, rollStarterRarity, rollPersonality } from './onboardingPets.js';
import { applyOnboardingStarterPack } from './onboardingStarterPack.js';
import { getSeriesLabel, getUnitSubLabel } from '../utils/seriesLabel.js';
import { t, setLang } from '../i18n/index.js';
import { getDisplayUnitName } from '../i18n/displayUnits.js';

/**
 * 运行新手引导，返回初始存档数据
 */
export async function runOnboarding() {
  console.clear();
  printBanner();

  // ── 语言选择（在输入名字之前） ──
  const { lang } = await inquirer.prompt([{
    type: 'list',
    name: 'lang',
    message: t('onboarding.selectLang'),
    choices: [
      { name: t('onboarding.langZh'), value: 'zh' },
      { name: t('onboarding.langEn'), value: 'en' },
    ],
  }]);
  setLang(lang);

  console.log(chalk.bold.cyan(`${t('onboarding.welcome')}\n`));
  console.log(chalk.white(t('onboarding.intro1')));
  console.log(chalk.white(t('onboarding.intro2')));
  console.log(chalk.gray(`\n${t('onboarding.localSave')}\n`));
  printDivider();

  const { playerName } = await inquirer.prompt([{
    type: 'input',
    name: 'playerName',
    message: t('onboarding.enterName'),
    validate: (v) => v.trim().length > 0 ? true : t('onboarding.nameEmpty'),
    filter: (v) => v.trim(),
  }]);

  console.log(chalk.green(`\n${t('onboarding.hello', { name: playerName })}`));
  console.log(chalk.white(`${t('onboarding.summoning')}\n`));

  const spinner = ora(t('onboarding.summoningSpinner')).start();
  await sleep(1200);

  const templates = pickStarterTemplates(4);
  const pets = templates.map((template) => {
    const rarity = rollStarterRarity();
    const personality = rollPersonality();
    return createPet(template, template.name, rarity, personality);
  });

  spinner.succeed(t('onboarding.summonDone'));
  await sleep(400);

  console.log(chalk.bold.cyan(`\n${t('onboarding.yourTeam')}`));
  for (const pet of pets) {
    const tpl = templates.find(tp => tp.id === pet.speciesId);
    const seriesLabel = getSeriesLabel(tpl);
    const subLabel = getUnitSubLabel(pet, tpl);
    console.log(
      chalk.gray(' · ') +
      `${colorPetRarity(pet)} ${chalk.cyan(getDisplayUnitName(pet))} ` +
      chalk.gray(`(${seriesLabel} · ${subLabel})`)
    );
  }
  console.log();

  const player = createPlayer(playerName);
  let saveData = createSaveDataFromPets(player, pets);
  // 写入语言选择到存档
  saveData = { ...saveData, settings: { ...saveData.settings, language: lang } };
  saveData = applyOnboardingStarterPack(saveData);

  printDivider();
  console.log(chalk.bold.green(`\n${t('onboarding.teamReady')}`));
  console.log(chalk.gray(t('onboarding.equipHint')));
  console.log();

  await sleep(800);

  return runOnboardingGuide(saveData);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
