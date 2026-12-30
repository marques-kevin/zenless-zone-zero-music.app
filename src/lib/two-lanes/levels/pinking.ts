import { createMoves } from "../moves";
import { Pattern, readPatterns } from "../notation";
import { CameraMove, Level, Shot } from "../types";

const BPM = 120;

/** Written for this site, on the accents measured in the audio file. */
const PATTERNS: Pattern[] = [
  // Before the drums.
  { bottom: "x.....x...x....." },
  { bottom: "x.....x.....x..." },
  // A slow beat: kick, snare, kick, snare.
  { bottom: "x.......x.......", top: "....x.......x.x." },
  { bottom: "x.....^.x.x.....", top: "....x.......x..." },
  { bottom: "c.......b.......", top: "..........x....." },
  { bottom: "[=======].......", top: "....x.......x..." },
  // The same two bars, from the other side.
  { bottom: "q.......q.......", top: "....q.......q.q." },
  { bottom: "q.....v.q.q.....", top: "....q.......q..." },
  { bottom: "x.x.....q.q.....", top: "....x.......q.q." },
  // The kick stops.
  { middle: "m...+.....+...+." },
  // The drums at full speed.
  { bottom: "x...x...x.....x.", top: "..x...x.....x..." },
  { bottom: "q...q...q...q...", top: "..q.........q.q." },
  { bottom: "x...q...x.x.....", top: "............q.q." },
  { bottom: "b.....x.d.....q." },
  { bottom: "q...q...q.....q.", top: "..q...q.....q..." },
  { middle: "m.+.+.+.+.+.+..." },
  // The drums are gone, then come back by steps of three.
  { bottom: "[===========]...", top: "............x..." },
  { bottom: "x.....x.....x...", top: "...x.....x..x..." },
  // Chorus: four even kicks.
  { bottom: "x...x...x...x...", top: "x.....x.......x." },
  { bottom: "x...x...x.x.....", top: "..x.........x.x." },
  { bottom: "[=======]...x...", top: "....x.x.....x..." },
  { bottom: "x...x...x...x...", top: "..........x...x." },
  // The same start, from the left.
  { bottom: "q...q...q...q...", top: "q.....q.......q." },
  { bottom: "q...q...q.q.....", top: "..q.........q.q." },
  { bottom: "q...q...q...q.q.", top: "....q.......q..." },
  { middle: "H===========g..." },
  // The last eight bars, from both sides.
  { bottom: "q...q...x...x...", top: "q.....q.......x." },
  { bottom: "c.......e.......", top: "..x.......q....." },
  { bottom: "{=======]...q...", top: "....q.q.....q..." },
  { bottom: "x...x...q...q...", top: "..x.......q...q." },
  { bottom: "q...q...x...x...", top: "q.....q.......x." },
  // The last drum of the song is on the half beat.
  { bottom: "x...x...x...x.x.", top: "x.........x...x." },
];

const { move, punch, shot } = createMoves(BPM);

const SHOTS: Shot[] = [
  shot(0, 0, "right"),
  // Room for the other side.
  shot(5, 0.5, "both"),
  // Face to face while the drums are gone.
  shot(15, 3.5, "right"),
  shot(17, 3.5, "both"),
  // The chorus again, seen from the other side.
  shot(22, 0.5, "left"),
  shot(25, 3.5, "both"),
];

/** A dance step: the camera goes to one side and tips to the other. */
const step = (bar: number, beat: number, way: number) =>
  move(bar, beat, 0.1, { slide: 26 * way, lean: -2.6 * way });

/** Back on its feet. */
const STRAIGHT = { slide: 0, lean: 0 };

/** The town dances, and the picture opens for half a bar. */
const drop = (bar: number, swing: number) => [
  move(bar, 0, 0.1, { zoom: 0.93, lift: 0, dark: 0, swing, ...STRAIGHT }),
  move(bar, 2, 0.1, { zoom: 1 }),
];

/** On the snare, second and fourth beats. */
const snares = (bar: number) => [...punch(bar, 1), ...punch(bar, 3)];

/** The town stops dead for a bar, and the camera dances in its place. */
const turn = (bar: number) => [
  move(bar, 0, 0.1, { swing: 0, dark: 0.3, slide: 26, lean: -2.6 }),
  step(bar, 1, -1),
  step(bar, 2, 1),
  move(bar, 3, 0.1, { zoom: 1.04, ...STRAIGHT }),
];

