import inquirer from 'inquirer';
import chalk from 'chalk';
import ListPrompt from 'inquirer/lib/prompts/list.js';
import observe from 'inquirer/lib/utils/events.js';
import { filter, take, takeUntil } from 'rxjs';
import { showBossMode } from './menus/bossModeMenu.js';
import { normalizeSaveData } from '../models/SaveData.js';
import { now } from '../utils/time.js';
import { t } from '../i18n/index.js';

export const MAIN_MENU_SIGNAL = '__main_menu__';
export const BOSS_MODE_SIGNAL = '__boss_mode__';

let mainListRegistered = false;
let promptPatched = false;
const originalPrompt = inquirer.prompt.bind(inquirer);
let promptSaveStorage = null;
const promptSaveContextStack = [];
let lastPromptSavedData = null;

class MainMenuListPrompt extends ListPrompt {
  _run(cb) {
    const prompt = super._run(cb);
    const events = observe(this.rl);
    const bossModeEnabled = this.opt.enableBossModeHotkey !== false;

    if (bossModeEnabled) {
      events.keypress
        .pipe(
          filter(({ key, value }) => (key?.name || value || '').toLowerCase() === 'b'),
          takeUntil(events.line),
          take(1),
        )
        .forEach(() => {
          this.onSubmit(BOSS_MODE_SIGNAL);
        });
    }

    if (this.opt.extraHotkeys) {
      const hotkeys = Object.entries(this.opt.extraHotkeys)
        .map(([hotkey, value]) => ({
          hotkey: hotkey.toLowerCase(),
          value,
        }))
        .filter(item => item.hotkey !== 'b');
      events.keypress
        .pipe(
          filter(({ key, value }) => {
            const pressed = (key?.name || value || '').toLowerCase();
            return hotkeys.some(item => item.hotkey === pressed);
          }),
          takeUntil(events.line),
          take(1),
        )
        .forEach(({ key, value }) => {
          const pressed = (key?.name || value || '').toLowerCase();
          const match = hotkeys.find(item => item.hotkey === pressed);
          if (match) this.onSubmit(match.value);
        });
    }

    if (this.opt.enableMainMenuHotkey) {
      events.keypress
        .pipe(
          filter(({ key, value }) => (key?.name || value || '').toLowerCase() === 'm'),
          takeUntil(events.line),
          take(1),
        )
        .forEach(() => {
          this.onSubmit(this.opt.mainMenuValue || MAIN_MENU_SIGNAL);
        });
    }
    return prompt;
  }
}

function ensureMainListPrompt() {
  if (mainListRegistered) return;
  inquirer.registerPrompt('main-list', MainMenuListPrompt);
  mainListRegistered = true;
}

function hasMainMenuChoice(choices) {
  return Array.isArray(choices) && choices.some(choice => choice && typeof choice === 'object' && choice.value === MAIN_MENU_SIGNAL);
}

function normalizeQuestion(question) {
  if (!question || typeof question !== 'object') return question;
  if (question.type !== 'list' && question.type !== 'main-list') return question;
  return {
    ...question,
    type: 'main-list',
    enableBossModeHotkey: question.enableBossModeHotkey !== false,
    enableMainMenuHotkey: question.enableMainMenuHotkey ?? hasMainMenuChoice(question.choices) ?? Boolean(question.mainMenuValue),
    mainMenuValue: question.mainMenuValue || MAIN_MENU_SIGNAL,
  };
}

async function runInterruptiblePrompt(questions, answers) {
  const pending = originalPrompt(questions, answers);
  const ui = pending.ui;
  if (!ui?.rl || !ui.onForceClose) return pending;

  // Inquirer 9 的默认处理会向自身发送 SIGINT，Windows 会直接终止进程。
  ui.rl.removeListener('SIGINT', ui.onForceClose);
  process.removeListener('exit', ui.onForceClose);
  const close = () => ui.close();
  const interrupt = () => {
    process.removeListener('exit', close);
    close();
    if (!process.emit('SIGINT')) process.exit(130);
  };
  ui.rl.once('SIGINT', interrupt);
  process.once('exit', close);
  try {
    return await pending;
  } finally {
    ui.rl.removeListener('SIGINT', interrupt);
    process.removeListener('exit', close);
  }
}

