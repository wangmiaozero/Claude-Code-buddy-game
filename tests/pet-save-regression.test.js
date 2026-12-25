import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { stripVTControlCharacters } from 'node:util';
import { test } from 'node:test';
import { printPetCard } from '../src/cli/display.js';
import { handleExit } from '../src/cli/menus/mainMenuUtils.js';
import { persistPromptSaveContext, pushPromptSaveContext, setPromptSaveStorage, consumeLastPromptSavedData } from '../src/cli/menuUtils.js';
import { PET_TEMPLATES } from '../src/config/pets.config.js';
import { setLang, t } from '../src/i18n/index.js';
import { createPet, createPlayer, createSaveDataFromPets } from '../src/models/SaveData.js';
import { MailService } from '../src/services/MailService.js';
import { LocalStorage } from '../src/storage/LocalStorage.js';
import { decryptSave, encryptSave } from '../src/utils/saveCrypto.js';
import { validateSave, VERDICT } from '../src/utils/saveValidation.js';

const templates = Object.values(PET_TEMPLATES);

function makeSave() {
  const pet = createPet(templates[0], 'Test Pet', 'common', 'calm');
  return createSaveDataFromPets(createPlayer('Test Player'), [pet]);
}

function temporaryDirectory(context) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pet-save-test-'));
  context.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('pet cards render all pet and character templates in both languages', () => {
  const log = console.log;
  let output = '';
  console.log = value => { output += String(value); };
  try {
    for (const lang of ['zh', 'en']) {
      setLang(lang);
      for (const template of templates) {
        output = '';
        const pet = createPet(template, 'Test Pet', 'common', 'calm');
        printPetCard(pet, { showAscii: false });
        assert.ok(output.includes(t('display.name')));
        if (template.series === 'warp_lane') {
          assert.ok(!output.includes(t('display.personality')));
        } else {
          assert.ok(output.includes(t('display.personality')));
          assert.ok(output.includes(t('personality.calm')));
        }
      }
    }
  } finally {
    console.log = log;
    setLang('zh');
  }
});

test('claiming all system mails on day one is valid and preserves the jade balance', async context => {
  const result = MailService.claimAll(makeSave());
  assert.equal(result.success, true);
  assert.equal(result.rewards.crystals, 22_400);
  const save = result.updatedSaveData;
  save.player.resources.crystals = 22_427;
  assert.deepEqual(validateSave(save), { verdict: VERDICT.CLEAN, reasons: [] });
  assert.equal(save.player.resources.crystals, 22_427);
  assert.equal(MailService.claimAll(save).success, false);

  const storage = new LocalStorage(path.join(temporaryDirectory(context), 'save.json'));
  assert.equal(await storage.save(save), true);
  assert.equal((await storage.load()).player.resources.crystals, 22_427);

  save.player.resources.crystals = -1;
  assert.equal(validateSave(save).verdict, VERDICT.SUSPICIOUS);
  save.player.resources.crystals = 10_000_000;
  assert.notEqual(validateSave(save).verdict, VERDICT.CLEAN);
});

test('save retains a valid previous snapshot and recovers a damaged primary', async context => {
  const dir = temporaryDirectory(context);
  const savePath = path.join(dir, 'save.json');
  const storage = new LocalStorage(savePath);
  const original = makeSave();
  assert.equal(await storage.save(original), true);
  const lastValid = fs.readFileSync(savePath, 'utf-8');
  assert.equal(fs.readFileSync(`${savePath}.previous`, 'utf-8'), lastValid);
  const updated = { ...original, player: { ...original.player, name: 'Updated' } };
  assert.equal(await storage.save(updated), true);
  assert.equal(fs.readFileSync(`${savePath}.previous`, 'utf-8'), lastValid);
  assert.equal((await storage.load()).player.name, 'Updated');

  assert.equal(await storage.save(null), false);
  assert.equal((await storage.load()).player.name, 'Updated');

  const damaged = '{"v":1';
  fs.writeFileSync(savePath, damaged);
  assert.equal(await storage.load({ readOnly: true }), null);
  assert.equal(fs.readFileSync(savePath, 'utf-8'), damaged);
  assert.equal((await storage.load()).player.name, original.player.name);
  assert.equal(fs.readFileSync(savePath, 'utf-8'), lastValid);
  const broken = fs.readdirSync(dir).find(name => name.includes('.broken-'));
  assert.ok(broken);
  assert.equal(fs.readFileSync(path.join(dir, broken), 'utf-8'), damaged);
  assert.equal(await storage.save(updated), true);
  assert.equal((await storage.load()).player.name, 'Updated');
  assert.equal(await storage.delete(), true);
  assert.equal(fs.existsSync(`${savePath}.previous`), false);
});

