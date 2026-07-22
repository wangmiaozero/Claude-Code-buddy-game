/**
 * 邮箱菜单
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { formatMailItemReward, formatMailRewardLine, MailService } from '../../services/MailService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice, withPromptSaveContext } from '../menuUtils.js';
import { t } from '../../i18n/index.js';

function resLabel(key) {
  return t(`res.${key}`) || key;
}

export async function showMailMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    while (true) {
      console.clear();
      const mails = MailService.listMails(saveData);
      const unclaimedCount = mails.filter(mail => !mail.claimed).length;

      console.log(chalk.bold.cyan(`\n${t('title.mail')}\n`));
      console.log(chalk.gray(t('mail.unclaimed', { n: unclaimedCount })));
      console.log();

      const choices = [];

      if (unclaimedCount > 0) {
        choices.push({
          name: t('mail.claimAllLine') + ' ' + chalk.gray(t('mail.mailsParen', { n: unclaimedCount })),
          value: 'claim_all',
        });
      }

      for (const mail of mails) {
        const status = mail.claimed ? chalk.green(t('mail.claimedLabel')) : chalk.yellow(t('mail.readyLabel'));
        choices.push({
          name: `${mail.claimed ? '✓' : '✉'} ${mail.title}  ${chalk.gray(mail.subtitle)}  ${status}`,
          value: `mail:${mail.id}`,
        });
      }

      choices.push({ name: t('common.back'), value: 'back' });
      choices.push(mainMenuChoice());

      const { action } = await inquirer.prompt([{
        type: 'list',
        name: 'action',
        message: t('common.selectAction'),
        choices,
      }]);

      if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
      if (action === 'back') return saveData;

      if (action === 'claim_all') {
        const result = MailService.claimAll(saveData);
        printResult(result);
        if (result.success) saveData = result.updatedSaveData;
        await pressEnterToContinue();
        continue;
      }

      if (action.startsWith('mail:')) {
        const mailId = action.slice(5);
        const mail = mails.find(item => item.id === mailId);
        if (!mail) continue;

        console.clear();
        console.log(chalk.bold.cyan(`\n${t('mail.detailTitle')}\n`));
        console.log(chalk.bold.white(mail.title));
        console.log(chalk.gray(`${mail.subtitle} · ${mail.sentAt}`));
        console.log();
        console.log(mail.content);
        console.log();
        printRewardPreview(mail.rewardPreview);
        console.log();

        if (mail.claimed) {
          console.log(chalk.green(t('mail.claimedAlready')));
          await pressEnterToContinue();
          continue;
        }

        const { confirm } = await inquirer.prompt([{
          type: 'confirm',
          name: 'confirm',
          message: t('mail.confirmClaim'),
          default: true,
        }]);

        if (!confirm) continue;

        const result = MailService.claimMail(saveData, mailId);
        printResult(result);
        if (result.success) saveData = result.updatedSaveData;
        await pressEnterToContinue();
      }
    }
  });
}

function printRewards(rewards = {}) {
  console.log(chalk.bold(t('mail.attachments')));
  for (const [key, amount] of Object.entries(rewards)) {
    if (key === 'relics' || key === 'lightCones' || key === 'pets') continue;
    if (!amount) continue;
    console.log(chalk.gray(t('mail.rewardPlus', { label: resLabel(key), n: amount })));
  }
  for (const relic of rewards.relics || []) {
    console.log(chalk.gray(`  ${formatMailItemReward(relic)}`));
  }
  for (const lightCone of rewards.lightCones || []) {
    console.log(chalk.gray(`  ${formatMailItemReward(lightCone)}`));
  }
  for (const pet of rewards.pets || []) {
    console.log(chalk.gray(`  ${formatMailItemReward(pet)}`));
  }
}

function printResult(result) {
  if (result.success) {
    console.log(chalk.green(`\n✓ ${result.message}`));
    if (result.rewards) {
      printRewards(result.rewards);
    }
  } else {
    console.log(chalk.red(`\n✗ ${result.message}`));
  }
}

async function pressEnterToContinue() {
  await inquirer.prompt([{
    type: 'input',
    name: '_',
    message: chalk.gray(t('common.pressEnter')),
  }]);
}

function printRewardPreview(preview = []) {
  console.log(chalk.bold(t('mail.attachments')));
  for (const item of preview) {
    const line = item?.type === 'resource'
      ? `${resLabel(item.key)} +${item.amount}`
      : formatMailRewardLine(item);
    if (line) console.log(chalk.gray(`  ${line}`));
  }
}
