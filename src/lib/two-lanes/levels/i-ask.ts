import { createMoves } from "../moves";
import { Pattern, readPatterns } from "../notation";
import { CameraMove, Level, Palette, Shot } from "../types";

const BPM = 135;

/**
 * Written for this site, on the accents measured in the audio file. One side
 * calls, the other one answers.
 */
const PATTERNS: Pattern[] = [
  // Hardly any drums.
  { bottom: "x.......x......." },
  { bottom: "x.......x...x..." },
  { bottom: "....x.......x...", top: "x.......x......." },
  { bottom: "x...[=======]..." },
  { bottom: "x.......b......." },
  { bottom: "x...x...x.......", top: "............x..." },
  { bottom: "....x.......x...", top: "[=======]......." },
  { bottom: "x...x...x.x.x..." },
  // The other side answers.
  { bottom: "x...x...q...q..." },
  { top: "x...x...q...q..." },
  { bottom: "x.......d......." },
  { bottom: "{=======]...x...", top: "....x.......x..." },
  { bottom: "x...q...x...q..." },
  { bottom: "x.......x...x.x.", top: "....q..........." },
  { middle: "n...+...+.+.+.+." },
  { bottom: "x...x..........." },
  // Chorus. The song stops for half a bar, twice.
  { bottom: "x.x.....q.q.....", top: "....x.......q..." },
  { bottom: "x...x.......q...", top: "........q.....q." },
  { bottom: "x.x.q...x.x.q..." },
  { bottom: "x...c...........", top: "x..............." },
  { bottom: "q.q.....x.x.....", top: "....q.......x..." },
  { bottom: "{=======]...x...", top: "..q...x.....x..." },
  { bottom: "x...q...x...q...", top: "x...q...x...q..." },
  { bottom: "x...x.x.x......." },
  // From the left only.
  { bottom: "q.q...q.........", top: "....q...q...q..." },
  { bottom: "....q.......q.q.", top: "{=======]......." },
  { bottom: "q...e.......q..." },
  { bottom: "q...q.q.q......." },
  { bottom: "q.....x.......x.", top: "....q.......x..." },
  { bottom: "d.......x...x...", top: "......x.......x." },
  { middle: "m...+...+.+.+.++" },
  // One blow, then nothing.
  { bottom: "x...............", top: "x..............." },
  // Second chorus.
  { bottom: "....x.....x.x...", top: "........x......." },
  { bottom: "x.x...x.....x...", top: "....x...x......." },
  { bottom: "[=======]...x...", top: "....x.......x..." },
  { bottom: "x.......x.......", top: "....x..........." },
  { bottom: "x.....q.......q.", top: "....x.......q..." },
  { bottom: "x.x.q.q.x.x.....", top: "............q..." },
  { bottom: "{=======]...x...", top: "..q...q...q....." },
  { middle: "G===========g..." },
  { bottom: "x...............", top: "x..............." },
];

const { move, punch, shove, shot } = createMoves(BPM);

const SHOTS: Shot[] = [
  shot(0, 0, "right"),
  // Room for the answers.
  shot(7, 3.5, "both"),
  // In the silences of the chorus.
  shot(23, 3, "left"),
  shot(27, 3, "both"),
  shot(31, 2, "right"),
  shot(35, 3, "both"),
];

/** The song holds its breath: the town goes into the ground, in the dark. */
const hush = (bar: number, beat: number) =>
  move(bar, beat, 0.1, {
    zoom: 1.06,
    flat: 1,
    dark: 0.8,
    slide: 0,
    lean: 0,
  });

/** It starts again: the town springs up at once. */
const burst = (bar: number) => [
  move(bar, 0, 0.1, { zoom: 0.93, flat: 0, dark: 0, wave: 1 }),
  move(bar, 2, 0.12, { zoom: 1 }),
];

/** On the snare, second and fourth beats. */
const snares = (bar: number) => [...punch(bar, 1), ...punch(bar, 3)];

/** To the side that calls, then to the one that answers. */
const talk = (bar: number) => [
  shove(bar, 0, 34),
  shove(bar, 1, -34),
  shove(bar, 2, 34),
  shove(bar, 3, 0),
];

/**
 * Its own staging: a town that listens. It grows out of the ground during the
 * verse, runs like a wave in the chorus, and vanishes in each silence.
 */
const CAMERA: CameraMove[] = [
  move(0, 0, 0.1, { zoom: 1.04, flat: 1, dark: 0.6 }),
  move(2, 0, 0.1, { flat: 0.85 }),
  move(4, 0, 0.1, { zoom: 1.02, flat: 0.7, dark: 0.45 }),
  move(6, 0, 0.1, { flat: 0.55 }),
  move(8, 0, 0.1, { zoom: 0.96, flat: 0.4, dark: 0.3 }),
  move(10, 0, 0.1, { zoom: 0.98, flat: 0.25 }),
  move(12, 0, 0.1, { zoom: 1, flat: 0.1, dark: 0.1 }),
  ...[0, 1, 2, 3].map((beat) =>
    move(14, beat, 0.1, { zoom: 1.015 + beat * 0.012 }),
  ),
  hush(15, 2),
  ...burst(16),
  ...snares(17),
  ...talk(18),
  hush(19, 2),
  ...burst(20),
  ...snares(21),
  ...punch(22, 0),
  ...punch(22, 2),
  hush(23, 2),
  ...burst(24),
  ...snares(25),
  ...punch(26, 0),
  ...punch(26, 2),
  hush(27, 2),
  // Seen from the ground.
  move(28, 0, 0.1, { zoom: 0.93, flat: 0, dark: 0, low: 1 }),
  move(29, 0, 0.1, { zoom: 1, low: 0 }),
  ...snares(29),
  ...[0, 1, 2, 3].map((beat) =>
    move(30, beat, 0.1, { zoom: 1.015 + beat * 0.012 }),
  ),
  // One blow, then a whole bar of silence.
  ...punch(31, 0),
  hush(31, 1),
  move(32, 1, 0.1, { zoom: 1.03, flat: 0.5, dark: 0.35 }),
  move(33, 0, 0.1, { zoom: 1, flat: 0, dark: 0 }),
  ...snares(33),
  ...punch(34, 1),
  hush(35, 2),
  ...burst(36),
  ...talk(37),
  ...snares(38),
  move(39, 0, 0.1, { zoom: 1.07 }),
  // The last blow: the town goes back into the ground, far away.
  move(40, 0, 0.12, { zoom: 0.74, flat: 1, dark: 0.75, wave: 0 }),
];

/** Pine and ochre, the colors of its wave. */
const PALETTES: Palette[] = [
  {
    sky: [14, 26, 28],
    towers: [
      [20, 66, 62],
      [84, 62, 28],
    ],
  },
];

const FIRST_BEAT_S = 45.684;

export const i_ask_level: Level = {
  id: "banyue-ep-i-ask",
  title: "I Ask",
  bpm: BPM,
  volume: 0.65,
  // From the verse before the chorus, one bar earlier to get into it.
  start_s: FIRST_BEAT_S - 240 / BPM,
  first_beat_s: FIRST_BEAT_S,
  notes: readPatterns(PATTERNS, BPM),
  shots: SHOTS,
  camera: CAMERA,
  palettes: PALETTES,
};
