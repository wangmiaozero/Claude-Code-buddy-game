/**
 * 终局演武：混沌回忆 / 虚构叙事 / 末日幻影 + 联动展示页
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { getTeamPets } from '../../services/TeamService.js';
import { runEndgameMode } from '../../services/endgameBattleService.js';
import { mergeEndgameReport, ensureEndgamePeriod } from '../../services/endgameStateService.js';
import { buildPetShowcaseLines, buildEnemyShowcaseLines } from '../../services/showcasePageService.js';
import { createTurnRenderer, pressEnterToContinue } from './battleMenuUtils.js';
import {
  MAIN_MENU_SIGNAL,
  isMainMenuSignal,
  promptActionMenu,
  withPromptSaveContext,
} from '../menuUtils.js';
import { printDivider } from '../display.js';
import { t } from '../../i18n/index.js';

export async function showEndgameMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    let data = ensureEndgamePeriod(saveData);
    const teamPets = getTeamPets(data.team, data.pets);
    if (teamPets.length === 0) {
      console.log(chalk.red(t('common.emptyTeam')));
      await pressEnterToContinue();
      return saveData;
    }

    const es = data.endgameState;
    const em = t('warp.ui.dash');
    console.log(chalk.bold.cyan(`\n${t('title.endgame')}`));
    console.log(chalk.gray(t('endgame.periodLine', {
      period: es.periodKey || em,
      chaosStars: es.chaos?.bestStars ?? 0,
      fictionScore: es.fiction?.bestScore ?? 0,
      apoStars: es.apocalypse?.bestStars ?? 0,
    })));
    console.log(chalk.gray(t('endgame.teamLine', {
      team: teamPets.map((p, i) => `#${i + 1} ${p.name}`).join(' · '),
    })));
    printDivider();

    const sub = await promptActionMenu(t('endgame.pickContent'), [
      { name: `${t('endgame.modes.chaos.name')}  ${chalk.gray(t('endgame.modes.chaos.desc'))}`, value: 'chaos' },
      { name: `${t('endgame.modes.fiction.name')}  ${chalk.gray(t('endgame.modes.fiction.desc'))}`, value: 'fiction' },
      { name: `${t('endgame.modes.apocalypse.name')}  ${chalk.gray(t('endgame.modes.apocalypse.desc'))}`, value: 'apocalypse' },
      { name: t('endgame.linkShowPet'), value: 'show_pet' },
      { name: t('endgame.linkShowEnemy'), value: 'show_enemy' },
    ]);

    if (isMainMenuSignal(sub)) return MAIN_MENU_SIGNAL;
    if (sub === 'back') return saveData;

    if (sub === 'show_pet') {
      const pet = teamPets[0];
      const lines = buildPetShowcaseLines(pet, data.inventory, data.pets);
      console.log(chalk.cyan(lines.join('\n')));
      await pressEnterToContinue();
      return data;
    }
    if (sub === 'show_enemy') {
      const { enemyId } = await inquirer.prompt([{ type: 'input', name: 'enemyId', message: t('endgame.enemyIdPrompt'), default: 'slime' }]);
      if (isMainMenuSignal(enemyId)) return MAIN_MENU_SIGNAL;
      console.log(chalk.cyan(buildEnemyShowcaseLines(String(enemyId).trim()).join('\n')));
      await pressEnterToContinue();
      return data;
    }

    const renderTurn = createTurnRenderer();
    const result = await runEndgameMode(sub, data, teamPets, renderTurn);
    if (!result.ok) {
      console.log(chalk.red(result.message || t('endgame.fail')));
      await pressEnterToContinue();
      return data;
    }

    printEndgameSettlement(result.report);
    let next = {
      ...data,
      player: { ...data.player, resources: result.newResources || data.player.resources },
      pets: result.updatedPets || data.pets,
    };
    next = mergeEndgameReport(next, result.report);
    await withPromptSaveContext(() => next, pressEnterToContinue);
    return next;
  });
}

function printEndgameSettlement(report) {
  if (!report) return;
  const em = t('warp.ui.dash');
  const label = report.label || report.mode || t('endgame.defaultLabel');
  const win = report.win ?? report.cleared ?? false;
  const stars = report.stars ?? 0;

  console.log(chalk.bold.hex('#FFD700')(`\n${t('endgame.settleHeader', { label })}`));
  console.log(
    `${t('endgame.resultPrefix')}${win ? chalk.green(t('endgame.clear')) : chalk.red(t('endgame.noclear'))}`,
  );

  if (stars > 0) {
    console.log(t('endgame.starsLine', { n: stars }));
  }

  if (report.mode === 'chaos') {
    console.log(t('endgame.totalTurns', { v: report.totalTurns ?? em }));
    if (report.goldBonus) console.log(chalk.yellow(t('endgame.goldBonus', { n: report.goldBonus })));
  } else if (report.mode === 'fiction') {
    console.log(t('endgame.fictionDmg', {
      dmg: report.fictionDamage ?? 0,
      th: report.threshold ?? em,
    }));
    const key = `endgame.fictionWinReason.${report.winReason || 'none'}`;
    const reason = t(key);
    const resolved = reason === key ? t('endgame.fictionWinReason.none') : reason;
    console.log(t('endgame.victoryType', { reason: resolved }));
    if (report.goldAwarded) console.log(chalk.yellow(t('endgame.goldAwarded', { n: report.goldAwarded })));
  } else if (report.mode === 'apocalypse') {
    console.log(t('endgame.apocTurns', { v: report.turns ?? em }));
  }

  printDivider();
}
