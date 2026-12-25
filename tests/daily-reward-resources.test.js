import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PET_TEMPLATES } from '../src/config/pets.config.js';
import { createPlayer, createPet, createSaveDataFromPets, normalizeSaveData } from '../src/models/SaveData.js';
import { DailyService } from '../src/services/DailyService.js';
import { ResourceService } from '../src/services/ResourceService.js';

test('每日首次互动奖励只将数字资源写入存档', () => {
  const pet = createPet(PET_TEMPLATES.rabbit, 'Rabbit', 'common', 'calm');
  const save = createSaveDataFromPets(createPlayer('Test'), [pet]);
  const initial = { ...save.player.resources };
  for (const action of ['firstChat', 'firstFeed', 'firstTrain']) {
    const result = DailyService.markFirstAction(save.daily, action);
    assert.equal(typeof result.message, 'string');
    save.daily = result.updatedDaily;
    save.player.resources = ResourceService.add(save.player.resources, result.reward);
    assert.equal(DailyService.markFirstAction(save.daily, action).reward, null);
  }
  assert.deepEqual(save.player.resources, {
    ...initial, gold: initial.gold + 60, food: initial.food + 1,
    trainingTickets: initial.trainingTickets + 1,
  });
  const expected = normalizeSaveData(save).player.resources;
  const legacy = { ...save.player.resources, message: '0First feed reward' };
  save.player.resources = legacy;
  assert.deepEqual(normalizeSaveData(save).player.resources, expected);
  assert.equal(legacy.message, '0First feed reward');
});
