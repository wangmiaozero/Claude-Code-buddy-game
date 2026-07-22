/**
 * 队伍构筑：主副 C、SP、速度轴、缺位与替代建议
 */

import { PET_TEMPLATES } from '../config/pets.config.js';
import { PATH_IDS, getPathForSpecies, getPathLabel } from '../config/paths.config.js';
import { createCombatant } from '../core/battle.js';
import { getEquippedLightCone } from '../logic/EquipManager.js';
import { detectArchetypeScores, pickPrimaryArchetype, ARCHETYPE_LABELS } from './archetypeDetect.js';

function combatSnapshot(pet, allPets, inventory) {
  const template = PET_TEMPLATES[pet.speciesId];
  if (!template) return { atk: pet.atk || 0, spd: pet.spd || 100, crit: pet.crit || 0, path: getPathForSpecies(pet.speciesId) };
  const inv = inventory || pet.inventory;
  return createCombatant(
    { ...pet, template, inventory: inv },
    true,
    { allPets, teamBondPets: allPets, chainRound: 1 },
  );
}

function assignRoles(teamPets, inventory) {
  const snaps = teamPets.map(p => ({
    pet: p,
    c: combatSnapshot(p, teamPets, inventory),
  }));
  snaps.sort((a, b) => (b.c.atk * (1 + b.c.crit / 200)) - (a.c.atk * (1 + a.c.crit / 200)));
  const mainC = snaps[0]?.pet;
  const subC = snaps[1]?.pet;
  const support = teamPets.find(p => (p.battlePath || getPathForSpecies(p.speciesId)) === PATH_IDS.harmony);
  const sustain = teamPets.find(p => {
    const pid = p.battlePath || getPathForSpecies(p.speciesId);
    return pid === PATH_IDS.abundance || pid === PATH_IDS.preservation;
  });
  return {
    mainC: mainC ? { name: mainC.name, path: getPathLabel(mainC.battlePath || getPathForSpecies(mainC.speciesId)) } : null,
    subC: subC && subC.id !== mainC?.id
      ? { name: subC.name, path: getPathLabel(subC.battlePath || getPathForSpecies(subC.speciesId)) }
      : null,
    support: support ? { name: support.name, path: getPathLabel(support.battlePath || getPathForSpecies(support.speciesId)) } : null,
    sustain: sustain ? { name: sustain.name, path: getPathLabel(sustain.battlePath || getPathForSpecies(sustain.speciesId)) } : null,
  };
}

function spOutlook(teamPets) {
  const paths = teamPets.map(p => p.battlePath || getPathForSpecies(p.speciesId));
  let consume = 0;
  let gen = 0;
  for (const pid of paths) {
    if (pid === PATH_IDS.harmony || pid === PATH_IDS.abundance) gen += 1;
    if (pid === PATH_IDS.erudition || pid === PATH_IDS.destruction || pid === PATH_IDS.hunt) consume += 0.5;
  }
  if (gen >= 2) return { label: 'SP 偏正', detail: '同谐/丰饶较多，战技点循环偏宽裕。' };
  if (consume >= 2 && gen === 0) return { label: 'SP 偏负', detail: '毁灭/巡猎/智识战技偏多，注意普攻攒点。' };
  return { label: 'SP 均衡', detail: '战技与普攻穿插即可维持循环。' };
}

function speedAxis(teamPets, inventory) {
  if (!teamPets?.length) return { label: '—', detail: '编队未满。' };
  const snaps = teamPets.map(p => combatSnapshot(p, teamPets, inventory));
  const maxSpd = Math.max(...snaps.map(s => s.spd || 0), 0);
  const minSpd = Math.min(...snaps.map(s => s.spd || 0), 9999);
  if (maxSpd - minSpd >= 40) {
    return { label: '速度差较大', detail: '建议同谐拉条或统一速度鞋，避免乱轴。' };
  }
  if (maxSpd < 120) {
    return { label: '整体偏慢', detail: '优先补速度副词条或速度主词条脚部。' };
  }
  return { label: '速度轴标准', detail: '可稳定跑追击/击破窗口。' };
}

