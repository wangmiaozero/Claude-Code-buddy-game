/**
 * 编队：共鸣分析 / 预设方案
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { v4 as uuidv4 } from 'uuid';
import { printDivider } from '../display.js';
import { t } from '../../i18n/index.js';
import { TEAM_SIZE, getTeamPets, DEFAULT_TEAM_NAME, TEAM_NAME_MAX_LEN } from '../../services/TeamService.js';
import { getTeamDisplayName } from './teamMenuName.js';
import { summarizeTeamBonds } from '../../services/teamResonanceSummary.js';
import { summarizeTeamArchetype } from '../../services/teamArchetypeSummary.js';

function padSlots(slots) {
  const s = Array.isArray(slots) ? [...slots] : [];
  while (s.length < TEAM_SIZE) s.push(null);
  return s.slice(0, TEAM_SIZE);
}

export async function showTeamResonancePanel(saveData) {
  const teamName = getTeamDisplayName(saveData);
  console.log(chalk.bold.cyan(`\n${t('team.resonanceTitle', { name: teamName })}`));
  const teamPets = getTeamPets(saveData.team, saveData.pets);
  const { activeBonds, tips } = summarizeTeamBonds(teamPets);
  const arch = summarizeTeamArchetype(teamPets, saveData.inventory);
  console.log(chalk.bold(`\n${t('team.archetype', { label: arch.labelZh || arch.primary })}`));
  for (const h of arch.hint) console.log(chalk.gray(`  · ${h}`));
  for (const l of arch.lines) console.log(chalk.gray(`  · ${l}`));
  if (arch.roles?.mainC) {
    const subName = arch.roles.subC?.name;
    const roleLine = subName
      ? t('team.roleMainC', { main: arch.roles.mainC.name, sub: subName })
      : t('team.roleMainCNoSub', { main: arch.roles.mainC.name });
    console.log(chalk.gray(`  · ${roleLine}`));
  }
  for (const g of arch.gaps || []) console.log(chalk.yellow(`  · ${t('team.gapSlot', { gap: g })}`));

  if (activeBonds.length === 0) {
    console.log(chalk.gray(`  ${t('team.noBonds')}`));
  } else {
    for (const b of activeBonds) {
      console.log(`  ${chalk.green('✓')} ${chalk.bold(b.name)}  —  ${chalk.gray(b.desc)}`);
    }
  }
  console.log(chalk.bold(`\n${t('team.optimizeTips')}`));
  for (const tip of tips) console.log(chalk.gray(`  · ${tip}`));
  printDivider();
  await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('team.pressEnterBack')) }]);
  return saveData;
}

export async function showTeamPresetMenu(saveData) {
  const presets = Array.isArray(saveData.teamPresets) ? saveData.teamPresets : [];
  const { action } = await inquirer.prompt([{
    type: 'list', name: 'action', message: t('team.presetTitle'),
    choices: [
      { name: t('team.presetSave'), value: 'save' },
      ...presets.map((p, i) => ({ name: t('team.presetLoad', { name: p.name }), value: `load:${i}` })),
      ...(presets.length ? [{ name: t('team.presetDelete'), value: 'del' }] : []),
      { name: t('team.back'), value: 'back' },
    ],
  }]);
  if (action === 'back') return saveData;

  if (action === 'save') {
    if (presets.length >= 5) {
      console.log(chalk.red(t('team.presetFull')));
      await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('team.pressEnterContinue')) }]);
      return saveData;
    }
    const curName = getTeamDisplayName(saveData);
    const defName = curName !== DEFAULT_TEAM_NAME
      ? t('team.presetDefaultName', { name: curName })
      : t('team.presetFallbackName', { n: presets.length + 1 });
    const { name } = await inquirer.prompt([{
      type: 'input', name: 'name', message: t('team.presetNamePrompt'), default: defName,
    }]);
    const slots = padSlots(saveData.team?.slots);
    const fallback = t('team.presetFallback');
    const savedName = (name || fallback).slice(0, 16);
    const next = [...presets, { id: uuidv4(), name: savedName, slots }];
    console.log(chalk.green(t('team.presetSaved', { name: savedName })));
    await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('team.pressEnterContinue')) }]);
    return { ...saveData, teamPresets: next };
  }

  if (action === 'del') {
    const { idx } = await inquirer.prompt([{
      type: 'list', name: 'idx', message: t('team.presetDeletePrompt'),
      choices: presets.map((p, i) => ({ name: p.name, value: i })),
    }]);
    const next = presets.filter((_, i) => i !== idx);
    return { ...saveData, teamPresets: next };
  }

  if (action.startsWith('load:')) {
    const idx = Number(action.split(':')[1]);
    const p = presets[idx];
    if (!p?.slots) return saveData;
    const validIds = new Set(saveData.pets.map(x => x.id));
    const slots = padSlots(p.slots).map(id => (id && validIds.has(id) ? id : null));
    const leader = slots[0] || saveData.activePetId;
    console.log(chalk.green(t('team.presetLoaded', { name: p.name })));
    await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('team.pressEnterContinue')) }]);
    const presetName = typeof p.name === 'string' && p.name.trim()
      ? p.name.trim().slice(0, TEAM_NAME_MAX_LEN)
      : DEFAULT_TEAM_NAME;
    return {
      ...saveData,
      team: { slots, name: presetName },
      activePetId: leader,
    };
  }

  return saveData;
}