/**
 * Its own staging: a town and a camera that dance in turn. The towers swing on
 * the drums while the camera stands still. On the last bar of a phrase they
 * stop, and the camera makes the steps. Both dance together once, at the end.
 */
const CAMERA: CameraMove[] = [
  // Nobody dances yet.
  move(0, 0, 0.1, { zoom: 1.05, dark: 0.6 }),
  move(1, 0, 0.1, { zoom: 1.035, dark: 0.45 }),
  // The camera bends its knees on the first loud accent.
  move(1, 3, 0.1, { zoom: 1.06, lift: 12 }),
  // The town taps its foot on the first kick.
  move(2, 0, 0.1, { zoom: 0.96, lift: 0, dark: 0.3, swing: 0.3 }),
  move(4, 0, 0.1, { zoom: 0.98, dark: 0.2 }),
  move(6, 0, 0.1, { zoom: 1, dark: 0.1, swing: 0.5 }),
  ...[0, 1, 2, 3].map((beat) =>
    move(8, beat, 0.1, { zoom: 1.01 + beat * 0.01 }),
  ),
  // It holds its pose: a step of the camera on each hit of the series.
  move(9, 0, 0.1, { zoom: 1.05, dark: 0.5, swing: 0 }),
  step(9, 1, 1),
  step(9, 2.5, -1),
  move(9, 3.5, 0.1, { zoom: 1.07, lift: 12, ...STRAIGHT }),
  ...drop(10, 0.75),
  ...punch(11, 3),
  ...punch(12, 0),
  ...turn(13),
  ...drop(14, 0.75),
  ...[0, 1, 2, 3].map((beat) =>
    move(15, beat, 0.1, { zoom: 1.015 + beat * 0.012 }),
  ),
  // Everything stands still, in the dark.
  move(16, 0, 0.1, { zoom: 1.06, dark: 0.8, swing: 0 }),
  move(16, 3, 0.1, { zoom: 1.03, dark: 0.5 }),
  // Steps of three, one per accent.
  step(17, 0, 1),
  step(17, 0.75, -1),
  step(17, 1.5, 1),
  step(17, 2.25, -1),
  move(17, 3, 0.1, { zoom: 1.07, lift: 12, ...STRAIGHT }),
  // Chorus: the whole town, as far as it can lean.
  ...drop(18, 1),
  ...snares(19),
  ...turn(21),
  ...drop(22, 1),
  ...snares(23),
  // The town stops in front of the giant, and the camera walks up to it.
  move(25, 0, 0.1, { zoom: 1.01, dark: 0.3, swing: 0 }),
  move(25, 1, 0.1, { zoom: 1.03, dark: 0.4 }),
  move(25, 2, 0.1, { zoom: 1.05, dark: 0.5 }),
  move(25, 3, 0.1, { zoom: 1.07, dark: 0.75, lift: 12 }),
  ...drop(26, 1),
  ...snares(27),
  ...turn(29),
  // At last, both together.
  move(30, 0, 0.1, { zoom: 0.96, dark: 0, swing: 1, slide: 26, lean: -2.6 }),
  step(30, 1, -1),
  step(30, 2, 1),
  step(30, 3, -1),
  move(31, 0, 0.1, { zoom: 1, ...STRAIGHT }),
  move(31, 1, 0.1, { zoom: 1.02 }),
  move(31, 2, 0.1, { zoom: 1.04 }),
  move(31, 3, 0.1, { zoom: 1.07 }),
  // The last drum: far away, the town goes on dancing without the hero.
  move(31, 3.5, 0.1, { zoom: 0.74, dark: 0.55 }),
];

const FIRST_BEAT_S = 8.195;

export const pinking_level: Level = {
  id: "rhythm-rave-event-theme-pinking",
  title: "pinKing",
  bpm: BPM,
  // Two bars before the drums, and one more to get into it.
  start_s: FIRST_BEAT_S - 240 / BPM,
  first_beat_s: FIRST_BEAT_S,
  notes: readPatterns(PATTERNS, BPM),
  shots: SHOTS,
  camera: CAMERA,
};
