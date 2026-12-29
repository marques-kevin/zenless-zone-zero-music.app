import { createMoves } from "../moves";
import { Pattern, readPatterns } from "../notation";
import { CameraMove, Level, Shot } from "../types";

const BPM = 130;

/** Written for this game, on the accents measured in the audio file. */
const PATTERNS: Pattern[] = [
  { bottom: "................" },
  // Intro.
  { bottom: "x.......x......." },
  { bottom: "x.......x..x...." },
  { bottom: "....x.......x...", top: "x.......x......." },
  { bottom: "x...x...........", top: "........x..x..x." },
  { bottom: "[=======].......", top: "....x......x..x." },
  { bottom: "x...x...b......." },
  { bottom: "x.......x..x..x.", top: "....x..........." },
  { middle: "m...+...+..+.+.." },
  // The beat drops.
  { bottom: "q.q.q...q..q..q." },
  { bottom: "...........q..q.", top: "q.q.q...q......." },
  { bottom: "d.......q..q....", top: "..q............." },
  { bottom: "{==========]....", top: "..q...q.......q." },
  { bottom: "x...q...x..q..x." },
  { bottom: "...........q..x.", top: "x...q...x......." },
  { middle: "n...+.+.+..+.+.." },
  // Calm.
  { bottom: "[=============].", top: "........x......." },
  { bottom: "x.......b......." },
  { bottom: "....^.......x...", top: "..x.....x......." },
  { bottom: "....x.......x...", top: "[=======]......." },
  { bottom: "x...x...x.x.x.x." },
  // It comes back up.
  { bottom: "q...x...q..x..q." },
  { bottom: "..............x.", top: "x...q...x..q...." },
  { middle: "G===========g..." },
  // One beat of silence, then the second drop.
  { bottom: "....x...x..x..x." },
  { bottom: "x.x.x...x..x..x." },
  { bottom: "x...c......x....", top: "..............x." },
  { bottom: "[=======]..x..x.", top: "..x...x........." },
  { bottom: "x...x...x..x....", top: "x.......x.....x." },
  { bottom: "....q.........q.", top: "q.q.....q..q...." },
  { middle: "n...+...+..+..+." },
  { bottom: "{=======]..q..q.", top: "....q..........." },
  // Lighter.
  { bottom: "d.......d......." },
  { bottom: "x...q...x..q....", top: "..............q." },
  { bottom: "..q...q....x..x.", top: "[=======]......." },
  { bottom: "....q......x..x.", top: "x.......q......." },
  { bottom: "x...............", top: "....q...x..q...." },
  // Last drop.
  { bottom: "x.x.x...x..x..x.", top: "........x......." },
  { bottom: "b.......x..x....", top: "..............x." },
  { bottom: "..x...x...x...x.", top: "[==========]...." },
  { middle: "m...+...+..+.+.+" },
  { bottom: "q.......q.......", top: "q...q...q..q..q." },
  { bottom: "q...e......q..q." },
  { bottom: "{=======].......", top: "....q......q..q." },
  { bottom: "...........x..q.", top: "q...x...q......." },
  { bottom: "x...q...x..x....", top: "x...q.........q." },
  { middle: "G===========g..." },
  { bottom: "x.......x.......", top: "....q...x......." },
];

/** Close when the song holds back, wide when it lets go. */
const getShots = (): Shot[] => {
  const { shot } = createMoves(BPM);
  return [
    shot(0, 0, "right"),
    // Just before the first drop.
    shot(8, 1.5, "both"),
    // Calm: alone with one side.
    shot(16, 1, "right"),
    // It comes back up.
    shot(20, 1.5, "both"),
    // Tight for the silence and the start of the second drop.
    shot(23, 1, "right"),
    shot(28, 1.5, "both"),
    // The end of the drop, turned to the left.
    shot(29, 1.5, "left"),
    shot(32, 1.5, "both"),
    // The last drop starts from the right, and opens for the final run.
    shot(36, 3.5, "right"),
    shot(40, 1.5, "both"),
  ];
};

/** Its own staging: short knocks and dives, tight when the song is calm. */
const getCamera = (): CameraMove[] => {
  const { move, jolt, open } = createMoves(BPM);
  return [
    // Two knocks when the bass comes in, in the middle of a bar.
    move(4, 2, 0.25, { zoom: 0.95 }),
    move(4, 3, 0.25, { zoom: 1 }),
    // It dives a little more on each beat.
    ...[0, 1, 2, 3].map((beat) =>
      move(8, beat, 0.25, {
        zoom: 1.015 + beat * 0.015,
        lift: -3 * (beat + 1),
      }),
    ),
    ...open(9, 2.2),
    ...jolt(11, -1.8),
    ...jolt(14, 1.8),
    // Calm: tight on the hero, without a move.
    move(16, 0, 0.3, { zoom: 1.05 }),
    // The only slow rise.
    move(20, 0, 4, { zoom: 1, lean: -1.8, lift: 8 }),
    move(21, 0, 0.3, { lean: 0, lift: 0 }),
    ...jolt(22, -1.4),
    // The silence: hung in the air, then the drop.
    move(24, 0, 0.2, { zoom: 1.06, lean: -2.4, lift: 12 }),
    ...open(24, 2.4, 1),
    move(25, 0, 0.25, { pulse: 0.8 }),
    ...jolt(27, -2),
    ...jolt(31, 2),
    move(32, 0, 0.3, { pulse: 0, zoom: 1.03 }),
    move(33, 0, 0.3, { zoom: 1 }),
    move(36, 0, 0.2, { zoom: 1.06, lean: 2.2 }),
    ...open(36, -2.4, 1),
    move(37, 0, 0.25, { pulse: 1 }),
    ...jolt(39, 2),
    ...jolt(41, -2),
    ...jolt(43, 2),
    // Ends with a last knock back.
    move(46, 0, 0.3, { pulse: 0, zoom: 1.04 }),
    move(47, 2, 0.25, { zoom: 0.92, lean: -1.6 }),
    move(47, 3, 0.3, { zoom: 1, lean: 0 }),
  ];
};

const createLevel = (): Level => ({
  id: "no-batidao",
  title: "NO BATIDÃO",
  bpm: BPM,
  first_beat_s: 0.096,
  // Not a track of the site. See `levels/index.ts`.
  source: "/local-musics/no-batidao.mp3",
  notes: readPatterns(PATTERNS, BPM),
  shots: getShots(),
  camera: getCamera(),
});

// Marked as pure, so that it is left out of the public site.
export const no_batidao_level = /* @__PURE__ */ createLevel();
