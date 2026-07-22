/**
 * 收藏图鉴中心主入口
 * 子模块：petDexUtils / petDexHandlers
 */

import chalk from 'chalk';
import { buildCollectionDashboard, checkAndUnlockAchievements } from '../../services/CollectionService.js';
import { getDivineContractStatus } from '../../services/DivinePetService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { t } from '../../i18n/index.js';
import { progressBar, updateCollectionViewState, pause, renderCollectionOverview } from './petDexUtils.js';
import { handlePetDex, handleMonsterDex, handleCollectionRewards, handleAchievements, handleDivineContracts } from './petDexHandlers.js';

export async function showPetDexMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    const unlockResult = checkAndUnlockAchievements(saveData.pets, saveData.achievements || {});
    if (unlockResult.newlyUnlocked.length > 0) {
      saveData = { ...saveData, achievements: unlockResult.updated };
      for (const ach of unlockResult.newlyUnlocked) {
        console.log(chalk.bold.yellow(`\n🏆 成就解锁：${ach.name} — ${ach.desc}`));
      }
    }

    const dashboard = buildCollectionDashboard(saveData);
    const { progress } = dashboard;
    const claimableRewards = dashboard.claimableRewards.length;
    const claimableAchievements = dashboard.claimableAchievements.length;
    const divineContracts = getDivineContractStatus(saveData);
    const recruitableDivines = divineContracts.filter(item => item.canRecruit).length;

    console.log(chalk.bold.cyan(`\n${t('title.collection')}`));
    console.log(chalk.gray(`宠物：${progress.total}/${progress.totalMax}  ${progressBar(progress.total, progress.totalMax, 18)}`));
    console.log(chalk.gray(`怪物：${progress.monsterSeen}/${progress.monsterMax}  ${progressBar(progress.monsterSeen, progress.monsterMax, 18)}`));
    console.log(chalk.gray(`总收藏：${progress.combinedTotal}/${progress.combinedMax}  ${progressBar(progress.combinedTotal, progress.combinedMax, 18)}`));
    console.log(chalk.gray(`系列进度：生肖 ${progress.zodiac}/${progress.zodiacMax}  萌宠 ${progress.cute}/${progress.cuteMax}  神兽 ${progress.divine}/${progress.divineMax}`));
    console.log(chalk.gray(`怪物分层：野怪 ${progress.monsterNormal}/${progress.monsterNormalMax}  精英 ${progress.monsterElite}/${progress.monsterEliteMax}  Boss ${progress.monsterBoss}/${progress.monsterBossMax}`));

    const action = await promptActionMenu(t('common.selectAction'), [
      { name: '📌 收藏总览', value: 'overview' },
      { name: `🐾 宠物图鉴  ${chalk.gray(`${progress.total}/${progress.totalMax}`)}`, value: 'pets' },
      { name: `👾 怪物图鉴  ${chalk.gray(`${progress.monsterSeen}/${progress.monsterMax}`)}`, value: 'monsters' },
      { name: `🎁 收藏奖励  ${claimableRewards > 0 ? chalk.green(`${claimableRewards} 个可领`) : chalk.gray('查看进度')}`, value: 'rewards' },
      { name: `🏆 系列成就  ${claimableAchievements > 0 ? chalk.yellow(`${claimableAchievements} 个可领`) : chalk.gray('查看成就')}`, value: 'achievements' },
      { name: `🐉 神兽契约  ${recruitableDivines > 0 ? chalk.magenta(`${recruitableDivines} 个可签`) : chalk.gray('查看条件')}`, value: 'divine' },
    ]);

    if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
    if (action === 'back') return saveData;

    saveData = updateCollectionViewState(saveData, { lastSection: action });

    if (action === 'overview') {
      renderCollectionOverview(dashboard);
      await pause();
      return showPetDexMenu(saveData);
    }

    const handlers = {
      pets: handlePetDex, monsters: handleMonsterDex,
      rewards: handleCollectionRewards, achievements: handleAchievements,
      divine: handleDivineContracts,
    };

    if (handlers[action]) {
      saveData = await handlers[action](saveData);
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
      return showPetDexMenu(saveData);
    }

    return saveData;
  });
}
