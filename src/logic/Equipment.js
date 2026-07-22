/**
 * 遗器 & 光锥 — 数据定义、随机生成、强化算法
 */

import { v4 as uuidv4 } from 'uuid';
import { now } from '../utils/time.js';
import { getRelicMaxLevel, PET_LC_MAX_LEVEL, calcLcLevelUpCost } from '../config/starRailLeveling.js';
export { RELIC_SETS, getRelicSetName } from './relicSetCatalog.js';

// ── 属性键名 ──────────────────────────────────────────────────────────────────

export const STAT_NAMES = {
  hp_flat:    '生命值',
  hp_pct:     '生命%',
  atk_flat:   '攻击力',
  atk_pct:    '攻击%',
  def_flat:   '防御力',
  def_pct:    '防御%',
  spd:        '速度',
  crit_rate:  '暴击率',
  crit_dmg:   '暴击伤害',
  elem_dmg:   '元素增伤',
  effect_hit: '效果命中',
  effect_res: '效果抵抗',
  break_dmg: '击破特攻',
  toughness_eff: '削韧效率',
  action_delay: '行动延后',
  gold_bonus: '金币加成',
  exp_bonus:  '经验加成',
};

export const RELIC_SLOTS = ['head', 'hand', 'body', 'feet', 'orb', 'rope'];
export const SLOT_NAMES  = { head:'头部', hand:'手部', body:'躯干', feet:'脚部', orb:'球', rope:'绳' };

// ── 主属性池 ──────────────────────────────────────────────────────────────────

const MAIN_POOLS = {
  head: [{ key:'hp_flat',    w:1 }],
  hand: [{ key:'atk_flat',   w:1 }],
  body: [
    { key:'hp_pct', w:3 }, { key:'atk_pct', w:3 }, { key:'def_pct', w:3 },
    { key:'crit_rate', w:2 }, { key:'crit_dmg', w:2 },
    { key:'effect_hit', w:2 }, { key:'effect_res', w:2 },
  ],
  feet: [
    { key:'hp_pct', w:3 }, { key:'atk_pct', w:3 }, { key:'def_pct', w:3 }, { key:'spd', w:2 },
  ],
  orb: [
    { key:'hp_pct', w:3 }, { key:'atk_pct', w:3 }, { key:'def_pct', w:3 },
    { key:'elem_dmg', w:2 }, { key:'break_dmg', w:2 }, { key:'toughness_eff', w:2 },
  ],
  rope: [
    { key:'hp_pct', w:3 }, { key:'atk_pct', w:3 }, { key:'def_pct', w:3 },
    { key:'gold_bonus', w:2 }, { key:'exp_bonus', w:2 },
  ],
};

// ── 副词条池（权重越低越稀有） ────────────────────────────────────────────────

const SUB_POOL = [
  { key:'hp_flat',    w:10 }, { key:'hp_pct',     w:8 },
  { key:'atk_flat',   w:10 }, { key:'atk_pct',    w:8 },
  { key:'def_flat',   w:10 }, { key:'def_pct',    w:8 },
  { key:'spd',        w:6  },
  { key:'crit_rate',  w:4  }, { key:'crit_dmg',   w:4 },
  { key:'effect_hit', w:5  }, { key:'effect_res', w:5 },
  { key:'break_dmg', w:4 }, { key:'toughness_eff', w:4 }, { key:'action_delay', w:4 },
];

// ── 数值表（5星基准） ─────────────────────────────────────────────────────────

const MAIN_BASE   = { hp_flat:705, atk_flat:352, hp_pct:6.9, atk_pct:6.9, def_pct:8.6, spd:4.0, crit_rate:5.3, crit_dmg:10.6, elem_dmg:6.2, effect_hit:6.9, effect_res:6.9, break_dmg:6.5, toughness_eff:5.8, action_delay:4.5, gold_bonus:6.9, exp_bonus:6.9 };
const MAIN_GROWTH = { hp_flat:174, atk_flat:87,  hp_pct:1.725, atk_pct:1.725, def_pct:2.15, spd:1.0, crit_rate:1.325, crit_dmg:2.65, elem_dmg:1.55, effect_hit:1.725, effect_res:1.725, break_dmg:1.6, toughness_eff:1.45, action_delay:1.1, gold_bonus:1.725, exp_bonus:1.725 };

const SUB_VALS = {
  hp_flat:    { s:38,  m:44,  l:50  },
  hp_pct:     { s:3.4, m:3.8, l:4.3 },
  atk_flat:   { s:19,  m:22,  l:25  },
  atk_pct:    { s:3.4, m:3.8, l:4.3 },
  def_flat:   { s:19,  m:22,  l:25  },
  def_pct:    { s:4.3, m:4.8, l:5.4 },
  spd:        { s:2,   m:2,   l:3   },
  crit_rate:  { s:2.6, m:2.9, l:3.2 },
  crit_dmg:   { s:5.1, m:5.8, l:6.5 },
  effect_hit: { s:3.4, m:3.8, l:4.3 },
  effect_res: { s:3.4, m:3.8, l:4.3 },
  break_dmg: { s:3.2, m:3.6, l:4.0 },
  toughness_eff: { s:2.8, m:3.2, l:3.6 },
  action_delay: { s:2.2, m:2.5, l:2.8 },
};

