import { Pattern, readPatterns } from "../notation";
import { Level } from "../types";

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
  { bottom: "b.......x...x...", top: "..........x...x." },
  { bottom: "[=======]...x...", top: "..x...x...x...x." },
  { bottom: "x...x...x.x.x...", top: "..............x." },
  { middle: "m...+...+.+.+.++" },
  // Calm: the camera moves back, enemies come from both sides.
  { view: "duo", bottom: "[===========]...", top: "........x......." },
  { view: "duo", bottom: "........q.......", top: "{===========]..." },
  { view: "duo", bottom: "x...q...x...q...", top: "..............x." },
  { view: "duo", bottom: "....^.......q...", top: "..x.....q......." },
  { view: "duo", bottom: "{=======].......", top: "....x.......x..." },
  { view: "duo", bottom: "d.......x.......", top: "............q..." },
  { view: "duo", bottom: "x...q...x.q.x.q." },
  {
    view: "duo",
    bottom: "..............x.",
    middle: "G===========g...",
  },
  // First chorus.
  { view: "duo", bottom: "x...q...x...q...", top: "......x.......q." },
  { view: "duo", bottom: "x.....q...x.....", top: "...x....q.....x." },
  { view: "duo", bottom: "......x.x.....x.", top: "x...x.....q.q..." },
  { view: "duo", bottom: "x...q...x...x...", top: "x...q.......x.x." },
  { view: "duo", bottom: "b.......d.......", top: "......x.......q." },
  { view: "duo", bottom: "[=======]...q...", top: "..x...x...q...x." },
  { view: "duo", middle: "n...+...+.+.+.+." },
  { view: "duo", bottom: "x...x...q...q.q.", top: "..x...x...q....." },
  // Second chorus.
  { view: "duo", bottom: "x...q...x.x.q.q.", top: "x...q..........." },
  { view: "duo", bottom: "....^...b.......", top: "..x...q.......x." },
  { view: "duo", bottom: "..x.....q.x.....", top: "x...x.x.q...q.q." },
  { view: "duo", bottom: "{=======]...x.x.", top: "..q...x...q...x." },
  { view: "duo", bottom: "x.q.x.q.x...q...", top: "..........x...x." },
  { view: "duo", bottom: "d...x...e.......", top: "......q...x...q." },
  { view: "duo", middle: "m...+...+.+.+.++" },
  // Last blows.
  { view: "duo", bottom: "x.......x.......", top: "....q...x......." },
];

export const burning_desires_level: Level = {
  id: "rhythm-rave-event-theme-burning-desires",
  title: "Burning Desires",
  bpm: BPM,
  first_beat_s: 0.464,
  ...readPatterns(PATTERNS, BPM),
};
