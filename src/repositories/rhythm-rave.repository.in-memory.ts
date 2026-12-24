import {
  IRhythmRaveRepository,
  RhythmRaveBestScore,
  RhythmRaveSavedScore,
} from "@/interfaces/IRhythmRaveRepository";
import { IRepositoryResponse } from "@/interfaces/IRepositoryResponse";
import { compareToBest } from "../lib/rhythm-rave/best-score";

export class RhythmRaveRepositoryInMemory implements IRhythmRaveRepository {
  scores: Record<string, RhythmRaveBestScore> = {};

  async fetch_best_scores(params: {
    user_id: string;
  }): Promise<IRepositoryResponse<Record<string, RhythmRaveBestScore>>> {
    const prefix = `${params.user_id}/`;
    const entries = Object.entries(this.scores)
      .filter(([key]) => key.startsWith(prefix))
      .map(([key, score]) => [key.slice(prefix.length), score]);

    return { error: false, data: Object.fromEntries(entries) };
  }

  async save_if_best(params: {
    user_id: string;
    score_key: string;
    score: RhythmRaveBestScore;
  }): Promise<IRepositoryResponse<RhythmRaveSavedScore>> {
    const key = `${params.user_id}/${params.score_key}`;
    const data = compareToBest(params.score, this.scores[key]);
    this.scores[key] = data.is_new_best ? params.score : this.scores[key];
    return { error: false, data };
  }
}
