import { Rank } from "@/lib/rhythm-rave/types";
import { IRepositoryResponse } from "./IRepositoryResponse";

export type RhythmRaveBestScore = {
  perfect: number;
  total: number;
  rank: Rank | null;
};

export interface IRhythmRaveRepository {
  fetch_best_score(params: {
    user_id: string;
    title_id: string;
  }): Promise<IRepositoryResponse<RhythmRaveBestScore | null>>;

  store_best_score(params: {
    user_id: string;
    title_id: string;
    score: RhythmRaveBestScore;
  }): Promise<IRepositoryResponse<null>>;
}
