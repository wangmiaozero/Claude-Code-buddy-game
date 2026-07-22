import { PET_TEMPLATES } from '../config/pets.config.js';
import { getPathForSpecies, getPathLabel } from '../config/paths.config.js';
import { createCombatant } from '../core/battle.js';
import { getEquippedLightCone, getEquippedRelics, calcSetBonuses } from '../logic/EquipManager.js';
import { getLCPassiveDesc, RELIC_SETS, STAT_NAMES, getRelicSetName } from '../logic/Equipment.js';
import { detectPetRole, scoreRelicDetailed } from './RelicService.js';
import {
  getSpecializationConfig,
  buildSkillGrowthSummary,
  listUpgradeableSkills,
} from './SkillGrowthService.js';
import { describeEidolonForPet } from '../core/characterTemplateApply.js';
import { getCharacterTemplate } from '../config/characterTemplates.js';

export { buildTeamArchetypeReport } from './teamArchetypeAnalysis.js';

function formatPercent(value) {
  return `${Math.round(value * 100)}%`;
}

function getSpeedTier(spd) {
  if (spd >= 180) return { label: '抢先阈值', desc: '大多数副本可稳定先手' };
  if (spd >= 150) return { label: '高速阈值', desc: '适合节奏专精和控场流' };
  if (spd >= 120) return { label: '标准阈值', desc: '大多数战斗能稳定循环技能' };
  return { label: '偏慢阈值', desc: '建议优先补速度鞋或速度副词条' };
}

function calcOutputScore(combatant, topSkill) {
  const critFactor = 1 + (combatant.crit / 100) * ((combatant.critDmg || 150) / 100 - 1);
  const skillFactor = topSkill?.finalDamageMult || 1;
  return Math.round((combatant.atk * critFactor * skillFactor) / 10);
}

function calcSurvivalScore(combatant) {
  const mitigation = 1 + combatant.def / 220;
  return Math.round((combatant.maxHp * mitigation + (combatant.shield || 0)) / 12);
}

function calcControlScore(pet, combatant) {
  const skillIds = [...new Set([...(pet.skills || []), ...(pet.ultimateSkill ? [pet.ultimateSkill] : [])])];
  const controlSignals = skillIds
    .map(id => buildSkillGrowthSummary(id, pet))
    .filter(Boolean)
    .reduce((sum, item) => {
      const effect = item.skill.effect || {};
      const chance = (effect.stunChance || 0) + (effect.burnChance || 0);
      const duration = (effect.stunDuration || 0) + (effect.burnDuration || 0) + (effect.duration || 0);
      return sum + chance * 100 + duration * 5;
    }, 0);
  return Math.round(controlSignals + (combatant.specializationBonuses?.ailmentChance || 0) * 120);
}

function summarizeRelics(pet, inventory) {
  const role = detectPetRole(pet);
  return getEquippedRelics(pet, inventory).map(relic => {
    const scored = scoreRelicDetailed(relic, role);
    return {
      slot: relic.slot,
      setId: relic.setId,
      mainStatKey: relic.mainStat.key,
      tier: scored.tier,
      score: scored.score,
    };
  });
}

