/**
 * 战斗 CLI 颜色语义（星铁式：一眼区分阵营 / 技能类型 / 资源 / 状态）
 * 仅作 chalk 组合，业务逻辑不引用本文件外的战斗计算。
 */

import chalk from 'chalk';

export const BT = {
  allyName: chalk.cyan.bold,
  allyDim: chalk.cyan,
  enemyName: chalk.red.bold,
  enemyDim: chalk.red,
  summon: chalk.hex('#7FFFD4'),
  path: chalk.magenta,
  skillName: chalk.white.bold,
  normalAtk: chalk.gray,
  skillActive: chalk.blue,
  ultimate: chalk.hex('#FFD700').bold,
  ultimatePrime: chalk.bgHex('#8B0000').hex('#FFF3B0').bold,
  ultimateCallout: chalk.bgHex('#5A189A').hex('#FFF3B0').bold,
  skillVoice: chalk.bgHex('#0B5394').hex('#EAF6FF').bold,
  techniqueVoice: chalk.bgHex('#14532D').hex('#E9FFEF').bold,
  victoryVoice: chalk.bgHex('#1B5E20').hex('#FFF7CC').bold,
  talent: chalk.hex('#DDA0DD'),
  followUp: chalk.hex('#00CED1').bold,
  summonTag: chalk.hex('#98FB98'),
  heal: chalk.green,
  shield: chalk.hex('#AFEEEE'),
  damage: chalk.white,
  crit: chalk.hex('#FFD700'),
  breakWeak: chalk.hex('#FFD700'),
  toughness: chalk.yellow,
  dot: chalk.hex('#FF6347'),
  debuff: chalk.hex('#DA70D6'),
  buff: chalk.green,
  sp: chalk.blue.bold,
  energy: chalk.hex('#87CEFA'),
  timeline: chalk.hex('#B0C4DE'),
  timelineHead: chalk.bold.hex('#E6E6FA'),
  ultInterrupt: chalk.hex('#FF1493').bold,
  phase: chalk.bold.gray,
  win: chalk.green.bold,
  lose: chalk.red.bold,
  resource: chalk.gray,
  headerBar: chalk.bold.cyan,
};

export function tagLine(tag, body, colorFn = chalk.gray) {
  return colorFn(`${tag}${body}`);
}
