import { createMoves } from "../moves";
import { Pattern, readPatterns } from "../notation";
import { CameraMove, Level, Palette, Shot } from "../types";

/** The drums play at 185: written at half of it, a step is half a drum beat. */
const BPM = 92.5;

/** Written for this site, on the accents measured in the audio file. */
const PATTERNS: Pattern[] = [
  // Intro.
  { bottom: "x.......x......." },
  { bottom: "x...x.......x...", top: "........x.....x." },
  { bottom: "x.x.....x.x.....", top: "....x.......x..." },
  { bottom: "[=======].......", top: "..x...x...x....." },
  // The drums at full speed.
  { bottom: "x.x...q.x.x...q.", top: "....x...x...q..." },
  { bottom: "x.x...x.q.q...q.", top: "....x.......q..." },
  { bottom: "d.......x.x...x.", top: "..q...q.....x..." },
  { bottom: "{=======]...x.x.", top: "..x...x...q....." },
  { bottom: "x...q...x.xxq.q.", top: "x...q........q.." },
  { middle: "n...+...+.+.+.+." },
  // Everything falls asleep.
  { bottom: "....[=======]..." },
  { bottom: "x.......b......." },
  { bottom: "......x.......x.", top: "[===========]..." },
  { bottom: "x...x...x.x.x..." },
  // The drums are back, until the end.
  { bottom: "x.....q.x.x...q.", top: "x...x...x...q..." },
  { bottom: "x.x...q.q...x...", top: "....x.....q...xx" },
  { bottom: "x...q...x...q...", top: "..x...q...x...q." },
  { bottom: "c.......e.......", top: "..x...x...q...q." },
  { bottom: "[=======]...x...", top: "..x.x.x...x...x." },
  { bottom: "x.x...x.x.......", top: "x...x...x.x....." },
  // From the left only.
  { bottom: "q.q...q.q.q...q.", top: "....q.......q..." },
  { bottom: "{=======]...q...", top: "..q.q.q...q.q.q." },
  { bottom: "q.q...q.q.......", top: "....q...q.q....." },
  // The last run.
  { bottom: "q...............", middle: "....m.+.+.+.+.+." },
  { bottom: "x...q...x.x...q.", top: "..x...q.....q..." },
  { bottom: "x.x.q.q.x.x.q.q.", top: "x...q...x...q..." },
  { bottom: "{===========]...", top: "..q.q.x...x.x.x." },
  { middle: "G===========g..." },
  { bottom: "x...............", top: "x..............." },
];

const { move, punch, snap, shove, shot } = createMoves(BPM);

const SHOTS: Shot[] = [
  shot(0, 0, "right"),
  // Wide open for the drums.
  shot(3, 3, "both"),
  // Alone with one side while the song sleeps.
  shot(10, 0.5, "right"),
  shot(13, 3.5, "both"),
  shot(19, 3.5, "left"),
  shot(22, 3, "both"),
];

/** Closer on each beat of a bar. */
const climb = (bar: number) =>
  [0, 1, 2, 3].map((beat) =>
    move(bar, beat, 0.08, { zoom: 1.02 + beat * 0.015 }),
  );

/**
 * Its own staging: a town that sleeps. It takes off with the drums, lands on
 * the big accents, and hangs in the dark when the song goes quiet.
 */
const CAMERA: CameraMove[] = [
  move(0, 0, 0.08, { zoom: 1.05, dark: 0.55 }),
  move(1, 0, 0.08, { zoom: 1.035, dark: 0.35 }),
  move(2, 0, 0.08, { zoom: 1.02, dark: 0.15 }),
  // It crouches, then the town leaves the ground.
  move(3, 2, 0.08, { zoom: 1.06, lift: 12 }),
  move(4, 0, 0.08, { zoom: 0.93, lift: 0, dark: 0, float: 1 }),
  move(4, 2, 0.08, { zoom: 1 }),
  shove(5, 0, 34),
  shove(5, 2, -34),
  // It lands on a kick, and takes off again.
  move(6, 0, 0.08, { zoom: 1.05, float: 0, slide: 0, lean: 0 }),
  move(6, 2, 0.08, { zoom: 1 }),
  move(7, 0, 0.08, { float: 1 }),
  ...punch(8, 0),
  ...punch(8, 2),
  ...climb(9),
  // Asleep.
  move(10, 0, 0.08, { zoom: 0.95, dark: 0.8, float: 0.4 }),
  move(12, 0, 0.08, { zoom: 0.98, dark: 0.6 }),
  move(13, 0, 0.08, { zoom: 1.01, dark: 0.45, float: 0.55 }),
  move(13, 1, 0.08, { zoom: 1.03, dark: 0.3, float: 0.7 }),
  move(13, 2, 0.08, { zoom: 1.05, dark: 0.15, float: 0.85 }),
  // Awake: seen from the ground, everything is in the air.
  move(14, 0, 0.08, { zoom: 0.93, dark: 0, float: 1, low: 1 }),
  move(15, 0, 0.08, { zoom: 1, low: 0 }),
  snap(16, 0, -4),
  snap(16, 1, 4),
  snap(16, 2, -4),
  snap(16, 3, 0),
  ...punch(17, 0),
  ...punch(17, 2),
  move(18, 0, 0.08, { zoom: 1.05, float: 0 }),
  move(18, 2, 0.08, { zoom: 1 }),
  move(19, 0, 0.08, { float: 1 }),
  // From the left only.
  ...punch(20, 0),
  ...punch(20, 2),
  snap(21, 0, 3.5),
  snap(21, 2, -3.5),
  snap(22, 0, 0),
  ...climb(23),
  // The last run.
  move(24, 0, 0.08, { zoom: 0.93 }),
  move(24, 2, 0.08, { zoom: 1 }),
  ...[0, 1, 2, 3].flatMap((beat) => punch(25, beat)),
  move(26, 0, 0.08, { zoom: 1.04, float: 0 }),
  move(27, 0, 0.08, { zoom: 1.07, dark: 0.4 }),
  // The last blow: far away, the town drifts off in the dark.
  move(28, 0, 0.1, { zoom: 0.74, dark: 0.75, float: 1 }),
];

/** Night blue, even when the town is on the ground. */
const PALETTES: Palette[] = [
  {
    sky: [12, 20, 38],
    towers: [
      [18, 52, 70],
      [38, 34, 76],
    ],
  },
];

export const yidhari_level: Level = {
  id: "yidhari-dream-combat-theme-when-dreams-remain-unfinished-event",
  title: "Yidhari Dream Combat Theme",
  bpm: BPM,
  first_beat_s: 1.317,
  outro_beats: 3,
  notes: readPatterns(PATTERNS, BPM),
  shots: SHOTS,
  camera: CAMERA,
  palettes: PALETTES,
};
