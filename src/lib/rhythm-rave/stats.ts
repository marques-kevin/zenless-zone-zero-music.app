import { getMedian } from "./calibration";
import { RETRY_WINDOW_S, getResult } from "./engine";
import { Game } from "./types";

/** Delay of the first press around each hit, in seconds, by sequence. */
export type PressDelays = Record<number, number>;

/** Keeps the delay of a press, unless it is far from any hit or a second try. */
export const addPress = (
  delays: PressDelays,
  game: Game,
  time_s: number,
): PressDelays => {
  const index = game.sequences.findIndex(
    ({ hit_s }) => Math.abs(time_s - hit_s) <= RETRY_WINDOW_S,
  );
  if (index === -1 || index in delays) return delays;

  return { ...delays, [index]: time_s - game.sequences[index].hit_s };
};

/** What the statistics keep of a game, finished or not. */
export const getGameStats = (game: Game, delays: PressDelays) => {
  const { perfect, total } = getResult(game);
  const delays_s = Object.values(delays);

  return {
    perfect,
    total,
    perfect_percent: total === 0 ? 0 : Math.round((perfect / total) * 100),
    failed_sequences: game.judgements
      .flatMap((judgement, i) => (judgement === "fail" ? [i + 1] : []))
      .join(","),
    ...(delays_s.length > 0 && {
      press_delay_ms: Math.round(getMedian(delays_s) * 1000),
    }),
  };
};
