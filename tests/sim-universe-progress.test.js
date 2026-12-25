import assert from 'node:assert/strict';
import { test } from 'node:test';
import inquirer from 'inquirer';
import { PET_TEMPLATES } from '../src/config/pets.config.js';
import { createPet, createPlayer, createSaveDataFromPets } from '../src/models/SaveData.js';
import { createRun, recordNodeReward } from '../src/services/simulatedUniverse/RunService.js';
import { createSimUniverseState, currentSuPeriodKey } from '../src/services/simulatedUniverse/StateService.js';
import { getProgress } from '../src/config/simulatedUniverse/nodeMap.js';
import { runLoop } from '../src/cli/menus/simulatedUniverse/runLoop.js';
import { showSimUniverseMenu } from '../src/cli/menus/simulatedUniverse/mainEntry.js';
import { generatePlanarOrnament } from '../src/services/simulatedUniverse/RewardService.js';

function makeSave() {
  const pet = createPet(PET_TEMPLATES.rabbit, 'Rabbit', 'common', 'calm');
  const save = createSaveDataFromPets(createPlayer('Test'), [pet]);
  save.simUniverseState = { ...createSimUniverseState(), periodKey: currentSuPeriodKey() };
  return save;
}

test('模拟宇宙普通节点和首领战失败时停止探索，不把失败节点计为通关', async () => {
  const save = makeSave();
  const oldPrompt = inquirer.prompt;
  const oldLog = console.log;
  const oldTimeout = globalThis.setTimeout;
  const oldRandom = Math.random;
  try {
    console.log = () => {};
    globalThis.setTimeout = callback => queueMicrotask(callback);
    Math.random = () => 0.99;
    inquirer.prompt = async ([q]) => {
      if (q.name === 'action') {
        assert.ok(q.choices.some(c => c.value === 'enter'), '战败后应立即结束');
        return { action: 'enter' };
      }
      return { [q.name]: '' };
    };
    for (const bossOnly of [false, true]) {
      const run = createRun('abundance', {}, { difficultyId: 'IV' });
      if (bossOnly) {
        for (const world of run.nodeMap.worlds) {
          for (const node of world.nodes) node.completed = node.type !== 'boss';
        }
      }
      const before = getProgress(run.nodeMap).done;
      const result = await runLoop(run, save.pets, save);
      assert.equal(result.failed, true);
      assert.equal(result.completed, false);
      assert.equal(getProgress(result.run.nodeMap).done, before);
    }
  } finally {
    inquirer.prompt = oldPrompt;
    console.log = oldLog;
    globalThis.setTimeout = oldTimeout;
    Math.random = oldRandom;
  }
});

test('模拟宇宙节点金币、经验、积分和饰品记录并在通关时发放', async () => {
  const save = makeSave();
  const item = generatePlanarOrnament(1);
  const run = recordNodeReward(createRun('hunt'), { gold: 70, exp: 40, suPoints: 50, items: [item] });
  assert.equal(run.gold, 370);
  assert.equal(run.totalSuPoints, 50);
  for (const world of run.nodeMap.worlds) for (const node of world.nodes) node.completed = true;
  save.simUniverseState.activeRun = run;
  const oldPrompt = inquirer.prompt;
  const oldLog = console.log;
  try {
    console.log = () => {};
    inquirer.prompt = async ([q]) => ({ [q.name]: q.name === 'action' ? 'continue' : '' });
    const result = await showSimUniverseMenu(save);
    assert.equal(result.simUniverseState.activeRun, null);
    assert.equal(result.simUniverseState.weeklyScore, 550);
    assert.equal(result.simUniverseState.bestBossCleared, true);
    assert.ok(result.inventory.relics.some(relic => relic.id === item.id));
    assert.ok(result.pets[0].totalExp > save.pets[0].totalExp);
    assert.ok(result.player.playerTotalExp > save.player.playerTotalExp);
  } finally {
    inquirer.prompt = oldPrompt;
    console.log = oldLog;
  }
});
