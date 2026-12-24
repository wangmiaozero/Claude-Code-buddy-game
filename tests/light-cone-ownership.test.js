import assert from 'node:assert/strict';
import { test } from 'node:test';
import inquirer from 'inquirer';
import { PET_TEMPLATES } from '../src/config/pets.config.js';
import { createLightCone } from '../src/logic/Equipment.js';
import { equipLightCone } from '../src/logic/EquipManager.js';
import { createPet, createPlayer, createSaveDataFromPets, normalizeSaveData } from '../src/models/SaveData.js';
import { showLightConeMenu } from '../src/ui/lightConeMenu.js';

function makeSave() {
  const pets = ['rabbit', 'rat'].map(id => createPet(PET_TEMPLATES[id], id, 'common', 'calm'));
  const save = createSaveDataFromPets(createPlayer('Test'), pets);
  const cone = createLightCone('warp_lc_dawn', 1);
  save.inventory.lightCones.push(cone);
  save.pets[0] = equipLightCone(pets[0], cone.id, save.inventory).updatedPet;
  return { save, cone };
}

async function playMenu(save, targetPetId, inputs) {
  const prompt = inquirer.prompt;
  const log = console.log;
  let index = 0;
  try {
    console.log = () => {};
    inquirer.prompt = async ([question]) => {
      const input = inputs[index++];
      assert.equal(question.name, input.name);
      if (input.check) input.check(question);
      return { [question.name]: input.value };
    };
    const result = await showLightConeMenu(save, { targetPetId });
    assert.equal(index, inputs.length);
    return result;
  } finally {
    inquirer.prompt = prompt;
    console.log = log;
  }
}

test('装备其他角色持有的光锥时确认转移，取消保留原归属', async () => {
  const { save, cone } = makeSave();
  const actions = [
    { name: 'action', value: 'equip' },
    { name: 'lcId', value: cone.id },
    { name: 'confirm', value: false, check: q => assert.equal(q.default, false) },
    { name: 'action', value: 'back' },
  ];
  const cancelled = await playMenu(save, save.pets[1].id, actions);
  assert.equal(cancelled.pets[0].equippedLightCone, cone.id);
  assert.equal(cancelled.pets[1].equippedLightCone, null);
  actions[2].value = true;
  const transferred = await playMenu(save, save.pets[1].id, actions);
  assert.equal(transferred.pets[0].equippedLightCone, null);
  assert.equal(transferred.pets[0].equippedLightConeRef, null);
  assert.equal(transferred.pets[1].equippedLightCone, cone.id);
  assert.equal(transferred.inventory.lightCones.length, 1);
});

test('叠影不消耗其他角色已装备或锁定的光锥', async () => {
  const { save, cone } = makeSave();
  const base = createLightCone(cone.templateId, 1);
  const locked = { ...createLightCone(cone.templateId, 1), locked: true };
  save.inventory.lightCones.push(base, locked);
  const actions = [
    { name: 'action', value: 'superimpose' },
    { name: 'baseId', value: base.id },
    { name: 'action', value: 'back' },
  ];
  const blocked = await playMenu(save, save.pets[1].id, actions);
  assert.equal(blocked.inventory.lightCones.length, 3);
  const spare = createLightCone(cone.templateId, 1);
  save.inventory.lightCones.push(spare);
  actions.splice(2, 0, { name: 'confirm', value: true });
  const upgraded = await playMenu(save, save.pets[1].id, actions);
  assert.deepEqual(upgraded.inventory.lightCones.map(c => c.id), [cone.id, base.id, locked.id]);
  assert.equal(upgraded.inventory.lightCones.find(c => c.id === base.id).superimposition, 2);
  assert.equal(upgraded.pets[0].equippedLightCone, cone.id);
});

test('旧档重复装备时保留主控角色的光锥，背包装备仍然存在', () => {
  const { save, cone } = makeSave();
  save.pets[1] = equipLightCone(save.pets[1], cone.id, save.inventory).updatedPet;
  save.activePetId = save.pets[1].id;
  const loaded = normalizeSaveData(save);
  assert.equal(loaded.pets[0].equippedLightCone, null);
  assert.equal(loaded.pets[0].equippedLightConeRef, null);
  assert.equal(loaded.pets[1].equippedLightCone, cone.id);
  assert.equal(loaded.inventory.lightCones.length, 1);
});