const STAR_MULT       = { 2:0.5, 3:0.6, 4:0.8, 5:1.0 };
const INIT_SUB_COUNT  = { 2:1,   3:2,   4:3,   5:4   };

// ── 工具函数 ──────────────────────────────────────────────────────────────────

function wPick(pool) {
  const total = pool.reduce((s, e) => s + (e.w ?? e.weight ?? 1), 0);
  let r = Math.random() * total;
  for (const e of pool) { r -= (e.w ?? e.weight ?? 1); if (r <= 0) return e.key; }
  return pool[pool.length - 1].key;
}

function rollSub(key, stars) {
  const v = SUB_VALS[key]; if (!v) return 0;
  const m = STAR_MULT[stars] || 1;
  const tier = Math.random() < 0.33 ? 's' : Math.random() < 0.5 ? 'm' : 'l';
  return parseFloat((v[tier] * m).toFixed(1));
}

export function calcMainVal(key, level, stars) {
  const m = STAR_MULT[stars] || 1;
  return parseFloat(((MAIN_BASE[key]||0)*m + (MAIN_GROWTH[key]||0)*m*level).toFixed(1));
}

// ── 遗器生成 ──────────────────────────────────────────────────────────────────

export function createRelic(slot, setId, stars = 5) {
  stars = Math.max(2, Math.min(5, stars));
  const mainKey = wPick(MAIN_POOLS[slot] || MAIN_POOLS.body);
  const used = new Set([mainKey]);
  const subStats = [];
  const subCount = INIT_SUB_COUNT[stars] ?? INIT_SUB_COUNT[5];
  for (let i = 0; i < subCount; i++) {
    const pool = SUB_POOL.filter(s => !used.has(s.key));
    if (!pool.length) break;
    const key = wPick(pool);
    used.add(key);
    subStats.push({ key, value: rollSub(key, stars), rolls: 1 });
  }
  return {
    id: uuidv4(), slot, setId, stars, level: 0,
    mainStat: { key: mainKey, value: calcMainVal(mainKey, 0, stars) },
    subStats, locked: false, createdAt: now(),
  };
}

// ── 遗器强化 ──────────────────────────────────────────────────────────────────

export function enhanceRelic(relic, targetLevel) {
  const maxLv = getRelicMaxLevel(relic.stars);
  if (targetLevel > maxLv || targetLevel <= relic.level) return relic;
  let r = { ...relic, subStats: relic.subStats.map(s => ({ ...s })) };
  for (let lv = relic.level + 1; lv <= targetLevel; lv++) {
    r.mainStat = { key: r.mainStat.key, value: calcMainVal(r.mainStat.key, lv, r.stars) };
    if (lv % 3 === 0) {
      if (r.subStats.length < 4) {
        const used = new Set([r.mainStat.key, ...r.subStats.map(s => s.key)]);
        const pool = SUB_POOL.filter(s => !used.has(s.key));
        if (pool.length) {
          const key = wPick(pool);
          r.subStats.push({ key, value: rollSub(key, r.stars), rolls: 1 });
        }
      } else {
        const idx = Math.floor(Math.random() * r.subStats.length);
        const sub = r.subStats[idx];
        r.subStats[idx] = { ...sub, value: parseFloat((sub.value + rollSub(sub.key, r.stars)).toFixed(1)), rolls: sub.rolls + 1 };
      }
    }
  }
  r.level = targetLevel;
  return r;
}

// ── 光锥模板 ──────────────────────────────────────────────────────────────────

