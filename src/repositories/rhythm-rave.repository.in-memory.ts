import {
  IRhythmRaveRepository,
  RhythmRaveBestScore,
  RhythmRaveSavedScore,
} from "@/interfaces/IRhythmRaveRepository";
import { IRepositoryResponse } from "@/interfaces/IRepositoryResponse";
import { compareToBest } from "../lib/rhythm-rave/best-score";
import {
  getLeaderboardEntries,
  Leaderboard,
  LEADERBOARD_SIZE,
  LeaderboardEntry,
  rankPlayers,
} from "../lib/rhythm-rave/leaderboard";
import { getDefaultPlayerName } from "../lib/rhythm-rave/player-name";

export class RhythmRaveRepositoryInMemory implements IRhythmRaveRepository {
  scores: Record<string, RhythmRaveBestScore> = {};
  names: Record<string, string> = {};
  /** By title_id, then by user_id. */
  leaderboards: Record<string, Record<string, LeaderboardEntry>> = {};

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
    title_id: string;
    score: RhythmRaveBestScore;
  }): Promise<IRepositoryResponse<RhythmRaveSavedScore>> {
    const key = `${params.user_id}/${params.title_id}`;
    const data = compareToBest(params.score, this.scores[key]);
    this.scores[key] = data.is_new_best ? params.score : this.scores[key];
    return { error: false, data };
  }

  async fetch_leaderboard(params: {
    title_id: string;
    user_id: string | null;
  }): Promise<IRepositoryResponse<Leaderboard>> {
    const players = rankPlayers(
      Object.entries(this.leaderboards[params.title_id] ?? {})
        .map(([user_id, entry]) => ({ ...entry, user_id }))
        .sort((a, b) => b.perfect - a.perfect),
    );
    const me = players.find((player) => player.user_id === params.user_id);

    return {
      error: false,
      data: { players: players.slice(0, LEADERBOARD_SIZE), me: me ?? null },
    };
  }

  async publish_scores({
    user_id,
  }: {
    user_id: string;
  }): Promise<IRepositoryResponse<null>> {
    const scores = await this.fetch_best_scores({ user_id });
    const name = this.names[user_id] ?? getDefaultPlayerName(user_id);
    const entries = getLeaderboardEntries(name, scores.error ? {} : scores.data);

    Object.entries(entries).forEach(([title_id, entry]) => {
      this.leaderboards[title_id] = {
        ...this.leaderboards[title_id],
        [user_id]: entry,
      };
    });
    return { error: false, data: null };
  }

  async set_player_name(params: {
    user_id: string;
    player_name: string;
  }): Promise<IRepositoryResponse<null>> {
    this.names[params.user_id] = params.player_name;
    return this.publish_scores({ user_id: params.user_id });
  }
}
