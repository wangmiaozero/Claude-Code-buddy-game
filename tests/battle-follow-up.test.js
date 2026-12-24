import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TIER1_ENEMIES } from '../src/config/enemies/tier1.js';
import { PET_TEMPLATES } from '../src/config/pets.config.js';
import { createCombatant } from '../src/core/battleCombatant.js';
import { BATTLE_EVENT_TYPES } from '../src/core/battleEventBus.js';
import { t } from '../src/i18n/index.js';
import { createPet } from '../src/models/SaveData.js';
import { runTeamBattle } from '../src/services/teamBattleRunner.js';

function player(speciesId) {
  const template = PET_TEMPLATES[speciesId];
  const pet = createPet(template, template.name, 'common', 'calm');
  const unit = createCombatant({ ...pet, template, skills: ['basic_attack'] }, true);
  unit.atk = 1000;
  return unit;
}

async function checkFollowUp(team, attacker, messageKey) {
  const crab = TIER1_ENEMIES.find(enemy => enemy.id === 'mud_crab');
  const enemies = [3, 4].map(level => createCombatant({ ...crab, level }));
  team[0].spd = 200;

  // 强制暴击与追击，让首击击倒第一只，追加普攻击倒第二只。
  const random = Math.random;
  let result;
  try {
    Math.random = () => 0;
    result = await runTeamBattle(team, enemies, []);
  } finally {
    Math.random = random;
  }

  assert.equal(result.winner, 'player');
  assert.equal(result.turns, 1);
  assert.ok(result.logs.includes(t(messageKey, { name: attacker.name })));
  const followUps = result.battleCtx.events.getHistory()
    .filter(event => event.type === BATTLE_EVENT_TYPES.FOLLOW_UP);
  assert.deepEqual(followUps.map(event => event.payload), [
    { ally: attacker.name, target: enemies[1].name },
  ]);
}

test('巡猎队友在主攻目标倒下后追击下一只敌人', async () => {
  const rat = player('rat');
  await checkFollowUp([player('rabbit'), rat], rat, 'battle.fu.hunt');
});

test('毁灭角色暴击后再动并正常结算战斗', async () => {
  const tiger = player('tiger');
  await checkFollowUp([tiger], tiger, 'battle.fu.dest');
});
