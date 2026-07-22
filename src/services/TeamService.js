/**
 * 编队服务 — 四宠编队管理
 *
 * 编队数据结构：saveData.team = { slots: [petId×4], name: string }
 * slots 长度固定 4，空位为 null
 * slots[0] 为主控宠物（= activePetId）
 */

export const TEAM_SIZE = 4;
export const DEFAULT_TEAM_NAME = '队伍1';
export const TEAM_NAME_MAX_LEN = 24;

function ensureTeamName(team) {
  const n = typeof team?.name === 'string' && team.name.trim()
    ? team.name.trim().slice(0, TEAM_NAME_MAX_LEN)
    : DEFAULT_TEAM_NAME;
  return n;
}

/** 保留队名，仅替换 slots */
export function withSlots(team, slots) {
  return { slots, name: ensureTeamName(team) };
}

export function setTeamName(team, rawName) {
  const trimmed = String(rawName ?? '').trim().slice(0, TEAM_NAME_MAX_LEN);
  const name = trimmed || DEFAULT_TEAM_NAME;
  const base = Array.isArray(team?.slots) ? [...team.slots] : new Array(TEAM_SIZE).fill(null);
  while (base.length < TEAM_SIZE) base.push(null);
  return { slots: base.slice(0, TEAM_SIZE), name };
}

/**
 * 为旧档或新档生成默认编队
 * 规则：activePetId 放 slot 0，其余宠物按顺序填入，最多 4 只
 */
export function createDefaultTeam(pets, activePetId) {
  const slots = new Array(TEAM_SIZE).fill(null);
  if (!pets || pets.length === 0) {
    return withSlots({ name: DEFAULT_TEAM_NAME }, slots);
  }

  const validActiveId = pets.some(p => p.id === activePetId) ? activePetId : pets[0].id;
  slots[0] = validActiveId;

  const rest = pets.filter(p => p.id !== validActiveId);
  for (let i = 0; i < Math.min(rest.length, TEAM_SIZE - 1); i++) {
    slots[i + 1] = rest[i].id;
  }

  return withSlots({ name: DEFAULT_TEAM_NAME }, slots);
}

/**
 * 获取编队中的宠物列表（保持顺序，过滤无效 id）
 */
export function getTeamPets(team, allPets) {
  if (!team?.slots) return [];
  const petMap = new Map(allPets.map(p => [p.id, p]));
  return team.slots
    .filter(id => id && petMap.has(id))
    .map(id => petMap.get(id));
}

/**
 * 获取编队中的有效 petId 列表
 */
export function getTeamPetIds(team) {
  if (!team?.slots) return [];
  return team.slots.filter(Boolean);
}

/**
 * 检查宠物是否在编队中
 */
export function isInTeam(team, petId) {
  return getTeamPetIds(team).includes(petId);
}

/** petId 在编队中的槽位索引 0–3，不在队返回 -1 */
export function getTeamSlotIndex(team, petId) {
  if (!team?.slots || typeof petId !== 'string') return -1;
  const i = team.slots.indexOf(petId);
  return i >= 0 ? i : -1;
}

/**
 * 添加宠物到编队（放入第一个空位）
 * 返回新 team 或 null（队伍已满或已在队伍中）
 */
export function addToTeam(team, petId) {
  if (isInTeam(team, petId)) return null;
  const slots = [...team.slots];
  const emptyIdx = slots.indexOf(null);
  if (emptyIdx === -1) return null;
  slots[emptyIdx] = petId;
  return withSlots(team, slots);
}

/**
 * 用新增宠物填充现有编队空位
 */
export function fillTeamSlots(team, petIds = []) {
  const slots = Array.isArray(team?.slots)
    ? [...team.slots]
    : new Array(TEAM_SIZE).fill(null);

  for (const petId of petIds) {
    if (!petId || slots.includes(petId)) continue;
    const emptyIdx = slots.indexOf(null);
    if (emptyIdx === -1) break;
    slots[emptyIdx] = petId;
  }

  return withSlots(team || { name: DEFAULT_TEAM_NAME }, slots);
}

/**
 * 从编队中移除宠物
 * 不允许移除 slot 0（主控宠物）
 * 返回新 team 或 null（不在队伍中或是主控）
 */
export function removeFromTeam(team, petId) {
  const idx = team.slots.indexOf(petId);
  if (idx <= 0) return null; // -1 = 不在队伍, 0 = 主控不可移除
  const slots = [...team.slots];
  slots[idx] = null;
  // 压缩：把后面的往前挪，保持 slot 0 不动
  const compressed = [slots[0], ...slots.slice(1).filter(Boolean)];
  while (compressed.length < TEAM_SIZE) compressed.push(null);
  return withSlots(team, compressed);
}

/**
 * 交换两个位置的宠物
 */
export function swapPositions(team, idxA, idxB) {
  if (idxA < 0 || idxA >= TEAM_SIZE || idxB < 0 || idxB >= TEAM_SIZE) return null;
  if (idxA === idxB) return null;
  const slots = [...team.slots];
  [slots[idxA], slots[idxB]] = [slots[idxB], slots[idxA]];
  return withSlots(team, slots);
}

/**
 * 设置主控宠物（将指定宠物移到 slot 0）
 * 返回 { team, activePetId }
 */
export function setLeader(team, petId) {
  const idx = team.slots.indexOf(petId);
  if (idx === -1 || idx === 0) return null;
  const newTeam = swapPositions(team, 0, idx);
  return { team: newTeam, activePetId: petId };
}

/**
 * 确保编队与 activePetId 一致
 * 如果 activePetId 不在 slot 0，调整编队
 */
export function syncTeamWithActive(team, activePetId, allPets) {
  if (!team?.slots) return createDefaultTeam(allPets, activePetId);

  const slots = [...team.slots];

  // 如果 activePetId 已在 slot 0，无需调整
  if (slots[0] === activePetId) return withSlots(team, slots);

  // 如果 activePetId 在其他位置，交换到 slot 0
  const idx = slots.indexOf(activePetId);
  if (idx > 0) {
    [slots[0], slots[idx]] = [slots[idx], slots[0]];
    return withSlots(team, slots);
  }

  // activePetId 不在编队中，替换 slot 0
  slots[0] = activePetId;
  return withSlots(team, slots);
}
