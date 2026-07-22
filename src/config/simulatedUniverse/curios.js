/**
 * 模拟宇宙 — 奇物定义
 * 奇物是 run 内持续生效的被动修正器
 * 分类：resource / damage / survival / event / blessing
 */

export const CURIO_CATEGORY = {
  RESOURCE: 'resource',
  DAMAGE: 'damage',
  SURVIVAL: 'survival',
  EVENT: 'event',
  BLESSING: 'blessing',
};

const C = CURIO_CATEGORY;

export const CURIOS = [
  // ── 资源类 ──
  {
    id: 'curio_gold_dice', name: '黄金骰子', category: C.RESOURCE,
    desc: '每场战斗后额外获得 30% 金币',
    effects: { goldBonus: 0.30 },
  },
  {
    id: 'curio_exp_orb', name: '经验星球', category: C.RESOURCE,
    desc: '每场战斗后额外获得 20% 经验',
    effects: { expBonus: 0.20 },
  },
  {
    id: 'curio_lucky_coin', name: '幸运硬币', category: C.RESOURCE,
    desc: '精英/Boss 掉落品质提升一档',
    effects: { dropQualityUp: 1 },
  },
  {
    id: 'curio_stamina_drink', name: '能量饮料', category: C.RESOURCE,
    desc: '每通过一个节点恢复 5 点体力',
    effects: { staminaPerNode: 5 },
  },

  // ── 伤害类 ──
  {
    id: 'curio_flame_core', name: '炽焰核心', category: C.DAMAGE,
    desc: '火属性伤害 +20%',
    effects: { fireDmg: 0.20 },
  },
  {
    id: 'curio_void_lens', name: '虚空透镜', category: C.DAMAGE,
    desc: '全属性伤害 +8%',
    effects: { allDmg: 0.08 },
  },
  {
    id: 'curio_crit_gem', name: '暴击宝石', category: C.DAMAGE,
    desc: '暴击率 +6%，暴击伤害 +12',
    effects: { critRate: 0.06, critDmg: 12 },
  },
  {
    id: 'curio_break_hammer', name: '击破之锤', category: C.DAMAGE,
    desc: '击破特攻 +25%',
    effects: { breakDmgBonus: 0.25 },
  },

  // ── 生存类 ──
  {
    id: 'curio_hp_crystal', name: '生命水晶', category: C.SURVIVAL,
    desc: '全队最大 HP +15%',
    effects: { teamHpPct: 0.15 },
  },
  {
    id: 'curio_def_badge', name: '防御徽章', category: C.SURVIVAL,
    desc: '全队防御 +12%',
    effects: { teamDefPct: 0.12 },
  },
  {
    id: 'curio_regen_ring', name: '回复之戒', category: C.SURVIVAL,
    desc: '每回合恢复 2% 最大 HP',
    effects: { regenPct: 0.02 },
  },
  {
    id: 'curio_last_stand', name: '绝境护符', category: C.SURVIVAL,
    desc: 'HP<20% 时减伤 30%',
    effects: { lowHpReduce: 0.30 },
  },

  // ── 事件类 ──
  {
    id: 'curio_compass', name: '宇宙罗盘', category: C.EVENT,
    desc: '事件节点额外出现一个选项',
    effects: { extraEventChoice: 1 },
  },
  {
    id: 'curio_merchant_pass', name: '商人通行证', category: C.EVENT,
    desc: '交易节点商品价格 -20%',
    effects: { shopDiscount: 0.20 },
  },
  {
    id: 'curio_map_fragment', name: '星图碎片', category: C.EVENT,
    desc: '每个世界额外出现一个节点',
    effects: { extraNode: 1 },
  },

  // ── 祝福联动类 ──
  {
    id: 'curio_blessing_amp', name: '祝福放大器', category: C.BLESSING,
    desc: '所有祝福效果 +15%',
    effects: { blessingAmp: 0.15 },
  },
  {
    id: 'curio_path_focus', name: '命途聚焦镜', category: C.BLESSING,
    desc: '选择祝福时当前命途祝福出现概率 +30%',
    effects: { pathBlessingRate: 0.30 },
  },
  {
    id: 'curio_tier_up', name: '品质提升器', category: C.BLESSING,
    desc: '祝福出现稀有/核心档位概率 +20%',
    effects: { blessingTierUp: 0.20 },
  },
  {
    id: 'curio_double_blessing', name: '双重祝福', category: C.BLESSING,
    desc: '获得祝福时 20% 概率额外获得一个同命途普通祝福',
    effects: { doubleBlessingChance: 0.20 },
  },
  {
    id: 'curio_energy_cell', name: '能量电池', category: C.DAMAGE,
    desc: '每场战斗开始时全队能量 +15',
    effects: { startEnergy: 15 },
  },
];

/** 按 id 查奇物 */
export function getCurioById(id) {
  return CURIOS.find(c => c.id === id) || null;
}

/** 按分类筛选 */
export function getCuriosByCategory(category) {
  return CURIOS.filter(c => c.category === category);
}

/** 随机选 n 个奇物（不重复） */
export function pickRandomCurios(n, excludeIds = []) {
  const pool = CURIOS.filter(c => !excludeIds.includes(c.id));
  const result = [];
  const copy = [...pool];
  for (let i = 0; i < Math.min(n, copy.length); i++) {
    const idx = Math.floor(Math.random() * copy.length);
    result.push(copy.splice(idx, 1)[0]);
  }
  return result;
}
