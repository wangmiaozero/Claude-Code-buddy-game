import assert from 'node:assert/strict';
import { test } from 'node:test';
import inquirer from 'inquirer';
import { PET_TEMPLATES } from '../src/config/pets.config.js';
import { createPlayer, createPet, createSaveDataFromPets, normalizeSaveData } from '../src/models/SaveData.js';
import { handleChainBattle } from '../src/cli/menus/battleMenuChain.js';
import { consumeLastPromptSavedData, setPromptSaveStorage } from '../src/cli/menuUtils.js';
import { BATTLE_STAMINA_COST } from '../src/config/game.config.js';

test('编队连战每场结算后保存，最终资源与每日战斗次数一致', async () => {
  const pets = ['rabbit', 'rat'].map(id => createPet(PET_TEMPLATES[id], id, 'rare', 'calm'));
  const save = createSaveDataFromPets(createPlayer('Test'), pets);
  const snapshots = [];
  const oldPrompt = inquirer.prompt;
  const oldLog = console.log;
  const oldTimeout = globalThis.setTimeout;
  try {
    console.log = () => {};
    globalThis.setTimeout = callback => queueMicrotask(callback);
    setPromptSaveStorage({ save: async data => { snapshots.push(structuredClone(data)); return true; } });
    inquirer.prompt = async ([q]) => ({ [q.name]: q.name === 'chainType' ? 'wild' : q.name === 'chainMode' ? 3 : '' });
    const result = await handleChainBattle(save, pets[0], 1);
    assert.equal(snapshots.length, 3);
    for (let i = 0; i < snapshots.length; i++) {
      assert.equal(snapshots[i].daily.battleCount, i + 1);
      assert.equal(snapshots[i].player.resources.stamina, save.player.resources.stamina - BATTLE_STAMINA_COST * (i + 1));
    }
    assert.equal(result.daily.battleCount, 3);
    assert.equal(result.player.playerTotalExp, snapshots[2].player.playerTotalExp);
    assert.deepEqual(normalizeSaveData(result).player.resources, snapshots[2].player.resources);
  } finally {
    setPromptSaveStorage(null);
    consumeLastPromptSavedData();
    inquirer.prompt = oldPrompt;
    console.log = oldLog;
    globalThis.setTimeout = oldTimeout;
  }
});
