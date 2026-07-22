/**
 * 队伍流派（Archetype）量化评分：命途 + 技能信号
 */

import { PATH_IDS, getPathForSpecies } from '../config/paths.config.js';
import { SKILLS } from '../config/skills.config.js';

const CARRY_PATHS = new Set([PATH_IDS.destruction, PATH_IDS.hunt, PATH_IDS.erudition]);

function collectSkillIds(pets) {
  const ids = new Set();
  for (const p of pets || []) {
    for (const s of p.skills || []) ids.add(s);
    if (p.ultimateSkill) ids.add(p.ultimateSkill);
  }
  return [...ids];
}

function skillSignals(skillIds) {
  let dot = 0;
  let follow = 0;
  let breakSig = 0;
  let superBreak = 0;
  let crit = 0;
  let control = 0;
  let summon = 0;

  for (const id of skillIds) {
    const sk = SKILLS[id];
    if (!sk) continue;
    const e = sk.effect || {};
    const dm = sk.damageMult || 0;
    if (e.burnChance || e.detonateDots || e.bleedChance) dot += 1.4;
    if (e.detonateDots) dot += 0.8;
    if (sk.type === 'active' && dm >= 1.65) follow += 0.45;
    if (e.hits && e.hits >= 2) breakSig += 0.35;
    if (e.defPenetration) breakSig += 0.25;
    if (dm >= 1.9 && sk.type === 'active') crit += 0.5;
    if (e.stunChance || e.stunDuration) control += 1.2;
    if (e.slowChance || e.actionDelayBonus) control += 0.6;
  }

  return { dot, follow, breakSig, superBreak, crit, control, summon };
}

function pathScores(paths) {
  const out = {
    dot: 0,
    follow_up: 0,
    break_team: 0,
    super_break: 0,
    crit_direct: 0,
    dual_c: 0,
    counter: 0,
    control: 0,
    summon: 0,
  };

  for (const pid of paths) {
    if (pid === PATH_IDS.nihility) {
      out.dot += 3.2;
      out.control += 1.5;
      out.break_team += 1;
    }
    if (pid === PATH_IDS.hunt) {
      out.follow_up += 3.2;
      out.crit_direct += 1.2;
      out.dual_c += 1.5;
      out.break_team += 0.8;
    }
    if (pid === PATH_IDS.destruction) {
      out.crit_direct += 1.5;
      out.dual_c += 1.8;
      out.counter += 1.2;
      out.break_team += 1;
    }
    if (pid === PATH_IDS.erudition) {
      out.dual_c += 1.6;
      out.crit_direct += 0.9;
      out.dot += 0.6;
    }
    if (pid === PATH_IDS.harmony) {
      out.follow_up += 0.9;
      out.super_break += 0.8;
    }
    if (pid === PATH_IDS.preservation) {
      out.counter += 2.8;
      out.super_break += 1.6;
      out.break_team += 1.4;
    }
    if (pid === PATH_IDS.abundance) {
      out.counter += 0.6;
    }
    if (pid === PATH_IDS.remembrance) {
      out.summon += 3.5;
      out.control += 2;
      out.dot += 0.5;
    }
  }

  const carryCount = paths.filter(p => CARRY_PATHS.has(p)).length;
  if (carryCount >= 2) out.dual_c += 3;

  return out;
}

/**
 * @returns {{ scores: Record<string, number>, paths: string[], skillIds: string[] }}
 */
export function detectArchetypeScores(teamPets) {
  if (!teamPets?.length) {
    return { scores: { balanced: 1 }, paths: [], skillIds: [] };
  }

  const paths = teamPets.map(p => p.battlePath || getPathForSpecies(p.speciesId));
  const skillIds = collectSkillIds(teamPets);
  const sig = skillSignals(skillIds);
  const ps = pathScores(paths);

  const scores = {
    dot: ps.dot + sig.dot,
    follow_up: ps.follow_up + sig.follow,
    break_team: ps.break_team + sig.breakSig + sig.follow * 0.3,
    super_break: ps.super_break + sig.superBreak + paths.filter(p => p === PATH_IDS.preservation).length * 1.2,
    crit_direct: ps.crit_direct + sig.crit,
    dual_c: ps.dual_c + sig.crit * 0.4,
    counter: ps.counter,
    control: ps.control + sig.control,
    summon: ps.summon + sig.summon,
  };

  scores.super_break += (scores.break_team * 0.35);
  if (paths.filter(p => p === PATH_IDS.preservation).length >= 1
    && paths.filter(p => p === PATH_IDS.nihility).length >= 1) {
    scores.super_break += 2.5;
  }

  return { scores, paths, skillIds };
}

const TIE_BREAK = [
  'super_break', 'break_team', 'dot', 'follow_up', 'crit_direct', 'dual_c',
  'counter', 'control', 'summon',
];

export function pickPrimaryArchetype(scores) {
  const entries = Object.entries(scores).filter(([k]) => k !== 'balanced');
  if (entries.length === 0) return 'balanced';
  entries.sort((a, b) => b[1] - a[1]);
  const topVal = entries[0][1];
  if (topVal < 2.2) return 'balanced';
  const tied = entries.filter(([, v]) => v >= topVal - 0.01);
  if (tied.length >= 2) {
    for (const id of TIE_BREAK) {
      const hit = tied.find(([k]) => k === id);
      if (hit) return hit[0];
    }
  }
  return entries[0][0];
}

export const ARCHETYPE_LABELS = {
  balanced: '均衡',
  hybrid: '混合',
  dot: '持续伤害（DoT）',
  follow_up: '追击',
  break_team: '击破队',
  super_break: '超击破队',
  crit_direct: '直伤双暴',
  dual_c: '双C队',
  counter: '反击队',
  control: '控制队',
  summon: '召唤队',
};
