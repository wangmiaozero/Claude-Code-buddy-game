/**
 * 无宠物上下文时：选择养成操作的目标宠物
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { calcLevelFromExpForPet } from '../core/experience.js';
import { PET_TEMPLATES } from '../config/pets.config.js';
import { colorPetRarity, colorElement } from './display.js';
import { getSeriesLabel, getUnitSubLabel } from '../utils/seriesLabel.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice } from './menuUtils.js';
import { getTeamSlotIndex } from '../services/TeamService.js';

/**
 * @returns {Promise<string|null|symbol>} petId | null 取消 | MAIN_MENU_SIGNAL
 */
export async function promptTargetPetForBuild(saveData, message = chalk.bold('选择目标宠物/角色：')) {
  const pets = saveData.pets || [];
  if (pets.length === 0) return null;

  const choices = pets.map(p => {
    const tpl = PET_TEMPLATES[p.speciesId];
    const { level } = calcLevelFromExpForPet(p);
    const series = getSeriesLabel(tpl);
    const subLabel = getUnitSubLabel(p, tpl);
    const isLeader = p.id === saveData.activePetId;
    const slotIdx = getTeamSlotIndex(saveData.team, p.id);
    const mark = isLeader ? chalk.green(' ★主控') : (slotIdx >= 0 ? chalk.cyan(` ·编队#${slotIdx + 1}`) : '');
    return {
      name: `${chalk.bold(p.name)}  Lv.${level}  ${colorPetRarity(p)}  ${colorElement(p.element)}  ${chalk.gray(`${series}${subLabel ? ` · ${subLabel}` : ''}`)}${mark}`,
      value: p.id,
    };
  });
  choices.push({ name: '← 取消', value: '_cancel' });
  choices.push(mainMenuChoice());

  const { id } = await inquirer.prompt([{
    type: 'list',
    name: 'id',
    message,
    choices,
    pageSize: 12,
  }]);

  if (isMainMenuSignal(id)) return MAIN_MENU_SIGNAL;
  if (id === '_cancel') return null;
  return id;
}
