import { Game, Judgement, Lane } from "@/lib/two-lanes/types";

const GREEN = "#55d68b";
const DARK_GREEN = "#1f6b48";
const HOT = "#ffe45c";
const WHITE = "#ffffff";
const INK = "#07090f";
const GREY = "#6d7a99";

export const RELEASE_S = 0.38;
/** Nothing is drawn further from the circle: the other lane stays clear. */
export const MAX_REACH = 92;

type Context = CanvasRenderingContext2D;

export type Release = {
  x: number;
  y: number;
  sign: number;
  from_s: number;
  /** From 0 to 1: what was stored when the button went up. */
  charge: number;
  judgement: Judgement;
};

/** Progress, from 0 to 1, of each hold that is being played. */
export const getCharges = (game: Game, time_s: number) => {
  const charges: Partial<Record<Lane, number>> = {};
  for (let i = 0; i < game.level.notes.length; i++) {
    const note = game.level.notes[i];
    // A hold can be caught a little early.
    if (note.time_s > time_s + 0.2) break;
    if (note.type !== "hold") continue;
    const [first, last] = game.by_note[i];
    if (!first.judgement || first.judgement === "miss" || last.judgement) continue;
    charges[note.lane] = getCharge(first.judged_s, note.end_s, time_s);
  }
  return charges;
};

/**
 * Which way the holds pull the camera, from -1 to 1: down for the bottom lane,
 * up for the top one. Two holds pull against each other: it stays straight.
 */
export const getPull = (game: Game, time_s: number) => {
  const charges = getCharges(game, time_s);
  return game.level.notes.reduce((pull, note, i) => {
    if (note.type !== "hold" || charges[note.lane] === undefined) return pull;
    const [first, last] = game.by_note[i];
    const is_held = first.judgement && first.judgement !== "miss";
    if (!is_held || last.judgement) return pull;
    const others = Object.keys(charges).length > 1;
    if (others) return 0;
    const way = (note.lane === "bottom" ? 1 : -1) * (note.side === "right" ? 1 : -1);
    // Most of it at once, then more as it charges.
    return way * (0.55 + 0.45 * charges[note.lane]!);
  }, 0);
};

export const getCharge = (from_s: number, end_s: number, time_s: number) =>
  Math.max(0, Math.min(1, (time_s - from_s) / Math.max(0.01, end_s - from_s)));

/** Everything stored at this time. Two holds together are more than one. */
export const getTension = (charges: Partial<Record<Lane, number>>) => {
  const values = Object.values(charges);
  const sum = values.reduce((total, charge) => total + 0.35 + 0.65 * charge, 0);
  return Math.min(1.5, sum);
};

const getColor = (charge: number) => {
  if (charge > 0.85) return WHITE;
  return charge > 0.45 ? HOT : GREEN;
};

/** The band to swallow. Once caught, its chevrons rush to the hero. */
export const drawTrail = (
  context: Context,
  trail: { from_x: number; end_x: number; y: number },
  charge: number | null,
  time_s: number,
  is_still: boolean,
) => {
  const { from_x, end_x, y } = trail;
  const sign = end_x >= from_x ? 1 : -1;
  const length = Math.abs(end_x - from_x);
  const is_caught = charge !== null;
  const half = is_caught ? 17 + 5 * charge : 13;

  context.save();
  context.translate(from_x, y);
  context.scale(sign, 1);
  context.fillStyle = INK;
  context.fillRect(0, -half - 4, length, half * 2 + 8);
  context.fillStyle = is_caught ? DARK_GREEN : GREEN;
  context.fillRect(0, -half, length, half * 2);
  if (is_caught) {
    const step = 34;
    const shift = is_still ? 0 : (time_s * (260 + 520 * charge)) % step;
    context.beginPath();
    context.rect(0, -half, length, half * 2);
    context.clip();
    context.fillStyle = getColor(charge);
    context.beginPath();
    for (let x = -shift; x < Math.min(length, 1600); x += step) {
      context.moveTo(x + 14, -half);
      context.lineTo(x + 28, -half);
      context.lineTo(x + 14, 0);
      context.lineTo(x + 28, half);
      context.lineTo(x + 14, half);
      context.lineTo(x, 0);
      context.closePath();
    }
    context.fill();
  }
  context.restore();
};

const traceSquare = (context: Context, size: number) => {
  context.moveTo(0, -size);
  context.lineTo(size, 0);
  context.lineTo(0, size);
  context.lineTo(-size, 0);
  context.closePath();
};

/**
 * The energy is sucked in: diamonds shrink onto the circle, faster and faster,
 * while a thick gauge goes round it. Drawn behind the enemy.
 */
