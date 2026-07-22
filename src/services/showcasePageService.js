/**
 * 自动生成宠物/敌方展示页（基于构筑、流派、联动底座）
 */

import { analyzeBuild, buildSynergyLines } from './BuildAnalysisService.js';
import { detectArchetypeScores, pickPrimaryArchetype } from './archetypeDetect.js';
import { buildUnitLinkageProfile } from '../config/unitLinkageRegistry.js';
import { ENEMY_TEMPLATES } from '../config/enemies.config.js';
import { getPathLabel, inferEnemyPath } from '../config/paths.config.js';

export function buildPetShowcaseLines(pet, inventory, allPets) {
  const analysis = analyzeBuild(pet, inventory, allPets);
  const synergy = buildSynergyLines(analysis);
  const { scores } = detectArchetypeScores([pet]);
  const primary = pickPrimaryArchetype(scores);
  const link = buildUnitLinkageProfile(pet.speciesId);
  const lines = [
    `【${pet.name}】${pet.speciesId}`,
    ...synergy,
    primary ? `流派主标签：${primary}` : '',
    link ? `联动 ID：${link.unitId} ｜ 技能包：${link.skillPack?.slice(0, 6).join('、')}等` : '',
    link ? `语义标签：${link.semanticTags?.join(' / ') || '—'}` : '',
    link ? `光锥适配：${link.lcFitNotes}` : '',
    `推荐队友：与编队共鸣分析一致，优先补「${primary?.label || '均衡'}」缺位`,
  ];
  return lines.filter(Boolean);
}

export function buildEnemyShowcaseLines(enemyId) {
  const e = ENEMY_TEMPLATES.find(x => x.id === enemyId) || ENEMY_TEMPLATES[0];
  const path = e.battlePath || inferEnemyPath(e);
  const skills = (e.skills || []).slice(0, 8).join('、');
  return [
    `【${e.name}】${e.id}`,
    `命途：${getPathLabel(path)}（${path}）`,
    `属性：${e.element} ｜ 定位：野怪/${e.tier || 'normal'}`,
    `技能：${skills}`,
    `标签：击破 / 韧性 / ${e.tier === 'elite' ? '精英' : '普通'}`,
    '推荐配装：对应当前弱点属性与削韧效率；终局环境见「终局演武」',
  ];
}
