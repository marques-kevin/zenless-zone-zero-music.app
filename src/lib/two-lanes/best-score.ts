import { LocalstorageServiceWindow } from "@/services/localstorage.service.window";
import { Rank, Result } from "./types";

export type BestScore = { score: number; rank: Rank | null };

const storage = new LocalstorageServiceWindow();
const getKey = (level_id: string) => `two-lanes/best/${level_id}`;

/** Best score on this device. */
export const getBestScore = (level_id: string): BestScore | null => {
  try {
    const best = JSON.parse(storage.getItem(getKey(level_id)) ?? "null");
    return Number.isFinite(best?.score) ? best : null;
  } catch {
    return null;
  }
};

/** Returns whether it is a new best score. A lost game never counts. */
export const saveBestScore = (result: Result): boolean => {
  const best = getBestScore(result.level_id);
  if (result.is_over || result.score <= (best?.score ?? 0)) return false;
  const { score, rank } = result;
  storage.setItem(getKey(result.level_id), JSON.stringify({ score, rank }));
  return true;
};
