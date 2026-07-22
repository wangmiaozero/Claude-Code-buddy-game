/**
 * 装备 UI 共享渲染工具
 */

import chalk from 'chalk';
import Table from 'cli-table3';
import { RELIC_SETS, SLOT_NAMES, STAT_NAMES, LC_TEMPLATES, getLCPassiveDesc, getRelicSetName } from '../logic/Equipment.js';
import { calcEquipmentStats, getEquippedRelics, getEquippedLightCone, calcSetBonuses } from '../logic/EquipManager.js';
import { scoreRelicDetailed, detectPetRole } from '../services/RelicService.js';

export function colorStars(stars) {
  const n = Number(stars) || 0;
  if (n === 5) return chalk.yellow(`${n}星`);
  if (n === 4) return chalk.magenta(`${n}星`);
  return chalk.blue(`${n}星`);
}

export function fmtStat(key, value) {
  const name = STAT_NAMES[key] || key;
  const isPct = key.endsWith('_pct') || ['crit_rate','crit_dmg','elem_dmg','effect_hit','effect_res','gold_bonus','exp_bonus'].includes(key);
  const valStr = isPct ? `${value.toFixed(1)}%` : `${Math.round(value)}`;
  return `${name}: ${chalk.yellow(valStr)}`;
}

export function fmtRelic(relic, options = false) {
  const opts = typeof options === 'boolean' ? { equipped: options } : (options || {});
  const tag = opts.equipped ? chalk.green(' [已装备]') : '';
  const occupant = !opts.equipped && opts.occupantName ? chalk.yellow(` [${opts.occupantName}已装备]`) : '';
  const lock = relic.locked ? chalk.red(' 🔒') : '';
  return `${colorStars(relic.stars)} ${chalk.bold(getRelicSetName(relic.setId))} · ${SLOT_NAMES[relic.slot]} Lv.${relic.level}${tag}${occupant}${lock}`;
}

export function sortRelicChoices(relics, currentId = null) {
  return [...relics].sort((a, b) => {
    if (a.id === currentId) return -1;
    if (b.id === currentId) return 1;
    const timeDiff = (b.createdAt || 0) - (a.createdAt || 0);
    if (timeDiff !== 0) return timeDiff;
    const starDiff = (b.stars || 0) - (a.stars || 0);
    if (starDiff !== 0) return starDiff;
    const levelDiff = (b.level || 0) - (a.level || 0);
    if (levelDiff !== 0) return levelDiff;
    return (a.name || '').localeCompare(b.name || '', 'zh-CN');
  });
}

export function printRelicDetail(relic, petRole = null) {
  console.log(chalk.bold(`\n${colorStars(relic.stars)} ${getRelicSetName(relic.setId)} · ${SLOT_NAMES[relic.slot]}`));
  console.log(`  等级：${chalk.yellow(relic.level)}/15   ${relic.locked ? chalk.red('🔒 已锁定') : chalk.gray('未锁定')}`);

  if (petRole) {
    const { score, tier, breakdown } = scoreRelicDetailed(relic, petRole);
    const tierColor = { S: chalk.yellow, A: chalk.green, B: chalk.cyan, C: chalk.gray, D: chalk.red }[tier] || chalk.gray;
    console.log(`  评分：${tierColor(`${tier}档`)} ${chalk.gray(`(${score}分  主${breakdown.main}+副${breakdown.sub}+强化${breakdown.level}+星级${breakdown.star})`)}`);
  }

  console.log(`  主属性：${fmtStat(relic.mainStat.key, relic.mainStat.value)}`);
  console.log('  副词条：');
  for (const sub of relic.subStats) {
    console.log(`    · ${fmtStat(sub.key, sub.value)} ${chalk.gray(`(强化${sub.rolls}次)`)}`);
  }
  const set = RELIC_SETS[relic.setId];
  if (set) {
    console.log(chalk.gray(`  套装：${set.name}`));
    console.log(chalk.gray(`    2件：${set.bonus2?.desc || '无'}`));
    console.log(chalk.gray(`    4件：${set.bonus4?.desc || '无'}`));
  }
}

export function printRelicCompare(current, candidate) {
  const table = new Table({
    head: [chalk.gray('属性'), chalk.cyan('当前'), chalk.yellow('候选'), chalk.white('变化')],
    colWidths: [14, 18, 18, 14],
    style: { border: ['gray'] },
  });

  const allKeys = [
    current?.mainStat?.key,
    candidate?.mainStat?.key,
    ...(current?.subStats || []).map(s => s.key),
    ...((candidate?.subStats || []).map(s => s.key)),
  ].filter(Boolean);

  const getVal = (relic, key) => {
    if (!relic) return 0;
    if (relic.mainStat.key === key) return relic.mainStat.value;
    return relic.subStats.find(s => s.key === key)?.value || 0;
  };

  let upgrades = 0, downgrades = 0;
  for (const key of new Set(allKeys)) {
    const cur = getVal(current, key);
    const cand = getVal(candidate, key);
    const diff = cand - cur;
    let diffStr;
    if (diff > 0) { diffStr = chalk.green(`▲ +${diff.toFixed(1)}`); upgrades++; }
    else if (diff < 0) { diffStr = chalk.red(`▼ ${diff.toFixed(1)}`); downgrades++; }
    else { diffStr = chalk.gray('—'); }
    const isPct = key.endsWith('_pct') || ['crit_rate','crit_dmg','elem_dmg','effect_hit','effect_res','gold_bonus','exp_bonus'].includes(key);
    const fmt = v => v ? (isPct ? `${v.toFixed(1)}%` : `${Math.round(v)}`) : chalk.gray('—');
    table.push([STAT_NAMES[key] || key, fmt(cur), fmt(cand), diffStr]);
  }
  console.log(table.toString());
  if (upgrades > 0 || downgrades > 0) {
    const upStr  = upgrades   > 0 ? chalk.green(`${upgrades} 项提升`) : '';
    const dnStr  = downgrades > 0 ? chalk.red(`${downgrades} 项下降`) : '';
    console.log('  ' + [upStr, dnStr].filter(Boolean).join('  '));
  }
}

export function printEquipStats(pet, inventory) {
  const { stats } = calcEquipmentStats(pet, inventory);
  const relics = getEquippedRelics(pet, inventory);
  const lightCone = getEquippedLightCone(pet, inventory);
  const { bonuses } = calcSetBonuses(relics);

  console.log(chalk.bold.cyan('\n── 装备属性加成 ──'));
  for (const [key, val] of Object.entries(stats)) {
    if (val) console.log(`  ${fmtStat(key, val)}`);
  }
  if (bonuses.length) {
    console.log(chalk.bold('\n套装效果：'));
    for (const b of bonuses) console.log(chalk.green(`  ✦ ${b.setName} ${b.pieces}件：${b.desc}`));
  }
  if (lightCone) {
    const passiveName = LC_TEMPLATES[lightCone.templateId]?.passive?.name || '光锥被动';
    const passiveDesc = getLCPassiveDesc(lightCone);
    if (passiveDesc) {
      console.log(chalk.bold('\n光锥被动：'));
      console.log(chalk.magenta(`  ✦ ${passiveName}：${passiveDesc}`));
    }
  }
}
