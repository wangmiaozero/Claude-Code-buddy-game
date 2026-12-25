import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_STAMINA_OVERFLOW, STAMINA_REGEN_PER_HOUR } from '../src/config/game.config.js';
import { ResourceService } from '../src/services/ResourceService.js';

test('体力恢复累计不足整点的时间，重启和退出不会重复结算', () => {
  const base = 1000000;
  const interval = 3600000 / STAMINA_REGEN_PER_HOUR;
  let save = { player: { resources: { stamina: 10 } }, lastExitTime: base };
  save = ResourceService.settleStaminaRegen(save, base + interval * 0.6);
  assert.equal(save.player.resources.stamina, 10);
  assert.equal(save.lastStaminaRegenTime, base);
  save = ResourceService.settleStaminaRegen(save, base + interval * 1.2);
  assert.equal(save.player.resources.stamina, 11);
  assert.equal(save.lastStaminaRegenTime, base + interval);
  save = ResourceService.settleStaminaRegen(save, base + interval * 1.2);
  assert.equal(save.player.resources.stamina, 11);
  save = ResourceService.settleStaminaRegen(save, base + interval * 2);
  assert.equal(save.player.resources.stamina, 12);
});

test('体力达到上限时不积攒额外恢复时间，未来时间戳也不生成体力', () => {
  const base = 1000000;
  const interval = 3600000 / STAMINA_REGEN_PER_HOUR;
  const save = { player: { resources: { stamina: MAX_STAMINA_OVERFLOW - 1 } }, lastExitTime: base };
  const full = ResourceService.settleStaminaRegen(save, base + interval * 5);
  assert.equal(full.player.resources.stamina, MAX_STAMINA_OVERFLOW);
  assert.equal(full.lastStaminaRegenTime, base + interval * 5);
  assert.equal(ResourceService.regenStamina({ stamina: 10 }, base + interval, base).stamina, 10);
});
