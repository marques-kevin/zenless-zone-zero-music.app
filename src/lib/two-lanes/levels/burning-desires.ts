import { Pattern, readPatterns } from "../notation";
import { CameraMove, Level } from "../types";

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

const BEAT_S = 60 / BPM;

/** From a beat of a bar, during some beats. */
const move = (
  bar: number,
  beat: number,
  beats: number,
  goals: Omit<CameraMove, "from_s" | "duration_s">,
): CameraMove => ({
  from_s: (bar * 4 + beat) * BEAT_S,
  duration_s: beats * BEAT_S,
  ...goals,
});

/** A sharp lean on the first beat of a bar, straight again one beat later. */
const jolt = (bar: number, lean: number) => [
  move(bar, 0, 0.25, { lean }),
  move(bar, 0.75, 0.25, { lean: 0 }),
];

/** Wide open on the first beat, then back to the action. */
const open = (bar: number, lean: number) => [
  move(bar, 0, 0.25, { zoom: 0.92, lean, lift: 0 }),
  move(bar, 1, 0.35, { zoom: 1, lean: 0 }),
];

/**
 * Written for this level, on the changes measured in the audio file. Each move
 * is sharp and has an end, except the two slow rises before the drums and the end.
 */
const CAMERA: CameraMove[] = [
  // The song fades in: close to the hero, then the street opens up.
  move(0, 0, 0.1, { zoom: 1.06 }),
  move(1, 0, 8, { zoom: 1 }),
  // The build-up tightens.
  move(8, 0, 4, { zoom: 1.06, lean: 2, lift: 8 }),
  // The drums come in.
  ...open(9, -2),
  // The band stops for a moment: everything hangs.
  move(16, 2, 0.25, { zoom: 1.06, lean: -2, lift: 14 }),
  // Calm: it steps back, and does not move any more.
  move(17, 0, 0.35, { zoom: 0.96, lean: 0, lift: 0 }),
  move(20, 0, 0.35, { zoom: 1 }),
  // One notch closer on each beat until the chorus.
  ...[0, 1, 2, 3].map((beat) =>
    move(24, beat, 0.25, {
      zoom: 1.015 + beat * 0.015,
      lean: (beat + 1) * 0.6,
      lift: beat * 3,
    }),
  ),
  // First chorus.
  ...open(25, -2),
  move(26, 0, 1, { pulse: 0.8 }),
  ...jolt(29, 2),
  // Second stop.
  move(32, 2, 0.25, { zoom: 1.06, lean: -2.4, lift: 14, pulse: 0 }),
  // Second chorus.
  ...open(33, 2.4),
  move(34, 0, 1, { pulse: 1 }),
  ...jolt(35, -2),
  ...jolt(37, 2),
  // Closes in on the last blow, then lets go.
  move(39, 0, 4, { zoom: 1.03, pulse: 0 }),
  move(40, 0, 0.3, { zoom: 1.06, lean: 1.8, lift: 6 }),
  move(40, 2, 0.35, { zoom: 0.94, lean: 0, lift: 0 }),
];

export const burning_desires_level: Level = {
  id: "rhythm-rave-event-theme-burning-desires",
  title: "Burning Desires",
  bpm: BPM,
  first_beat_s: 0.464,
  ...readPatterns(PATTERNS, BPM),
  camera: CAMERA,
};
