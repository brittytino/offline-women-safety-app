import { useSyncExternalStore } from "react";

/** Training progress. Points never expire and nothing is lost by staying away. */
export type Glow = "amber" | "rose" | "aqua" | "violet";
export type Hat = "none" | "scarf" | "helmet" | "crown";
export interface Game { points: number; stars: Record<string, number>; best: number; glow: Glow; hat: Hat; seen: number }

const KEY = "she.game.v1";
const empty: Game = { points: 0, stars: {}, best: 0, glow: "amber", hat: "none", seen: 1 };
const read = (): Game => { try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return empty; } };
let state = read();
const subs = new Set<() => void>();
export const getGame = () => state;
export function setGame(p: Partial<Game>) {
  state = { ...state, ...p };
  localStorage.setItem(KEY, JSON.stringify(state));
  subs.forEach((f) => f());
}
export const useGame = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), getGame);

/** Points needed to reach level n: 0, 60, 180, 360, 600... */
export const pointsFor = (level: number) => 30 * level * (level - 1);
export const levelOf = (points: number) => { let n = 1; while (points >= pointsFor(n + 1)) n++; return n; };
export const titles = ["Spark", "Glow", "Lantern", "Beacon", "Lighthouse", "Star", "Moon", "Sunrise"];
export const titleOf = (level: number) => titles[Math.min(level, titles.length) - 1];

export const glows: { id: Glow; name: string; hex: string; level: number }[] = [
  { id: "amber", name: "Amber", hex: "#ffa726", level: 1 }, { id: "rose", name: "Rose", hex: "#ff5f8f", level: 2 },
  { id: "aqua", name: "Aqua", hex: "#2fd6c3", level: 3 }, { id: "violet", name: "Violet", hex: "#a07bff", level: 5 },
];
export const hats: { id: Hat; name: string; level: number }[] = [
  { id: "none", name: "Nothing", level: 1 }, { id: "scarf", name: "Scarf", level: 2 },
  { id: "helmet", name: "Helmet", level: 4 }, { id: "crown", name: "Crown", level: 6 },
];

/** Saves the best result. Only improvement earns points, so replays can't be farmed. */
export function award(id: string, stars: number) {
  const before = state.stars[id] ?? 0;
  const gained = Math.max(0, stars - before) * 20;
  setGame({ points: state.points + gained, stars: { ...state.stars, [id]: Math.max(before, stars) } });
  return gained;
}
export function finishRun(lights: number) {
  const gained = Math.min(40, Math.floor(lights / 2));
  setGame({ points: state.points + gained, best: Math.max(state.best, lights) });
  return gained;
}
