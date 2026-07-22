/**
 * 宠物羁绊展示
 */

import chalk from 'chalk';
import { calcBonds, getAllBondRules } from '../../services/BondService.js';
import { PET_TEMPLATES } from '../../config/pets.config.js';

export function showBonds(saveData) {
  const { activeBonds, totalBonus } = calcBonds(saveData.pets);
  const allRules = getAllBondRules();
  const activeIds = new Set(activeBonds.map(b => b.id));

  console.log(chalk.bold.cyan('\n── 羁绊总览 ──'));
  console.log(chalk.gray(`当前宠物数量：${saveData.pets.length}`));

  const active = allRules.filter(r => activeIds.has(r.id));
  if (active.length > 0) {
    console.log(chalk.bold.green('\n✦ 已激活：'));
    for (const bond of active) {
      console.log(chalk.green(`  ✓ ${bond.name}：${bond.desc}`));
    }
  }

  const inactive = allRules.filter(r => !activeIds.has(r.id));
  if (inactive.length > 0) {
    console.log(chalk.bold.gray('\n○ 未激活：'));
    for (const rule of inactive) {
      const hint = getBondHint(rule, saveData.pets);
      console.log(chalk.gray(`  ○ ${rule.name}：${rule.desc}`) + chalk.yellow(`  ${hint}`));
    }
  }

  if (Object.keys(totalBonus).length > 0) {
    console.log(chalk.bold('\n当前羁绊总加成：'));
    const labels = {
      atk_pct: '攻击力', hp_pct: 'HP', def_pct: '防御力',
      spd: '速度', crit_rate: '暴击率', crit_dmg: '暴击伤害',
      exp_bonus: '经验获取', gold_bonus: '金币获取', all_pct: '全属性',
      effect_hit: '效果命中',
    };
    for (const [key, val] of Object.entries(totalBonus)) {
      const isPct = key !== 'spd';
      const valStr = isPct ? `+${(val * 100).toFixed(0)}%` : `+${val}`;
      console.log(chalk.yellow(`  ${labels[key] || key}: ${valStr}`));
    }
  } else {
    console.log(chalk.gray('\n暂无激活的羁绊效果'));
  }
}

function getBondHint(rule, pets) {
  const elemMatch = rule.id.match(/^(\w+)_resonance$/);
  if (elemMatch) {
    const elem = elemMatch[1];
    const have = pets.filter(p => p.element === elem).length;
    return have >= 2 ? '' : `差 ${2 - have} 只${elem}属性宠物`;
  }
  if (rule.id === 'zodiac_trio') {
    const have = pets.filter(p => PET_TEMPLATES[p.speciesId]?.series === 'zodiac').length;
    return have >= 3 ? '' : `差 ${3 - have} 只生肖宠物`;
  }
  if (rule.id === 'zodiac_full') {
    const have = new Set(pets.filter(p => PET_TEMPLATES[p.speciesId]?.series === 'zodiac').map(p => p.speciesId)).size;
    return `已收集 ${have}/12 种生肖`;
  }
  if (rule.id === 'cute_trio') {
    const have = pets.filter(p => PET_TEMPLATES[p.speciesId]?.series === 'cute').length;
    return have >= 3 ? '' : `差 ${3 - have} 只萌宠`;
  }
  if (rule.id === 'cute_full') {
    const have = new Set(pets.filter(p => PET_TEMPLATES[p.speciesId]?.series === 'cute').map(p => p.speciesId)).size;
    return `已收集 ${have}/16 种萌宠`;
  }
  if (rule.id === 'divine_half') {
    const have = new Set(pets.filter(p => PET_TEMPLATES[p.speciesId]?.series === 'divine').map(p => p.speciesId)).size;
    return `已收集 ${have}/4 种神兽`;
  }
  if (rule.id === 'divine_master') {
    const have = new Set(pets.filter(p => PET_TEMPLATES[p.speciesId]?.series === 'divine').map(p => p.speciesId)).size;
    return `已收集 ${have}/8 种神兽`;
  }
  if (rule.id === 'legendary_duo') {
    const have = pets.filter(p => p.rarity === 'legendary' || p.rarity === 'mythic').length;
    return have >= 2 ? '' : `差 ${2 - have} 只传说+宠物`;
  }
  if (rule.id === 'mythic_presence') return '需要 1 只神话或限定角色在编队';
  return '';
}
