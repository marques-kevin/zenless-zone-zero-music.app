import { Level } from "./types";
import {
  RhythmRaveBestScore,
  RhythmRaveSavedScore,
} from "@/interfaces/IRhythmRaveRepository";

/** The best score has the most perfect hits. A game without any never counts. */
export const compareToBest = (
  score: RhythmRaveBestScore,
  current: RhythmRaveBestScore | undefined,
): RhythmRaveSavedScore =>
  score.perfect > (current?.perfect ?? 0)
    ? { is_new_best: true, best: score }
    : { is_new_best: false, best: current ?? score };

/**
 * Key of a best score. The hard level keeps the bare title_id: it came first,
 * and scores are already stored under it.
 */
export const getScoreKey = (params: { title_id: string; level: Level }) =>
  params.level === "hard"
    ? params.title_id
    : `${params.title_id}--${params.level}`;
