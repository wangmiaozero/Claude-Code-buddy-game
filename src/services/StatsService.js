/**
 * 数据统计聚合服务
 */

import { getPetRarityDisplayName } from '../utils/petDisplayRarity.js';
import { calcLevelFromExpForPet } from '../core/experience.js';
import { now } from '../utils/time.js';
import { getPlayerDisplayName } from './PlayerProgressionService.js';

export class StatsService {
  static getAccountStats(saveData) {
    const player = saveData.player;
    const pets = saveData.pets || [];
    const ageDays = Math.floor((now() - player.createdAt) / (1000 * 60 * 60 * 24));

    let totalBattles = 0, totalTraining = 0, totalChats = 0;
    for (const pet of pets) {
      totalBattles += pet.battleCount || 0;
      totalTraining += pet.trainingCount || 0;
      totalChats += pet.chatCount || 0;
    }

    return {
      name: getPlayerDisplayName(player, pets),
      accountAgeDays: Math.max(1, ageDays),
      totalLoginDays: player.totalLoginDays || 1,
      consecutiveLoginDays: player.consecutiveLoginDays || 1,
      totalPets: pets.length,
      totalBattles,
      totalTraining,
      totalChats,
    };
  }

  static getPetStats(pet) {
    const { level } = calcLevelFromExpForPet(pet);
    return {
      name: pet.name,
      speciesId: pet.speciesId,
      level,
      rarity: getPetRarityDisplayName(pet),
      element: pet.element,
      intimacy: pet.intimacy || 0,
      companionDays: pet.companionDays || 0,
      battleCount: pet.battleCount || 0,
      trainingCount: pet.trainingCount || 0,
      chatCount: pet.chatCount || 0,
      chainWins: pet.chainWins || 0,
      levelBossWins: pet.levelBossWins || 0,
      breakthroughStage: pet.breakthroughStage || 0,
      specialization: pet.specialization || 'balanced',
    };
  }

  static getChallengeStats(saveData) {
    const cr = saveData.challengeRecords || {};
    const allTime = cr.allTime || {};
    const tower = cr.tower || {};
    const bossRecord = saveData.bossRecord || {};

    return {
      towerHighestFloor: tower.highestFloor || 0,
      allTimeTowerClears: allTime.towerClears || 0,
      allTimeDungeonRuns: allTime.dungeonRuns || 0,
      allTimeEventClears: allTime.eventClears || 0,
      dungeonBestTiers: allTime.dungeonBestTiers || {},
      levelBossClears: Object.keys(bossRecord.levelBossClears || {}).length,
    };
  }

  static getResourceSnapshot(saveData) {
    const r = saveData.player.resources || {};
    const inv = saveData.inventory || {};
    return {
      gold: r.gold || 0,
      food: r.food || 0,
      trainingTickets: r.trainingTickets || 0,
      stamina: r.stamina || 0,
      crystals: r.crystals || 0,
      potions: r.potions || 0,
      skillBooks: r.skillBooks || 0,
      evolutionStones: r.evolutionStones || 0,
      bossTokens: r.bossTokens || 0,
      lightConeCores: r.lightConeCores || 0,
      relicDust: r.relicDust || 0,
      travelerGuides: r.travelerGuides || 0,
      characterMaterials: r.characterMaterials || 0,
      relicCount: (inv.relics || []).length,
      lightConeCount: (inv.lightCones || []).length,
    };
  }
}
