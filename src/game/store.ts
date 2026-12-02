import { create } from "zustand";

export type Phase = "menu" | "play" | "pause" | "won";

type HudState = {
  phase: Phase;
  time: number;
  gems: number;
  gemTotal: number;
  best: number | null;
  freshBest: boolean;
  glError: string | null;
  patch: (partial: Partial<Omit<HudState, "patch">>) => void;
};

export const useHud = create<HudState>((set) => ({
  phase: "menu",
  time: 0,
  gems: 0,
  gemTotal: 0,
  best: null,
  freshBest: false,
  glError: null,
  patch: (partial) => set(partial),
}));

export function formatTime(seconds: number) {
  const safe = Math.max(0, seconds);
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  const cs = Math.floor((safe - Math.floor(safe)) * 100);
  return `${m}:${s.toString().padStart(2, "0")}.${cs.toString().padStart(2, "0")}`;
}

const SAVE_KEY = "mossgate-save-v1";

export function loadBest(): number | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { version?: number; best?: number };
    if (data.version !== 1 || typeof data.best !== "number" || !(data.best > 0)) return null;
    return data.best;
  } catch {
    return null;
  }
}

export function saveBest(best: number) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1, best }));
  } catch {
    /* private mode */
  }
}
