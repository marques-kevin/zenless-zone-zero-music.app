import { songs } from "@/database/most_played.json";
import site_stats from "@/database/site_stats.json";

const month_plays = new Map(
  songs.map((song) => [song.track_id, song.number_of_plays])
);

/** Absent outside the 100 most played songs, the only ones Umami counts. */
export const getMonthPlays = (title_id: string) => month_plays.get(title_id);

const games: Record<string, number> = site_stats.rhythm_rave_games;

export const getRhythmRaveGames = (title_id: string) => games[title_id] ?? 0;

export const SITE_STATS = {
  visitors_month: site_stats.visitors_month,
  plays_month: site_stats.plays_month,
  rhythm_rave_games: Object.values(games).reduce((sum, n) => sum + n, 0),
};
