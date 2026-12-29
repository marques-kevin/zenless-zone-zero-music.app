import { createMoves } from "../moves";
import { Pattern, readPatterns } from "../notation";
import { CameraMove, Level, Palette, Shot } from "../types";

const BPM = 149;

/**
 * Written for this game, on the kicks measured in the audio file: three stomps
 * per bar, then a hole. Only the first part of the song is played.
 */
const PATTERNS: Pattern[] = [
  { bottom: "................" },
  // Almost nothing yet.
  { bottom: "x.......x......." },
  { bottom: "x...............", top: "........x......." },
  { bottom: "x.......x......." },
  // The stomps come in.
  { bottom: "x.....x...x....." },
  { bottom: "x.....x...x.....", top: "....x..........." },
  { bottom: "x.........x.....", top: "......x........." },
  { bottom: "b.....x...x....." },
  // From the left.
  { bottom: "x.....q...q....." },
  { bottom: "....q...........", top: "q.....q...q....." },
  { bottom: "d.....q...q....." },
  { bottom: "{=====]...q.....", top: "....q...q......." },
  // From both sides.
  { bottom: "q.....x...x.....", top: "....q..........." },
  { bottom: "x...q.....x.....", top: "......x.....q..." },
  { bottom: "x.....q...q.....", top: "....x..........." },
  { bottom: "q.....x...q.....", top: "....q.......x..." },
  { bottom: "[=====]...x.....", top: "....x.......q..." },
  { bottom: "q...q.....x.....", top: "......q.....x..." },
  { bottom: "......^...q.....", top: "x...x.......x..." },
  { middle: "m...+.+...+.+.+." },
  // First chorus.
  { bottom: "x.....x...x.....", top: "x.....q...q....." },
  { bottom: "q...q.....q.....", top: "......x...x.x..." },
  { bottom: "x.....q...x.....", top: "....q.....q....." },
  { bottom: "b.....x...x.....", top: "............x..." },
  { bottom: "x...x.....x.....", top: "......x.....x..." },
  { bottom: "x.x...x...x.....", top: "....x.......x..." },
  { bottom: "[=========].....", top: "....x.x.....x..." },
  // One bar without a kick.
  { bottom: "x...x.......x..." },
  // The stomps again.
  { bottom: "x.....q...x.....", top: "....q..........." },
  { bottom: "q.....x...q.....", top: "....x.......x..." },
  { bottom: "c.....q...x.....", top: "............q..." },
  { bottom: "x.....x...x.....", top: "....x..........." },
  { bottom: "q.....q...q.....", top: "....q..........." },
  { bottom: "{=====]...q.....", top: "....q.......q..." },
  { bottom: "d.....q...q....." },
  { bottom: "q...q.....q.....", top: "......q........." },
  // Everything holds back.
  { bottom: "q...............", top: "........x......." },
  { bottom: "x.........x.....", top: "....q.......q..." },
  { bottom: "x.....q...x.....", top: "....x..........." },
  { bottom: "q.....q...q.....", top: "....x..........." },
  { bottom: "x.....x...x.....", top: "....x.......x..." },
  { bottom: "[=====]...x.....", top: "....x.......x..." },
  { bottom: "x...x.....x.....", top: "......x.....x..." },
  { middle: "m...+.+...+.+.+." },
  // Second chorus.
  { bottom: "x.....x...q.....", top: "x.....q...x....." },
  { bottom: "q...x.....q.....", top: "......q.....x..." },
  { bottom: "x.....q...x.....", top: "....x.....q....." },
  { bottom: "d.....x...q.....", top: "............x..." },
  { bottom: "x...q...x.q.....", top: "......x.....q..." },
  { bottom: "q.....x...x.....", top: "....q...q...x..." },
  { bottom: "[=========].....", top: "....q.q.....x..." },
  // The second bar without a kick, and the blow that ends it.
  { middle: "G===========g..." },
  { bottom: "x...............", top: "x..............." },
];

/** The changes fall in the hole at the end of the bars. */
const getShots = (): Shot[] => {
  const { shot } = createMoves(BPM);
  return [
    shot(0, 0, "right"),
    shot(7, 3, "both"),
    shot(9, 3, "left"),
    shot(11, 3, "both"),
    shot(22, 3, "right"),
    shot(27, 2, "both"),
    shot(31, 3, "left"),
    shot(35, 3, "both"),
    shot(39, 3, "right"),
    shot(43, 2, "both"),
  ];
};

