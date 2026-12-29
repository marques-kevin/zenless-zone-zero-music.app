import { Lane, Level, Note, Side, View } from "./types";

/**
 * A pattern is one or more bars of 16 steps, a string per row. Spaces and `|`
 * are ignored.
 *
 * Rows `top` and `bottom`, enemies from the right / from the left:
 *   x / q  one hit, linked when both rows have one at the same step
 *   [ / {  start of a hold, up to the next `]`
 *   b / d  bounce that lands on the other lane, one beat later
 *   c / e  bounce that lands on the same lane, one beat later
 *   ^ / v  trap
 * Row `middle`:
 *   m / n  start of a series, then `+` for each next hit
 *   G / H  start of a giant, up to the next `g`
 */
export type Pattern = {
  top?: string;
  bottom?: string;
  middle?: string;
  view?: View;
};

const STEPS_PER_BAR = 16;
const STEPS_PER_BEAT = 4;
/** Presses asked per second: anyone can do it with two fingers. */
const GIANT_HITS_PER_S = 5;

const clean = (row: string | undefined) => (row ?? "").replace(/[\s|]/g, "");

export const getPatternSteps = (pattern: Pattern) => {
  const lengths = [pattern.top, pattern.bottom, pattern.middle]
    .map((row) => clean(row).length)
    .filter((length) => length > 0);
  const [length = STEPS_PER_BAR] = lengths;
  if (lengths.some((l) => l !== length) || length % STEPS_PER_BAR !== 0) {
    throw new Error(`Rows of ${lengths.join(", ")} steps`);
  }
  return length;
};

const LEFT = "q{devnH";
const getSide = (symbol: string): Side =>
  LEFT.includes(symbol) ? "left" : "right";

const findEnd = (row: string, symbol: string, from: number) => {
  const end = row.indexOf(symbol, from + 1);
  if (end === -1) throw new Error(`No ${symbol} after step ${from}: ${row}`);
  return end;
};

const readLane = (
  row: string,
  other_row: string,
  lane: Lane,
  toTime: (step: number) => number,
): Note[] =>
  [...row].flatMap((symbol, step): Note[] => {
    const base = { time_s: toTime(step), side: getSide(symbol) };
    const second_lane: Lane = lane === "top" ? "bottom" : "top";

    switch (symbol) {
      case ".":
      case "=":
      case "]":
        return [];
      case "x":
      case "q":
        return [
          { ...base, type: "tap", lane, is_linked: other_row[step] === symbol },
        ];
      case "[":
      case "{":
        return [
          {
            ...base,
            type: "hold",
            lane,
            end_s: toTime(findEnd(row, "]", step)),
          },
        ];
      case "b":
      case "d":
      case "c":
      case "e":
        return [
          {
            ...base,
            type: "bounce",
            lane,
            second_s: toTime(step + STEPS_PER_BEAT),
            second_lane: "bd".includes(symbol) ? second_lane : lane,
          },
        ];
      case "^":
      case "v":
        return [{ ...base, type: "trap", lane }];
      default:
        throw new Error(`Unknown symbol ${symbol} in ${row}`);
    }
  });

const readMiddle = (row: string, toTime: (step: number) => number): Note[] =>
  [...row].flatMap((symbol, step): Note[] => {
    const base = { time_s: toTime(step), side: getSide(symbol) };

    if (symbol === "m" || symbol === "n") {
      const next = row.slice(step + 1).search(/[^.+]/);
      const end = next === -1 ? row.length : step + 1 + next;
      const hits_s = [base.time_s];
      for (let i = step + 1; i < end; i++) {
        if (row[i] === "+") hits_s.push(toTime(i));
      }
      return [{ ...base, type: "series", hits_s }];
    }
    if (symbol === "G" || symbol === "H") {
      const end_s = toTime(findEnd(row, "g", step));
      const hits_needed = Math.round((end_s - base.time_s) * GIANT_HITS_PER_S);
      return [{ ...base, type: "giant", end_s, hits_needed }];
    }
    if (!".+=g".includes(symbol)) {
      throw new Error(`Unknown symbol ${symbol} in ${row}`);
    }
    return [];
  });

export const readPatterns = (
  patterns: Pattern[],
  bpm: number,
): Pick<Level, "notes" | "views"> => {
  const step_s = 60 / bpm / STEPS_PER_BEAT;
  const notes: Note[] = [];
  const views: Level["views"] = [];
  let start = 0;

  patterns.forEach((pattern) => {
    const length = getPatternSteps(pattern);
    const from = start;
    const toTime = (step: number) => (from + step) * step_s;
    const top = clean(pattern.top);
    const bottom = clean(pattern.bottom);

    notes.push(
      ...readLane(top, bottom, "top", toTime),
      ...readLane(bottom, top, "bottom", toTime),
      ...readMiddle(clean(pattern.middle), toTime),
    );
    const view = pattern.view ?? "solo";
    if (views[views.length - 1]?.view !== view) {
      views.push({ time_s: toTime(0), view });
    }
    start += length;
  });

  return { notes: notes.sort((a, b) => a.time_s - b.time_s), views };
};
