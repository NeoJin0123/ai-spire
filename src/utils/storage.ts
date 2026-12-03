import { CgId, CompendiumEntryId, EndingRoute, GlobalProgressSave, ItemId, PlayerClassId, RunSaveState } from '../types/game';

const RUN_SAVE_KEY = 'ai_tower_active_run_v1';
const PROGRESS_SAVE_KEY = 'ai_tower_progress_v1';

export const DEFAULT_PROGRESS: GlobalProgressSave = {
  unlockedClasses: ['normal-user'],
  seenCharacters: ['normal-user'],
  seenSkills: [],
  seenItems: ['nano-gel'],
  seenCgs: [],
  completedEndings: [],
  hardCleared: false,
  totalClears: 0,
};

export function loadGlobalProgress(): GlobalProgressSave {
  try {
    const raw = localStorage.getItem(PROGRESS_SAVE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<GlobalProgressSave>;
    return {
      unlockedClasses: Array.isArray(parsed.unlockedClasses) && parsed.unlockedClasses.length > 0
        ? (Array.from(new Set(['normal-user', ...parsed.unlockedClasses])) as PlayerClassId[])
        : ['normal-user'],
      seenCharacters: Array.isArray(parsed.seenCharacters)
        ? (Array.from(new Set(['normal-user', ...parsed.seenCharacters])) as CompendiumEntryId[])
        : ['normal-user'],
      seenSkills: Array.isArray(parsed.seenSkills) ? Array.from(new Set(parsed.seenSkills)) : [],
      seenItems: Array.isArray(parsed.seenItems)
        ? (Array.from(new Set(['nano-gel', ...parsed.seenItems])) as ItemId[])
        : ['nano-gel'],
      seenCgs: Array.isArray(parsed.seenCgs) ? parsed.seenCgs : [],
      completedEndings: Array.isArray(parsed.completedEndings) ? parsed.completedEndings : [],
      hardCleared: Boolean(parsed.hardCleared),
      totalClears: typeof parsed.totalClears === 'number' ? parsed.totalClears : 0,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveGlobalProgress(progress: GlobalProgressSave): void {
  try {
    localStorage.setItem(PROGRESS_SAVE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadActiveRun(): RunSaveState | null {
  try {
    const raw = localStorage.getItem(RUN_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RunSaveState;
    if (!parsed || !parsed.runId || !Array.isArray(parsed.floors)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveRun(run: RunSaveState): void {
  try {
    localStorage.setItem(RUN_SAVE_KEY, JSON.stringify({ ...run, savedAt: Date.now() }));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearActiveRun(): void {
  try {
    localStorage.removeItem(RUN_SAVE_KEY);
  } catch {
    // Ignore
  }
}

export function markCharactersSeen(
  progress: GlobalProgressSave,
  ids: CompendiumEntryId[]
): GlobalProgressSave {
  const merged = Array.from(new Set([...progress.seenCharacters, ...ids]));
  if (merged.length === progress.seenCharacters.length) return progress;
  const next = { ...progress, seenCharacters: merged };
  saveGlobalProgress(next);
  return next;
}

export function markCgSeen(progress: GlobalProgressSave, cgId: CgId): GlobalProgressSave {
  if (progress.seenCgs.includes(cgId)) return progress;
  const next = { ...progress, seenCgs: [...progress.seenCgs, cgId] };
  saveGlobalProgress(next);
  return next;
}

export function markSkillsSeen(
  progress: GlobalProgressSave,
  skillIds: string[]
): GlobalProgressSave {
  const merged = Array.from(new Set([...progress.seenSkills, ...skillIds]));
  if (merged.length === progress.seenSkills.length) return progress;
  const next = { ...progress, seenSkills: merged };
  saveGlobalProgress(next);
  return next;
}

export function markItemsSeen(
  progress: GlobalProgressSave,
  itemIds: ItemId[]
): GlobalProgressSave {
  const merged = Array.from(new Set([...progress.seenItems, ...itemIds]));
  if (merged.length === progress.seenItems.length) return progress;
  const next = { ...progress, seenItems: merged };
  saveGlobalProgress(next);
  return next;
}

export function recordRunVictory(
  progress: GlobalProgressSave,
  route: EndingRoute,
  isHard: boolean
): { progress: GlobalProgressSave; newlyUnlockedClass: PlayerClassId | null } {
  const unlocked = new Set<PlayerClassId>(progress.unlockedClasses);
  let newlyUnlocked: PlayerClassId | null = null;

  if (!unlocked.has('programmer')) {
    unlocked.add('programmer');
    newlyUnlocked = 'programmer';
  }
  if (isHard && !unlocked.has('developer')) {
    unlocked.add('developer');
    newlyUnlocked = 'developer';
  }

  const completedEndings = progress.completedEndings.includes(route)
    ? progress.completedEndings
    : [...progress.completedEndings, route];

  const next: GlobalProgressSave = {
    ...progress,
    unlockedClasses: Array.from(unlocked),
    completedEndings,
    hardCleared: progress.hardCleared || isHard,
    totalClears: progress.totalClears + 1,
  };
  saveGlobalProgress(next);
  return { progress: next, newlyUnlockedClass: newlyUnlocked };
}
