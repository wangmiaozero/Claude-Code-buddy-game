/**
 * 跃迁四角色验证档（WANGMIAO_DEV_PROFILE=wangmiao_warp）
 * v1.0.48：等级压到可晋阶范围内，遗器 +6 档，光锥 Lv.20，资源独立不复制开服邮件
 */

import { createPlayer, createPet, createSaveDataFromPets, createEmptyEquipmentSlots, createEndgameState } from '../models/SaveData.js';
import { expToPlayerLevel, calcPlayerLevelFromTotalExp } from '../core/playerExperience.js';
import { MAX_PLAYER_LEVEL } from '../services/PlayerProgressionConstants.js';
import { PET_TEMPLATES } from '../config/pets.config.js';
import { expToLevel } from '../core/experience.js';
import { MOOD } from '../config/game.config.js';
import { createRelic, enhanceRelic, createLightCone, enhanceLightCone } from '../logic/Equipment.js';
import { isDevSeedRuntimeAllowed } from './devRuntime.js';

const WARP_SPECIES = ['warp_jingyuan', 'warp_sparkle', 'warp_robin', 'warp_aventurine'];
const WARP_LC = ['warp_lc_dawn', 'warp_lc_game', 'warp_lc_night', 'warp_lc_fate'];
const WARP_RELICS = [
  ['head', 'grand_duke', 5, 6],
  ['hand', 'grand_duke', 5, 6],
  ['body', 'grand_duke', 5, 6],
  ['feet', 'grand_duke', 5, 6],
  ['orb', 'saltsato', 5, 6],
  ['rope', 'saltsato', 5, 6],
];

function buildSkillLevels(pet, level = 3) {
  const levels = {};
  for (const skillId of [...(pet.skills || []), ...(pet.ultimateSkill ? [pet.ultimateSkill] : [])]) {
    levels[skillId] = level;
  }
  return levels;
}

function equipWarp(pet, inventory, relicPlan) {
  const equippedRelics = createEmptyEquipmentSlots();
  const equippedRelicRefs = createEmptyEquipmentSlots();
  for (const [slot, setId, stars, level] of relicPlan) {
    const relic = enhanceRelic(createRelic(slot, setId, stars), level);
    inventory.relics.push(relic);
    equippedRelics[slot] = relic.id;
    equippedRelicRefs[slot] = {
      id: relic.id,
      slot: relic.slot,
      setId: relic.setId,
      stars: relic.stars,
      mainStatKey: relic.mainStat?.key ?? null,
      createdAt: relic.createdAt,
    };
  }
  return { equippedRelics, equippedRelicRefs };
}

export function createWarpLaneDevSave() {
  if (!isDevSeedRuntimeAllowed()) {
    throw new Error('wangmiao_warp dev seed 仅在源码开发运行时可用（dist 产物不会加载）');
  }
  const player = createPlayer('warp-lane-dev');
  player.resources = {
    ...player.resources,
    gold: 80000,
    crystals: 2000,
    starRailPass: 40,
    starRailSpecialPass: 40,
    relicDust: 600,
    lightConeCores: 30,
  };

  const inventory = { relics: [], lightCones: [] };
  const pets = WARP_SPECIES.map((speciesId, i) => {
    const tpl = PET_TEMPLATES[speciesId];
    const pet = createPet(tpl, tpl.name, 'mythic', 'brave');
    const lcTpl = WARP_LC[i];
    const lc = enhanceLightCone(createLightCone(lcTpl, 1), 20);
    inventory.lightCones.push(lc);
    const { equippedRelics, equippedRelicRefs } = equipWarp(pet, inventory, WARP_RELICS);
    return {
      ...pet,
      totalExp: expToLevel(45),
      level: 45,
      specialization: i === 3 ? 'sustain' : 'burst',
      mood: MOOD.EXCITED,
      intimacy: 200,
      loyalty: 150,
      battleCount: 20,
      trainingCount: 15,
      chatCount: 10,
      companionDays: 10,
      breakthroughStage: 4,
      evolutionStage: 3,
      skillLevels: buildSkillLevels(pet, 3),
      equippedRelics,
      equippedRelicRefs,
      equippedLightCone: lc.id,
      equippedLightConeRef: {
        id: lc.id,
        templateId: lc.templateId,
        stars: lc.stars,
        superimposition: lc.superimposition,
        createdAt: lc.createdAt,
      },
    };
  });

  const saveData = createSaveDataFromPets(player, pets);
  saveData.settings.debug = true;
  saveData.player.lastLoginDate = 'warp-dev';
  saveData.player.totalLoginDays = 15;
  saveData.player.consecutiveLoginDays = 3;
  const pexp = expToPlayerLevel(Math.min(45, MAX_PLAYER_LEVEL));
  saveData.player.playerTotalExp = pexp;
  saveData.player.playerLevel = calcPlayerLevelFromTotalExp(pexp).level;
  saveData.inventory = inventory;
  saveData.mailbox = { claimed: {} };
  saveData.redeemedCodes = {};
  saveData.endgameState = createEndgameState();

  return saveData;
}
