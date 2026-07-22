/**
 * 系统邮箱服务
 */

import { now } from '../utils/time.js';
import { ResourceService } from './ResourceService.js';
import { fillTeamSlots } from './TeamService.js';
import { SYSTEM_MAILS } from './mailCatalog.js';
import { t } from '../i18n/index.js';
import {
  buildInventoryRewards,
  buildPetRewards,
  buildRewardPreview,
  formatMailItemReward,
  formatMailRewardLine,
  mergeInventory,
} from './mailRewardUtils.js';

function getClaimedMap(saveData) {
  return saveData?.mailbox?.claimed || {};
}

function isClaimed(saveData, mailId) {
  return Boolean(getClaimedMap(saveData)[mailId]);
}

function toViewModel(saveData, mail) {
  return {
    ...mail,
    claimed: isClaimed(saveData, mail.id),
    rewardPreview: buildRewardPreview(mail, saveData),
  };
}

function applyMailReward(saveData, mail, claimedAt = now()) {
  const inventoryRewards = buildInventoryRewards(mail);
  const petRewards = buildPetRewards(mail, saveData);
  const nextPets = [...(saveData.pets || []), ...petRewards];

  return {
    ...saveData,
    pets: nextPets,
    team: fillTeamSlots(saveData.team, petRewards.map(pet => pet.id)),
    player: {
      ...saveData.player,
      resources: ResourceService.add(saveData.player.resources, mail.rewards),
    },
    inventory: mergeInventory(saveData.inventory, inventoryRewards),
    mailbox: {
      claimed: {
        ...getClaimedMap(saveData),
        [mail.id]: claimedAt,
      },
    },
    _mailClaimRewards: {
      ...mail.rewards,
      relics: inventoryRewards.relics,
      lightCones: inventoryRewards.lightCones,
      pets: petRewards,
    },
  };
}

export { formatMailItemReward, formatMailRewardLine };

export const MailService = {
  getSystemMails() {
    return [...SYSTEM_MAILS];
  },

  listMails(saveData) {
    return SYSTEM_MAILS.map(mail => toViewModel(saveData, mail));
  },

  getUnclaimedCount(saveData) {
    return this.listMails(saveData).filter(mail => !mail.claimed).length;
  },

  claimMail(saveData, mailId) {
    const mail = SYSTEM_MAILS.find(item => item.id === mailId);
    if (!mail) return { success: false, message: t('mail.notExist') };
    if (isClaimed(saveData, mailId)) return { success: false, message: t('mail.alreadyClaimed') };

    const updatedSaveData = applyMailReward(saveData, mail);
    return {
      success: true,
      message: t('mail.claimSuccess', { title: mail.title }),
      rewards: updatedSaveData._mailClaimRewards,
      updatedSaveData: { ...updatedSaveData, _mailClaimRewards: undefined },
    };
  },

  claimAll(saveData) {
    const unclaimed = this.listMails(saveData).filter(mail => !mail.claimed);
    if (unclaimed.length === 0) return { success: false, message: t('mail.noneAvailable') };

    let updatedSaveData = saveData;
    const totalRewards = { relics: [], lightCones: [], pets: [] };
    const claimedAt = now();

    for (const mail of unclaimed) {
      updatedSaveData = applyMailReward(updatedSaveData, mail, claimedAt);
      const rewards = updatedSaveData._mailClaimRewards;
      for (const [key, value] of Object.entries(rewards)) {
        if (Array.isArray(value)) totalRewards[key].push(...value);
        else totalRewards[key] = (totalRewards[key] || 0) + value;
      }
    }

    return {
      success: true,
      message: t('mail.claimAllSuccess', { n: unclaimed.length }),
      mails: unclaimed,
      rewards: totalRewards,
      updatedSaveData: { ...updatedSaveData, _mailClaimRewards: undefined },
    };
  },
};
