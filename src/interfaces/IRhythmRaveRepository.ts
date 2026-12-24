import { Rank } from "@/lib/rhythm-rave/types";
import { IRepositoryResponse } from "./IRepositoryResponse";

export type RhythmRaveBestScore = {
  perfect: number;
  total: number;
  rank: Rank | null;
};

export type RhythmRaveSavedScore = {
  is_new_best: boolean;
  best: RhythmRaveBestScore;
};

export interface IRhythmRaveRepository {
  /** Writes the score only if it beats the best one, in a single step. */
  save_if_best(params: {
    user_id: string;
    /** Song and level, see `getScoreKey`. */
    score_key: string;
    score: RhythmRaveBestScore;
  }): Promise<IRepositoryResponse<RhythmRaveSavedScore>>;
}
