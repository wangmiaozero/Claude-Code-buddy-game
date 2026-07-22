/**
 * 战斗菜单工具函数：渲染 / 提示 / 延迟
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { printBattleLog } from '../display.js';
import { TECHNIQUE_LIST } from '../../config/techniques.config.js';
import { isMainMenuSignal, MAIN_MENU_SIGNAL } from '../menuUtils.js';
import {
  printSingleBattleBoard,
  printSettlementBoard,
} from '../battlePresentation/battleBoardPreview.js';
import { t } from '../../i18n/index.js';

export function printBattleHeader(pet, level, enemy) {
  printSingleBattleBoard(pet, level, enemy);
}

export function printSettlement(settlement, printDropsSummary) {
  printSettlementBoard(settlement, printDropsSummary);
}

export function createTurnRenderer() {
  const lineDelay = 480;
  const phaseDelay = 1500;
  const actionDelay = 950;
  const dramaticDelay = 2600;
  return async (turnLogs) => {
    for (const line of turnLogs) {
      printBattleLog([line]);
      const t = typeof line === 'string' ? line.trimStart() : '';
      if (t.includes('── 第') || /^──\s*Turn\s+\d/i.test(t) || line === '【回合结束】' || line === '【Round End】' || t.startsWith('【战斗结束】') || t.startsWith('【Battle End】')) {
        await sleep(phaseDelay);
      } else if (t.startsWith('── 行动 #') || /^──\s*Action\s*#/i.test(t)) {
        await sleep(phaseDelay);
      } else if (t.startsWith('【蓄力】') || t.startsWith('【蓄势】') || t.startsWith('【技能宣言】') || t.startsWith('【Charge】') || t.startsWith('【Build-up】') || t.startsWith('【Cast】')) {
        await sleep(dramaticDelay);
      } else if (
        t.startsWith('【行动值·插队终结技】')
        || t.startsWith('【行动值·追击补位】')
        || t.startsWith('【行动值·再动补位】')
        || t.startsWith('【行动条·插队终结技】')
        || t.startsWith('【行动条·追击补位】')
        || t.startsWith('【行动条·再动补位】')
        || (t.startsWith('【AV·') && t.includes('Queue Ult'))
        || (t.startsWith('【AV·') && (t.includes('Follow-up') || t.includes('Re-act')))
        || t.startsWith('【终结技激活】')
        || t.startsWith('【终结技施放】')
        || t.startsWith('【终结技喊话】')
        || t.startsWith('【战技喊话】')
        || t.startsWith('【秘技喊话】')
        || t.startsWith('【战斗胜利】')
        || t.startsWith('【击破】')
        || t.startsWith('【Break】')
        || t.startsWith('【韧性】')
        || t.startsWith('【Tgh】')
      ) {
        await sleep(dramaticDelay);
      } else if (t.startsWith('【我方行动】') || t.startsWith('【敌方行动】') || t.startsWith('【先手判定】') || t.startsWith('【Initiative】')) {
        await sleep(actionDelay);
      } else {
        await sleep(lineDelay);
      }
    }
  };
}

export async function pressEnterToContinue() {
  await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('common.pressEnter')) }]);
}

/**
 * 开战前秘技选择；返回 techniqueId、undefined，或 MAIN_MENU_SIGNAL
 */
export async function promptBattleTechniqueOptional(message) {
  const msg = message ?? t('battle.tech.prompt');
  const techAnswer = await inquirer.prompt([{
    name: 'techniqueId',
    type: 'list',
    message: msg,
    choices: [
      { name: t('battle.tech.none'), value: null },
      ...TECHNIQUE_LIST.map((tech) => ({
        name: `${t(`technique.${tech.id}.name`)} — ${t(`technique.${tech.id}.desc`)}`,
        value: tech.id,
      })),
    ],
    pageSize: 10,
  }]);
  if (isMainMenuSignal(techAnswer.techniqueId)) return MAIN_MENU_SIGNAL;
  return techAnswer.techniqueId || undefined;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
