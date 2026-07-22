/**
 * 编队队伍原型：全 archetype 判定与简述（基于 archetypeDetect + 命途）
 */

import { SKILLS } from '../config/skills.config.js';
import { ARCHETYPE_LABELS } from './archetypeDetect.js';
import { buildTeamArchetypeReport, formatLcArchetypeHints } from './teamArchetypeAnalysis.js';

function collectSkillIds(pets) {
  const ids = new Set();
  for (const p of pets) {
    for (const s of p.skills || []) ids.add(s);
    if (p.ultimateSkill) ids.add(p.ultimateSkill);
  }
  return [...ids];
}

export function summarizeTeamArchetype(teamPets, inventory = null) {
  const report = buildTeamArchetypeReport(teamPets, inventory);
  if (!teamPets?.length) {
    return { lines: [], hint: report.hints, primary: 'balanced', dotScore: 0, followScore: 0, labelZh: '均衡' };
  }

  const skillIds = collectSkillIds(teamPets);
  let dotScore = report.scores.dot ?? 0;
  let followScore = report.scores.follow_up ?? 0;
  for (const id of skillIds) {
    const sk = SKILLS[id];
    const e = sk?.effect || {};
    if (e.burnChance || e.detonateDots || e.bleedChance) dotScore += 0.01;
    if (sk?.type === 'active' && (sk.damageMult || 0) >= 1.8) followScore += 0.01;
  }

  return {
    lines: report.lines,
    hint: report.hints,
    primary: report.primaryId,
    labelZh: report.labelZh,
    dotScore,
    followScore,
    scores: report.scores,
    roles: report.roles,
    gaps: report.gaps,
    substitutes: report.substitutes,
    spOutlook: report.spOutlook,
    speedAxis: report.speedAxis,
    reasons: report.reasons,
    lcHints: formatLcArchetypeHints(teamPets, inventory, report.primaryId),
  };
}

export function archetypeLabel(id) {
  return ARCHETYPE_LABELS[id] || id;
}
