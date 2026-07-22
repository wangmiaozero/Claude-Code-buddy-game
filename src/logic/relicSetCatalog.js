/**
 * 遗器 / 位面饰品套装定义
 */

export const RELIC_SETS = {
  attack_set: { id: 'attack_set', name: '战士之魂', bonus2: { type: 'atk_pct', value: 0.12, desc: '攻击力 +12%' }, bonus4: { type: 'crit_rate', value: 0.08, desc: '暴击率 +8%' } },
  crit_set: { id: 'crit_set', name: '双暴之心', bonus2: { type: 'crit_rate', value: 0.08, desc: '暴击率 +8%' }, bonus4: { type: 'crit_dmg', value: 0.16, desc: '暴击伤害 +16%' } },
  hp_set: { id: 'hp_set', name: '生命之源', bonus2: { type: 'hp_pct', value: 0.12, desc: '生命值 +12%' }, bonus4: { type: 'def_pct', value: 0.12, desc: '防御力 +12%' } },
  spd_set: { id: 'spd_set', name: '疾风之翼', bonus2: { type: 'spd', value: 6, desc: '速度 +6' }, bonus4: { type: 'spd', value: 12, desc: '速度 +12' } },
  exp_set: { id: 'exp_set', name: '智慧之书', bonus2: { type: 'exp_bonus', value: 0.10, desc: '经验获取 +10%' }, bonus4: { type: 'exp_bonus', value: 0.20, desc: '经验获取 +20%' } },
  gold_set: { id: 'gold_set', name: '财富之手', bonus2: { type: 'gold_bonus', value: 0.15, desc: '金币获取 +15%' }, bonus4: { type: 'gold_bonus', value: 0.30, desc: '金币获取 +30%' } },
  elem_set: { id: 'elem_set', name: '元素共鸣', bonus2: { type: 'elem_dmg', value: 0.10, desc: '元素增伤 +10%' }, bonus4: { type: 'elem_dmg', value: 0.20, desc: '元素增伤 +20%' } },
  control_set: { id: 'control_set', name: '控场大师', bonus2: { type: 'effect_hit', value: 0.12, desc: '效果命中 +12%' }, bonus4: { type: 'effect_hit', value: 0.24, desc: '效果命中 +24%' } },
  divine_set: { id: 'divine_set', name: '神兽庇护', bonus2: { type: 'hp_pct', value: 0.10, desc: '生命值 +10%' }, bonus4: { type: 'def_pct', value: 0.15, desc: '防御力 +15%，受到治疗效果 +15%' } },
  grand_duke: { id: 'grand_duke', name: '大公', bonus2: { type: 'crit_dmg', value: 0.10, desc: '暴击伤害 +10%' }, bonus4: { type: 'elem_dmg', value: 0.15, desc: '元素增伤 +15%' } },
  saltsato: { id: 'saltsato', name: '萨尔索图', bonus2: { type: 'crit_dmg', value: 0.08, desc: '暴击伤害 +8%' }, bonus4: { type: 'crit_rate', value: 0.08, desc: '暴击率 +8%' } },
  messenger: { id: 'messenger', name: '信使', bonus2: { type: 'spd', value: 6, desc: '速度 +6' }, bonus4: { type: 'spd', value: 12, desc: '速度 +12' } },
  keel: { id: 'keel', name: '龙骨', bonus2: { type: 'effect_res', value: 0.10, desc: '效果抵抗 +10%' }, bonus4: { type: 'crit_dmg', value: 0.10, desc: '暴击伤害 +10%' } },
  musketeer: { id: 'musketeer', name: '快枪手', bonus2: { type: 'atk_pct', value: 0.10, desc: '攻击力 +10%' }, bonus4: { type: 'atk_pct', value: 0.12, desc: '攻击力 +12%' } },
  wakewalker: { id: 'wakewalker', name: '翁瓦克', bonus2: { type: 'spd', value: 5, desc: '速度 +5' }, bonus4: { type: 'spd', value: 10, desc: '速度 +10' } },
  knight: { id: 'knight', name: '圣骑士', bonus2: { type: 'def_pct', value: 0.15, desc: '防御力 +15%' }, bonus4: { type: 'hp_pct', value: 0.12, desc: '生命值 +12%' } },
};

const PLANAR_SET_NAMES = {
  planar_space_station: '太空封印站',
  planar_fleet: '不老者的仙舟',
  planar_belobog: '筑城者的贝洛伯格',
  planar_vonwacq: '翁瓦克的停泊点',
  planar_talia: '泰利亚的星宫',
  planar_penacony: '匹诺康尼的美梦',
};

export function getRelicSetName(setId) {
  return RELIC_SETS[setId]?.name || PLANAR_SET_NAMES[setId] || setId;
}
