import { CHARTS } from "./charts";

export const LEADERBOARD_SIZE = 50;

/** Public entry of a player in the leaderboard of a song. */
export type LeaderboardEntry = {
  name: string;
  perfect: number;
  total: number;
};

export type LeaderboardPlayer = LeaderboardEntry & {
  user_id: string;
  /** From 1. Players with the same score share it. */
  position: number;
};

export type Leaderboard = {
  /** Best first. */
  players: LeaderboardPlayer[];
  /** The signed-in player, null without a score on this song. */
  me: LeaderboardPlayer | null;
};

/** Gives their position to players already sorted, best first. */
export const rankPlayers = (
  players: Array<LeaderboardEntry & { user_id: string }>,
): LeaderboardPlayer[] =>
  players.map((player) => ({
    ...player,
    position: players.findIndex((p) => p.perfect === player.perfect) + 1,
  }));

/**
 * The entries that a player's best scores give, by title_id. Scores made on an
 * older chart, or on one that no longer exists, can't be compared: left out.
 */
export const getLeaderboardEntries = (
  name: string,
  scores: Record<string, { perfect: number; total: number }>,
): Record<string, LeaderboardEntry> =>
  Object.fromEntries(
    CHARTS.flatMap(({ title_id, sequences }) => {
      const score = scores[title_id];
      if (!score || score.perfect < 1) return [];
      if (score.total !== sequences.length) return [];

      return [[title_id, { name, perfect: score.perfect, total: score.total }]];
    }),
  );
