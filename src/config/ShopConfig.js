/**
 * 商店配置 — 货架定义、价格体系、神秘商人商品池
 *
 * 校准原则（v1.0.24）：
 * - 商店提供低保，不替代刷本
 * - 遗器/光锥核心的主要来源是副本，商店价格明显高于副本产出效率
 * - 神秘商人折扣品是唯一值得常规购买的商店渠道
 */

// ── 补给商店（金币）— 日常消耗品，价格合理 ───────────────────────────────────

export const SUPPLY_SHOP = [
  { id: 'food_5',      name: '食物 ×5',      icon: '🍖', cost: { gold: 60  }, reward: { food: 5  }, minPlayerLevel: 1 },
  { id: 'food_20',     name: '食物 ×20',     icon: '🍖', cost: { gold: 220 }, reward: { food: 20 }, minPlayerLevel: 5 },
  { id: 'ticket_3',   name: '训练券 ×3',    icon: '📋', cost: { gold: 100 }, reward: { trainingTickets: 3  }, minPlayerLevel: 1 },
  { id: 'ticket_10',  name: '训练券 ×10',   icon: '📋', cost: { gold: 300 }, reward: { trainingTickets: 10 }, minPlayerLevel: 8 },
  { id: 'potion_1',   name: '体力药剂 ×1',  icon: '🧪', cost: { gold: 150 }, reward: { potions: 1 }, minPlayerLevel: 3 },
  { id: 'potion_5',   name: '体力药剂 ×5',  icon: '🧪', cost: { gold: 650 }, reward: { potions: 5 }, minPlayerLevel: 12 },
  // 星琼价格提高，不应成为主要获取渠道（副本和Boss才是）
  { id: 'crystal_1',  name: '星琼 ×1',      icon: '💎', cost: { gold: 800 }, reward: { crystals: 1 }, minPlayerLevel: 18 },
];

// ── 遗器商店（金币 + 星琼）— 价格明显高于刷本效率，仅作补短板 ────────────────

export const RELIC_SHOP = [
  {
    id: 'relic_box_3',
    name: '3星遗器盲盒',
    icon: '📦',
    desc: '随机获得一件3星遗器（低保，不如刷T3+秘境）',
    cost: { gold: 300 },
    reward: { type: 'relic', stars: 3 },
    minPlayerLevel: 1,
  },
  {
    id: 'relic_box_4',
    name: '4星遗器盲盒',
    icon: '📦',
    desc: '随机获得一件4星遗器（不如刷T5+秘境）',
    cost: { gold: 900, crystals: 3 },
    reward: { type: 'relic', stars: 4 },
    minPlayerLevel: 15,
  },
  {
    id: 'relic_box_5',
    name: '5星遗器盲盒',
    icon: '📦',
    desc: '随机获得一件5星遗器（极贵，建议刷T7+秘境）',
    cost: { gold: 2500, crystals: 10 },
    reward: { type: 'relic', stars: 5 },
    minPlayerLevel: 30,
  },
];

// ── 光锥商店（光锥核心）— 核心来源是光锥塔，商店只补充 ──────────────────────

export const LC_SHOP = [
  {
    id: 'lc_core_5',
    name: '光锥核心 ×5',
    icon: '🌟',
    desc: '用于铸造或兑换光锥（T3+光锥塔单次可得4-7个）',
    cost: { gold: 1200, crystals: 4 },
    reward: { lightConeCores: 5 },
    minPlayerLevel: 10,
  },
  {
    id: 'lc_core_15',
    name: '光锥核心 ×15',
    icon: '🌟',
    desc: '批量购入（价格偏高，建议优先刷光锥塔）',
    cost: { gold: 3200, crystals: 10 },
    reward: { lightConeCores: 15 },
    minPlayerLevel: 25,
  },
];

// ── Boss 兑换商店（Boss 徽记）— 中后期核心兑换渠道 ───────────────────────────

