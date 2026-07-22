import { PET_TEMPLATES } from '../config/pets.config.js';
import { PERSONALITIES } from '../config/game.config.js';
import { createPet } from '../models/SaveData.js';
import { ResourceService } from './ResourceService.js';
import { pickRandom } from '../utils/random.js';
import { t } from '../i18n/index.js';

const DIVINE_CONTRACTS = [
  {
    speciesId: 'qilin',
    monsterId: 'thunder_qilin',
    requiredKills: 1,
    cost: { divineSigils: 6, bossTokens: 1 },
    sourceHintKey: 'svc.divine.sourceHint.qilin',
  },
  {
    speciesId: 'phoenix',
    monsterId: 'phoenix_warrior',
    requiredKills: 1,
    cost: { divineSigils: 6, mythicFragments: 1 },
    sourceHintKey: 'svc.divine.sourceHint.phoenix',
  },
  {
    speciesId: 'xuanwu',
    monsterId: 'xuanwu_sentinel',
    requiredKills: 1,
    cost: { divineSigils: 6, bossTokens: 1 },
    sourceHintKey: 'svc.divine.sourceHint.xuanwu',
  },
  {
    speciesId: 'zhuque',
    monsterId: 'divine_phoenix_lord',
    requiredKills: 1,
    cost: { divineSigils: 8, bossTokens: 2 },
    sourceHintKey: 'svc.divine.sourceHint.zhuque',
  },
  {
    speciesId: 'pixiu',
    monsterId: 'pixiu_treasurer',
    requiredKills: 1,
    cost: { divineSigils: 8, crystals: 3 },
    sourceHintKey: 'svc.divine.sourceHint.pixiu',
  },
  {
    speciesId: 'longui',
    monsterId: 'dragon_tortoise_colossus',
    requiredKills: 1,
    cost: { divineSigils: 8, breakthroughMats: 2 },
    sourceHintKey: 'svc.divine.sourceHint.longui',
  },
  {
    speciesId: 'shenying',
    monsterId: 'azure_eagle_soarer',
    requiredKills: 1,
    cost: { divineSigils: 8, trainingTickets: 10 },
    sourceHintKey: 'svc.divine.sourceHint.shenying',
  },
  {
    speciesId: 'baihu',
    monsterId: 'divine_baihu_general',
    requiredKills: 1,
    cost: { divineSigils: 10, bossTokens: 2, mythicFragments: 1 },
    sourceHintKey: 'svc.divine.sourceHint.baihu',
  },
];

function getRecruitRarity(template) {
  const bias = template?.rarityBias || 'sr';
  return ['rare', 'sr', 'epic', 'legendary', 'mythic'].includes(bias) ? bias : 'sr';
}

function getOwnedSpecies(saveData) {
  return new Set((saveData.pets || []).map(pet => pet.speciesId));
}

export function getDivineContractStatus(saveData) {
  const resources = saveData.player?.resources || {};
  const monsterDex = saveData.monsterDex || {};
  const ownedSpecies = getOwnedSpecies(saveData);

  return DIVINE_CONTRACTS.map(contract => {
    const template = PET_TEMPLATES[contract.speciesId];
    const monsterState = monsterDex[contract.monsterId] || {};
    const currentKills = monsterState.defeatedCount || 0;
    const unlocked = currentKills >= contract.requiredKills;
    const affordable = ResourceService.hasEnough(resources, contract.cost);
    const owned = ownedSpecies.has(contract.speciesId);

    return {
      ...contract,
      template,
      currentKills,
      unlocked,
      affordable,
      owned,
      canRecruit: !owned && unlocked && affordable,
      sourceHint: t(contract.sourceHintKey),
    };
  });
}

export function recruitDivinePet(saveData, speciesId, petName = '') {
  const contract = getDivineContractStatus(saveData).find(item => item.speciesId === speciesId);
  if (!contract || !contract.template) {
    return { success: false, message: t('svc.divine.notFound') };
  }
  if (contract.owned) {
    return { success: false, message: t('svc.divine.alreadyOwned') };
  }
  if (!contract.unlocked) {
    return { success: false, message: t('svc.divine.conditionNotMet', { monsterId: contract.monsterId }) };
  }
  if (!contract.affordable) {
    return { success: false, message: t('svc.divine.resourceInsufficient') };
  }

  const finalName = (petName || '').trim() || contract.template.name;
  const pet = createPet(
    contract.template,
    finalName,
    getRecruitRarity(contract.template),
    pickRandom(PERSONALITIES)
  );

  return {
    success: true,
    message: t('svc.divine.success', { name: finalName }),
    updatedSaveData: {
      ...saveData,
      pets: [...(saveData.pets || []), pet],
      player: {
        ...saveData.player,
        resources: ResourceService.deduct(saveData.player.resources, contract.cost),
      },
    },
    recruitedPet: pet,
    contract,
  };
}
