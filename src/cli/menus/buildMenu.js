import inquirer from 'inquirer';
import chalk from 'chalk';
import Table from 'cli-table3';
import { RELIC_SETS, STAT_NAMES } from '../../logic/Equipment.js';
import {
  listUpgradeableSkills,
  getSkillLevel,
  calcSkillUpgradeCost,
  upgradeSkill,
  getAllSpecializations,
  setPetSpecialization,
  buildSkillGrowthSummary,
  SPECIALIZATION_UNLOCK_LEVEL,
  canChangeSpecialization,
} from '../../services/SkillGrowthService.js';
import { handleTraceBulkUpgrade } from './buildMenuTraceBulk.js';
import { analyzeBuild, buildSynergyLines } from '../../services/BuildAnalysisService.js';
import { detectPetRole } from '../../services/RelicService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { promptTargetPetForBuild } from '../petTargetPicker.js';
import { printTeamArchetypeSection } from './printTeamArchetype.js';
import { t } from '../../i18n/index.js';

const ROLE_NAMES = {
  atk: () => t('build.role.atk'),
  tank: () => t('build.role.tank'),
  spd: () => t('build.role.spd'),
  support: () => t('build.role.support'),
};

const TRACE_TYPE_LABEL = {
  normal: () => t('build.traceType.normal'),
  active: () => t('build.traceType.active'),
  ultimate: () => t('build.traceType.ultimate'),
  buff: () => t('build.traceType.buff'),
  debuff: () => t('build.traceType.debuff'),
  heal: () => t('build.traceType.heal'),
};

function getRoleName(role) {
  return ROLE_NAMES[role] ? ROLE_NAMES[role]() : role;
}

function getTraceTypeLabel(type) {
  return TRACE_TYPE_LABEL[type] ? TRACE_TYPE_LABEL[type]() : t('build.traceType.default');
}

function pressEnter() {
  return inquirer.prompt([{ type: 'input', name: 'ok', message: t('build.pressEnter') }]);
}

export async function showBuildMenu(saveData, options = {}) {
  return withPromptSaveContext(() => saveData, async () => {
    let targetPetId = options.targetPetId;
    if (!targetPetId) {
      const pick = await promptTargetPetForBuild(saveData);
      if (pick === MAIN_MENU_SIGNAL) return MAIN_MENU_SIGNAL;
      if (pick == null) return saveData;
      targetPetId = pick;
    }

    let pet = saveData.pets.find(item => item.id === targetPetId);
    if (!pet) return saveData;

    while (true) {
    const specialization = getAllSpecializations().find(item => item.id === (pet.specialization || 'balanced'));
    const role = detectPetRole(pet);
    console.log(chalk.bold.cyan(`\n${t('build.title')}`));
    console.log(chalk.yellow(t('build.target', { name: pet.name })));
    console.log(chalk.gray(t('build.roleSpec', { role: getRoleName(role), spec: specialization?.name || '均衡' })));
    console.log(chalk.gray(t('build.resources', { books: saveData.player.resources.skillBooks || 0, gold: saveData.player.resources.gold || 0 })));
    if (!canChangeSpecialization(pet)) {
      console.log(chalk.gray(t('build.specLocked', { level: SPECIALIZATION_UNLOCK_LEVEL, current: pet.level })));
    }

    const action = await promptActionMenu(t('build.selectAction'), [
      { name: t('build.upgrade'), value: 'upgrade' },
      { name: t('build.bulkUpgrade'), value: 'bulk_trace' },
      { name: t('build.spec'), value: 'spec' },
      { name: t('build.analysis'), value: 'analysis' },
    ]);

    if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
    if (action === 'back') return saveData;
    if (action === 'upgrade') {
      saveData = await handleSkillUpgrade(saveData, pet);
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    }
    if (action === 'bulk_trace') {
      saveData = await handleTraceBulkUpgrade(saveData, pet);
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    }
    if (action === 'spec') {
      saveData = await handleSpecialization(saveData, pet);
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    }
    if (action === 'analysis') await printBuildAnalysis(saveData, pet);

    const refreshed = saveData.pets.find(item => item.id === targetPetId);
    if (refreshed) Object.assign(pet, refreshed);
    }
  });
}

async function handleSkillUpgrade(saveData, pet) {
  const skills = listUpgradeableSkills(pet);
  if (!skills.length) {
    console.log(chalk.yellow(t('build.noUpgradeable')));
    await pressEnter();
    return saveData;
  }

  const sorted = [...skills].sort((a, b) => {
    const o = (t) => ({ normal: 0, active: 1, buff: 2, debuff: 3, heal: 4, ultimate: 5 }[t] ?? 9);
    return o(a.type) - o(b.type);
  });

  const { skillId } = await inquirer.prompt([{
    type: 'list',
    name: 'skillId',
    message: t('build.selectNode'),
    choices: [
      ...sorted.map(skill => {
        const level = getSkillLevel(pet, skill.id);
        const targetLevel = Math.min(level + 1, 5);
        const cost = level >= 5 ? null : calcSkillUpgradeCost(skill.id, targetLevel);
        const summary = buildSkillGrowthSummary(skill.id, pet);
        const suffix = level >= 5
          ? chalk.gray(` ${t('build.maxLevel')}`)
          : chalk.gray(` ${t('build.levelTo', { level: targetLevel, books: cost.skillBooks, gold: cost.gold })}`);
        const sec = getTraceTypeLabel(skill.type);
        return {
          name: `[${sec}] ${skill.name}  ${chalk.yellow(`Lv.${level}`)}${suffix}`,
          value: skill.id,
          short: summary?.description || '',
        };
      }),
      { name: t('build.cancel'), value: 'cancel' },
      mainMenuChoice(),
    ],
    pageSize: 12,
  }]);

  if (isMainMenuSignal(skillId)) return MAIN_MENU_SIGNAL;
  if (skillId === 'cancel') return saveData;

  const preview = buildSkillGrowthSummary(skillId, pet);
  const currentLevel = getSkillLevel(pet, skillId);
  if (currentLevel >= 5) {
    console.log(chalk.yellow(t('build.skillMaxed')));
    await pressEnter();
    return saveData;
  }

  console.log(chalk.bold(`\n${preview.skill.name}  Lv.${currentLevel} → Lv.${currentLevel + 1}`));
  console.log(chalk.gray(preview.description));

  const { confirm } = await inquirer.prompt([{
    type: 'confirm',
    name: 'confirm',
    message: t('build.confirmUpgrade'),
    default: true,
  }]);
  if (!confirm) return saveData;

  const result = upgradeSkill(pet, saveData.player.resources, skillId);
  if (!result.success) {
    console.log(chalk.red(result.message));
    await pressEnter();
    return saveData;
  }

  console.log(chalk.green(`\n${result.message}`));
  console.log(chalk.gray(t('build.costSpent', { books: result.cost.skillBooks, gold: result.cost.gold })));
  await pressEnter();

  return {
    ...saveData,
    pets: saveData.pets.map(item => item.id === pet.id ? result.updatedPet : item),
    player: {
      ...saveData.player,
      resources: result.newResources,
    },
  };
}