/** The beats of the three kicks of most bars. */
const KICKS = [0, 1.5, 2.5];

/**
 * Its own staging: three steps down and a jump, on the kicks measured in the
 * audio file. In the choruses, the town is upside down.
 */
const getCamera = (): CameraMove[] => {
  const { move, punch, snap } = createMoves(BPM);

  /** Each kick knocks the picture lower. It jumps back up in the hole. */
  const stomps = (bar: number) => [
    ...KICKS.map((beat, i) =>
      move(bar, beat, 0.12, { lift: -10 * (i + 1), zoom: 1.02 + 0.015 * i }),
    ),
    move(bar, 3, 0.15, { lift: 0, zoom: 1 }),
  ];

  /** The same three kicks, from one side to the other. */
  const wobble = (bar: number, lean: number) => [
    ...KICKS.map((beat, i) => snap(bar, beat, i % 2 ? -lean : lean)),
    snap(bar, 3, 0),
  ];

  /** Closer on each kick of the fill before a chorus. */
  const climb = (bar: number) =>
    [0, 1.5, 2.5, 3, 3.5].map((beat, i) =>
      move(bar, beat, 0.12, { zoom: 1.015 + 0.0125 * i }),
    );

  /** The town turns over, and the picture opens for a bar. */
  const turnOver = (bar: number) => [
    move(bar, 0, 0.2, { zoom: 0.92, flip: 1, party: 1 }),
    move(bar + 1, 0, 0.12, { zoom: 1 }),
  ];

  return [
    // In the dark, then the first stomp turns the light on.
    move(0, 0, 0.1, { zoom: 1.05, dark: 0.8 }),
    move(4, 0, 0.12, { dark: 0, party: 0.5 }),
    ...stomps(4),
    ...stomps(8),
    ...wobble(11, 4),
    ...punch(12, 0),
    ...stomps(15),
    ...climb(19),
    ...turnOver(20),
    ...wobble(22, -4.5),
    ...stomps(24),
    ...wobble(26, 4.5),
    // No kick: nothing moves, and the town stays upside down in the dark.
    move(27, 0, 0.12, { zoom: 1.05, dark: 0.75 }),
    // Back on its feet.
    ...punch(28, 0, 1, { dark: 0, flip: 0, party: 0.5 }),
    ...stomps(31),
    ...wobble(34, -4),
    ...punch(36, 0, 1.04, { dark: 0.6 }),
    ...punch(37, 2.5, 1, { dark: 0 }),
    ...stomps(39),
    ...wobble(41, 4),
    ...climb(43),
    // Second chorus: it turns over every two bars.
    ...turnOver(44),
    ...stomps(45),
    move(46, 0, 0.2, { flip: 0 }),
    ...wobble(47, 4.5),
    move(48, 0, 0.2, { flip: 1 }),
    ...stomps(49),
    move(50, 0, 0.2, { flip: 0 }),
    // No kick again.
    move(51, 0, 0.12, { zoom: 1.05, dark: 0.75 }),
    // The last blow turns everything over, and it stays that way.
    move(52, 0, 0.2, { zoom: 1.2, lean: 6, lift: -20, dark: 0, flip: 1 }),
  ];
};

/** The lights of its party, switched off. */
const PALETTES: Palette[] = [
  {
    sky: [24, 15, 42],
    towers: [
      [44, 28, 82],
      [16, 54, 64],
    ],
  },
];

const createLevel = (): Level => ({
  id: "apt",
  title: "APT. – ROSÉ, Bruno Mars",
  bpm: BPM,
  first_beat_s: 0.302,
  volume: 0.65,
  // Not a track of the site. See `levels/index.ts`.
  source: "/local-musics/apt.mp3",
  notes: readPatterns(PATTERNS, BPM),
  shots: getShots(),
  camera: getCamera(),
  palettes: PALETTES,
});

// Marked as pure, so that it is left out of the public site.
export const apt_level = /* @__PURE__ */ createLevel();
