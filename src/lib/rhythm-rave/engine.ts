import {
  Chart,
  Game,
  GameResult,
  Judgement,
  Rank,
  Sequence,
} from "./types";

export const PERFECT_WINDOW_S = 0.15;

/** Share of perfect hits needed for each rank, best rank first. */
export const RANK_THRESHOLDS: Array<{ rank: Rank; ratio: number }> = [
  { rank: "S", ratio: 0.75 },
  { rank: "A", ratio: 0.2 },
  { rank: "B", ratio: 0.1 },
];

export const createGame = (chart: Chart): Game => {
  const beat_s = 60 / chart.bpm;

  const sequences = chart.sequences.map((sequence): Sequence => {
    const start_s = chart.first_beat_s + sequence.start_beat * beat_s;
    const step_s = sequence.step_beats * beat_s;

    return {
      start_s,
      step_s,
      hit_s: start_s + chart.discs_count * step_s,
      open_discs: sequence.open_discs,
    };
  });

  return {
    title_id: chart.title_id,
    discs_count: chart.discs_count,
    sequences,
    judgements: sequences.map(() => null),
  };
};

const judge = (game: Game, index: number, judgement: Judgement): Game => ({
  ...game,
  judgements: game.judgements.map((current, i) =>
    i === index ? judgement : current
  ),
});

const isInWindow = (sequence: Sequence, time_s: number) =>
  Math.abs(time_s - sequence.hit_s) <= PERFECT_WINDOW_S;

/** Fails every sequence whose window closed without a press. */
export const advance = (game: Game, time_s: number): Game => {
  const is_missed = (index: number) =>
    game.judgements[index] === null &&
    time_s > game.sequences[index].hit_s + PERFECT_WINDOW_S;

  if (!game.sequences.some((_, index) => is_missed(index))) return game;

  return {
    ...game,
    judgements: game.judgements.map((current, index) =>
      is_missed(index) ? "fail" : current
    ),
  };
};

const findNearest = (game: Game, time_s: number) => {
  const distance = (index: number) =>
    Math.abs(time_s - game.sequences[index].hit_s);

  return game.sequences.reduce(
    (nearest, _, index) =>
      distance(index) < distance(nearest) ? index : nearest,
    0
  );
};

/**
 * Judges a press against the nearest hit, so that it never costs more than one
 * sequence. In the window it is a perfect. Outside, it fails the sequence if it
 * has started, so that mashing does not pay. A hit already judged is not
 * judged again.
 */
export const press = (current_game: Game, time_s: number): Game => {
  const game = advance(current_game, time_s);
  const index = findNearest(game, time_s);
  const sequence = game.sequences[index];

  if (!sequence || game.judgements[index] !== null) return game;
  if (isInWindow(sequence, time_s)) return judge(game, index, "perfect");
  if (time_s >= sequence.start_s) return judge(game, index, "fail");

  return game;
};

export const getResult = (game: Game): GameResult => {
  const total = game.judgements.length;
  const perfect = game.judgements.filter((j) => j === "perfect").length;
  const fail = game.judgements.filter((j) => j === "fail").length;
  const ratio = total === 0 ? 0 : perfect / total;

  return {
    title_id: game.title_id,
    perfect,
    fail,
    total,
    rank: RANK_THRESHOLDS.find((r) => ratio >= r.ratio)?.rank ?? null,
  };
};

export const getLastHit = (game: Game) =>
  Math.max(0, ...game.sequences.map((sequence) => sequence.hit_s));

/** Sequence shown on the board: the first one whose hit is still to come. */
export const getBoardIndex = (game: Game, time_s: number) => {
  const index = game.sequences.findIndex((s) => s.hit_s > time_s);
  return index === -1 ? game.sequences.length - 1 : index;
};

/** True when the sequence after this one goes faster. */
export const isAccelerationNext = (game: Game, index: number) => {
  const current = game.sequences[index];
  const next = game.sequences[index + 1];
  return !!current && !!next && next.step_s < current.step_s;
};

export type Light = { sequence_index: number; intensity: number };

/** Light on a disc (from 1): full when its step comes, then fading out. */
export const getLight = (
  game: Game,
  disc: number,
  time_s: number
): Light | null => {
  for (let index = game.sequences.length - 1; index >= 0; index -= 1) {
    const sequence = game.sequences[index];
    if (!sequence.open_discs.includes(disc)) continue;

    const age_s = time_s - (sequence.start_s + (disc - 1) * sequence.step_s);
    if (age_s < 0) continue;

    const duration_s = Math.max(sequence.step_s, 0.15) * 1.2;
    if (age_s >= duration_s) return null;

    return { sequence_index: index, intensity: 1 - age_s / duration_s };
  }

  return null;
};
