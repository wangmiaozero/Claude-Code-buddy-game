/**
 * 跃迁角色 & 光锥模板
 * 首期限定池内容：4 角色 + 4 光锥
 */

// ── 限定 5 星角色 ──────────────────────────────────────────────────────────────

export const WARP_CHARACTERS = {
  jingyuan: {
    id: 'jingyuan',
    name: '景元',
    rarity: 5,
    element: 'thunder',
    battlePath: 'erudition',
    description: '仙舟「罗浮」云骑军大将，以雷电之力召唤神君降世',
    series: 'warp_limited',
    baseStats: { hp: 120, atk: 115, def: 70, spd: 99, crit: 15, critDmg: 170, elementAffinity: 90, growth: 95 },
    skills: ['basic_attack', 'thunder_bolt', 'double_strike', 'battle_cry'],
    ultimateSkill: 'divine_judgment',
  },
  sparkle: {
    id: 'sparkle',
    name: '花火',
    rarity: 5,
    element: 'quantum',
    battlePath: 'harmony',
    description: '假面愚人团成员，以量子之力操纵舞台与命运',
    series: 'warp_limited',
    baseStats: { hp: 110, atk: 90, def: 85, spd: 101, crit: 12, critDmg: 155, elementAffinity: 88, growth: 92 },
    skills: ['basic_attack', 'quick_step', 'battle_cry', 'heal'],
    ultimateSkill: 'mythic_burst',
  },
  robin: {
    id: 'robin',
    name: '知更鸟',
    rarity: 5,
    element: 'physical',
    battlePath: 'harmony',
    description: '银河歌姬，以歌声为同伴注入力量',
    series: 'warp_limited',
    baseStats: { hp: 105, atk: 95, def: 80, spd: 103, crit: 13, critDmg: 158, elementAffinity: 85, growth: 93 },
    skills: ['basic_attack', 'battle_cry', 'iron_defense', 'heal'],
    ultimateSkill: 'divine_judgment',
  },
  aventurine: {
    id: 'aventurine',
    name: '砂金',
    rarity: 5,
    element: 'imaginary',
    battlePath: 'preservation',
    description: '星际和平公司战略投资部成员，以虚数之力构筑防线',
    series: 'warp_limited',
    baseStats: { hp: 130, atk: 80, def: 110, spd: 96, crit: 14, critDmg: 160, elementAffinity: 92, growth: 94 },
    skills: ['basic_attack', 'iron_defense', 'battle_cry', 'heal'],
    ultimateSkill: 'mythic_burst',
  },
  // v1.0.60 第二组四五星角色（展示/图鉴/抽卡占位版本，战斗实装在后续小版本逐步接入）
  acheron: {
    id: 'acheron', name: '黄泉', rarity: 5, element: 'thunder', battlePath: 'hunt',
    description: '来历成谜的刀客，以「神谕」叠层后施放雷切收割',
    series: 'warp_limited',
    baseStats: { hp: 112, atk: 122, def: 70, spd: 101, crit: 15, critDmg: 175, elementAffinity: 95, growth: 97 },
    skills: ['basic_attack', 'power_strike', 'battle_cry'], ultimateSkill: 'mythic_burst',
  },
  ruanmei: {
    id: 'ruanmei', name: '阮·梅', rarity: 5, element: 'wind', battlePath: 'harmony',
    description: '天才俱乐部第 81 号会员，以「研究领域」增益全队与击破',
    series: 'warp_limited',
    baseStats: { hp: 118, atk: 90, def: 85, spd: 100, crit: 12, critDmg: 150, elementAffinity: 94, growth: 94 },
    skills: ['basic_attack', 'battle_cry', 'weaken'], ultimateSkill: 'weaken',
  },
  fuxuan: {
    id: 'fuxuan', name: '符玄', rarity: 5, element: 'quantum', battlePath: 'preservation',
    description: '仙舟「罗浮」星命官，以命运卦象为全队分担伤害',
    series: 'warp_limited',
    baseStats: { hp: 132, atk: 80, def: 108, spd: 98, crit: 14, critDmg: 160, elementAffinity: 92, growth: 95 },
    skills: ['basic_attack', 'iron_defense', 'divine_judgment'], ultimateSkill: 'shadow_annihilation',
  },
  jingliu: {
    id: 'jingliu', name: '镜流', rarity: 5, element: 'ice', battlePath: 'destruction',
    description: '曾为仙舟剑主，如今以转生剑招与高额暴伤收割战场',
    series: 'warp_limited',
    baseStats: { hp: 115, atk: 125, def: 75, spd: 102, crit: 15, critDmg: 170, elementAffinity: 96, growth: 97 },
    skills: ['basic_attack', 'inferno', 'power_strike'], ultimateSkill: 'dragon_breath',
  },
};

