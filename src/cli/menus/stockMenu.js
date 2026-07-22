/**
 * 股票行情子菜单
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import { printError, printSuccess, printInfo } from '../display.js';
import {
  fetchStock,
  renderStock,
  parseStockCode,
} from '../../services/UtilityService.js';
import { DEFAULT_STOCKS } from '../../config/stocks.config.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';

export async function handleStocks(saveData, pet) {
  return withPromptSaveContext(() => saveData, async () => {
    if (!saveData.stocks || saveData.stocks.length === 0) {
      saveData = { ...saveData, stocks: [...DEFAULT_STOCKS] };
    }

    while (true) {
      console.log(chalk.bold.cyan(`\n── 股票行情 ──`));
      console.log(chalk.gray(`  自选列表（${saveData.stocks.length} 只）`));

    const stockChoices = saveData.stocks.map(s => ({
      name: `  📊  ${chalk.cyan(s.name.padEnd(8))}  ${chalk.gray(s.code)}`,
      value: s.code,
    }));

    const action = await promptActionMenu('选择操作：', [
      ...stockChoices,
      { name: '  ➕  添加自选股', value: '__add__' },
      { name: '  ➖  删除自选股', value: '__remove__' },
    ]);

    if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
    if (action === 'back') break;

    if (action === '__add__') {
      saveData = await addStock(saveData);
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    } else if (action === '__remove__') {
      saveData = await removeStock(saveData);
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    } else {
      await viewStock(action, pet);
    }
    }

    return saveData;
  });
}

async function viewStock(code, pet) {
  const spinner = ora(`${pet.name} 正在查询行情`).start();
  try {
    const parts = await fetchStock(code);
    spinner.stop();
    if (!parts || !parts[1]) {
      printError('未获取到行情数据，请检查代码是否正确');
      return;
    }
    console.log();
    console.log(renderStock(parts));
    console.log(chalk.gray(`\n  ${pet.name}：「数据已更新！」`));
  } catch (e) {
    spinner.fail('行情获取失败：' + e.message);
  }
}

async function addStock(saveData) {
  const { input } = await inquirer.prompt([{
    type: 'input',
    name: 'input',
    message: chalk.cyan('输入股票代码（如 600519 或 sh600519）：'),
    validate: v => v.trim().length > 0 || '代码不能为空',
  }]);

  const code = parseStockCode(input.trim());
  if (saveData.stocks.some(s => s.code === code)) {
    printInfo('该股票已在自选列表中');
    return saveData;
  }

  const spinner = ora('正在验证股票代码').start();
  try {
    const parts = await fetchStock(code);
    spinner.stop();
    if (!parts || !parts[1]) {
      printError('未找到该股票，请确认代码是否正确');
      return saveData;
    }
    const name = parts[1] || code;
    printSuccess(`已添加：${name}（${code}）`);
    return { ...saveData, stocks: [...saveData.stocks, { code, name }] };
  } catch (e) {
    spinner.fail('验证失败：' + e.message);
    return saveData;
  }
}

async function removeStock(saveData) {
  if (saveData.stocks.length === 0) {
    printInfo('自选列表为空');
    return saveData;
  }

  const { code } = await inquirer.prompt([{
    type: 'list',
    name: 'code',
    message: '选择要删除的股票：',
    choices: [
      ...saveData.stocks.map(s => ({
        name: `${s.name}  ${chalk.gray(s.code)}`,
        value: s.code,
      })),
      { name: '← 取消', value: '__cancel__' },
      mainMenuChoice(),
    ],
  }]);

  if (isMainMenuSignal(code)) return MAIN_MENU_SIGNAL;
  if (code === '__cancel__') return saveData;

  const removed = saveData.stocks.find(s => s.code === code);
  printSuccess(`已从自选列表移除：${removed?.name || code}`);
  return { ...saveData, stocks: saveData.stocks.filter(s => s.code !== code) };
}