async function handleSpecialization(saveData, pet) {
  if (!canChangeSpecialization(pet)) {
    console.log(chalk.yellow(`行迹专精将在 Lv.${SPECIALIZATION_UNLOCK_LEVEL} 解锁，当前等级 ${pet.level}`));
    await pressEnter();
    return saveData;
  }

  const specs = getAllSpecializations();
  const { specializationId } = await inquirer.prompt([{
    type: 'list',
    name: 'specializationId',
    message: '选择行迹专精分支：',
    choices: [
      ...specs.map(spec => ({
        name: `${spec.name}  ${chalk.gray(spec.desc)}  ${chalk.cyan(spec.focus.join(' / '))}`,
        value: spec.id,
      })),
      { name: '← 取消', value: 'cancel' },
      mainMenuChoice(),
    ],
    pageSize: 10,
  }]);

  if (isMainMenuSignal(specializationId)) return MAIN_MENU_SIGNAL;
  if (specializationId === 'cancel') return saveData;
  if ((pet.specialization || 'balanced') === specializationId) {
    console.log(chalk.yellow('当前已经是这一专精分支'));
    await pressEnter();
    return saveData;
  }

  const updatedPet = setPetSpecialization(pet, specializationId);
  const spec = specs.find(item => item.id === specializationId);
  console.log(chalk.green(`已切换为 ${spec.name}`));
  console.log(chalk.gray(spec.desc));
  await pressEnter();

  return {
    ...saveData,
    pets: saveData.pets.map(item => item.id === pet.id ? updatedPet : item),
  };
}

async function printBuildAnalysis(saveData, pet) {
  const analysis = analyzeBuild(pet, saveData.inventory, saveData.pets);
  const metricsTable = new Table({
    head: [chalk.gray('指标'), chalk.cyan('数值'), chalk.gray('说明')],
    colWidths: [14, 16, 38],
    style: { border: ['gray'] },
  });

  metricsTable.push(
    ['命途', analysis.pathLabel || analysis.battlePath, '战斗定位，与行迹/队伍原型联动'],
    ['定位', ROLE_NAMES[analysis.role] || analysis.role, analysis.specialization.desc],
    ['输出指标', `${analysis.metrics.outputScore}`, '综合攻击、暴击与核心技能倍率估算'],
    ['生存指标', `${analysis.metrics.survivalScore}`, '结合生命、防御和护盾估算'],
    ['控场指标', `${analysis.metrics.controlScore}`, '结合异常、减益和控制能力估算'],
    ['速度阈值', `${analysis.combatant.spd}`, analysis.metrics.speedTier.desc],
    ['暴击面板', `${analysis.metrics.critRate}% / ${analysis.metrics.critDamage}%`, '暴击率 / 暴击伤害'],
  );

  console.log(chalk.bold.cyan('\n── 构筑分析 ──'));
  console.log(metricsTable.toString());

  const growthTable = new Table({
    head: [chalk.gray('技能'), chalk.gray('等级'), chalk.gray('类型'), chalk.gray('成长摘要')],
    colWidths: [18, 10, 10, 50],
    style: { border: ['gray'] },
  });
  for (const item of analysis.growthSkills.slice(0, 6)) {
    growthTable.push([
      item.skill.name,
      `Lv.${item.level}`,
      item.skill.type,
      item.description,
    ]);
  }

  if (analysis.growthSkills.length > 0) {
    console.log(chalk.bold('\n行迹节点（技能等级）：'));
    console.log(growthTable.toString());
  }

  console.log(chalk.bold('\n联动结论：'));
  for (const line of buildSynergyLines(analysis)) {
    console.log(chalk.gray(`  · ${line}`));
  }

  if (analysis.relicSummary.length > 0) {
    console.log(chalk.bold('\n遗器评分：'));
    for (const relic of analysis.relicSummary) {
      const mainStatName = STAT_NAMES[relic.mainStatKey] || relic.mainStatKey;
      console.log(chalk.gray(`  · ${relic.slot}：${relic.tier} 档 / ${relic.score} 分 / ${RELIC_SETS[relic.setId]?.name || relic.setId} / 主词条 ${mainStatName}`));
    }
  }

  console.log(chalk.bold('\n构筑建议：'));
  for (const tip of analysis.tips) {
    console.log(chalk.yellow(`  · ${tip}`));
  }

  printTeamArchetypeSection(saveData);

  await pressEnter();
}