function buildTips({ pet, combatant, specialization, role, topSkill, lc, setBonuses, relicSummary }) {
  const tips = [];

  const warpTpl = pet.speciesId?.startsWith('warp_')
    ? getCharacterTemplate(pet.characterTemplateId || PET_TEMPLATES[pet.speciesId]?.characterTemplateId)
    : null;
  if (warpTpl?.warpBuildHint) {
    tips.push(`跃迁构筑：${warpTpl.warpBuildHint}`);
  }

  if (role === 'atk' && combatant.crit < 45) {
    tips.push('当前是攻击向构筑，但暴击率偏低。优先补暴击率/暴击伤害遗器，爆发收益更直接。');
  }

  if (combatant.spd < 120) {
    tips.push(`速度仅 ${combatant.spd}，仍处于偏慢阈值。脚部优先速度主词条，或副词条补速度。`);
  }

  if (specialization.id === 'burst' && lc && lc.templateId === 'star_watch') {
    tips.push('爆发专精搭配「星海守望」会把 Boss 伤害再拉高，适合先打等级 Boss 和终局挑战。');
  }

  if (specialization.id === 'sustain' && !topSkill?.skill?.effect?.healPercent) {
    tips.push('续航专精已经偏向长线战，但当前主技能缺少直接恢复。建议优先提升带治疗或护盾的技能。');
  }

  if (specialization.id === 'control') {
    tips.push('控场专精会强化异常命中和减益倍率。优先保留带眩晕、中毒、灼烧或削弱效果的技能。');
    if (!lc || lc.templateId !== 'control_master') {
      tips.push('控场流还没拿到「控场宗师」光锥。可优先刷暗蚀补给线 / 疾风试炼主题事件，或在光锥塔高层补齐。');
    }
  }

  if (specialization.id === 'tempo') {
    tips.push('节奏专精更吃速度与 MP 循环。推荐优先提高速度和技能回能类光锥。');
  }

  if (specialization.id === 'sustain' && (!lc || lc.templateId !== 'undying_will')) {
    tips.push('续航流可重点补「不死之志」光锥，潮汐涌动主题事件和光锥塔高层都能补这个方向。');
  }

  if (pet.element === 'thunder') {
    tips.push('雷系现在能对“潮湿”目标触发雷链麻痹。遇到水系 Boss 或潮湿状态时优先丢高倍率雷技。');
  } else if (pet.element === 'fire') {
    tips.push('火系可挂灼烧，并与风痕/潮湿产生爆燃或蒸汽压制。高压 Boss 战优先先手挂火。');
  } else if (pet.element === 'wind') {
    tips.push('风系能延展已有异常持续时间，适合在敌人身上已有灼烧/感电/蚀暗后再出手。');
  } else if (pet.element === 'light') {
    tips.push('光系技能会给自己叠“光佑”，兼顾回复和净化。适合拉长回合打多阶段 Boss。');
  } else if (pet.element === 'dark') {
    tips.push('暗系的“蚀暗”会压低敌方防御，并与光佑互相克制，适合打高护甲目标。');
  } else if (pet.element === 'water') {
    tips.push('水系可施加“潮湿”，让雷系联动更强，同时压制灼烧造成的持续伤害节奏。');
  }

  if (setBonuses.some(item => ['grand_duke', 'saltsato', 'messenger', 'keel', 'musketeer', 'wakewalker', 'knight'].includes(item.setId))) {
    tips.push('已装备 v1.0.46 星铁式套装名（大公/萨尔索图/信使等），构筑分析可识别推荐组合。');
  }

  if (setBonuses.length === 0) {
    tips.push('当前遗器没有凑出有效套装。优先把 2 件套先凑齐，再追高星散件。');
  } else if (setBonuses.some(item => ['exp_set', 'gold_set'].includes(item.setId))) {
    tips.push('你当前有养成向套装。刷本效率不错，但高难战斗建议切回攻击/生命/速度套。');
  } else if (setBonuses.some(item => item.setId === 'elem_set')) {
    tips.push('元素共鸣套装能大幅提升元素增伤，适合元素亲和度高的宠物搭配元素技能使用。');
  } else if (setBonuses.some(item => item.setId === 'control_set')) {
    tips.push('控场大师套装强化效果命中，配合控场专精和「控场宗师」光锥效果最佳。');
  } else if (setBonuses.some(item => item.setId === 'divine_set')) {
    tips.push('神兽庇护套装提升生命和防御，适合续航专精或高难 Boss 战的生存构筑。');
  }

  if (pet.element === 'light' && (!lc || lc.templateId !== 'divine_power')) {
    tips.push('光/神兽向输出还缺「神兽之力」光锥。神兽领域裂隙和光锥塔高层会更容易补齐。');
  }

  const highTierCount = relicSummary.filter(item => item.tier === 'S' || item.tier === 'A').length;
  if (highTierCount <= 2) {
    tips.push('高评分遗器数量还少。推荐继续刷遗器秘境中高层，把关键部位先抬到 A/S 档。');
  }

  if (topSkill?.level < 3) {
    tips.push(`当前核心技能「${topSkill?.skill?.name || '未知技能'}」行迹等级偏低，优先升到 Lv.3 才能把输出拉开。`);
  }

  return [...new Set(tips)].slice(0, 6);
}

