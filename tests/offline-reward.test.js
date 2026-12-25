import assert from 'node:assert/strict';
import { test } from 'node:test';
import inquirer from 'inquirer';
import { autoSave, handleOfflineReward } from '../src/cli/menus/mainMenuUtils.js';
import { PET_TEMPLATES } from '../src/config/pets.config.js';
import { createPet, createPlayer, createSaveDataFromPets } from '../src/models/SaveData.js';
import { OfflineRewardService } from '../src/services/OfflineRewardService.js';

test('离线收益在其他菜单自动保存后仍可领取，且领取后不重复发放', async () => {
  const pet = createPet(PET_TEMPLATES.rabbit, 'Rabbit', 'common', 'calm');
  const save = createSaveDataFromPets(createPlayer('Test'), [pet]);
  const hour = 3600000;
  save.lastExitTime = Date.now() - hour;
  const pending = OfflineRewardService.collectOfflineTime(save, save.lastExitTime + hour);
  assert.equal(pending.offlineRewardMillis, hour);
  let persisted;
  await autoSave(pending, { save: async data => { persisted = data; return true; } });
  assert.equal(persisted.offlineRewardMillis, hour);
  const restarted = OfflineRewardService.collectOfflineTime(persisted, persisted.lastExitTime + hour);
  assert.equal(restarted.offlineRewardMillis, hour * 2);
  const previousPrompt = inquirer.prompt;
  const previousLog = console.log;
  try {
    console.log = () => {};
    inquirer.prompt = async () => ({});
    const claimed = await handleOfflineReward(restarted);
    assert.ok(claimed.player.resources.gold > save.player.resources.gold);
    assert.equal(claimed.offlineRewardMillis, 0);
    assert.equal(claimed.offlineRewardPending, false);
    const again = await handleOfflineReward(claimed);
    assert.deepEqual(again.player.resources, claimed.player.resources);
  } finally {
    inquirer.prompt = previousPrompt;
    console.log = previousLog;
  }
});
