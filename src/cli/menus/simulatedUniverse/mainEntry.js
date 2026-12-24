/**
 * 模拟宇宙 — 主入口菜单
 */
import chalk from 'chalk';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext } from '../../menuUtils.js';
import { pressEnterToContinue } from '../battleMenuUtils.js';
import { printDivider } from '../../display.js';
import { getTeamPets } from '../../../services/TeamService.js';
import { ResourceService } from '../../../services/ResourceService.js';
import { addExpForPet } from '../../../core/experience.js';
import { addPlayerExp, calcPlayerBattleExp } from '../../../services/PlayerProgressionService.js';
import { buildPetExpFractions } from '../../../services/petExpShare.js';
import { t } from '../../../i18n/index.js';
import {
  ensureSuPeriod, addWeeklyScore, recordRunComplete,
  setActiveRun, clearActiveRun, claimMilestone,
} from '../../../services/simulatedUniverse/StateService.js';
import { createRun, getRunSummary, aggregateRunBuffs } from '../../../services/simulatedUniverse/RunService.js';
import { aggregateCurioEffects } from '../../../services/simulatedUniverse/CurioService.js';
import { calculateClearReward } from '../../../services/simulatedUniverse/RewardService.js';
import { getClaimableMilestones, WEEKLY_SCORE_MILESTONES } from '../../../config/simulatedUniverse/rewards.js';
import { promptPathSelection, promptDifficultySelection } from './blessingPicker.js';
import { runLoop } from './runLoop.js';
import { printRunStatus } from './displayHelpers.js';

function resName(k) {
  return t(`res.${k}`) || k;
}

export async function showSimUniverseMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    let data = ensureSuPeriod(saveData);
    const teamPets = getTeamPets(data.team, data.pets);
    if (teamPets.length === 0) {
      console.log(chalk.red(t('common.emptyTeam')));
      await pressEnterToContinue();
      return saveData;
    }

    const su = data.simUniverseState;
    const em = t('warp.ui.dash');
    console.log(chalk.bold.hex('#7B68EE')(`\n${t('title.simUniverse')}`));
    console.log(chalk.gray(t('su.periodLine', {
      period: su.periodKey || em,
      ws: su.weeklyScore || 0,
      tr: su.totalRuns || 0,
      bw: su.bestWorldReached || 0,
    })));
    console.log(chalk.gray(t('endgame.teamLine', { team: teamPets.map((p, i) => `#${i + 1} ${p.name}`).join(' · ') })));
    printDivider();

    // 检查是否有进行中的 run
    const hasActiveRun = !!su.activeRun;

    const choices = [];
    if (hasActiveRun) {
      choices.push({ name: chalk.yellowBright(t('su.continue')), value: 'continue' });
    }
    choices.push(
      { name: t('su.new'), value: 'new' },
      { name: t('su.weekly'), value: 'weekly' },
      { name: t('su.records'), value: 'records' },
    );

    const action = await promptActionMenu(t('su.pickAction'), choices);
    if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
    if (action === 'back') return data;

    if (action === 'new' || action === 'continue') {
      return handleExploration(data, teamPets, action === 'continue');
    }
    if (action === 'weekly') return handleWeeklyRewards(data);
    if (action === 'records') { printRecords(su); await pressEnterToContinue(); return data; }
    return data;
  });
}

