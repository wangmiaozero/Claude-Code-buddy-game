/**
 * 新闻热搜子菜单
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import { printDivider } from '../display.js';
import {
  NEWS_PLATFORM_ORDER,
  fetchNewsList,
  getNewsPlatformLabel,
  renderNewsList,
} from '../../services/NewsService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice, withPromptSaveContext } from '../menuUtils.js';
import { t } from '../../i18n/index.js';

export async function handleNews(saveData, pet) {
  return withPromptSaveContext(() => saveData, async () => {
    while (true) {
      console.log(chalk.bold.cyan(`\n${t('news.title')}`));
      console.log(chalk.gray(t('news.sourceCount', { count: NEWS_PLATFORM_ORDER.length })));
      printDivider();

    const { platform } = await inquirer.prompt([{
      type: 'list',
      name: 'platform',
      message: t('news.chooseSource'),
      choices: [
        ...NEWS_PLATFORM_ORDER.map(key => ({
          name: `🔥  ${getNewsPlatformLabel(key)}`,
          value: key,
        })),
        { name: '← 返回', value: 'back' },
        mainMenuChoice(),
      ],
    }]);

    if (isMainMenuSignal(platform)) return MAIN_MENU_SIGNAL;
    if (platform === 'back') return saveData;

    await viewNewsPlatform(platform, pet);

      await pressEnterToContinue();
    }
  });
}

async function viewNewsPlatform(platform, pet) {
  const label = getNewsPlatformLabel(platform);
  const spinner = ora(t('news.loading', { name: pet.name, label })).start();

  try {
    const rows = await fetchNewsList(platform);
    spinner.stop();
    console.log();
    console.log(renderNewsList(rows, label));
    console.log(chalk.gray(`\n  ${t('news.ready', { name: pet.name })}`));
  } catch (error) {
    spinner.fail(t('news.failed', { label, message: error.message }));
  }
}

async function pressEnterToContinue() {
  await inquirer.prompt([{
    type: 'input',
    name: '_',
    message: chalk.gray(t('news.pressEnter')),
  }]);
}
