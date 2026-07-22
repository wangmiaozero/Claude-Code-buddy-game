/**
 * 新手引导阶段式教程
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { printDivider } from './display.js';
import { t } from '../i18n/index.js';

function buildStages() {
  return [
    {
      title: t('onboarding.guide.stage1.title'),
      lines: [
        t('onboarding.guide.stage1.line1'),
        '',
        `${chalk.yellow(t('onboarding.guide.stage1.feed'))} — ${t('onboarding.guide.stage1.feedDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage1.train'))} — ${t('onboarding.guide.stage1.trainDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage1.chat'))} — ${t('onboarding.guide.stage1.chatDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage1.evolve'))} — ${t('onboarding.guide.stage1.evolveDesc')}`,
        '',
        t('onboarding.guide.stage1.line7'),
      ],
    },
    {
      title: t('onboarding.guide.stage2.title'),
      lines: [
        t('onboarding.guide.stage2.line1'),
        '',
        `${chalk.yellow(t('onboarding.guide.stage2.normal'))} — ${t('onboarding.guide.stage2.normalDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage2.elite'))} — ${t('onboarding.guide.stage2.eliteDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage2.chain'))} — ${t('onboarding.guide.stage2.chainDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage2.boss'))} — ${t('onboarding.guide.stage2.bossDesc')}`,
        '',
        t('onboarding.guide.stage2.line7'),
        t('onboarding.guide.stage2.line8'),
      ],
    },
    {
      title: t('onboarding.guide.stage3.title'),
      lines: [
        t('onboarding.guide.stage3.line1'),
        '',
        `${chalk.yellow(t('onboarding.guide.stage3.relic'))} — ${t('onboarding.guide.stage3.relicDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage3.lightcone'))} — ${t('onboarding.guide.stage3.lightconeDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage3.material'))} — ${t('onboarding.guide.stage3.materialDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage3.tower'))} — ${t('onboarding.guide.stage3.towerDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage3.event'))} — ${t('onboarding.guide.stage3.eventDesc')}`,
        '',
        t('onboarding.guide.stage3.line7'),
      ],
    },
    {
      title: t('onboarding.guide.stage4.title'),
      lines: [
        t('onboarding.guide.stage4.line1'),
        '',
        `${chalk.yellow(t('onboarding.guide.stage4.relic'))} — ${t('onboarding.guide.stage4.relicDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage4.lightcone'))} — ${t('onboarding.guide.stage4.lightconeDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage4.trace'))} — ${t('onboarding.guide.stage4.traceDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage4.enhance'))} — ${t('onboarding.guide.stage4.enhanceDesc')}`,
        '',
        t('onboarding.guide.stage4.line7'),
      ],
    },
    {
      title: t('onboarding.guide.stage5.title'),
      lines: [
        t('onboarding.guide.stage5.line1'),
        '',
        `${chalk.yellow(t('onboarding.guide.stage5.supply'))} — ${t('onboarding.guide.stage5.supplyDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage5.relic'))} — ${t('onboarding.guide.stage5.relicDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage5.lightcone'))} — ${t('onboarding.guide.stage5.lightconeDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage5.boss'))} — ${t('onboarding.guide.stage5.bossDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage5.merchant'))} — ${t('onboarding.guide.stage5.merchantDesc')}`,
        '',
        t('onboarding.guide.stage5.line7'),
      ],
    },
    {
      title: t('onboarding.guide.stage6.title'),
      lines: [
        t('onboarding.guide.stage6.line1'),
        '',
        `${chalk.yellow(t('onboarding.guide.stage6.checkin'))} — ${t('onboarding.guide.stage6.checkinDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage6.fortune'))} — ${t('onboarding.guide.stage6.fortuneDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage6.daily'))} — ${t('onboarding.guide.stage6.dailyDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage6.offline'))} — ${t('onboarding.guide.stage6.offlineDesc')}`,
        `${chalk.yellow(t('onboarding.guide.stage6.mail'))} — ${t('onboarding.guide.stage6.mailDesc')}`,
        '',
        t('onboarding.guide.stage6.line7'),
      ],
    },
  ];
}

export async function runOnboardingGuide(saveData) {
  const stages = buildStages();
  console.log(chalk.bold.cyan(`\n${t('onboarding.guide.intro1')}`));
  console.log(chalk.gray(`${t('onboarding.guide.intro2')}\n`));

  for (let i = 0; i < stages.length; i++) {
    const stage = stages[i];
    printDivider();
    console.log(chalk.bold.cyan(`\n${stage.title}  (${i + 1}/${stages.length})\n`));
    for (const line of stage.lines) {
      console.log(`  ${line}`);
    }
    console.log();

    const { action } = await inquirer.prompt([{
      type: 'list', name: 'action', message: t('onboarding.guide.action'),
      choices: [
        { name: t('common.continue'), value: 'next' },
        { name: t('onboarding.guide.skipAll'), value: 'skip' },
      ],
    }]);

    if (action === 'skip') break;
  }

  printDivider();
  console.log(chalk.bold.green(`\n${t('onboarding.guide.finish')}\n`));

  return { ...saveData, onboardingCompleted: true };
}
