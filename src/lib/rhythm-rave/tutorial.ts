import { advance, createGame, press } from "./engine";
import { Game } from "./types";

const BPM = 120;
export const TUTORIAL_BEAT_S = 60 / BPM;
const BEATS_PER_BAR = 4;
const DISCS_COUNT = 6;

/** A lesson is repeated until it is passed, but never blocks the player. */
const MAX_TRIES = 3;
/** Beats after a hit during which its result stays on screen. */
const RESULT_BEATS = 2;
/** Beats to read the instruction before the first disc. */
const READING_BEATS = 3;
/** The hit is counted down on the last discs: 3, 2, 1. */
const COUNT_FROM = 3;

type Lesson = {
  id: "watch" | "crossed" | "speed";
  step_beats: number;
  open_discs: number[];
  is_counted: boolean;
};

export const LESSONS: Lesson[] = [
  {
    id: "watch",
    step_beats: 1,
    open_discs: [1, 2, 3, 4, 5, 6],
    is_counted: true,
  },
  { id: "crossed", step_beats: 1, open_discs: [1, 3, 5], is_counted: true },
  {
    id: "speed",
    step_beats: 0.5,
    open_discs: [1, 2, 3, 4, 5, 6],
    is_counted: false,
  },
];

export type Tutorial = {
  /** Index in LESSONS, or its length once they are all done. */
  lesson: number;
  tries: number;
  misses: number;
  /** One sequence: the try in progress. */
  game: Game;
  /** What went wrong in the last try, null in a new lesson. */
  mistake: "early" | "late" | "missed" | null;
};

/** A try of a lesson, whose hit falls on the first beat of a bar. */
const createTry = (lesson: Lesson, from_beat: number) => {
  const length = DISCS_COUNT * lesson.step_beats;
  const hit_beat =
    Math.ceil((from_beat + READING_BEATS + length) / BEATS_PER_BAR) *
    BEATS_PER_BAR;

  return createGame({
    title_id: "tutorial",
    bpm: BPM,
    first_beat_s: 0,
    discs_count: DISCS_COUNT,
    sequences: [{ ...lesson, start_beat: hit_beat - length }],
  });
};

export const createTutorial = (): Tutorial => ({
  lesson: 0,
  tries: 1,
  misses: 0,
  game: createTry(LESSONS[0], 0),
  mistake: null,
});

const getHit = (tutorial: Tutorial) => tutorial.game.sequences[0].hit_s;

export const isDone = (tutorial: Tutorial) =>
  tutorial.lesson >= LESSONS.length;

/** True once the closing message had time to be read. */
export const isOver = (tutorial: Tutorial, time_s: number) =>
  isDone(tutorial) &&
  time_s >=
    getHit(tutorial) + (RESULT_BEATS + READING_BEATS) * TUTORIAL_BEAT_S;

/** Notices a missing press, then goes to the next try or lesson. */
export const advanceTutorial = (
  tutorial: Tutorial,
  time_s: number,
): Tutorial => {
  if (isDone(tutorial)) return tutorial;

  const game = advance(tutorial.game, time_s);
  if (game !== tutorial.game) return { ...tutorial, game, mistake: "missed" };

  const end_beat = getHit(tutorial) / TUTORIAL_BEAT_S + RESULT_BEATS;
  if (time_s < end_beat * TUTORIAL_BEAT_S) return tutorial;

  const is_failed = game.judgements[0] === "fail";
  const misses = tutorial.misses + (is_failed ? 1 : 0);
  if (is_failed && tutorial.tries < MAX_TRIES) {
    return {
      ...tutorial,
      tries: tutorial.tries + 1,
      misses,
      game: createTry(LESSONS[tutorial.lesson], end_beat),
    };
  }

  const lesson = tutorial.lesson + 1;
  return {
    lesson,
    tries: 1,
    misses,
    game: LESSONS[lesson] ? createTry(LESSONS[lesson], end_beat) : game,
    mistake: null,
  };
};

export const pressTutorial = (tutorial: Tutorial, time_s: number): Tutorial => {
  if (isDone(tutorial)) return tutorial;

  const was_judged = tutorial.game.judgements[0] !== null;
  const game = press(tutorial.game, time_s);
  const is_after_hit = time_s > getHit(tutorial);

  if (game.judgements[0] === "perfect") {
    return was_judged ? tutorial : { ...tutorial, game, mistake: null };
  }
  if (game.judgements[0] === null) return tutorial;
  if (!was_judged) {
    return { ...tutorial, game, mistake: is_after_hit ? "late" : "early" };
  }
  // The press that seemed to be missing comes at last.
  return tutorial.mistake === "missed" && is_after_hit
    ? { ...tutorial, mistake: "late" }
    : tutorial;
};

/** 3, 2, 1, then 0 when the player has to hit. Null the rest of the time. */
export const getCount = (tutorial: Tutorial, time_s: number) => {
  if (!LESSONS[tutorial.lesson]?.is_counted) return null;

  const judgement = tutorial.game.judgements[0];
  // Without a press, the signal stays a little longer than the hit window.
  const is_waiting =
    judgement === null ||
    (judgement === "fail" && tutorial.mistake === "missed");
  if (!is_waiting) return null;

  const { hit_s, step_s } = tutorial.game.sequences[0];
  const steps = Math.ceil((hit_s - time_s) / step_s);
  // `|| 0` turns -0 into 0.
  return steps >= 0 && steps <= COUNT_FROM ? steps || 0 : null;
};