export function analyzeBuild(pet, inventory, allPets) {
  const template = PET_TEMPLATES[pet.speciesId];
  const battlePath = pet.battlePath || getPathForSpecies(pet.speciesId);
  const pathLabel = getPathLabel(battlePath);
  const role = detectPetRole(pet);
  const specialization = getSpecializationConfig(pet.specialization);
  const combatant = createCombatant({ ...pet, template, inventory }, true, { allPets, chainRound: 1 });
  const lc = getEquippedLightCone(pet, inventory);
  const relicSummary = summarizeRelics(pet, inventory);
  const { bonuses: setBonuses } = calcSetBonuses(getEquippedRelics(pet, inventory));
  const growthSkills = listUpgradeableSkills(pet)
    .map(skill => buildSkillGrowthSummary(skill.id, pet))
    .filter(Boolean)
    .sort((a, b) => (b.finalDamageMult || 0) - (a.finalDamageMult || 0));
  const topSkill = growthSkills[0] || null;
  const speedTier = getSpeedTier(combatant.spd);
  const outputScore = calcOutputScore(combatant, topSkill);
  const survivalScore = calcSurvivalScore(combatant);
  const controlScore = calcControlScore(pet, combatant);
  const tips = buildTips({
    pet,
    combatant,
    specialization,
    role,
    topSkill,
    lc,
    setBonuses,
    relicSummary,
  });

  const eidolonLines = describeEidolonForPet(pet);
  const tpl = getCharacterTemplate(pet.characterTemplateId || PET_TEMPLATES[pet.speciesId]?.characterTemplateId);
  const traceLines = Object.entries(pet.traceMajorUnlocks || {}).filter(([, v]) => v).map(([k]) => tpl.traceMajor?.[k]?.desc || k);
  const extraTalentLines = Object.entries(pet.extraTalentUnlocks || {}).filter(([, v]) => v).map(([k]) => tpl.extraTalent?.[k]?.desc || k);

  return {
    pet,
    role,
    battlePath,
    pathLabel,
    specialization,
    combatant,
    lc,
    lcDesc: lc ? getLCPassiveDesc(lc) : '',
    setBonuses,
    relicSummary,
    topSkill,
    growthSkills,
    metrics: {
      outputScore,
      survivalScore,
      controlScore,
      speedTier,
      critRate: combatant.crit,
      critDamage: combatant.critDmg,
      rewardExpBonus: combatant.rewardExpBonus || 0,
      rewardGoldBonus: combatant.rewardGoldBonus || 0,
      breakDmg: combatant.breakDmg || 0,
      toughnessEff: combatant.toughnessEff || 0,
      actionDelay: combatant.actionDelay || 0,
      effectHit: combatant.effectHit ?? 0,
      effectRes: combatant.effectRes ?? 0,
    },
    tips,
    eidolonLines,
    traceLines,
    extraTalentLines,
  };
}

export function buildSynergyLines(analysis) {
  const lines = [];
  const { specialization, topSkill, lc, setBonuses, combatant, pathLabel, battlePath, eidolonLines, traceLines, extraTalentLines } = analysis;

  lines.push(`命途：${pathLabel || battlePath}（影响构筑倾向与 AI 偏好）`);
  if (eidolonLines?.length) {
    lines.push(`星魂：${eidolonLines.join('；')}`);
  }
  if (traceLines?.length) {
    lines.push(`行迹大节点：${traceLines.join('；')}`);
  }
  if (extraTalentLines?.length) {
    lines.push(`额外天赋：${extraTalentLines.join('；')}`);
  }
  lines.push(`专精：${specialization.name}，重点属性 ${specialization.focus.join(' / ')}`);

  if (topSkill) {
    lines.push(`核心技能：${topSkill.skill.name} Lv.${topSkill.level}，${topSkill.description}`);
  }

  if (setBonuses.length > 0) {
    lines.push(`当前套装：${setBonuses.map(item => `${getRelicSetName(item.setId)}${item.pieces}件`).join('、')}`);
  }

  if (lc) {
    lines.push(`当前光锥：${lc.name}，被动「${analysis.lcDesc}」`);
  }

  lines.push(`实战关键属性：攻击 ${combatant.atk} / 防御 ${combatant.def} / 速度 ${combatant.spd} / 暴击 ${combatant.crit}% / 暴伤 ${combatant.critDmg}%`);
  lines.push(`击破与异常：击破特攻 ${((combatant.breakDmg || 0) * 100).toFixed(1)}% / 削韧效率 ${((combatant.toughnessEff || 0) * 100).toFixed(1)}% / 行动延后加成 ${((combatant.actionDelay || 0) * 100).toFixed(1)}% / 效果命中 ${combatant.effectHit ?? 0} / 效果抵抗 ${combatant.effectRes ?? 0}`);

  if (combatant.rewardExpBonus > 0 || combatant.rewardGoldBonus > 0) {
    lines.push(`收益向加成：经验 ${formatPercent(combatant.rewardExpBonus)}，金币 ${formatPercent(combatant.rewardGoldBonus)}`);
  }

  return lines;
}