export const LC_TEMPLATES = {
  pet_starter:     { id:'pet_starter',     name:'旅途起点',   stars:3, baseHp:520,  baseAtk:248, baseDef:198, passive:{ id:'chain_heal',    name:'起步回复',  desc:(si)=>`连续战斗开始时回复最大生命 ${si*2}%`,          effect:(si)=>({ type:'chain_heal',    value:si*0.02 }) } },
  lone_brave:      { id:'lone_brave',      name:'孤独的勇者', stars:5, baseHp:1058, baseAtk:582, baseDef:396, passive:{ id:'chain_heal',    name:'连战回血',  desc:(si)=>`连续战斗开始时回复最大生命 ${si*3}%`,          effect:(si)=>({ type:'chain_heal',    value:si*0.03 }) } },
  star_watch:      { id:'star_watch',      name:'星海守望',   stars:5, baseHp:1270, baseAtk:476, baseDef:396, passive:{ id:'boss_dmg',      name:'Boss增伤',  desc:(si)=>`对 Boss 伤害 +${si*8}%`,                      effect:(si)=>({ type:'boss_dmg',      value:si*0.08 }) } },
  death_shield:    { id:'death_shield',    name:'濒死之盾',   stars:4, baseHp:952,  baseAtk:423, baseDef:529, passive:{ id:'last_stand',    name:'濒死保命',  desc:(si)=>`HP<20% 时获得最大生命 ${si*15}% 护盾`,         effect:(si)=>({ type:'last_stand',    value:si*0.15 }) } },
  skill_resonance: { id:'skill_resonance', name:'技能共鸣',   stars:4, baseHp:846,  baseAtk:476, baseDef:396, passive:{ id:'skill_mp_regen',name:'技能回能',  desc:(si)=>`使用主动技能后回复 ${si*8} MP`,                effect:(si)=>({ type:'skill_mp_regen',value:si*8    }) } },
  crit_heart:      { id:'crit_heart',      name:'暴击之心',   stars:5, baseHp:952,  baseAtk:582, baseDef:330, passive:{ id:'crit_boost',    name:'暴击强化',  desc:(si)=>`暴击率 +${si*4}%，暴击伤害 +${si*8}%`,        effect:(si)=>({ type:'crit_boost',    crit_rate:si*0.04, crit_dmg:si*0.08 }) } },
  shadow_walker:   { id:'shadow_walker',   name:'暗影行者',   stars:4, baseHp:846,  baseAtk:529, baseDef:330, passive:{ id:'elem_dmg_boost',name:'元素强化',  desc:(si)=>`元素增伤 +${si*6}%`,                          effect:(si)=>({ type:'elem_dmg',      value:si*0.06 }) } },
  // v1.0.26 新增光锥
  divine_power:    { id:'divine_power',    name:'神兽之力',   stars:5, baseHp:1058, baseAtk:635, baseDef:330, passive:{ id:'divine_strike', name:'神兽强击',  desc:(si)=>`攻击力 +${si*6}%，元素增伤 +${si*5}%`,        effect:(si)=>({ type:'divine_strike', atk_pct:si*0.06, elem_dmg:si*0.05 }) } },
  control_master:  { id:'control_master',  name:'控场宗师',   stars:4, baseHp:952,  baseAtk:423, baseDef:476, passive:{ id:'control_boost', name:'控场强化',  desc:(si)=>`效果命中 +${si*10}%，异常状态持续 +${si} 回合`, effect:(si)=>({ type:'control_boost', effect_hit:si*0.10, ailment_ext:si }) } },
  undying_will:    { id:'undying_will',    name:'不死之志',   stars:5, baseHp:1376, baseAtk:423, baseDef:476, passive:{ id:'undying',       name:'不死意志',  desc:(si)=>`生命值 +${si*8}%，HP<30% 时防御力 +${si*20}%`, effect:(si)=>({ type:'undying',       hp_pct:si*0.08, low_hp_def:si*0.20 }) } },
  warp_lc_dawn:    { id:'warp_lc_dawn',    name:'拂晓之前',   stars:5, baseHp:1058, baseAtk:582, baseDef:463, passive:{ id:'warp_dawn',     name:'拂晓',      desc:()=>'暴伤+36%；战技/终结技伤害+18%；神君追加+48%',              effect:()=>({ type:'warp_dawn', crit_dmg:0.36, skillUltPct:0.18, lordFollowPct:0.48, dreamStack:true }) } },
  warp_lc_game:    { id:'warp_lc_game',    name:'游戏尘寰',   stars:5, baseHp:953,  baseAtk:529, baseDef:463, passive:{ id:'warp_game',     name:'尘寰',      desc:()=>'暴伤+32%；队友暴率+10%暴伤+28%',                         effect:()=>({ type:'warp_game', crit_dmg:0.32, teamCritRatePct:0.10, teamCritDmgFlat:28 }) } },
  warp_lc_night:   { id:'warp_lc_night',   name:'夜色流光满溢', stars:5, baseHp:953, baseAtk:635, baseDef:463, passive:{ id:'warp_night',   name:'夜色',      desc:()=>'攻击+15%；能量恢复效率+8%',                              effect:()=>({ type:'warp_night', atk_pct:0.15, energyRegenPct:0.08 }) } },
  warp_lc_fate:    { id:'warp_lc_fate',    name:'命运从未公平', stars:5, baseHp:1058, baseAtk:423, baseDef:662, passive:{ id:'warp_fate',    name:'命运',      desc:()=>'防御+40%；护盾时暴伤+40%；追加易伤10%',                  effect:()=>({ type:'warp_fate', def_pct:0.40, shieldCritDmgPct:0.40, vulnOnFollowUp:0.10 }) } },
  // v1.0.61 第二组限定光锥（黄泉/阮·梅/符玄/镜流）
  warp_lc_along_shore: { id:'warp_lc_along_shore', name:'行于流逝的岸', stars:5, baseHp:952, baseAtk:658, baseDef:396, passive:{ id:'warp_along', name:'彼岸', desc:()=>'暴伤+36%；战技/终结技伤害+18%', effect:()=>({ type:'warp_along_shore', crit_dmg:0.36, skillUltPct:0.18 }) } },
  warp_lc_past_self:   { id:'warp_lc_past_self',   name:'镜中故我', stars:5, baseHp:1058, baseAtk:529, baseDef:463, passive:{ id:'warp_past', name:'镜中', desc:()=>'击破特攻+60%；效果命中+20%；编队战斗时全队击破效率+8%', effect:()=>({ type:'warp_past_self', break_dmg:0.60, effect_hit:0.20 }) } },
  warp_lc_eyes_closed: { id:'warp_lc_eyes_closed', name:'她已闭上双眼', stars:5, baseHp:1270, baseAtk:423, baseDef:529, passive:{ id:'warp_eyes', name:'卦象', desc:()=>'生命+18%；防御+24%；效果抵抗+12%', effect:()=>({ type:'warp_eyes_closed', hp_pct:0.18, def_pct:0.24, effect_res:0.12 }) } },
  warp_lc_sword_body:  { id:'warp_lc_sword_body',  name:'此身为剑', stars:5, baseHp:952, baseAtk:635, baseDef:396, passive:{ id:'warp_sword', name:'转魄', desc:()=>'攻击+18%；暴伤+20%', effect:()=>({ type:'warp_sword_body', atk_pct:0.18, crit_dmg:0.20 }) } },
};