export const drawCharge = (
  context: Context,
  place: { x: number; y: number },
  charge: number,
  params: { time_s: number; beat: number; is_double: boolean; is_still: boolean },
) => {
  const { time_s, beat, is_double, is_still } = params;
  const color = getColor(charge);
  const throb = is_still ? 0 : (1 - (((beat * 2) % 1) + 1) % 1) ** 2;

  context.save();
  context.translate(place.x, place.y);

  // A solid core that swells.
  context.fillStyle = color;
  context.globalAlpha = 0.28 + 0.3 * charge;
  context.beginPath();
  traceSquare(context, 46 + 26 * charge + 8 * throb);
  context.fill();
  context.globalAlpha = 1;

  if (!is_still) {
    const count = is_double ? 4 : 3;
    const turn = time_s * (1.6 + 1.6 * charge);
    context.strokeStyle = color;
    for (let i = 0; i < count; i++) {
      const t = (turn + i / count) % 1;
      context.globalAlpha = t * (0.55 + 0.45 * charge);
      context.lineWidth = 2 + 6 * t;
      context.beginPath();
      traceSquare(context, MAX_REACH - (MAX_REACH - 40) * t * t);
      context.stroke();
    }
    // Splinters falling in from all around.
    context.globalAlpha = 1;
    context.fillStyle = is_double ? WHITE : HOT;
    context.beginPath();
    const splinters = Math.round((is_double ? 9 : 6) + 5 * charge);
    for (let i = 0; i < splinters; i++) {
      const cycle = time_s * (2.2 + 1.5 * charge) + i * 0.381;
      const t = cycle % 1;
      const angle = i * 2.4 + Math.floor(cycle) * 1.9;
      const far = MAX_REACH - (MAX_REACH - 34) * t * t;
      const long = 7 + 13 * t;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const near = Math.max(30, far - long);
      context.moveTo(cos * far - sin * 3.5, sin * far + cos * 3.5);
      context.lineTo(cos * near, sin * near);
      context.lineTo(cos * far + sin * 3.5, sin * far - cos * 3.5);
      context.closePath();
    }
    context.fill();
  }

  // The gauge: it says how much is left, without any movement.
  const size = 44 + 5 * throb;
  context.globalAlpha = 1;
  context.lineWidth = 15;
  context.strokeStyle = INK;
  context.beginPath();
  context.arc(0, 0, size, 0, Math.PI * 2);
  context.stroke();
  context.lineWidth = 9;
  context.strokeStyle = color;
  context.beginPath();
  context.arc(0, 0, size, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2);
  context.stroke();
  context.restore();
};

/** Everything leaves at once along the lane, or falls flat when it is too early. */
export const drawRelease = (
  context: Context,
  release: Release,
  time_s: number,
  is_still: boolean,
) => {
  const { x, y, sign, charge, judgement } = release;
  const t = Math.max(0, (time_s - release.from_s) / RELEASE_S);
  if (t >= 1) return;
  const left = 1 - t;

  context.save();
  context.translate(x, y);
  context.scale(sign, 1);
  if (judgement === "miss") {
    // The gauge breaks in dull pieces that drop.
    context.globalAlpha = left;
    context.strokeStyle = GREY;
    context.lineWidth = 9;
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const fall = is_still ? 0 : t * t * 80;
      context.beginPath();
      context.arc(Math.cos(angle) * 14 * t, fall, 44, angle, angle + 0.8 * left);
      context.stroke();
    }
    context.restore();
    return;
  }

  const strength = { perfect: 1, great: 0.65, good: 0.35 }[judgement];
  const power = strength * (0.5 + 0.5 * charge);
  if (is_still) {
    context.globalAlpha = left;
    context.strokeStyle = HOT;
    context.lineWidth = 4 + 8 * power;
    context.beginPath();
    context.arc(0, 0, 56, 0, Math.PI * 2);
    context.stroke();
    context.restore();
    return;
  }
  // A long blade that thins out: wide at the circle, sharp at the end.
  const reach = 900 * power * (1 - left ** 4);
  const half = 46 * power * left ** 1.5;
  const drawBlade = (color: string, size: number) => {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(-40 * size, 0);
    context.lineTo(20, -half * size);
    context.lineTo(reach * (0.6 + 0.4 * size), 0);
    context.lineTo(20, half * size);
    context.fill();
  };
  context.globalAlpha = Math.min(1, left * 1.4);
  drawBlade(GREEN, 1);
  drawBlade(HOT, 0.7);
  drawBlade(WHITE, 0.4);
  context.strokeStyle = judgement === "perfect" ? WHITE : HOT;
  context.lineWidth = 14 * left * power;
  context.beginPath();
  traceSquare(context, 44 + (MAX_REACH - 44) * (1 - left ** 3));
  context.stroke();
  context.restore();
};
