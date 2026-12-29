import { createMoves } from "../moves";
import { Pattern, readPatterns } from "../notation";
import { CameraMove, Level, Palette, Shot } from "../types";

const BPM = 128;

/** Written for this site, on the accents measured in the audio file. */
const PATTERNS: Pattern[] = [
  // The song fades in.
  { bottom: "................" },
  // Intro.
  { bottom: "x.......x.......", top: "................" },
  { bottom: "x.......x.......", top: "....x.......x..." },
  { bottom: "x...x...x...x..." },
  { bottom: "x...x.......x...", top: "........x.....x." },
  { bottom: "[=======].......", top: "....x.......x..." },
  { bottom: "x...x...b......." },
  { bottom: "....x.......x...", top: "x.......x......." },
  { middle: "m...+...+.+.+.+." },
  // The drums come in.
  { bottom: "x...x.....x.x...", top: "........x.....x." },
  { bottom: "........x.....x.", top: "x...x.....x.x..." },
  { bottom: "x...b.....x...x.", top: "............x..." },
  { bottom: "x...x...x.......", top: "x.......x...x..." },
  { bottom: "d.......q...q...", top: "..........q...q." },
  { bottom: "{=======]...q...", top: "..q...q...q...q." },
  { bottom: "q...q...q.q.q...", top: "..............q." },
  { middle: "n...+...+.+.+.++" },
  // Calm.
  { bottom: "[===========]...", top: "........x......." },
  { bottom: "........q.......", top: "{===========]..." },
  { bottom: "x...q...x...q...", top: "..............x." },
  { bottom: "....^.......x...", top: "..x.....x......." },
  { bottom: "[=======].......", top: "....x.......x..." },
  { bottom: "b.......x.......", top: "............x..." },
  { bottom: "x...x...x.x.x.x." },
  { bottom: "..............x.", middle: "G===========g..." },
  // First chorus.
  { bottom: "x...q...x...q...", top: "......x.......q." },
  { bottom: "x.....q...x.....", top: "...x....q.....x." },
  { bottom: "......q.q.....q.", top: "q...q.....q.q..." },
  { bottom: "q...q...q...q...", top: "q...q.......q.q." },
  { bottom: "d.......d.......", top: "......q.......q." },
  { bottom: "{=======]...q...", top: "..q...q...q...q." },
  { middle: "n...+...+.+.+.+." },
  { bottom: "x...x...q...q.q.", top: "..x...x...q....." },
  // Second chorus.
  { bottom: "x...q...x.x.q.q.", top: "x...q..........." },
  { bottom: "....^...b.......", top: "..x...q.......x." },
  { bottom: "..x.....x.x.....", top: "x...x.x.x...x.x." },
  { bottom: "[=======]...x.x.", top: "..x...x...x...x." },
  { bottom: "x.x.x.x.x...x...", top: "..........x...x." },
  { bottom: "b...x...c.......", top: "......x...x...x." },
  { middle: "m...+...+.+.+.++" },
  // Last blows.
  { bottom: "x.......x.......", top: "....q...x......." },
];

const { move, punch, shove, shot } = createMoves(BPM);

/** Few changes, each one on a turn of the song. */
const SHOTS: Shot[] = [
  shot(0, 0, "right"),
  // The drums open the street, and it stays open.
  shot(9, 0.5, "both"),
  // The end of the calm part and the rise, face to face.
  shot(20, 0, "right"),
  // Wide open for the chorus.
  shot(24, 2, "both"),
  // The heart of the chorus, turned to the left.
  shot(27, 0.5, "left"),
  // Both sides until the end.
  shot(31, 1.5, "both"),
];

/** The four beats of a chorus: a shove every two beats, back in the middle. */
const sway = (bar: number, slide: number) => [
  shove(bar, 0, slide),
  shove(bar, 2, -slide),
  shove(bar + 1, 0, slide),
  shove(bar + 1, 2, 0),
];