async function handleExploration(data, teamPets, isContinue) {
  let su = data.simUniverseState;
  let run;

  if (isContinue && su.activeRun) {
    run = su.activeRun;
  } else {
    // 1) 难度（v1.0.60 新增）
    const diffPick = await promptDifficultySelection();
    if (diffPick.signal === MAIN_MENU_SIGNAL) return MAIN_MENU_SIGNAL;
    if (diffPick.signal === 'back') return data;

    // 2) 命途
    const { pathId, signal } = await promptPathSelection();
    if (signal === MAIN_MENU_SIGNAL) return MAIN_MENU_SIGNAL;
    if (signal === 'back') return data;

    const curioEffects = {};
    run = createRun(pathId, curioEffects, { difficultyId: diffPick.difficultyId });
  }

  // 进入 run 循环
  const result = await runLoop(run, teamPets, data);
  if (result.signal === MAIN_MENU_SIGNAL) {
    // 保存进度
    su = setActiveRun(su, result.run);
    return { ...data, simUniverseState: su };
  }

  // run 结束
  const worldsCleared = result.run.nodeMap.worlds.filter(w => w.nodes.every(n => n.completed)).length;
  const bossCleared = result.completed || false;

  su = clearActiveRun(su);
  su = recordRunComplete(su, worldsCleared, bossCleared);

  // 通关奖励（包含难度倍乘）
  const curioEffects = aggregateCurioEffects(result.run.curios);
  const clearReward = calculateClearReward(worldsCleared, bossCleared, curioEffects, {
    difficultyId: result.run.difficultyId,
  });
  su = addWeeklyScore(su, (result.run.totalSuPoints || 0) + clearReward.suPoints);

  const runSummary = getRunSummary(result.run);
  console.log(chalk.bold.hex('#FFD700')(`\n${t('su.settleTitle')}`));
  console.log(
    `${t('su.label.diff')}${chalk.hex('#FF7F50')(runSummary.difficultyLabel)}  ${t('su.label.path')}${chalk.cyan(result.run.chosenPath)}`,
  );
  console.log(t('su.settleLine2', {
    w: worldsCleared,
    b: bossCleared ? t('su.bossY') : t('su.bossN'),
  }));
  console.log(t('su.settleLine3', { bless: result.run.blessings.length, curio: result.run.curios.length }));
  console.log(chalk.yellow(t('su.clearReward', {
    g: clearReward.gold, e: clearReward.exp, j: clearReward.crystals, p: clearReward.suPoints,
  })));
  if (clearReward.items.length > 0) {
    for (const item of clearReward.items) {
      console.log(chalk.hex('#FF69B4')(t('su.planarLine', { name: item.planarSetName || t('su.unknown'), slot: item.slot })));
    }
  }

  // 发放奖励
  let resources = ResourceService.add(data.player.resources, {
    gold: clearReward.gold,
    crystals: clearReward.crystals,
  });
  // 位面饰品进背包
  let inventory = { ...data.inventory };
  const rewardItems = [...(result.run.rewardItems || []), ...clearReward.items];
  if (rewardItems.length > 0) {
    inventory = { ...inventory, relics: [...(inventory.relics || []), ...rewardItems] };
  }

  const totalExp = (result.run.rewardExp || 0) + clearReward.exp;
  const fractions = buildPetExpFractions(teamPets);
  const petMap = new Map(teamPets.map((pet, i) => {
    const { newTotalExp, newLevel } = addExpForPet(pet, Math.floor(totalExp * fractions[i]));
    return [pet.id, { ...pet, totalExp: newTotalExp, level: newLevel }];
  }));
  const progression = addPlayerExp(data.player.playerTotalExp || 0, calcPlayerBattleExp(totalExp));
  const next = {
    ...data,
    simUniverseState: su,
    pets: data.pets.map(pet => petMap.get(pet.id) || pet),
    player: { ...data.player, resources, playerTotalExp: progression.newTotalExp, playerLevel: progression.newLevel },
    inventory,
  };
  await withPromptSaveContext(() => next, pressEnterToContinue);
  return next;
}

async function handleWeeklyRewards(data) {
  const su = data.simUniverseState;
  console.log(chalk.bold.hex('#00CED1')(`\n${t('su.weeklyTitle')}`));
  console.log(
    t('su.weeklyCapPrefix') + chalk.bold(su.weeklyScore || 0) + t('su.weeklyCapSuffix'),
  );
  printDivider();

  for (const [i, m] of WEEKLY_SCORE_MILESTONES.entries()) {
    const claimed = (su.claimedMilestones || []).includes(i);
    const reached = (su.weeklyScore || 0) >= m.score;
    const status = claimed ? chalk.gray(t('su.m.claimed')) : reached ? chalk.green(t('su.m.ready')) : chalk.dim(t('su.m.miss'));
    const rewardStr = Object.entries(m.reward).map(([k, v]) => `${resName(k)}×${v}`).join(' ');
    console.log(`  ${m.score}` + t('su.scoreUnit') + ' ' + status + t('su.milestoneSep') + chalk.gray(rewardStr));
  }

  const claimable = getClaimableMilestones(su.weeklyScore || 0, su.claimedMilestones || []);
  if (claimable.length > 0) {
    const pick = await promptActionMenu(t('su.claimMenu'), [
      { name: t('su.claimAll', { n: claimable.length }), value: 'claim_all' },
    ]);
    if (isMainMenuSignal(pick)) return MAIN_MENU_SIGNAL;
    if (pick === 'claim_all') {
      let newSu = { ...su };
      let resources = { ...data.player.resources };
      for (const m of claimable) {
        const result = claimMilestone(newSu, m.index);
        newSu = result.suState;
        resources = ResourceService.add(resources, m.reward);
        console.log(chalk.green(t('su.claimedOne', { score: m.score })));
      }
      const next = { ...data, simUniverseState: newSu, player: { ...data.player, resources } };
      await withPromptSaveContext(() => next, pressEnterToContinue);
      return next;
    }
  }
  await pressEnterToContinue();
  return data;
}

function printRecords(su) {
  console.log(chalk.bold.cyan(`\n${t('su.recTitle')}`));
  console.log(t('su.recRuns', { n: su.totalRuns || 0 }));
  console.log(t('su.recWorld', { n: su.bestWorldReached || 0 }));
  console.log(t('su.recBoss', { b: su.bestBossCleared ? t('su.bossY') : t('su.bossN') }));
  console.log(t('su.recWeekly', { n: su.weeklyScore || 0 }));
}
