import assert from 'node:assert/strict';
import { test } from 'node:test';
import inquirer from 'inquirer';
import { showDungeonMenu } from '../src/cli/menus/dungeonMenu.js';
import { PET_TEMPLATES } from '../src/config/pets.config.js';
import { setLang, t } from '../src/i18n/index.js';
import { createPet, createPlayer, createSaveDataFromPets } from '../src/models/SaveData.js';

test('材料副本的难度选择在中英文界面正常显示', async () => {
  const previousPrompt = inquirer.prompt;
  const previousLog = console.log;
  const pet = createPet(PET_TEMPLATES.rabbit, 'Test Rabbit', 'common', 'calm');
  const save = createSaveDataFromPets(createPlayer('Test'), [pet]);

  try {
    console.log = () => {};
    for (const language of ['zh', 'en']) {
      setLang(language);
      let step = 0;
      inquirer.prompt = async ([question]) => {
        step++;
        if (step === 1) return { action: 'material' };
        if (step === 2) return { dungeonId: 'exp_ruins' };
        if (step === 3) {
          assert.equal(question.name, 'tier');
          const tiers = question.choices.filter(choice => choice.value >= 1 && choice.value <= 10);
          assert.equal(tiers.length, 10);
          assert.ok(tiers[0].name.includes(t('dungeon.recommended')));
          assert.ok(tiers[9].disabled);
          return { tier: 0 };
        }
        return { action: 'back' };
      };
      assert.equal(await showDungeonMenu(save, pet, () => async () => {}), save);
      assert.equal(step, 4);
    }
  } finally {
    inquirer.prompt = previousPrompt;
    console.log = previousLog;
    setLang('zh');
  }
});
