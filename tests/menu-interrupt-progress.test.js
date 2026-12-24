import assert from 'node:assert/strict';
import { test } from 'node:test';
import inquirer from 'inquirer';
import { PET_TEMPLATES } from '../src/config/pets.config.js';
import { POOL_TYPES } from '../src/config/warp/warpCatalog.js';
import { createPlayer, createPet, createSaveDataFromPets } from '../src/models/SaveData.js';
import { runWarpPoolFlow } from '../src/cli/menus/warpMenuPool.js';
import { runWarpExchangeFlow } from '../src/cli/menus/warpMenuExchange.js';
import { showUtilityMenu } from '../src/cli/menus/utilityMenu.js';
import { MAIN_MENU_SIGNAL, consumeLastPromptSavedData, persistPromptSaveContext, setPromptSaveStorage } from '../src/cli/menuUtils.js';

function makeSave() {
  const pet = createPet(PET_TEMPLATES.rabbit, 'Rabbit', 'common', 'calm');
  const save = createSaveDataFromPets(createPlayer('Test'), [pet]);
  save.player.resources.starRailPass = 10;
  save.player.resources.crystals = 1000;
  return save;
}

async function simulateMenu(play, choices) {
  const oldPrompt = inquirer.prompt;
  const oldLog = console.log;
  let saved;
  setPromptSaveStorage({ save: async data => { saved = data; return true; } });
  try {
    console.log = () => {};
    inquirer.prompt = async ([question]) => {
      if (!choices.length) throw new Error('Unexpected prompt');
      const value = choices.shift();
      if (question.name === '_' || value === MAIN_MENU_SIGNAL) {
        assert.equal(await persistPromptSaveContext(), true);
      }
      return { [question.name]: value };
    };
    const result = await play();
    assert.equal(choices.length, 0);
    return { saved, result };
  } finally {
    setPromptSaveStorage(null);
    consumeLastPromptSavedData();
    inquirer.prompt = oldPrompt;
    console.log = oldLog;
  }
}

test('跃迁与兑换完成后，等待回车时退出可保存刚获得的道具和资源', async () => {
  const save = makeSave();
  const pulled = await simulateMenu(() => runWarpPoolFlow(save, POOL_TYPES.standard), [1, '']);
  assert.equal(pulled.saved.player.resources.starRailPass, 9);
  assert.equal(pulled.saved.warpHistory.length, 1);
  assert.deepEqual(pulled.saved.warpHistory, pulled.result.saveData.warpHistory);

  const exchanged = await simulateMenu(() => runWarpExchangeFlow(save), ['pass', 1, '']);
  assert.equal(exchanged.saved.player.resources.crystals, 840);
  assert.equal(exchanged.saved.player.resources.starRailPass, 11);
});

test('在工具菜单添加食物选项后直接返回主菜单会保留修改', async () => {
  const save = makeSave();
  const { saved, result } = await simulateMenu(
    () => showUtilityMenu(save), ['eat', 'add', 'QA Meal', MAIN_MENU_SIGNAL],
  );
  assert.equal(result, MAIN_MENU_SIGNAL);
  assert.ok(saved.settings.todayEatChoices.includes('QA Meal'));
});