export const BOSS_EXCHANGE = [
  { id: 'evo_stone_1',   name: '进化材料 ×1',   icon: '🪨', cost: { bossTokens: 3  }, reward: { evolutionStones: 1  }, minPlayerLevel: 1 },
  { id: 'evo_stone_5',   name: '进化材料 ×5',   icon: '🪨', cost: { bossTokens: 12 }, reward: { evolutionStones: 5  }, minPlayerLevel: 5 },
  { id: 'skill_book_1',  name: '技能书 ×1',     icon: '📚', cost: { bossTokens: 5  }, reward: { skillBooks: 1       }, minPlayerLevel: 1 },
  { id: 'skill_book_3',  name: '技能书 ×3',     icon: '📚', cost: { bossTokens: 12 }, reward: { skillBooks: 3       }, minPlayerLevel: 12 },
  { id: 'breakthrough_mat', name: '突破材料 ×1', icon: '⚡', cost: { bossTokens: 8  }, reward: { breakthroughMats: 1 }, minPlayerLevel: 8 },
  { id: 'awakening_core',   name: '觉醒核心 ×1', icon: '✨', cost: { bossTokens: 16 }, reward: { awakeningCores: 1  }, minPlayerLevel: 22 },
  { id: 'mythic_frag_1', name: '神话碎片 ×1',   icon: '🌠', cost: { bossTokens: 25 }, reward: { mythicFragments: 1  }, minPlayerLevel: 45 },
  // 新增：Boss徽记兑换遗器尘埃（强化材料补充渠道）
  { id: 'relic_dust_10', name: '遗器尘埃 ×10',  icon: '🔩', cost: { bossTokens: 4  }, reward: { relicDust: 10       }, minPlayerLevel: 1 },
];

// ── 神秘商人商品池（每日随机 3-5 件，折扣 30-50%）— 最值得购买的渠道 ─────────

export const MYSTERY_POOL = [
  { id: 'mys_food_30',    name: '食物 ×30',      icon: '🍖', baseGold: 330,  reward: { food: 30 }, minPlayerLevel: 1 },
  { id: 'mys_ticket_5',  name: '训练券 ×5',     icon: '📋', baseGold: 160,  reward: { trainingTickets: 5 }, minPlayerLevel: 1 },
  { id: 'mys_potion_3',  name: '体力药剂 ×3',   icon: '🧪', baseGold: 450,  reward: { potions: 3 }, minPlayerLevel: 6 },
  { id: 'mys_crystal_2', name: '星琼 ×2',       icon: '💎', baseGold: 1200, reward: { crystals: 2 }, minPlayerLevel: 25 },
  { id: 'mys_evo_2',     name: '进化材料 ×2',   icon: '🪨', baseGold: 600,  reward: { evolutionStones: 2 }, minPlayerLevel: 5 },
  { id: 'mys_lc_core_8', name: '光锥核心 ×8',   icon: '🌟', baseGold: 1100, reward: { lightConeCores: 8 }, minPlayerLevel: 15 },
  { id: 'mys_relic_4',   name: '4星遗器盲盒',   icon: '📦', baseGold: 900,  reward: { type: 'relic', stars: 4 }, minPlayerLevel: 18 },
  { id: 'mys_relic_5',   name: '5星遗器盲盒',   icon: '📦', baseGold: 2000, reward: { type: 'relic', stars: 5 }, minPlayerLevel: 30 },
  { id: 'mys_bt_mat',    name: '突破材料 ×1',   icon: '⚡', baseGold: 500,  reward: { breakthroughMats: 1 }, minPlayerLevel: 10 },
  { id: 'mys_awk_core',  name: '觉醒核心 ×1',   icon: '✨', baseGold: 1400, reward: { awakeningCores: 1 }, minPlayerLevel: 25 },
  { id: 'mys_chest',     name: '宝箱 ×1',       icon: '🎁', baseGold: 400,  reward: { chests: 1 }, minPlayerLevel: 1 },
  { id: 'mys_skill_3',   name: '技能书 ×3',     icon: '📚', baseGold: 700,  reward: { skillBooks: 3 }, minPlayerLevel: 14 },
  { id: 'mys_dust_20',   name: '遗器尘埃 ×20',  icon: '🔩', baseGold: 500,  reward: { relicDust: 20 }, minPlayerLevel: 8 },
];

export const MYSTERY_ITEM_COUNT_RANGE = [3, 5];
export const MYSTERY_DISCOUNT_RANGE   = [0.5, 0.7]; // 原价的 50%-70%（即折扣 30%-50%）

