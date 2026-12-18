import { CITIES } from '../data/cities';
import { BIRTH_TRAITS, TURN_FORTUNES } from '../data/randomness';
import { createInitialTalents } from '../data/talents';
import type { GameState, SaveSlotMeta } from '../types/game';
import { formatTurnAge } from '../utils/format';
import { computeNetWorth, SAVE_SCHEMA_VERSION } from './turnEngine';

const INDEX_KEY = 'raise_to_18_saves_index_v1';
const SAVE_PREFIX = 'raise_to_18_save_';

function normalizeLoadedState(state: GameState): GameState {
  return {
    ...state,
    talents: { ...createInitialTalents(), ...(state.talents ?? {}) },
    birthTrait: state.birthTrait ?? BIRTH_TRAITS[0],
    currentFortune: state.currentFortune ?? TURN_FORTUNES[TURN_FORTUNES.length - 1],
    activeTasks: (state.activeTasks ?? []).map((t) => ({
      ...t,
      rarity: t.rarity ?? 'common',
    })),
    freeRerollsLeft: typeof state.freeRerollsLeft === 'number' ? state.freeRerollsLeft : 1,
    explorationsThisTurn:
      typeof state.explorationsThisTurn === 'number' ? state.explorationsThisTurn : 0,
  };
}

function isValidGameState(candidate: unknown): candidate is GameState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Partial<GameState>;
  return (
    obj.version === SAVE_SCHEMA_VERSION &&
    typeof obj.saveId === 'string' &&
    typeof obj.turn === 'number' &&
    typeof obj.cash === 'number' &&
    typeof obj.debt === 'number' &&
    Array.isArray(obj.stages) &&
    obj.stages.length === 6 &&
    Boolean(obj.config && obj.market && obj.holdings)
  );
}

export function listSaveSlots(): SaveSlotMeta[] {
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a: SaveSlotMeta, b: SaveSlotMeta) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function saveGameState(state: GameState): void {
  try {
    localStorage.setItem(`${SAVE_PREFIX}${state.saveId}`, JSON.stringify(state));
    const slots = listSaveSlots().filter((s) => s.saveId !== state.saveId);
    const meta: SaveSlotMeta = {
      saveId: state.saveId,
      childName: state.config.childName,
      cityName: CITIES[state.config.cityTier].name,
      ageLabel: formatTurnAge(state.turn),
      turn: state.turn,
      netWorth: computeNetWorth(state),
      status: state.status,
      updatedAt: state.updatedAt,
    };
    slots.unshift(meta);
    localStorage.setItem(INDEX_KEY, JSON.stringify(slots.slice(0, 12)));
  } catch {
    // Ignore quota errors silently in private browsing mode
  }
}

export function loadGameState(saveId: string): GameState | null {
  try {
    const raw = localStorage.getItem(`${SAVE_PREFIX}${saveId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValidGameState(parsed) ? normalizeLoadedState(parsed) : null;
  } catch {
    return null;
  }
}

export function deleteSaveSlot(saveId: string): void {
  try {
    localStorage.removeItem(`${SAVE_PREFIX}${saveId}`);
    const slots = listSaveSlots().filter((s) => s.saveId !== saveId);
    localStorage.setItem(INDEX_KEY, JSON.stringify(slots));
  } catch {
    // Ignore storage errors
  }
}

export function exportGameStateJson(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function importGameStateJson(rawJson: string): {
  ok: boolean;
  state?: GameState;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJson);
    if (!isValidGameState(parsed)) {
      return { ok: false, error: '存档文件格式不匹配或版本不兼容，请检查后重试。' };
    }
    const imported: GameState = normalizeLoadedState({
      ...parsed,
      saveId: `import_${Date.now()}`,
      updatedAt: Date.now(),
    });
    saveGameState(imported);
    return { ok: true, state: imported };
  } catch {
    return { ok: false, error: '无法解析 JSON 存档文件，请确认文件未损坏。' };
  }
}