async function runPatchedPrompt(questions, answers) {
  const normalizedQuestions = Array.isArray(questions)
    ? questions.map(normalizeQuestion)
    : normalizeQuestion(questions);

  while (true) {
    const result = await runInterruptiblePrompt(normalizedQuestions, answers);
    const values = Object.values(result || {});
    const hasBossModeSignal = values.some(value => value === BOSS_MODE_SIGNAL);
    const hasMainMenuSignal = values.some(value => isMainMenuSignal(value));

    if (hasBossModeSignal || hasMainMenuSignal) {
      await persistPromptSaveContext();
    }

    if (!hasBossModeSignal) return result;
    await showBossMode();
  }
}

export function ensureMenuPrompts() {
  ensureMainListPrompt();
  if (!promptPatched) {
    inquirer.prompt = runPatchedPrompt;
    promptPatched = true;
  }
}

export function setPromptSaveStorage(storage) {
  promptSaveStorage = storage;
}

export function pushPromptSaveContext(getSaveData) {
  promptSaveContextStack.push(getSaveData);
  return () => {
    const idx = promptSaveContextStack.lastIndexOf(getSaveData);
    if (idx >= 0) promptSaveContextStack.splice(idx, 1);
  };
}

export async function withPromptSaveContext(getSaveData, fn) {
  const dispose = pushPromptSaveContext(getSaveData);
  try {
    return await fn();
  } finally {
    dispose();
  }
}

export async function persistPromptSaveContext() {
  if (!promptSaveStorage) return false;
  for (let i = promptSaveContextStack.length - 1; i >= 0; i--) {
    const getSaveData = promptSaveContextStack[i];
    const saveData = typeof getSaveData === 'function' ? getSaveData() : null;
    const normalized = normalizeSaveData(saveData);
    if (!normalized) continue;
    const data = { ...normalized, lastExitTime: now() };
    lastPromptSavedData = data;
    return await promptSaveStorage.save(data);
  }
  return false;
}

export function consumeLastPromptSavedData() {
  const data = lastPromptSavedData;
  lastPromptSavedData = null;
  return data;
}

export function isMainMenuSignal(value) {
  return value === MAIN_MENU_SIGNAL || Boolean(value && value.__mainMenu === true);
}

export function mainMenuSignal(payload = null) {
  return { __mainMenu: true, payload };
}

export function getMainMenuPayload(value) {
  return value && value.__mainMenu === true ? value.payload : null;
}

export function bubbleMainMenu(value, _fallbackPayload = null) {
  if (!isMainMenuSignal(value)) return value;
  const payload = getMainMenuPayload(value);
  return payload == null ? MAIN_MENU_SIGNAL : mainMenuSignal(payload);
}

export function isBossModeSignal(value) {
  return value === BOSS_MODE_SIGNAL;
}

export function mainMenuChoice(name) {
  return { name: name || `${t('common.backToMain')}`, value: MAIN_MENU_SIGNAL };
}

export function withMainMenuChoice(choices, name) {
  return [...choices, mainMenuChoice(name || `${t('common.backToMain')}`)];
}

export async function promptActionMenu(message, baseChoices, options = {}) {
  const {
    includeBack = true,
    backLabel,
    includeMainMenu = true,
    mainMenuLabel,
  } = options;

  ensureMainListPrompt();
  const choices = [...baseChoices];

  if (includeBack) {
    choices.push({ name: backLabel || t('common.back'), value: 'back' });
  }
  if (includeMainMenu) {
    const label = mainMenuLabel || t('common.backToMain');
    choices.push({ name: `${label}${chalk.gray(t('common.hotkeySuffix', { key: 'm' }))}`, value: MAIN_MENU_SIGNAL });
  }

  const { action } = await inquirer.prompt([{
    type: 'main-list',
    name: 'action',
    message: message,
    choices,
    mainMenuValue: MAIN_MENU_SIGNAL,
    enableMainMenuHotkey: includeMainMenu,
  }]);

  return action;
}
