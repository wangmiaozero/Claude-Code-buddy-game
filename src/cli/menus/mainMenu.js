/**
 * 主菜单游戏循环
 * 子模块：mainMenuUtils
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { printBanner, printPetAscii } from '../display.js';
import { showPetMenu } from './petMenu.js';
import { showPetListMenu } from './petListMenu.js';
import { showBattleMenu } from './battleMenu.js';
import { showChatMenu } from './chatMenu.js';
import { showDailyMenu } from './dailyMenu.js';
import { showVersionMenu } from './versionMenu.js';
import { showSettingsMenu } from './settingsMenu.js';
import { showUtilityMenu } from './utilityMenu.js';
import { showBagMenu } from './bagMenu.js';
import { showPetDexMenu } from './petDexMenu.js';
import { showShopMenu } from './shopMenu.js';
import { showFortuneMenu } from './fortuneMenu.js';
import { showMailMenu } from './mailMenu.js';
import { showBossMode } from './bossModeMenu.js';
import { showHelpMenu } from './helpMenu.js';
import { showStatsMenu } from './statsMenu.js';
import { showSaveMenu } from './saveMenu.js';
import { showTeamMenu } from './teamMenu.js';
import { showEndgameMenu } from './endgameMenu.js';
import { showSimUniverseMenu } from './simulatedUniverse/index.js';
import { showWarpMenu } from './warpMenu.js';
import { showEquipmentMenu } from '../../ui/EquipmentMenu.js';
import { showProfileMenu } from './profileMenu.js';
import { showGrowthBoostMenu } from './growthBoostMenu.js';
import { ensureMenuPrompts, pushPromptSaveContext, setPromptSaveStorage } from '../menuUtils.js';
import { DailyService } from '../../services/DailyService.js';
import { ResourceService } from '../../services/ResourceService.js';
import { PetService } from '../../services/PetService.js';
import { calcLevelFromExpForPet } from '../../core/experience.js';
import { FortuneService } from '../../services/FortuneService.js';
import { MailService } from '../../services/MailService.js';
import { syncTeamWithActive, getTeamPetIds } from '../../services/TeamService.js';
import { now } from '../../utils/time.js';
import { printStatusPanel, handleOfflineReward, handleExit, autoSave, resolveNextSaveData } from './mainMenuUtils.js';
import { t, isZh, setLang } from '../../i18n/index.js';

export async function runMainMenu(saveData, storage) {
  ensureMenuPrompts();
  setLang(saveData.settings?.language || 'zh');
  setPromptSaveStorage(storage);
  const disposePromptSaveContext = pushPromptSaveContext(() => saveData);

  try {
    const { isNewDay, updatedDaily, updatedPlayer } = DailyService.checkNewDay(saveData);
    if (isNewDay) {
      const pet = saveData.pets.find(p => p.id === saveData.activePetId);
      if (pet) {
        const updatedPet = PetService.updateCompanionDays(pet, saveData.player.lastLoginDate);
        saveData = { ...saveData, pets: saveData.pets.map(p => p.id === pet.id ? updatedPet : p) };
      }
      saveData = { ...saveData, daily: updatedDaily, player: updatedPlayer };
      console.log(chalk.blue(t('common.newDay')));
    }

    while (true) {
      // 在线 + 离线体力恢复：每次循环迭代基于 lastStaminaRegenTime 结算
      const regenBase = saveData.lastStaminaRegenTime || saveData.lastExitTime;
      saveData = {
        ...saveData,
        player: { ...saveData.player, resources: ResourceService.regenStamina(saveData.player.resources, regenBase) },
        lastStaminaRegenTime: now(),
      };
      console.clear();
      printBanner();

      const pet = saveData.pets.find(p => p.id === saveData.activePetId);
      if (pet) printPetAscii(pet);

      const { level, currentExp, neededExp, progress } = pet
        ? calcLevelFromExpForPet(pet)
        : { level: 1, currentExp: 0, neededExp: 0, progress: 0 };

      const summary = DailyService.getSummary(saveData.daily, saveData.player);
      if (pet) printStatusPanel(saveData, pet, level, currentExp, neededExp, progress, summary);
      console.log();

      const offlineBadge = saveData.offlineRewardPending ? chalk.bgYellow.black(` ${t('status.hasReward')}`) : '';
      const dailyBadge   = !summary.checkedIn            ? chalk.bgRed.white(` ${t('status.notCheckedIn')}`)  : '';
      const fortuneBadge = FortuneService.hasDrawn(saveData) ? chalk.green(' ✓') : chalk.bgMagenta.white(` ${t('status.notFortune')}`);
      const mailCount = MailService.getUnclaimedCount(saveData);
      const mailBadge = mailCount > 0 ? chalk.bgYellow.black(` ${t('status.mailUnclaimed', { count: mailCount })} `) : chalk.green(' ✓');
      const pendingTasks = [
        !summary.checkedIn && t('status.todoCheckin'),
        !summary.firstChat && t('status.todoChat'),
        !summary.firstFeed && t('status.todoFeed'),
        !summary.firstTrain && t('status.todoTrain'),
      ].filter(Boolean);
      const taskBadge = pendingTasks.length > 0 ? chalk.gray(` (${t('status.pending')}${pendingTasks.join('·')})`) : chalk.green(' ✓');
      const teamCount = getTeamPetIds(saveData.team).length;

      // 构建菜单项（英文版隐藏宠物工具技能）
      const mainChoices = [
        new inquirer.Separator(chalk.gray(t('section.pet'))),
        { name: `  ${t('menu.main.pet')}   ${chalk.gray(t('menu.main.petSub'))}`, value: 'pet' },
        { name: `  ${t('menu.main.team')}   ${chalk.gray(t('menu.main.teamSub', { count: teamCount }))}`, value: 'team' },
        { name: `  ${t('menu.main.petList')}   ${chalk.gray(t('menu.main.petListSub', { count: saveData.pets.length }))}`, value: 'petlist' },
        { name: `  ${t('menu.main.equip')}   ${chalk.gray(t('menu.main.equipSub'))}`, value: 'equip_global' },
        { name: `  ${t('menu.main.collection')}   ${chalk.gray(t('menu.main.collectionSub'))}`, value: 'petdex' },
        { name: `  ${t('menu.main.chat')}`, value: 'chat' },
        new inquirer.Separator(chalk.gray(t('section.adventure'))),
        { name: `  ${t('menu.main.battle')}   ${chalk.gray(t('menu.main.battleSub'))}`, value: 'battle' },
        { name: `  ${t('menu.main.endgame')}   ${chalk.gray(t('menu.main.endgameSub'))}`, value: 'endgame' },
        { name: `  ${t('menu.main.simUniverse')}   ${chalk.gray(t('menu.main.simUniverseSub'))}`, value: 'sim_universe' },
        { name: `  ${t('menu.main.shop')}`, value: 'shop' },
        { name: `  ${t('menu.main.warp')}   ${chalk.gray(t('menu.main.warpSub'))}`, value: 'warp' },
        new inquirer.Separator(chalk.gray(t('section.daily'))),
        { name: `  ${t('menu.main.mail')}  ${mailBadge}`, value: 'mail' },
        { name: `  ${t('menu.main.fortune')}  ${chalk.gray(t('menu.main.fortuneSub'))}  ${fortuneBadge}`, value: 'fortune' },
        { name: `  ${t('menu.main.daily')}  ${dailyBadge}${taskBadge}`, value: 'daily' },
        { name: `  ${t('menu.main.offline')}  ${offlineBadge}`, value: 'offline' },
        { name: `  ${t('menu.main.bag')}`, value: 'bag' },
        new inquirer.Separator(chalk.gray(t('section.info'))),
        { name: `  ${t('menu.main.growth')}   ${chalk.gray(t('menu.main.growthSub'))}`, value: 'growth' },
        { name: `  ${t('menu.main.profile')}`, value: 'profile' },
        { name: `  ${t('menu.main.help')}`, value: 'help' },
        { name: `  ${t('menu.main.stats')}`, value: 'stats' },
        // 英文版隐藏宠物工具技能
        ...(isZh() ? [{ name: `  ${t('menu.main.utility')}   ${chalk.gray(t('menu.main.utilitySub'))}`, value: 'utility' }] : []),
        new inquirer.Separator(chalk.gray(t('section.system'))),
        { name: `  ${t('menu.main.save')}`, value: 'save_mgmt' },
        { name: `  ${t('menu.main.version')}`, value: 'version' },
        { name: `  ${t('menu.main.bossMode')}  ${chalk.gray(t('common.hotkeySuffix', { key: 'b' }))}`, value: 'boss_mode' },
        { name: `  ${t('menu.main.settings')}`, value: 'settings' },
        { name: `  ${t('menu.main.exit')}`, value: 'exit' },
      ];

      const { action } = await inquirer.prompt([{
        type: 'main-list',
        name: 'action',
        message: chalk.bold(t('common.selectAction')),
        choices: mainChoices,
      }]);

      if (action === 'exit') { await handleExit(saveData, storage); process.exit(0); }
      if (action === 'version') { await showVersionMenu(); continue; }
      if (action === 'boss_mode') { await autoSave(saveData, storage); await showBossMode(); continue; }

      const menuMap = {
        pet:      () => showPetMenu(saveData),
        team:     () => showTeamMenu(saveData),
        petlist:  () => showPetListMenu(saveData),
        equip_global: () => showEquipmentMenu(saveData),
        petdex:   () => showPetDexMenu(saveData),
        growth:   () => showGrowthBoostMenu(saveData),
        profile:  () => showProfileMenu(saveData),
        fortune:  () => showFortuneMenu(saveData),
        mail:     () => showMailMenu(saveData),
        battle:   () => showBattleMenu(saveData),
        endgame:  () => showEndgameMenu(saveData),
        sim_universe: () => showSimUniverseMenu(saveData),
        shop:     () => showShopMenu(saveData),
        warp:     () => showWarpMenu(saveData),
        utility:  () => showUtilityMenu(saveData),
        chat:     () => showChatMenu(saveData),
        bag:      () => showBagMenu(saveData),
        offline:  () => handleOfflineReward(saveData),
        daily:    () => showDailyMenu(saveData),
        settings: () => showSettingsMenu(saveData, storage),
        help:     () => showHelpMenu(saveData),
        stats:    () => showStatsMenu(saveData),
        save_mgmt: () => showSaveMenu(saveData, storage),
      };

      if (menuMap[action]) {
        saveData = await resolveNextSaveData(await menuMap[action](), saveData, storage);
        // 同步编队与 activePetId
        if (saveData.team) {
          saveData = { ...saveData, team: syncTeamWithActive(saveData.team, saveData.activePetId, saveData.pets) };
        }
      }

      await autoSave(saveData, storage);
    }
  } finally {
    disposePromptSaveContext();
  }
}
