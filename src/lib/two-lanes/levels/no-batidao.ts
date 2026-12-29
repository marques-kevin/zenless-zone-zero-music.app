import { createMoves } from "../moves";
import { Pattern, readPatterns } from "../notation";
import { CameraMove, Level, Palette, Shot } from "../types";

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
  { bottom: "x.x.q...q..q..q." },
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
  // The very last kick.
  { bottom: "x...............", top: "x..............." },
];

/** Close when the song holds back, wide when it lets go. */
const getShots = (): Shot[] => {
  const { shot } = createMoves(BPM);
  return [
    shot(0, 0, "right"),
    // On the kick that comes back, for the first drop.
    shot(8, 2, "both"),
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

/**
 * Its own staging, played by the kick drum: every move is on a kick measured in
 * the audio file, or on a silence. The camera is still in between.
 */
const getCamera = (): CameraMove[] => {
  const { move, punch, snap } = createMoves(BPM);

  /** One bar of broken angles, a kick each, straight again on the last one. */
  const angles = (bar: number, lean: number) => [
    snap(bar, 0, lean),
    snap(bar, 1, -lean),
    snap(bar, 2, lean),
    snap(bar, 3, 0),
  ];

  /** Closer on each kick, then the three kicks off the beat break the angle. */
  const stairs = (bar: number, lean: number) => [
    ...[0, 1, 2, 3, 4, 5].map((beat) =>
      move(bar, beat, 0.1, { zoom: 1.01 + beat * 0.01 }),
    ),
    snap(bar + 1, 2, lean, { zoom: 1.065 }),
    snap(bar + 1, 2.75, -lean, { zoom: 1.07 }),
    snap(bar + 1, 3.5, lean * 1.2, { zoom: 1.075 }),
  ];

  /** Everything opens at once, seen from the ground, for a bar and a half. */
  const drop = (bar: number, paint: number) => [
    move(bar, 2, 0.1, { zoom: 0.92, lean: 0, low: 1, dark: 0, paint }),
    move(bar + 2, 0, 0.1, { zoom: 1, low: 0 }),
  ];

  return [
    // The kick comes in.
    ...punch(4, 2),
    ...punch(4, 3),
    ...stairs(6, -4),
    // Two beats without a kick: nothing moves.
    snap(8, 0, 0),
    ...drop(8, 1),
    ...angles(11, -4.5),
    ...punch(13, 0, 1, { paint: 2 }),
    ...angles(15, 4.5),
    // The last kick before the calm: tight and dark until it comes back.
    ...punch(16, 0, 1.03, { dark: 0.55 }),
    ...punch(20, 2, 1, { dark: 0, paint: 3 }),
    ...stairs(22, 4),
    // The silence.
    snap(24, 0, 0, { dark: 0.85 }),
    ...drop(24, 2),
    ...angles(27, 4.5),
    ...punch(29, 0, 1, { paint: 3 }),
    ...angles(31, -4.5),
    // Lighter: only the kicks that are left.
    ...punch(32, 2, 1, { paint: 0 }),
    ...punch(33, 2),
    ...punch(34, 1),
    ...punch(35, 2),
    // A short silence, then the last drop.
    move(36, 0, 0.1, { zoom: 1.05, dark: 0.85 }),
    ...punch(36, 1, 1, { dark: 0, paint: 1 }),
    ...angles(39, -4.5),
    ...punch(40, 2, 1, { paint: 2 }),
    ...punch(42, 0),
    ...angles(43, 4.5),
    ...punch(44, 2, 1, { paint: 3 }),
    ...angles(47, -4.5),
    // The last kick: a close-up, in slow motion.
    move(48, 0, 0.12, { zoom: 1.45, lean: -5, dark: 0.6 }),
  ];
};

/**
 * Two paints that clash, and new ones for each part of the song: lagoon and
 * emerald, jungle and wine, ultramarine and mango, plum and lime.
 */
const PALETTES: Palette[] = [
  {
    sky: [7, 24, 38],
    towers: [
      [12, 70, 104],
      [12, 98, 88],
    ],
  },
  {
    sky: [8, 32, 30],
    towers: [
      [14, 104, 74],
      [104, 42, 62],
    ],
  },
  {
    sky: [13, 17, 54],
    towers: [
      [36, 58, 156],
      [144, 88, 24],
    ],
  },
  {
    sky: [34, 13, 42],
    towers: [
      [100, 34, 108],
      [88, 110, 28],
    ],
  },
];

const createLevel = (): Level => ({
  id: "no-batidao",
  title: "NO BATIDÃO",
  bpm: BPM,
  first_beat_s: 0.096,
  volume: 0.6,
  outro_beats: 2,
  // Not a track of the site. See `levels/index.ts`.
  source: "/local-musics/no-batidao.mp3",
  notes: readPatterns(PATTERNS, BPM),
  shots: getShots(),
  camera: getCamera(),
  palettes: PALETTES,
  is_slow_at_the_end: true,
});

// Marked as pure, so that it is left out of the public site.
export const no_batidao_level = /* @__PURE__ */ createLevel();
