/**
 * 跃迁卡池定义
 *
 * 卡池类型：
 *   beginner   — 新手跃迁（星轨通票，10连8抽价，最多50抽，50抽必出5星）
 *   standard   — 常驻跃迁（星轨通票，90抽5星保底，10抽4星保底）
 *   character  — 限定角色跃迁（星轨专票，90抽5星保底，50/50大保底）
 *   lightcone  — 限定光锥跃迁（星轨专票，80抽5星保底，75/25大保底）
 */

import {
  WARP_CHARACTERS,
  WARP_LIGHT_CONES,
  STANDARD_5STAR_IDS,
  FOUR_STAR_IDS,
  THREE_STAR_IDS,
} from './warpCharacters.js';

// ── 卡池规则常量 ────────────────────────────────────────────────────────────

export const WARP_RULES = {
  beginner: {
    pity5: 50,
    pity4: 10,
    maxPulls: 50,
    tenPullCost: 8,   // 10连只花8张票
    ticketType: 'starRailPass',
    rate5: 0.006,
    rate4: 0.051,
    hasGuarantee: false,
  },
  standard: {
    pity5: 90,
    pity4: 10,
    maxPulls: Infinity,
    tenPullCost: 10,
    ticketType: 'starRailPass',
    rate5: 0.006,
    rate4: 0.051,
    hasGuarantee: false,
  },
  character: {
    pity5: 90,
    pity4: 10,
    maxPulls: Infinity,
    tenPullCost: 10,
    ticketType: 'starRailSpecialPass',
    rate5: 0.006,
    rate4: 0.051,
    hasGuarantee: true,
    guaranteeRate: 0.5,   // 50/50
  },
  lightcone: {
    pity5: 80,
    pity4: 10,
    maxPulls: Infinity,
    tenPullCost: 10,
    ticketType: 'starRailSpecialPass',
    rate5: 0.008,
    rate4: 0.066,
    hasGuarantee: true,
    guaranteeRate: 0.75,  // 75/25
  },
};

// ── 星琼兑换票价格 ──────────────────────────────────────────────────────────

export const CRYSTAL_TO_TICKET = 160;  // 160 星琼 = 1 张票

// ── 首期卡池 Banner ─────────────────────────────────────────────────────────