function gapHints(primary, scores, roles, paths) {
  const gaps = [];
  if ((primary === 'break_team' || primary === 'super_break') && !paths.includes(PATH_IDS.preservation)) {
    gaps.push('击破/超击破更稳需要存护提供受击面与击破窗口。');
  }
  if (primary === 'super_break' && !paths.includes(PATH_IDS.nihility)) {
    gaps.push('超击破可再补虚无挂易伤，放大击破后伤害。');
  }
  if ((primary === 'dot' || primary === 'follow_up') && !roles.support) {
    gaps.push('缺少同谐增益，长线输出峰值偏低。');
  }
  if (!roles.sustain && primary !== 'crit_direct') {
    gaps.push('缺少丰饶/存护，高压图生存压力大。');
  }
  if (primary === 'summon' && paths.filter(p => p === PATH_IDS.remembrance).length < 1) {
    gaps.push('召唤协同需要记忆命途核心位。');
  }
  if (primary === 'control' && scores.control < 4) {
    gaps.push('控制队建议补效果命中与虚无/记忆妨害技能。');
  }
  return gaps.slice(0, 4);
}

function substituteHints(primary) {
  const map = {
    break_team: ['存护·琥珀壁垒类光锥', '击破特攻主词条遗器', '虚无行迹（易伤）'],
    super_break: ['存护 + 击破特攻', '记忆/同谐拉条光锥', '脚部速度'],
    dot: ['虚无命途', '持续伤害套装', '效果命中'],
    follow_up: ['巡猎光锥', '速度', '暴击'],
    crit_direct: ['暴击/暴伤遗器', '毁灭或巡猎主 C 光锥'],
    dual_c: ['双输出位光锥错开', '同谐攻击 buff'],
    counter: ['存护命途', '防御向遗器', '受击回复类'],
    control: ['效果命中', '控场套装', '虚无妨害行迹'],
    summon: ['记忆命途', '冻结/协同类行迹', '速度'],
    balanced: ['按需补足生存或增益'],
  };
  return map[primary] || map.balanced;
}

function buildReasonLines(primary, scores, paths) {
  const label = ARCHETYPE_LABELS[primary] || primary;
  const topPaths = [...new Set(paths)].map(p => getPathLabel(p));
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return [
    `主判定：${label}（综合分领先）`,
    `命途构成：${topPaths.join('、')}`,
    `分项前三：${sorted.map(([k, v]) => `${ARCHETYPE_LABELS[k] || k}:${v.toFixed(1)}`).join('，')}`,
  ];
}

/**
 * @param {object[]|null} inventory
 */
export function buildTeamArchetypeReport(teamPets, inventory) {
  if (!teamPets?.length) {
    return {
      primaryId: 'balanced',
      labelZh: '均衡',
      lines: [],
      hints: ['编队未满，流派判定将偏均衡。'],
      reasons: [],
      scores: {},
      roles: {},
      spOutlook: spOutlook([]),
      speedAxis: speedAxis([], inventory),
      gaps: [],
      substitutes: [],
    };
  }

  const { scores, paths } = detectArchetypeScores(teamPets);
  const primaryId = pickPrimaryArchetype(scores);
  const labelZh = ARCHETYPE_LABELS[primaryId] || primaryId;
  const lines = teamPets.map(p => {
    const pid = p.battlePath || getPathForSpecies(p.speciesId);
    return `${p.name}：命途「${getPathLabel(pid)}」`;
  });

  const roles = assignRoles(teamPets, inventory);
  const reasons = buildReasonLines(primaryId, scores, paths);
  const hints = [`当前编队主原型：${labelZh}`, ...reasons];
  const gaps = gapHints(primaryId, scores, roles, paths);
  const substitutes = substituteHints(primaryId);

  return {
    primaryId,
    labelZh,
    scores,
    lines,
    hints,
    reasons,
    roles,
    spOutlook: spOutlook(teamPets),
    speedAxis: speedAxis(teamPets, inventory),
    gaps,
    substitutes,
  };
}

/**
 * 光锥与命途契合一行（用于构筑分析）
 */
export function formatLcArchetypeHints(teamPets, inventory, primaryId) {
  const flow = ARCHETYPE_LABELS[primaryId] || primaryId;
  const rows = [];
  for (const p of teamPets) {
    const lc = getEquippedLightCone(p, inventory);
    const pid = p.battlePath || getPathForSpecies(p.speciesId);
    if (!lc) {
      rows.push(`${p.name}：未装备光锥，建议按 ${getPathLabel(pid)} 与队伍「${flow}」补核心光锥。`);
      continue;
    }
    rows.push(`${p.name}：${lc.name}（命途 ${getPathLabel(pid)}，与「${flow}」流派协同）`);
  }
  return rows;
}
