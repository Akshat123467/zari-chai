import type { CalculatorSlug, UnitSystem } from './types.ts';

export interface SavedTakeoff {
  id: string;
  slug: CalculatorSlug;
  title: string;
  headline: string;
  url: string;
  unit: UnitSystem;
  savedAt: number;
}

const STORAGE_KEY = 'qb-saved-takeoffs';
const MAX_SAVED = 20;

export function loadSavedTakeoffs(): SavedTakeoff[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTakeoff(entry: Omit<SavedTakeoff, 'id' | 'savedAt'>): SavedTakeoff[] {
  const existing = loadSavedTakeoffs();
  const item: SavedTakeoff = {
    ...entry,
    id: `${entry.slug}-${Date.now()}`,
    savedAt: Date.now(),
  };
  const deduped = existing.filter((e) => e.url !== entry.url);
  const next = [item, ...deduped].slice(0, MAX_SAVED);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function deleteSavedTakeoff(id: string): SavedTakeoff[] {
  const next = loadSavedTakeoffs().filter((e) => e.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
