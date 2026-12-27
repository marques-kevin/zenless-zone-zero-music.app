import {
  Chart,
  Game,
  GameResult,
  GameSound,
  Judgement,
  Rank,
  Sequence,
} from "./types";

export const PERFECT_WINDOW_S = 0.15;

/** Around a judged hit, further presses are late or second tries: ignored. */
export const RETRY_WINDOW_S = 0.3;

/** Share of perfect hits needed for each rank, best rank first. */
export const RANK_THRESHOLDS: Array<{ rank: Rank; ratio: number }> = [
  { rank: "S+", ratio: 1 },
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

/** Index of the hit closest in time, -1 without sequences. */
const findNearest = (game: Game, time_s: number) =>
  game.sequences.reduce((nearest, sequence, index) => {
    if (nearest === -1) return index;

    const nearest_hit_s = game.sequences[nearest].hit_s;
    return Math.abs(time_s - sequence.hit_s) < Math.abs(time_s - nearest_hit_s)
      ? index
      : nearest;
  }, -1);

/**
 * Judges a press against the nearest hit. In the window it is a perfect. Close
 * to a hit already judged, it is ignored, so that one miss does not cost two
 * sequences that touch. Anywhere else it fails the sequence in progress, so
 * that regular presses do not pay.
 */
export const press = (current_game: Game, time_s: number): Game => {
  const game = advance(current_game, time_s);
  const nearest = findNearest(game, time_s);
  if (nearest === -1) return game;

  const distance_s = Math.abs(time_s - game.sequences[nearest].hit_s);

  if (game.judgements[nearest] !== null) {
    if (distance_s <= RETRY_WINDOW_S) return game;
  } else if (distance_s <= PERFECT_WINDOW_S) {
    return judge(game, nearest, "perfect");
  }

  const in_progress = game.sequences.findIndex(
    (sequence, index) =>
      game.judgements[index] === null && time_s >= sequence.start_s
  );

  return in_progress === -1 ? game : judge(game, in_progress, "fail");
};

/** null below the last threshold. */
export const getRank = (perfect: number, total: number): Rank | null => {
  const ratio = total === 0 ? 0 : perfect / total;
  return RANK_THRESHOLDS.find((r) => ratio >= r.ratio)?.rank ?? null;
};

export const getResult = (game: Game): GameResult => {
  const total = game.judgements.length;
  const perfect = game.judgements.filter((j) => j === "perfect").length;
  const fail = game.judgements.filter((j) => j === "fail").length;

  return {
    title_id: game.title_id,
    perfect,
    fail,
    total,
    rank: getRank(perfect, total),
  };
};

export const getLastHit = (game: Game) =>
  Math.max(0, ...game.sequences.map((sequence) => sequence.hit_s));

/** Seconds of the song that are played, up to the last hit. */
export const getDuration = (chart: Chart) =>
  getLastHit(createGame(chart)) - (chart.start_s ?? 0);

/**
 * Every sound of the game: one per step, then a clap on the beat of the hit,
 * even when the player misses it.
 */
export const getSounds = (game: Game): GameSound[] =>
  game.sequences.flatMap(({ start_s, step_s, hit_s, open_discs }) => [
    ...Array.from({ length: game.discs_count }, (_, index) => ({
      sound: open_discs.includes(index + 1)
        ? ("tick" as const)
        : ("soft-tick" as const),
      time_s: start_s + index * step_s,
    })),
    { sound: "clap" as const, time_s: hit_s },
  ]);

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
