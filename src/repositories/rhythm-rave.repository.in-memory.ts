import {
  IRhythmRaveRepository,
  RhythmRaveBestScore,
} from "@/interfaces/IRhythmRaveRepository";
import { IRepositoryResponse } from "@/interfaces/IRepositoryResponse";

export class RhythmRaveRepositoryInMemory implements IRhythmRaveRepository {
  private scores: Record<string, RhythmRaveBestScore> = {};

  async fetch_best_score(params: {
    user_id: string;
    title_id: string;
  }): Promise<IRepositoryResponse<RhythmRaveBestScore | null>> {
    return {
      error: false,
      data: this.scores[`${params.user_id}/${params.title_id}`] ?? null,
    };
  }

  async store_best_score(params: {
    user_id: string;
    title_id: string;
    score: RhythmRaveBestScore;
  }): Promise<IRepositoryResponse<null>> {
    this.scores[`${params.user_id}/${params.title_id}`] = params.score;
    return { error: false, data: null };
  }
}
