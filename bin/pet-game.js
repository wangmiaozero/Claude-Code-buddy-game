#!/usr/bin/env node
/**
 * pet-game 入口文件
 */

import { program } from 'commander';
import chalk from 'chalk';
import { LocalStorage } from '../src/storage/LocalStorage.js';
import { runOnboarding } from '../src/cli/onboarding.js';
import { runMainMenu } from '../src/cli/menus/mainMenu.js';
import { persistPromptSaveContext } from '../src/cli/menuUtils.js';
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
const bootSaveData = await bootStorage.load({ readOnly: true });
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
      const storage = new LocalStorage(getSavePath(getActiveSaveProfileName()));
      if (await storage.delete()) console.log(chalk.green(t('cli.resetDone')));
      else process.exitCode = 1;
    } else {
      console.log(chalk.gray(t('cli.cancelled')));
    }
  });

await program.parseAsync();

async function startGame(options = {}) {
  const storage = new LocalStorage(getSavePath(getActiveSaveProfileName()));
  const usingDevProfile = isLocalDevWarpProfile();

  let saveData;
  try {
    saveData = await storage.load();
  } catch (err) {
    console.error(chalk.red(`存档读取失败：${err.message}`));
    console.error(`已停止启动以保护存档：${storage.getPath()}`);
    process.exitCode = 1;
    return;
  }

  if (isLocalDevWarpProfile()) {
    saveData = createWarpLaneDevSave();
    if (!await storage.save(saveData)) {
      process.exitCode = 1;
      return;
    }
    setLang(saveData.settings?.language || 'zh');
    console.clear();
    printBanner();
    console.log(chalk.yellow('已加载跃迁四角色验证档（WANGMIAO_DEV_PROFILE=wangmiao_warp）'));
    console.log(chalk.gray(`测试存档：${storage.getPath()}\n`));
  } else if (!saveData) {
    console.log(chalk.yellow('No save found. / 未检测到存档。'));
    // 新玩家：运行引导（语言在 onboarding 内选择并写入存档）
    saveData = await runOnboarding();
    setLang(saveData.settings?.language || 'zh');
    if (!await storage.save(saveData)) {
      process.exitCode = 1;
      return;
    }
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
    saveData = OfflineRewardService.collectOfflineTime(saveData);

    // 恢复体力
    saveData = ResourceService.settleStaminaRegen(saveData);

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

  // 游戏运行期间 Ctrl+C 保存当前最深层菜单中的进度。
  process.once('SIGINT', async () => {
    console.log(chalk.yellow(`\n\n${t('common.savingExit')}`));
    const saved = await persistPromptSaveContext();
    process.exit(saved ? 0 : 1);
  });

  // 进入主菜单
  await runMainMenu(saveData, storage);
}