// ── 光锥操作 ──────────────────────────────────────────────────────────────────

export function createLightCone(templateId, superimposition = 1) {
  const tpl = LC_TEMPLATES[templateId];
  if (!tpl) throw new Error(`Unknown LC template: ${templateId}`);
  return {
    id: uuidv4(), templateId, name: tpl.name, stars: tpl.stars,
    superimposition: Math.max(1, Math.min(5, superimposition)),
    baseHp: tpl.baseHp, baseAtk: tpl.baseAtk, baseDef: tpl.baseDef,
    level: 1,
    ascensionStage: 0,
    locked: false, createdAt: now(),
  };
}

export function getLCPassiveDesc(lc) {
  return LC_TEMPLATES[lc.templateId]?.passive.desc(lc.superimposition) ?? '';
}

export function getLCEffect(lc) {
  return LC_TEMPLATES[lc.templateId]?.passive.effect(lc.superimposition) ?? {};
}

export function superimposeLC(lc) {
  if (lc.superimposition >= 5) return lc;
  return { ...lc, superimposition: lc.superimposition + 1 };
}

// ── 光锥强化 ──────────────────────────────────────────────────────────────────

/** 光锥最高等级（与宠物一致 Lv.1–80） */
export const LC_MAX_ENHANCE_LEVEL = PET_LC_MAX_LEVEL;

/**
 * 计算光锥强化后的实际属性（1 级为模板白值，80 级约 +50% 基准）
 */
export function calcLCEnhancedStats(lc) {
  const level = Math.min(PET_LC_MAX_LEVEL, Math.max(1, lc.level ?? lc.enhanceLevel ?? 1));
  const mult = 1 + (level - 1) * (0.5 / 79);
  return {
    hp:  Math.floor(lc.baseHp  * mult),
    atk: Math.floor(lc.baseAtk * mult),
    def: Math.floor(lc.baseDef * mult),
  };
}

/**
 * 计算从当前等级强化到目标等级的总消耗
 */
export function calcLCEnhanceCost(lc, targetLevel) {
  const from = Math.min(LC_MAX_ENHANCE_LEVEL, Math.max(1, lc.level ?? lc.enhanceLevel ?? 1));
  const to = Math.min(LC_MAX_ENHANCE_LEVEL, targetLevel);
  if (to <= from) return { relicDust: 0, gold: 0 };
  return calcLcLevelUpCost(lc, from, to);
}

/**
 * 强化光锥到目标等级（纯数据：不扣金币/遗器尘埃）。
 * 经济侧必须先 `calcLCEnhanceCost` 校验并在外层扣 `resources`，再调用本函数写回库存中的光锥。
 */
export function enhanceLightCone(lc, targetLevel) {
  const from = lc.level ?? lc.enhanceLevel ?? 1;
  const capped = Math.min(LC_MAX_ENHANCE_LEVEL, Math.max(from, targetLevel));
  const { enhanceLevel, ...rest } = lc;
  return { ...rest, level: capped };
}