export const CURRENT_BANNERS = {
  beginner: {
    id: 'beginner_v1',
    type: 'beginner',
    name: '始发跃迁',
    description: '新手专属，10连仅需8张星轨通票，50抽内必出5星',
    upItems: [],
    pool5: [...STANDARD_5STAR_IDS, ...Object.keys(WARP_CHARACTERS)],
    pool4: FOUR_STAR_IDS,
    pool3: THREE_STAR_IDS,
  },
  standard: {
    id: 'standard_v1',
    type: 'standard',
    name: '常驻跃迁',
    description: '常驻角色池，90抽保底5星',
    upItems: [],
    pool5: STANDARD_5STAR_IDS,
    pool4: FOUR_STAR_IDS,
    pool3: THREE_STAR_IDS,
  },
  // ── 限定角色池（4个角色各一个 banner，共享保底） ──
  char_jingyuan: {
    id: 'char_jingyuan_v1',
    type: 'character',
    name: '跃迁·景元',
    description: '限定角色「景元」UP，5星50/50，歪了下次必定UP',
    upItems: ['jingyuan'],
    pool5: STANDARD_5STAR_IDS,
    pool4: FOUR_STAR_IDS,
    pool3: THREE_STAR_IDS,
  },
  char_sparkle: {
    id: 'char_sparkle_v1',
    type: 'character',
    name: '跃迁·花火',
    description: '限定角色「花火」UP，5星50/50，歪了下次必定UP',
    upItems: ['sparkle'],
    pool5: STANDARD_5STAR_IDS,
    pool4: FOUR_STAR_IDS,
    pool3: THREE_STAR_IDS,
  },
  char_robin: {
    id: 'char_robin_v1',
    type: 'character',
    name: '跃迁·知更鸟',
    description: '限定角色「知更鸟」UP，5星50/50，歪了下次必定UP',
    upItems: ['robin'],
    pool5: STANDARD_5STAR_IDS,
    pool4: FOUR_STAR_IDS,
    pool3: THREE_STAR_IDS,
  },
  char_aventurine: {
    id: 'char_aventurine_v1',
    type: 'character',
    name: '跃迁·砂金',
    description: '限定角色「砂金」UP，5星50/50，歪了下次必定UP',
    upItems: ['aventurine'],
    pool5: STANDARD_5STAR_IDS,
    pool4: FOUR_STAR_IDS,
    pool3: THREE_STAR_IDS,
  },
  // ── v1.0.60 第二组 4 个五星角色池 ──
  char_acheron: {
    id: 'char_acheron_v1', type: 'character', name: '跃迁·黄泉',
    description: '限定角色「黄泉」UP，5星50/50，歪了下次必定UP（战斗实装渐进中）',
    upItems: ['acheron'], pool5: STANDARD_5STAR_IDS, pool4: FOUR_STAR_IDS, pool3: THREE_STAR_IDS,
  },
  char_ruanmei: {
    id: 'char_ruanmei_v1', type: 'character', name: '跃迁·阮·梅',
    description: '限定角色「阮·梅」UP，5星50/50，歪了下次必定UP（战斗实装渐进中）',
    upItems: ['ruanmei'], pool5: STANDARD_5STAR_IDS, pool4: FOUR_STAR_IDS, pool3: THREE_STAR_IDS,
  },
  char_fuxuan: {
    id: 'char_fuxuan_v1', type: 'character', name: '跃迁·符玄',
    description: '限定角色「符玄」UP，5星50/50，歪了下次必定UP（战斗实装渐进中）',
    upItems: ['fuxuan'], pool5: STANDARD_5STAR_IDS, pool4: FOUR_STAR_IDS, pool3: THREE_STAR_IDS,
  },
  char_jingliu: {
    id: 'char_jingliu_v1', type: 'character', name: '跃迁·镜流',
    description: '限定角色「镜流」UP，5星50/50，歪了下次必定UP（战斗实装渐进中）',
    upItems: ['jingliu'], pool5: STANDARD_5STAR_IDS, pool4: FOUR_STAR_IDS, pool3: THREE_STAR_IDS,
  },
  // ── 限定光锥池（4把光锥各一个 banner，共享保底） ──
  lc_before_dawn: {
    id: 'lc_before_dawn_v1',
    type: 'lightcone',
    name: '跃迁·拂晓之前',
    description: '限定光锥「拂晓之前」UP，5星75/25，歪了下次必定UP',
    upItems: ['before_dawn'],
    pool5: [],
    pool4: FOUR_STAR_IDS,
    pool3: THREE_STAR_IDS,
  },
  lc_earthly_escapade: {
    id: 'lc_earthly_escapade_v1',
    type: 'lightcone',
    name: '跃迁·游戏尘寰',
    description: '限定光锥「游戏尘寰」UP，5星75/25，歪了下次必定UP',
    upItems: ['earthly_escapade'],
    pool5: [],
    pool4: FOUR_STAR_IDS,
    pool3: THREE_STAR_IDS,
  },
  lc_flowing_nightglow: {
    id: 'lc_flowing_nightglow_v1',
    type: 'lightcone',
    name: '跃迁·夜色流光满溢',
    description: '限定光锥「夜色流光满溢」UP，5星75/25，歪了下次必定UP',
    upItems: ['flowing_nightglow'],
    pool5: [],
    pool4: FOUR_STAR_IDS,
    pool3: THREE_STAR_IDS,
  },
  lc_fate_never_fair: {
    id: 'lc_fate_never_fair_v1',
    type: 'lightcone',
    name: '跃迁·命运从未公平',
    description: '限定光锥「命运从未公平」UP，5星75/25，歪了下次必定UP',
    upItems: ['fate_never_fair'],
    pool5: [],
    pool4: FOUR_STAR_IDS,
    pool3: THREE_STAR_IDS,
  },
  lc_along_shore: {
    id: 'lc_along_shore_v1', type: 'lightcone', name: '跃迁·行于流逝的岸',
    description: '限定光锥「行于流逝的岸」UP，5星75/25，歪了下次必定UP',
    upItems: ['along_shore'], pool5: [], pool4: FOUR_STAR_IDS, pool3: THREE_STAR_IDS,
  },
  lc_past_self: {
    id: 'lc_past_self_v1', type: 'lightcone', name: '跃迁·镜中故我',
    description: '限定光锥「镜中故我」UP，5星75/25，歪了下次必定UP',
    upItems: ['past_self'], pool5: [], pool4: FOUR_STAR_IDS, pool3: THREE_STAR_IDS,
  },
  lc_eyes_closed: {
    id: 'lc_eyes_closed_v1', type: 'lightcone', name: '跃迁·她已闭上双眼',
    description: '限定光锥「她已闭上双眼」UP，5星75/25，歪了下次必定UP',
    upItems: ['eyes_closed'], pool5: [], pool4: FOUR_STAR_IDS, pool3: THREE_STAR_IDS,
  },
  lc_sword_body: {
    id: 'lc_sword_body_v1', type: 'lightcone', name: '跃迁·此身为剑',
    description: '限定光锥「此身为剑」UP，5星75/25，歪了下次必定UP',
    upItems: ['sword_body'], pool5: [], pool4: FOUR_STAR_IDS, pool3: THREE_STAR_IDS,
  },
};
