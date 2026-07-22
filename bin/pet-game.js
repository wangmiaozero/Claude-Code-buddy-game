#!/usr/bin/env node
/**
 * pet-game 入口文件
 */

import { program } from 'commander';
import chalk from 'chalk';
import { LocalStorage } from '../src/storage/LocalStorage.js';
import { runOnboarding } from '../src/cli/onboarding.js';
import { runMainMenu } from '../src/cli/menus/mainMenu.js';
import { printBanner } from '../src/cli/display.js';
import { OfflineRewardService } from '../src/services/OfflineRewardService.js';
import { ResourceService } from '../src/services/ResourceService.js';
import { getSavePath } from '../src/utils/path.js';
import { loadPackageJson } from '../src/utils/package.js';
import { createWarpLaneDevSave } from '../src/utils/devProfileWarp.js';
import { CatchupService } from '../src/services/CatchupService.js';
import { isDevSeedRuntimeAllowed } from '../src/utils/devRuntime.js';
import { setLang, t } from '../src/i18n/index.js';

const pkg = loadPackageJson();
const DEV_PROFILE_ENV = 'WANGMIAO_DEV_PROFILE';
const DEV_PROFILE_WARP = 'wangmiao_warp';

function isLocalDevWarpProfile() {
  return process.env[DEV_PROFILE_ENV] === DEV_PROFILE_WARP && isDevSeedRuntimeAllowed();
}

function getActiveSaveProfileName() {
  return isLocalDevWarpProfile() ? 'wangmiao-warp-dev' : '';
}

const bootStorage = new LocalStorage(getSavePath(getActiveSaveProfileName()));
const bootSaveData = await bootStorage.load();
setLang(bootSaveData?.settings?.language || 'zh');

program
  .name(pkg.name)
  .description(t('cli.desc'))
  .version(pkg.version, '-v, --version', t('cli.versionDesc'));

program
  .command('play', { isDefault: true })
  .alias('p')
  .description(t('cli.playDesc'))
  .option('--debug', t('cli.debugDesc'))
  .action(async (options) => {
    await startGame(options);
  });

program
  .command('save-path')
  .description(t('cli.savePathDesc'))
  .action(() => {
    console.log(chalk.cyan(t('cli.savePathLabel')) + getSavePath(getActiveSaveProfileName()));
  });

program
  .command('reset')
  .description(t('cli.resetDesc'))
  .action(async () => {
    const { default: inquirer } = await import('inquirer');
    const { confirm } = await inquirer.prompt([{
      type: 'confirm',
      name: 'confirm',
      message: chalk.red(t('cli.resetConfirm')),
      default: false,
    }]);
    if (confirm) {
      const storage = new LocalStorage();
      await storage.delete();
      console.log(chalk.green(t('cli.resetDone')));
    } else {
      console.log(chalk.gray(t('cli.cancelled')));
    }
  });

program.parse();

async function startGame(options = {}) {
  const storage = new LocalStorage(getSavePath(getActiveSaveProfileName()));
  const usingDevProfile = isLocalDevWarpProfile();

  // 处理 Ctrl+C 优雅退出
  process.on('SIGINT', async () => {
    console.log(chalk.yellow(`\n\n${t('common.savingExit')}`));
    process.exit(0);
  });

  let saveData = await storage.load();

  if (isLocalDevWarpProfile()) {
    saveData = createWarpLaneDevSave();
    await storage.save(saveData);
    setLang(saveData.settings?.language || 'zh');
    console.clear();
    printBanner();
    console.log(chalk.yellow('已加载跃迁四角色验证档（WANGMIAO_DEV_PROFILE=wangmiao_warp）'));
    console.log(chalk.gray(`测试存档：${storage.getPath()}\n`));
  } else if (!saveData) {
    console.log(chalk.yellow('No valid save found (if upgraded from an old version, legacy save was backed up; start a new save in this version). / 未检测到有效存档（若曾从旧版本升级，旧档已备份，需本版本新档）。'));
    // 新玩家：运行引导（语言在 onboarding 内选择并写入存档）
    saveData = await runOnboarding();
    setLang(saveData.settings?.language || 'zh');
    await storage.save(saveData);
  } else {
    // 老玩家：从存档读取语言
    setLang(saveData.settings?.language || 'zh');
    console.clear();
    printBanner();
    const pet = saveData.pets?.find(p => p.id === saveData.activePetId);
    if (pet) {
      console.log(chalk.cyan(t('player.welcomeBack', { name: saveData.player.name })));
      console.log(chalk.white(t('player.waitingPet', { name: pet.name })));
      console.log();
    }

    // 标记有挂机收益待领取
    if (saveData.lastExitTime) {
      saveData = { ...saveData, offlineRewardPending: true };
    }

    // 恢复体力
    if (saveData.lastExitTime) {
      saveData = {
        ...saveData,
        player: {
          ...saveData.player,
          resources: ResourceService.regenStamina(saveData.player.resources, saveData.lastExitTime),
        },
      };
    }

    // 回流补给
    const catchup = CatchupService.checkEligibility(saveData);
    if (catchup.eligible) {
      const result = CatchupService.claimCatchup(saveData);
      console.log(chalk.bold.yellow(`\n${t('player.catchupWelcome', { days: catchup.absentDays })}\n`));
      console.log(CatchupService.formatRewards(result.rewards));
      console.log();
      saveData = result.updatedSaveData;
      await storage.save(saveData);
    }
  }

  if (options.debug) {
    saveData = { ...saveData, settings: { ...saveData.settings, debug: true } };
    console.log(chalk.gray('[DEBUG 模式已开启]'));
  }
  if (usingDevProfile) {
    console.log(chalk.gray(`[DEV TEST PROFILE] 使用独立测试存档：${storage.getPath()}`));
  }

  // 进入主菜单
  await runMainMenu(saveData, storage);
}
