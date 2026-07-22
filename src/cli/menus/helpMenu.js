/**
 * 游戏内帮助菜单
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { getHelpTopics } from '../../i18n/getHelpTopics.js';
import { printDivider } from '../display.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { t } from '../../i18n/index.js';

export async function showHelpMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    const HELP_TOPICS = getHelpTopics();
    const topicChoices = Object.entries(HELP_TOPICS).map(([key, topic]) => ({
      name: `  ${topic.title}`,
      value: key,
    }));

    const action = await promptActionMenu(chalk.bold(t('help.topics')), topicChoices);
    if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
    if (action === 'back') return saveData;

    const topic = HELP_TOPICS[action];
    if (!topic) return saveData;

    console.log(chalk.bold.cyan(`\n── ${topic.title} ──`));
    for (const section of topic.sections) {
      console.log(chalk.yellow(`\n${section.subtitle}`));
      for (const line of section.lines) {
        console.log(chalk.white(`  ${line}`));
      }
    }
    console.log();
    printDivider();

    await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('common.pressEnter')) }]);
    return showHelpMenu(saveData);
  });
}
