import { Rank } from "@/lib/rhythm-rave/types";
import { Leaderboard } from "@/lib/rhythm-rave/leaderboard";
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
  /** Best score of each song already played, by title_id. */
  fetch_best_scores(params: {
    user_id: string;
  }): Promise<IRepositoryResponse<Record<string, RhythmRaveBestScore>>>;

  /** Writes the score only if it beats the best one, in a single step. */
  save_if_best(params: {
    user_id: string;
    title_id: string;
    score: RhythmRaveBestScore;
  }): Promise<IRepositoryResponse<RhythmRaveSavedScore>>;

  /** Best players of a song, and the position of `user_id` even below them. */
  fetch_leaderboard(params: {
    title_id: string;
    user_id: string | null;
  }): Promise<IRepositoryResponse<Leaderboard>>;

  /** Brings the public leaderboards up to date with the player's best scores. */
  publish_scores(params: {
    user_id: string;
  }): Promise<IRepositoryResponse<null>>;

  /** Changes the name of the player, in every leaderboard at once. */
  set_player_name(params: {
    user_id: string;
    player_name: string;
  }): Promise<IRepositoryResponse<null>>;
}