test('incomplete and non-UTF-8 saves recover with a byte-for-byte copy of the damaged file', async context => {
  const dir = temporaryDirectory(context);
  const original = makeSave();
  const incomplete = JSON.parse(encryptSave(original));
  delete incomplete.data;
  const damagedFiles = [
    Buffer.from('{}'),
    Buffer.from(JSON.stringify(incomplete)),
    Buffer.from([0xff, 0xc3, 0x01]),
  ];
  for (const [index, damaged] of damagedFiles.entries()) {
    const filename = `save.${index}.json`;
    const storage = new LocalStorage(path.join(dir, filename));
    assert.equal(await storage.save(original), true);
    fs.writeFileSync(storage.getPath(), damaged);
    assert.equal((await storage.load()).player.id, original.player.id);
    const backup = fs.readdirSync(dir).find(name => name.startsWith(`${filename}.broken-`));
    assert.ok(backup);
    assert.deepEqual(fs.readFileSync(path.join(dir, backup)), damaged);
  }
});

test('invalid saves without a usable backup and incompatible versions stay intact', async context => {
  const dir = temporaryDirectory(context);
  const savePath = path.join(dir, 'save.json');
  const storage = new LocalStorage(savePath);
  const current = makeSave();
  const badEnvelope = JSON.parse(encryptSave(current));
  badEnvelope.hmac = 'short';
  const damaged = JSON.stringify(badEnvelope);
  assert.equal(decryptSave(damaged).tampered, true);
  assert.equal(decryptSave('null').data, null);
  fs.writeFileSync(savePath, damaged);
  await assert.rejects(storage.load(), /没有可恢复的自动备份/);
  assert.equal(fs.readFileSync(savePath, 'utf-8'), damaged);
  assert.equal(await storage.save(current), false);
  assert.equal(fs.readFileSync(savePath, 'utf-8'), damaged);

  const incompatible = encryptSave({ ...current, saveVersion: current.saveVersion + 1 });
  fs.writeFileSync(savePath, incompatible);
  fs.writeFileSync(`${savePath}.previous`, encryptSave(current));
  await assert.rejects(storage.load(), /存档版本不匹配/);
  assert.equal(fs.readFileSync(savePath, 'utf-8'), incompatible);
});

test('a partially corrupted pet list recovers from the last complete save instead of dropping a pet', async context => {
  const savePath = path.join(temporaryDirectory(context), 'save.json');
  const storage = new LocalStorage(savePath);
  const original = makeSave();
  original.pets.push(createPet(templates[1], 'Second Pet', 'rare', 'calm'));
  assert.equal(await storage.save(original), true);
  const invalid = structuredClone(original);
  invalid.pets[1].name = '';
  const goodRaw = fs.readFileSync(savePath, 'utf8');
  assert.equal(await storage.save(invalid), false);
  assert.equal(fs.readFileSync(savePath, 'utf8'), goodRaw);
  fs.writeFileSync(savePath, encryptSave(invalid));
  assert.deepEqual((await storage.load()).pets.map(p => p.id), original.pets.map(p => p.id));
});