/** Every flame blown out at once. */
const OUT = { heat: 0, dark: 0.75, slide: 0, lean: 0 };

/**
 * Its own staging: a fire that catches, dies and starts again, on the changes
 * and the kicks measured in the audio file. In the choruses, the bars with four
 * even kicks shove the camera, and the busy ones in between leave it still.
 */
const CAMERA: CameraMove[] = [
  // The curtain goes up, one notch at a time.
  move(0, 0, 0.1, { zoom: 1.06, dark: 0.75 }),
  move(1, 0, 0.12, { zoom: 1.04, dark: 0.5 }),
  move(3, 0, 0.12, { zoom: 1.02, dark: 0.25 }),
  move(5, 0, 0.12, { zoom: 1, dark: 0 }),
  // The band stops, then a spark on the first kick.
  move(8, 2, 0.1, { zoom: 1.06, dark: 0.75 }),
  ...punch(8, 3, 1.03, { dark: 0, heat: 0.4 }),
  // The drums. The camera changes its place every two bars.
  move(9, 0, 0.12, { zoom: 0.94 }),
  move(10, 0, 0.12, { zoom: 1 }),
  shove(11, 0, 36),
  shove(13, 0, -36),
  shove(15, 0, 0),
  // Two last blows, and the fire goes out.
  ...punch(16, 0),
  ...punch(16, 1),
  move(16, 2, 0.1, { zoom: 1.06, ...OUT }),
  // Calm: far and dark. Then the embers wake up, a notch per bar.
  move(17, 0, 0.12, { zoom: 0.96, dark: 0.6 }),
  move(20, 0, 0.12, { zoom: 1, dark: 0.45, heat: 0.1 }),
  move(21, 0, 0.12, { zoom: 1.015, dark: 0.3, heat: 0.2 }),
  move(22, 0, 0.12, { zoom: 1.03, dark: 0.15, heat: 0.3 }),
  move(23, 0, 0.12, { zoom: 1.045, dark: 0, heat: 0.4 }),
  // The camera crouches on the kick before the chorus.
  move(24, 3, 0.12, { zoom: 1.07, lift: 12 }),
  // First chorus: everything catches fire.
  move(25, 0, 0.1, { zoom: 0.92, lift: 0, heat: 1 }),
  move(25, 2, 0.12, { zoom: 1 }),
  shove(26, 0, 40),
  shove(26, 2, 0),
  ...punch(27, 0),
  ...sway(29, -36),
  // The big stop: one beat of night, right in the middle of the chorus.
  move(32, 2, 0.08, { zoom: 1.07, ...OUT }),
  ...punch(32, 3, 1.03, { dark: 0, heat: 0.5 }),
  // It starts again, stronger.
  move(33, 0, 0.1, { zoom: 0.92, heat: 1 }),
  move(33, 2, 0.12, { zoom: 1 }),
  shove(34, 0, -40),
  shove(34, 2, 0),
  ...punch(35, 0),
  // The last four even kicks: a shove on each.
  shove(37, 0, 44),
  shove(37, 1, -44),
  shove(37, 2, 44),
  shove(37, 3, 0),
  ...punch(39, 0),
  // The last blows, and the fire goes out: it leaves the hero alone, far away.
  ...punch(40, 0),
  ...punch(40, 1),
  move(40, 2, 0.12, { zoom: 0.72, ...OUT, dark: 0.85 }),
];

/** Coal, before it catches fire. */
const PALETTES: Palette[] = [
  {
    sky: [22, 16, 28],
    towers: [
      [62, 34, 46],
      [44, 34, 62],
    ],
  },
];

export const burning_desires_level: Level = {
  id: "rhythm-rave-event-theme-burning-desires",
  title: "Burning Desires",
  bpm: BPM,
  first_beat_s: 0.464,
  // The song stops right after its last blow.
  outro_beats: 2,
  notes: readPatterns(PATTERNS, BPM),
  shots: SHOTS,
  camera: CAMERA,
  palettes: PALETTES,
};
