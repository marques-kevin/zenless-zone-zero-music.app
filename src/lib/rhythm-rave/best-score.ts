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
