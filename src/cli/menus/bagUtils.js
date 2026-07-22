/**
 * 背包 UI 共享工具函数
 */

import chalk from 'chalk';
import { STAT_NAMES } from '../../logic/Equipment.js';

export { colorStars } from '../../ui/equipUtils.js';

export function formatStat(key, value) {
  const pctKeys = new Set([
    'hp_pct', 'atk_pct', 'def_pct',
    'crit_rate', 'crit_dmg', 'elem_dmg',
    'effect_hit', 'effect_res', 'gold_bonus', 'exp_bonus',
  ]);
  const label = STAT_NAMES[key] || key;
  return pctKeys.has(key)
    ? `${label} ${Number(value).toFixed(1)}%`
    : `${label} ${Math.round(value)}`;
}

export function sortByNewestAndStars(a, b) {
  const timeDiff = (b.createdAt || 0) - (a.createdAt || 0);
  if (timeDiff !== 0) return timeDiff;
  const starDiff = (b.stars || 0) - (a.stars || 0);
  if (starDiff !== 0) return starDiff;
  const levelDiff = (b.level || 0) - (a.level || 0);
  if (levelDiff !== 0) return levelDiff;
  return sortByStarsAndTime(a, b);
}

export function sortByStarsAndTime(a, b) {
  if (b.stars !== a.stars) return b.stars - a.stars;
  if ((b.level || 0) !== (a.level || 0)) return (b.level || 0) - (a.level || 0);
  return (b.createdAt || 0) - (a.createdAt || 0);
}

export function printChestRewards(rewards) {
  const labels = {
    gold: '金币', food: '食物', trainingTickets: '训练券', crystals: '星琼',
    starRailPass: '星轨通票', starRailSpecialPass: '星轨专票',
    potions: '体力药剂', skillBooks: '技能书', evolutionStones: '进化材料',
    lightConeCores: '光锥核心', relicDust: '遗器尘埃', mythicFragments: '神话碎片',
    divineSigils: '神兽印记',
  };
  console.log(chalk.yellow('获得：'));
  for (const [key, amount] of Object.entries(rewards)) {
    if (!amount) continue;
    console.log(chalk.gray(`  ${labels[key] || key} +${amount}`));
  }
}
