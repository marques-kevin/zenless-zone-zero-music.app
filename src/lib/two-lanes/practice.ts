import { Pattern, readPatterns } from "./notation";
import { Level } from "./types";

const BPM = 120;

/** Every kind of enemy, then both sides. Played over a metronome. */
const PATTERNS: Pattern[] = [
  { bottom: "x...x...x...x...", top: "................" },
  { bottom: "x.......x.......", top: "....x.......x..." },
  { bottom: "[=======]...x...", top: "....x.......x..." },
  { bottom: "b...........x...", top: "........c......." },
  { bottom: "....^...x...x...", top: "x.......x...x..." },
  { middle: "m...+...+.+.+..." },
  { middle: "G===========g..." },
  { view: "duo", bottom: "x...q...x...q...", top: "................" },
  { view: "duo", bottom: "x.......d.......", top: "....q.........x." },
  { view: "duo", bottom: "{=======]...x...", top: "..x...x.....x..." },
  { view: "duo", middle: "n...+...+.+.+..." },
  { view: "duo", middle: "G===========g..." },
];

export const practice_level: Level = {
  id: "practice",
  title: "Practice",
  audio: "",
  bpm: BPM,
  duration_s: PATTERNS.length * 4 * (60 / BPM),
  difficulty: 1,
  ...readPatterns(PATTERNS, BPM),
};
