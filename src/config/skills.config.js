/**
 * 技能库配置 - 汇总所有技能分类
 * 每个技能字段说明：
 *   id          - 唯一标识
 *   name        - 技能名称
 *   description - 技能描述
 *   type        - normal/active/passive/ultimate/buff/debuff/heal
 *   element     - 元素属性（null 表示无属性）
 *   damageMult  - 伤害倍率（基于攻击力）
 *   effect      - 特殊效果描述对象
 *   mpCost      - 消耗（0 表示无消耗）
 *   cooldown    - 冷却回合数
 *   unlockRarity - 解锁所需最低稀有度
 */

import { BASE_SKILLS } from './skills/base.js';
import { ZODIAC_SKILLS } from './skills/zodiac.js';
import { CUTE_SKILLS } from './skills/cute.js';
import { ENEMY_SKILLS } from './skills/enemy.js';
import { WARP_LANE_SKILLS } from './skills/warpLane.js';
import { WARP_LANE_V2_SKILLS } from './skills/warpLaneV2.js';
import { getDisplaySkillDescription, getDisplaySkillName } from '../i18n/displaySkills.js';

function withDisplayText(skill) {
  const rawName = skill.name;
  const rawDescription = skill.description;
  return {
    ...skill,
    rawName,
    rawDescription,
    get name() {
      return getDisplaySkillName(skill.id, rawName);
    },
    get description() {
      return getDisplaySkillDescription(skill.id, rawDescription);
    },
  };
}

export const SKILLS = Object.fromEntries(
  Object.entries({
    ...BASE_SKILLS,
    ...ZODIAC_SKILLS,
    ...CUTE_SKILLS,
    ...ENEMY_SKILLS,
    ...WARP_LANE_SKILLS,
    ...WARP_LANE_V2_SKILLS,
  }).map(([id, skill]) => [id, withDisplayText(skill)]),
);

/** 按稀有度获取可用技能列表 */
export function getSkillsByRarity(rarity) {
  const rarityOrder = ['common', 'rare', 'sr', 'epic', 'legendary', 'mythic'];
  const rarityIndex = rarityOrder.indexOf(rarity);
  return Object.values(SKILLS).filter(skill => {
    const skillIndex = rarityOrder.indexOf(skill.unlockRarity);
    return skillIndex <= rarityIndex;
  });
}