// ── 限定 5 星光锥 ──────────────────────────────────────────────────────────────

export const WARP_LIGHT_CONES = {
  before_dawn: {
    id: 'before_dawn',
    name: '拂晓之前',
    rarity: 5,
    battlePath: 'erudition',
    description: '拂晓之前，万物沉寂，唯有雷鸣预示新生',
    baseStats: { hp: 50, atk: 45, def: 20 },
    passive: { id: 'dawn_power', name: '黎明之力', description: '施放终结技后，下次攻击暴击伤害 +36%', effect: { critDmg: 36 } },
  },
  earthly_escapade: {
    id: 'earthly_escapade',
    name: '游戏尘寰',
    rarity: 5,
    battlePath: 'harmony',
    description: '尘世如戏，戏如尘世，花火翩然起舞',
    baseStats: { hp: 55, atk: 35, def: 30 },
    passive: { id: 'stage_play', name: '舞台之上', description: '使装备者提供的暴击率加成额外 +12%', effect: { crit: 12 } },
  },
  flowing_nightglow: {
    id: 'flowing_nightglow',
    name: '夜色流光满溢',
    rarity: 5,
    battlePath: 'harmony',
    description: '夜色中流光溢彩，歌声响彻星海',
    baseStats: { hp: 52, atk: 40, def: 25 },
    passive: { id: 'night_glow', name: '流光夜曲', description: '队友施放终结技时，装备者获得 1 层增益，每层攻击力 +5%', effect: { atk_pct: 5 } },
  },
  fate_never_fair: {
    id: 'fate_never_fair',
    name: '命运从未公平',
    rarity: 5,
    battlePath: 'preservation',
    description: '命运从不公平，但赌徒从不认输',
    baseStats: { hp: 65, atk: 25, def: 45 },
    passive: { id: 'gambler_will', name: '赌徒意志', description: '受到攻击时，有 30% 概率获得护盾，等于防御力 20%', effect: { def_pct: 20 } },
  },
  along_shore: {
    id: 'along_shore', name: '行于流逝的岸', rarity: 5, battlePath: 'hunt',
    description: '黄泉专属：雷鸣与终末同行',
    baseStats: { hp: 52, atk: 48, def: 22 },
    passive: { id: 'shore_pass', name: '彼岸', description: '暴伤与终结爆发', effect: { critDmg: 36 } },
  },
  past_self: {
    id: 'past_self', name: '镜中故我', rarity: 5, battlePath: 'harmony',
    description: '阮·梅专属：击破与全队增益',
    baseStats: { hp: 58, atk: 36, def: 28 },
    passive: { id: 'mirror_pass', name: '镜中', description: '击破与命中', effect: { break: 60 } },
  },
  eyes_closed: {
    id: 'eyes_closed', name: '她已闭上双眼', rarity: 5, battlePath: 'preservation',
    description: '符玄专属：承伤与生存',
    baseStats: { hp: 70, atk: 22, def: 42 },
    passive: { id: 'eyes_pass', name: '卦象', description: '生命防御与抵抗', effect: { hp_pct: 18 } },
  },
  sword_body: {
    id: 'sword_body', name: '此身为剑', rarity: 5, battlePath: 'destruction',
    description: '镜流专属：冰伤与暴伤',
    baseStats: { hp: 50, atk: 50, def: 24 },
    passive: { id: 'sword_pass', name: '转魄', description: '攻击与暴伤', effect: { atk_pct: 18 } },
  },
};

// ── 常驻 5 星角色（从已有宠物中选取） ──────────────────────────────────────────

export const STANDARD_5STAR_IDS = [
  'qilin', 'phoenix', 'xuanwu', 'zhuque',
];

// ── 4 星角色（从已有宠物中选取） ──────────────────────────────────────────────

export const FOUR_STAR_IDS = [
  'dragon', 'snake', 'horse', 'monkey', 'rooster', 'dog',
  'orange_cat', 'corgi', 'hamster', 'red_panda', 'penguin', 'owl',
];

// ── 3 星角色（从已有宠物中选取） ──────────────────────────────────────────────

export const THREE_STAR_IDS = [
  'rat', 'ox', 'tiger', 'rabbit', 'sheep', 'pig',
  'hedgehog', 'parrot', 'slime', 'fox',
];
