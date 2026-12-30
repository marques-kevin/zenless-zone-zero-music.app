import { Game, Judgement } from "./types";

const HIGHLIGHT_S = 15;
const VALUES: Record<Judgement, number> = {
  perfect: 1,
  great: 0.6,
  good: 0.2,
  miss: -3,
};

/**
 * The best moment of a finished game, about 15 seconds: where the most enemies
 * were hit, and hit well. Made of whole bars, so that it starts and ends with
 * the music.
 */
export const getHighlight = (game: Game) => {
  const bar_s = 240 / game.level.bpm;
  const bars = Math.round(HIGHLIGHT_S / bar_s);
  const judged = game.targets.filter(({ judged_s }) => judged_s > 0);
  const last_s = Math.max(0, ...judged.map(({ judged_s }) => judged_s));
  const last_bar = Math.max(bars, Math.ceil(last_s / bar_s));

  let best = { from_bar: 0, value: -Infinity };
  for (let from_bar = 0; from_bar + bars <= last_bar; from_bar++) {
    const from_s = from_bar * bar_s;
    const value = judged
      .filter(
        ({ time_s }) => time_s >= from_s && time_s < from_s + bars * bar_s,
      )
      .reduce((sum, { judgement }) => sum + VALUES[judgement ?? "miss"], 0);
    // The later one of two equals: the combo is higher.
    if (value >= best.value) best = { from_bar, value };
  }
  // A game lost early is shorter than that.
  const to_bar = Math.min(
    best.from_bar + bars,
    Math.max(1, Math.ceil(last_s / bar_s)),
  );
  return { from_s: best.from_bar * bar_s, to_s: to_bar * bar_s };
};