test('controlled exit reports failure when the final save cannot be written', async () => {
  const save = makeSave();
  assert.equal(await handleExit(save, { save: async () => false }), false);
  assert.equal(await handleExit(save, { save: async () => true }), true);
});

test('interrupt saving uses the current nested menu state and reports storage failure', async () => {
  const original = makeSave();
  const updated = { ...original, player: { ...original.player, name: 'New Name' } };
  const parent = pushPromptSaveContext(() => original);
  const child = pushPromptSaveContext(() => updated);
  try {
    let written;
    setPromptSaveStorage({ save: async data => { written = data; return true; } });
    assert.equal(await persistPromptSaveContext(), true);
    assert.equal(written.player.name, 'New Name');
    setPromptSaveStorage({ save: async () => false });
    assert.equal(await persistPromptSaveContext(), false);
  } finally {
    child();
    parent();
    consumeLastPromptSavedData();
    setPromptSaveStorage(null);
  }
});

test('version command leaves even a damaged save intact and play stops safely', context => {
  const dir = temporaryDirectory(context);
  const dataDir = path.join(dir, '.pet-cli');
  fs.mkdirSync(dataDir);
  const savePath = path.join(dataDir, 'save.json');
  fs.writeFileSync(savePath, 'broken');
  const env = { ...process.env, HOME: dir, USERPROFILE: dir, WANGMIAO_DEV_PROFILE: '' };
  const version = spawnSync(process.execPath, ['bin/pet-game.js', '--version'], { env, encoding: 'utf-8' });
  assert.equal(version.status, 0, version.stderr);
  assert.match(version.stdout.trim(), /^\d+\.\d+\.\d+$/);
  assert.equal(version.stderr, '');
  assert.equal(fs.readFileSync(savePath, 'utf-8'), 'broken');

  const play = spawnSync(process.execPath, ['bin/pet-game.js'], { env, encoding: 'utf-8', timeout: 10_000 });
  assert.equal(play.status, 1, play.stderr);
  assert.match(play.stderr, /已停止启动以保护存档/);
  assert.equal(fs.readFileSync(savePath, 'utf-8'), 'broken');
});

test('Ctrl+C during the pet menu saves an interaction before exiting the CLI', { timeout: 25_000 }, async context => {
  const dir = temporaryDirectory(context);
  const storage = new LocalStorage(path.join(dir, '.pet-cli', 'save.json'));
  const original = makeSave();
  original.settings.language = 'zh';
  assert.equal(await storage.save(original), true);
  const env = { ...process.env, HOME: dir, USERPROFILE: dir, WANGMIAO_DEV_PROFILE: '', NO_COLOR: '1' };
  const child = spawn(process.execPath, ['bin/pet-game.js'], { env, stdio: 'pipe' });
  let output = '';
  let closed = false;
  child.stdout.setEncoding('utf8').on('data', chunk => { output += chunk; });
  child.stderr.resume();
  child.stdin.on('error', () => {});
  const done = new Promise(resolve => child.on('close', code => { closed = true; resolve(code); }));
  context.after(() => { if (!closed) child.kill(); });

  async function select(expected, keys) {
    const deadline = Date.now() + 5000;
    while (!closed && !stripVTControlCharacters(output).includes(expected) && Date.now() < deadline) {
      await delay(50);
    }
    assert.ok(stripVTControlCharacters(output).includes(expected), expected);
    output = '';
    child.stdin.write(keys);
    await delay(150);
  }

  setLang('zh');
  await select(t('menu.main.pet'), '\r');
  await select(t('pet.selectManage'), '\r');
  await select(t('pet.feed'), '\x1b[B\r');
  await select(t('pet.continueManage'), '\x03');
  assert.equal(await Promise.race([done, delay(5000, null, { ref: false })]), 0);
  const loaded = await storage.load();
  assert.equal(loaded.daily.firstFeed, true);
  assert.ok(loaded.pets[0].intimacy > original.pets[0].intimacy);
});
