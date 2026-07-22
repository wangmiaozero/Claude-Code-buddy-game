/**
 * 战斗日志终端输出：统一颜色语义，业务层只产出纯文本行
 */

import chalk from 'chalk';
import { BT } from './battleChalkTheme.js';

// 标签匹配辅助函数
function matchesTag(line, zhTag, enTag) {
  if (Array.isArray(zhTag)) {
    return zhTag.some(t => line.startsWith(t)) || (enTag && line.startsWith(enTag));
  }
  return line.startsWith(zhTag) || (enTag && line.startsWith(enTag));
}

function matchesAnyTag(line, ...tags) {
  return tags.some(tag => {
    if (typeof tag === 'string') return line.startsWith(tag);
    if (tag instanceof RegExp) return tag.test(line);
    return false;
  });
}

/**
 * @param {string|string[]} logs
 */
export function printBattleLog(logs) {
  const arr = Array.isArray(logs) ? logs : [logs];
  for (const line of arr) {
    if (line == null) continue;
    const s = `${line}`;
    if (!s.trim()) continue;
    printBattleLine(s);
  }
}

function printUltimateCallout(line) {
  const body = line.replace(/^【终结技喊话】/, '').replace(/^\[Ultimate Voice\]/, '').trim();
  console.log('');
  console.log(BT.ultimateCallout(` ✦✦✦ ${body} ✦✦✦ `));
  console.log('');
}

function printVoiceCallout(line, labelPattern, colorFn) {
  const body = line.replace(labelPattern, '').trim();
  console.log('');
  console.log(colorFn(` ✦✦✦ ${body} ✦✦✦ `));
  console.log('');
}

