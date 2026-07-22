/**
 * 光锥强化：批量 / 一键拉满（从 lightConeMenu 拆出）
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import {
  LC_MAX_ENHANCE_LEVEL, calcLCEnhanceCost, calcLCEnhancedStats, enhanceLightCone,
} from '../logic/Equipment.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice } from '../cli/menuUtils.js';
import { colorStars } from './equipUtils.js';

function maxAffordableLevel(lc, curLevel, dust, gold) {
  for (let lv = LC_MAX_ENHANCE_LEVEL; lv > curLevel; lv--) {
    const c = calcLCEnhanceCost(lc, lv);
    if (dust >= c.relicDust && gold >= c.gold) return lv;
  }
  return curLevel;
}

export async function handleEnhanceLightCone(saveData) {
  const lcs = saveData.inventory?.lightCones || [];
  const enhanceable = lcs.filter(l => (l.level ?? l.enhanceLevel ?? 1) < LC_MAX_ENHANCE_LEVEL);
  if (!enhanceable.length) { console.log(chalk.yellow('所有光锥已达最高强化等级')); return saveData; }

  const { lcId } = await inquirer.prompt([{
    type: 'list', name: 'lcId', message: '选择要强化的光锥：',
    choices: [
      ...enhanceable.map(lc => {
        const cur = lc.level ?? lc.enhanceLevel ?? 1;
        const enhanced = calcLCEnhancedStats(lc);
        return { name: `${colorStars(lc.stars)} ${lc.name}  Lv.${chalk.cyan(cur)}/${LC_MAX_ENHANCE_LEVEL}  HP ${enhanced.hp} ATK ${enhanced.atk} DEF ${enhanced.def}`, value: lc.id };
      }),
      { name: '← 取消', value: 'cancel' },
      mainMenuChoice(),
    ],
  }]);
  if (isMainMenuSignal(lcId)) return MAIN_MENU_SIGNAL;
  if (lcId === 'cancel') return saveData;

  const lc = enhanceable.find(l => l.id === lcId);
  const curLevel = lc.level ?? lc.enhanceLevel ?? 1;
  let resources = saveData.player.resources;
  let dust = resources.relicDust || 0;
  let gold = resources.gold || 0;

  const { batchMode } = await inquirer.prompt([{
    type: 'list',
    name: 'batchMode',
    message: `强化方式（当前 Lv.${curLevel}）：`,
    choices: [
      { name: '+1 级', value: '1' },
      { name: '+10 级', value: '10' },
      { name: '升到材料允许的最高等级', value: 'afford' },
      { name: '一键拉满 Lv.80（材料须足）', value: 'max' },
      { name: '← 取消', value: 'back' },
    ],
  }]);
  if (isMainMenuSignal(batchMode)) return MAIN_MENU_SIGNAL;
  if (batchMode === 'back') return saveData;

  let targetLevel = curLevel;
  if (batchMode === '1') targetLevel = Math.min(LC_MAX_ENHANCE_LEVEL, curLevel + 1);
  else if (batchMode === '10') targetLevel = Math.min(LC_MAX_ENHANCE_LEVEL, curLevel + 10);
  else if (batchMode === 'afford') targetLevel = maxAffordableLevel(lc, curLevel, dust, gold);
  else targetLevel = LC_MAX_ENHANCE_LEVEL;

  if (targetLevel <= curLevel) {
    console.log(chalk.yellow('无法在现有材料下提升等级'));
    return saveData;
  }

  const cost = calcLCEnhanceCost(lc, targetLevel);
  if (dust < cost.relicDust || gold < cost.gold) {
    console.log(chalk.red(`资源不足！需要 遗器尘埃 ×${cost.relicDust}，金币 ×${cost.gold}`));
    return saveData;
  }

  const enhanced = enhanceLightCone(lc, targetLevel);
  const afterStats = calcLCEnhancedStats(enhanced);
  const newResources = { ...resources, relicDust: dust - cost.relicDust, gold: gold - cost.gold };
  console.log(chalk.green(`\n强化完成！${lc.name} Lv.${curLevel} → Lv.${enhanced.level ?? targetLevel}`));
  console.log(chalk.gray(`  HP ${afterStats.hp}  ATK ${afterStats.atk}  DEF ${afterStats.def}`));
  console.log(chalk.gray(`  消耗：遗器尘埃 ×${cost.relicDust}，金币 ×${cost.gold}`));

  return {
    ...saveData,
    player: { ...saveData.player, resources: newResources },
    inventory: { ...saveData.inventory, lightCones: saveData.inventory.lightCones.map(l => l.id === lcId ? enhanced : l) },
  };
}
