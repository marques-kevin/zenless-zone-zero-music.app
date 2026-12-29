import { createMoves } from "./moves";
import { Pattern, getPatternSteps, readPatterns } from "./notation";
import { Level } from "./types";

const BPM = 105;

const LESSONS = [
  {
    id: "tap",
    patterns: [
      { bottom: "........x.......", top: "............x..." },
      { bottom: "x.......x.......", top: "....x.......x..." },
    ],
  },
  {
    id: "hold",
    patterns: [
      { bottom: "........[=======" + "]...............", top: ".".repeat(32) },
      { top: "[=======]......." },
    ],
  },
  {
    id: "linked",
    patterns: [
      { bottom: "........x.......", top: "........x......." },
      { bottom: "x.......x.......", top: "x.......x......." },
    ],
  },
  {
    id: "bounce",
    patterns: [{ bottom: "........b......." }, { top: "b.......b......." }],
  },
  {
    id: "trap",
    patterns: [{ bottom: "............^..." }, { bottom: "....^.......^..." }],
  },
  {
    id: "series",
    patterns: [{ middle: "........m...+..." }, { middle: "....m.+.+.+.+..." }],
  },
  {
    id: "giant",
    patterns: [{ middle: "........G=======" + "====g..........." }],
  },
  {
    id: "duo",
    patterns: [
      { bottom: "........x...q...", top: "................" },
      { bottom: "x.......q.......", top: "....q.......x..." },
    ],
  },
] as const satisfies readonly { id: string; patterns: readonly Pattern[] }[];

export type LessonId = (typeof LESSONS)[number]["id"];

const PATTERNS: Pattern[] = LESSONS.flatMap(({ patterns }) => [...patterns]);
const { shot } = createMoves(BPM);
const STEP_S = 60 / BPM / 4;

/** Every kind of enemy, one after the other, over a metronome. */
export const tutorial_level: Level = {
  id: "tutorial",
  title: "",
  bpm: BPM,
  first_beat_s: 0,
  notes: readPatterns(PATTERNS, BPM),
  // Both sides for the last lesson only.
  shots: [shot(0, 0, "right"), shot(15, 0, "both")],
};

const lesson_starts = LESSONS.reduce<{ id: LessonId; from_s: number }[]>(
  (starts, { id }, i) => {
    const previous = LESSONS[i - 1];
    const from_s = previous
      ? starts[i - 1].from_s +
        previous.patterns.reduce((sum, p) => sum + getPatternSteps(p), 0) *
          STEP_S
      : 0;
    return [...starts, { id, from_s }];
  },
  [],
);

/** The explanation changes half a beat after the last enemy of a lesson. */
export const getLesson = (time_s: number): LessonId =>
  [...lesson_starts].reverse().find(({ from_s }) => time_s >= from_s)?.id ??
  "tap";