export function printBattleLine(line) {
  const trimmed = line.trimStart();

  // 回合标题
  if ((line.includes('── 第') && line.includes('回合')) || /^──\s*Turn\s+\d+/i.test(line)) {
    console.log(`\n${chalk.bold.cyan(line)}`);
    return;
  }

  // 行动标题
  if (trimmed.match(/^──\s*(行动|Action)\s*#/)) {
    console.log(`\n${BT.headerBar(trimmed)}`);
    return;
  }

  // 战斗结束
  if (matchesTag(line, '【战斗结束】', '【Battle End】')) {
    const win = (line.includes('获胜') && !line.includes('敌方获胜'))
      || (line.startsWith('【Battle End】') && !/Foes win|Enemies win/i.test(line) && (line.includes('Allies win') || !/vs\.|战成|draw/i.test(line) && /wins[,.，]/.test(line)));
    const draw = line.includes('平局') || /战成平局|,\s*draw|Draw\b.*actions/i.test(line);
    console.log(draw ? chalk.bold.yellow(line) : win ? BT.win(line) : BT.lose(line));
    return;
  }

  // 插队终结技
  if (matchesAnyTag(line, '【行动值·插队终结技】', '【行动条·插队终结技】', '【AV·Queue Ult')) {
    console.log(BT.ultInterrupt(`⚡ ${line}`));
    return;
  }

  // 追击和再动
  if (matchesAnyTag(line, '【行动值·追击补位】', '【行动值·再动补位】', '【行动条·追击补位】', '【行动条·再动补位】', '【AV·Follow-up', '【AV·Re-act')) {
    console.log(BT.followUp(`↯ ${line}`));
    return;
  }

  // 拉条
  if (matchesTag(line, '【拉条】', '【Advance】')) {
    console.log(BT.timelineHead(`▲ ${line}`));
    return;
  }

  // 推条
  if (matchesTag(line, '【推条】', '【Delay】')) {
    console.log(BT.timeline(`▼ ${line}`));
    return;
  }

  // 行动值
  if (matchesAnyTag(line, '【行动值·', '【行动条·', /^【AV·(?!Queue Ult)/)) {
    console.log(BT.timeline(line));
    return;
  }

  // 时间轴
  if (matchesTag(line, '【时间轴】', '【Timeline】')) {
    console.log(BT.timeline(`⏱ ${line}`));
    return;
  }

  // 即将行动
  if (matchesTag(line, '【即将行动】', '【Up next】')) {
    console.log(BT.timelineHead(`⏭ ${line}`));
    return;
  }

  // 我方战况
  if (matchesTag(line, '【我方战况】', '【Allies】')) {
    console.log(BT.allyDim(`  ${line}`));
    return;
  }

  // 敌方战况
  if (matchesAnyTag(line, '【敌方战况】', '【Foe】', '【Foes】')) {
    console.log(BT.enemyDim(`  ${line}`));
    return;
  }

  // 资源
  if (matchesTag(line, '【资源】', '【SP】')) {
    console.log(BT.sp(`  ${line}`));
    return;
  }

  // 战况
  if (matchesTag(line, '【战况】', '【State】')) {
    console.log(BT.resource(`  ${line}`));
    return;
  }

  // 我方行动
  if (matchesTag(line, '【我方行动】', '【Ally Action】')) {
    console.log(BT.allyName(`▶ ${line}`));
    return;
  }

  // 敌方行动
  if (matchesTag(line, '【敌方行动】', '【Foe Action】')) {
    console.log(BT.enemyName(`◀ ${line}`));
    return;
  }

  // 回合结束
  if (line === '【回合结束】' || line === '【Round End】') {
    console.log(BT.phase(line));
    return;
  }

  // 先手判定
  if (matchesTag(line, '【先手判定】', '【Initiative】')) {
    console.log(BT.energy(`⇄ ${line}`));
    return;
  }

  // 蓄力
  if (matchesTag(line, '【蓄力】', '【Charge】')) {
    console.log(BT.ultimate(`  ★ ${line}`));
    return;
  }

  // 终结技激活
  if (matchesTag(line, '【终结技激活】', '【Ultimate Prime】')) {
    printVoiceCallout(line, /^【终结技激活】|^\[Ultimate Prime\]/, BT.ultimatePrime);
    return;
  }

  // 终结技施放
  if (matchesTag(line, '【终结技施放】', '【Ultimate Cast】')) {
    printVoiceCallout(line, /^【终结技施放】|^\[Ultimate Cast\]/, BT.ultimateCallout);
    return;
  }

  // 终结技喊话
  if (matchesTag(line, '【终结技喊话】', '[Ultimate Voice]')) {
    printUltimateCallout(line);
    return;
  }

  // 战技喊话
  if (matchesTag(line, '【战技喊话】', '[Skill Voice]')) {
    printVoiceCallout(line, /^【战技喊话】|^\[Skill Voice\]/, BT.skillVoice);
    return;
  }

  // 秘技喊话
  if (matchesTag(line, '【秘技喊话】', '[Technique Voice]')) {
    printVoiceCallout(line, /^【秘技喊话】|^\[Technique Voice\]/, BT.techniqueVoice);
    return;
  }

  // 战斗胜利
  if (matchesTag(line, '【战斗胜利】', '[Victory Voice]')) {
    printVoiceCallout(line, /^【战斗胜利】|^\[Victory Voice\]/, BT.victoryVoice);
    return;
  }

  // 蓄势
  if (matchesTag(line, '【蓄势】', '【Build-up】')) {
    console.log(BT.skillActive(`  ◆ ${line}`));
    return;
  }
  if (line.startsWith('【起手】') || line.startsWith('【Ready】')) {
    console.log(BT.buff(`  ◇ ${line}`));
    return;
  }
  if (line.startsWith('【技能宣言】') || line.startsWith('【Cast】')) {
    console.log(BT.skillName(`  ➤ ${line}`));
    return;
  }
  if (line.startsWith('【状态】') || line.startsWith('【Status】')) {
    console.log(BT.debuff(`  ${line}`));
    return;
  }
  if (line.startsWith('【冷却】') || line.startsWith('【CD】')) {
    console.log(BT.resource(`  ${line}`));
    return;
  }
  if (line.startsWith('【韧性】') || line.startsWith('【Tgh】')) {
    console.log(BT.toughness(`  ${line}`));
    return;
  }
  if (line.startsWith('【击破】') || line.startsWith('【击破·') || line.startsWith('【Break】')) {
    console.log(BT.breakWeak(`  ✧ ${line}`));
    return;
  }
  if (line.startsWith('【韧性恢复】')) {
    console.log(BT.toughness(`  ${line}`));
    return;
  }
  if (line.startsWith('【DoT')) {
    console.log(BT.dot(`  ${line}`));
    return;
  }
  if (line.startsWith('【引爆】') || line.startsWith('【Detonate】')) {
    console.log(BT.dot(`  💥 ${line}`));
    return;
  }
  if (line.startsWith('【能量】') || line.startsWith('【Energy】')) {
    console.log(BT.energy(`  ${line}`));
    return;
  }
  if (line.startsWith('【战技点·') || line.startsWith('【SP·')) {
    console.log(BT.sp(`  ${line}`));
    return;
  }
  if (line.startsWith('【秘技') || line.startsWith('[Technique]') || /^\[Tech·/.test(line)) {
    console.log(BT.talent(`  ${line}`));
    return;
  }
  if (line.startsWith('【遣将】') || line.startsWith('【湍流】') || line.startsWith('【Command】')) {
    console.log(chalk.hex('#AAA').italic(`  ${line}`));
    return;
  }
  if (line.startsWith('【忆灵】') || line.startsWith('【神君】') || (line.startsWith('【') && line.includes('Lightning Lord'))) {
    console.log(BT.summonTag(`  ${line}`));
    return;
  }
  if (line.startsWith('【敌方召唤】')) {
    console.log(BT.enemyDim(`  ${line}`));
    return;
  }
  if (line.startsWith('↺')) {
    console.log(BT.enemyDim(line));
    return;
  }
  if (line.startsWith('☠')) {
    console.log(BT.lose(`  ${line}`));
    return;
  }

  if (line.includes('【追加攻击·神君】') || (line.includes('【Add-on: Lord】'))) {
    console.log(BT.summon(`  ${line}`));
    return;
  }
  if (line.includes('暴击') || line.includes('【暴击') || line.includes('CRIT') || line.includes('【CRIT')) {
    console.log(BT.crit(`  ${line}`));
    return;
  }
  if (line.includes('克制！') || line.includes('【克制') || line.includes('【ADVT')) {
    console.log(BT.breakWeak(`  ${line}`));
    return;
  }
  if (line.includes('被克制') || line.includes('【DISADVT')) {
    console.log(BT.debuff(`  ${line}`));
    return;
  }
  if ((line.includes('恢复了') && line.includes('生命值')) || (line.includes('restores') && line.includes('HP'))) {
    console.log(BT.heal(`  ${line}`));
    return;
  }
  if ((line.includes('护盾') && (line.includes('获得') || line.includes('吸收'))) || (line.includes('Shld') && (line.includes('gains') || line.includes('absorbs')))) {
    console.log(BT.shield(`  ${line}`));
    return;
  }
  if (line.includes('提升了') || line.includes('降低了') || line.includes('increased') || line.includes('reduced')) {
    console.log(line.includes('降低') || line.includes('reduced') ? BT.debuff(`  ${line}`) : BT.buff(`  ${line}`));
    return;
  }
  if ((line.includes('恢复了') && line.includes('MP')) || (line.includes('restores') && line.includes('MP'))) {
    console.log(BT.energy(`  ${line}`));
    return;
  }
  if ((line.includes('造成') && line.includes('伤害')) || (line.includes('deals') && line.includes('damage'))) {
    console.log(BT.damage(`  ⚔ ${line}`));
    return;
  }
  if ((line.includes('倒下了') || line.toLowerCase().includes('fallen')) && !line.startsWith('☠')) {
    console.log(BT.lose(`  ☠ ${line}`));
    return;
  }
  if (line.includes('战斗超时') || line.includes('timed out') && line.toLowerCase().includes('battle')) {
    console.log(chalk.bold.yellow(line));
    return;
  }
  if (line.match(/使用.*(炎狱|海啸|神圣裁决|暗影湮灭|神话爆发|地狱火暴|虚空崩塌|绝对零度|混沌新星|时间停止)/)) {
    console.log(BT.ultimate(` ★ ${line}`));
    return;
  }

  if (line.startsWith('【流派·')) {
    const isWeak = line.includes('击破') || line.includes('Break');
    console.log(isWeak ? BT.breakWeak(`  ${line}`) : BT.buff(`  ${line}`));
    return;
  }

  console.log(chalk.white(`  ${line}`));
}
