export const DEFAULT_TODAY_EAT_CHOICES = ['肯德基', '大食堂', '泡面'];
export const MIN_TODAY_EAT_CHOICES = 2;

export function normalizeTodayEatChoices(input) {
  const base = Array.isArray(input) ? input : DEFAULT_TODAY_EAT_CHOICES;
  const seen = new Set();
  const normalized = [];

  for (const item of base) {
    const name = String(item ?? '').trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    normalized.push(name.slice(0, 24));
  }

  return normalized.length > 0 ? normalized : [...DEFAULT_TODAY_EAT_CHOICES];
}

export function getTodayEatChoices(saveData) {
  return normalizeTodayEatChoices(saveData?.settings?.todayEatChoices);
}

export function setTodayEatChoices(saveData, choices) {
  return {
    ...saveData,
    settings: {
      ...saveData.settings,
      todayEatChoices: normalizeTodayEatChoices(choices),
    },
  };
}

export function addTodayEatChoice(saveData, rawName) {
  const name = String(rawName ?? '').trim().slice(0, 24);
  if (!name) return { saveData, added: false, reason: '名字不能为空' };

  const choices = getTodayEatChoices(saveData);
  if (choices.includes(name)) return { saveData, added: false, reason: '这个选项已经存在了' };

  return { saveData: setTodayEatChoices(saveData, [...choices, name]), added: true, name };
}

export function removeTodayEatChoice(saveData, name) {
  const choices = getTodayEatChoices(saveData);
  if (choices.length <= MIN_TODAY_EAT_CHOICES) {
    return { saveData, removed: false, reason: `至少保留 ${MIN_TODAY_EAT_CHOICES} 个选项` };
  }
  return {
    saveData: setTodayEatChoices(saveData, choices.filter(item => item !== name)),
    removed: true,
    name,
  };
}

export function pickTodayEat(saveData) {
  const choices = getTodayEatChoices(saveData);
  if (choices.length < MIN_TODAY_EAT_CHOICES) {
    return { ok: false, reason: `至少需要 ${MIN_TODAY_EAT_CHOICES} 个选项才能随机` };
  }
  const picked = choices[Math.floor(Math.random() * choices.length)];
  return { ok: true, picked, choices };
}
