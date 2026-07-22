/**
 * 星魂 / 行迹大节点 → 战斗属性增量（createCombatant 内作用于 stats）
 */

import { getCharacterTemplate } from '../config/characterTemplates.js';

export function applyEidolonToBaseStats(entity, stats) {
  const tid = entity.characterTemplateId || (entity.template?.characterTemplateId);
  const tpl = getCharacterTemplate(tid);
  const n = Math.min(6, Math.max(0, Number(entity.eidolon) || 0));
  let next = { ...stats };
  for (let i = 1; i <= n; i++) {
    const row = tpl.eidolon?.[i];
    if (!row) continue;
    if (row.atkPct) next = { ...next, atk: Math.floor(next.atk * (1 + row.atkPct)) };
    if (row.hpPct) next = { ...next, hp: Math.floor(next.hp * (1 + row.hpPct)) };
    if (row.defPct) next = { ...next, def: Math.floor(next.def * (1 + row.defPct)) };
    if (row.spdFlat) next = { ...next, spd: next.spd + row.spdFlat };
    if (row.effectHitFlat) {
      next = { ...next, _eidolonEffectHit: (next._eidolonEffectHit || 0) + row.effectHitFlat };
    }
  }
  return next;
}

export function applyTraceMajorToStats(entity, stats) {
  const tid = entity.characterTemplateId || entity.template?.characterTemplateId;
  const tpl = getCharacterTemplate(tid);
  const unlocks = entity.traceMajorUnlocks || {};
  const level = entity.level || 1;
  let next = { ...stats };
  let extraHit = 0;
  for (const [nodeId, on] of Object.entries(unlocks)) {
    if (!on) continue;
    const node = tpl.traceMajor?.[nodeId];
    if (!node || level < (node.minLevel || 0)) continue;
    if (node.atkPct) next.atk = Math.floor(next.atk * (1 + node.atkPct));
    if (node.effectHitFlat) extraHit += node.effectHitFlat;
  }
  return { stats: next, traceEffectHit: extraHit };
}

export function applyExtraTalentToStats(entity, stats) {
  const tid = entity.characterTemplateId || entity.template?.characterTemplateId;
  const tpl = getCharacterTemplate(tid);
  const unlocks = entity.extraTalentUnlocks || {};
  let next = { ...stats };
  for (const [key, on] of Object.entries(unlocks)) {
    if (!on) continue;
    const node = tpl.extraTalent?.[key];
    if (!node) continue;
    if (node.spdFlat) next.spd += node.spdFlat;
    if (node.atkPct) next.atk = Math.floor(next.atk * (1 + node.atkPct));
  }
  return next;
}

/** 跃迁首批角色固定行迹（按模板叠加，不依赖行迹解锁） */
export function applyWarpTraceToStats(entity, stats) {
  const tid = entity.characterTemplateId || entity.template?.characterTemplateId;
  const tpl = getCharacterTemplate(tid);
  const wt = tpl.warpTrace;
  if (!wt) return { stats, warpElemDmgPct: 0, warpEffectResFlat: 0 };
  let next = { ...stats };
  let warpElemDmgPct = 0;
  let warpEffectResFlat = 0;
  if (wt.critRatePct) next.crit = Math.min(100, next.crit + wt.critRatePct * 100);
  if (wt.critDmgPct) next.critDmg = next.critDmg + wt.critDmgPct * 100;
  if (wt.atkPct) next.atk = Math.floor(next.atk * (1 + wt.atkPct));
  if (wt.hpPct) next.hp = Math.floor(next.hp * (1 + wt.hpPct));
  if (wt.defPct) next.def = Math.floor(next.def * (1 + wt.defPct));
  if (wt.spdFlat) next.spd += wt.spdFlat;
  if (wt.elemDmgPct) warpElemDmgPct += wt.elemDmgPct;
  if (wt.effectResFlat) warpEffectResFlat += wt.effectResFlat;
  return { stats: next, warpElemDmgPct, warpEffectResFlat };
}

/** 专精之后、最终 HP 前调用 */
export function applyTemplateProgression(entity, stats) {
  let s = applyEidolonToBaseStats(entity, stats);
  const eidolonHit = s._eidolonEffectHit || 0;
  delete s._eidolonEffectHit;
  const { stats: s2, traceEffectHit } = applyTraceMajorToStats(entity, s);
  const s3 = applyExtraTalentToStats(entity, s2);
  const { stats: s4, warpElemDmgPct, warpEffectResFlat } = applyWarpTraceToStats(entity, s3);
  return {
    stats: s4,
    eidolonEffectHit: eidolonHit,
    traceEffectHit,
    warpElemDmgPct,
    warpEffectResFlat,
  };
}

export function describeEidolonForPet(pet) {
  const tid = pet.characterTemplateId || pet.template?.characterTemplateId;
  const tpl = getCharacterTemplate(tid);
  const n = Math.min(6, Math.max(0, Number(pet.eidolon) || 0));
  const lines = [];
  for (let i = 1; i <= n; i++) {
    const row = tpl.eidolon?.[i];
    if (row?.desc) lines.push(row.desc);
  }
  return lines;
}
