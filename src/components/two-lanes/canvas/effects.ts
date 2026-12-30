import { Judgement } from "@/lib/two-lanes/types";

/** How long an enemy stays crushed before it flies away. Drawing only. */
export const HIT_STOP_S = 0.05;
export const POP_S = 0.16;

const WHITE = "#ffffff";
const RED = "#f0504f";
const BLUE = "#4ea3ff";
const HOT = "#ffe45c";
const GREY = "#93a0bf";

/** A perfect hit, a fair one and a poor one must not feel the same. */
export const HIT_LOOKS: Record<
  Judgement,
  {
    shards: number;
    reach: number;
    speed: number;
    lift: number;
    label_size: number;
  }
> = {
  perfect: { shards: 9, reach: 125, speed: 1250, lift: 780, label_size: 34 },
  great: { shards: 5, reach: 80, speed: 850, lift: 640, label_size: 28 },
  good: { shards: 0, reach: 40, speed: 330, lift: 380, label_size: 22 },
  miss: { shards: 0, reach: 0, speed: 0, lift: 0, label_size: 26 },
};

export type Burst = {
  x: number;
  y: number;
  from_s: number;
  judgement: Judgement;
  color: string;
};

/** 1 right at the press, 0 a moment later. */
export const getPop = (age_s: number) =>
  age_s < 0 || age_s >= POP_S ? 0 : (1 - age_s / POP_S) ** 2;

const GRAVITY = 2300;

/** Where a beaten enemy is, from the point where it was hit. `force` is 1 for a
 * simple hit, more for a hold that was charged. */
export const getFlight = (age_s: number, judgement: Judgement, force = 1) => {
  const { speed, lift } = HIT_LOOKS[judgement];
  return {
    x: speed * force * age_s,
    y: -lift * force * age_s + (GRAVITY / 2) * age_s * age_s,
    angle: (speed / 75) * age_s,
  };
};

type Context = CanvasRenderingContext2D;

const drawWave = (
  context: Context,
  x: number,
  y: number,
  radius: number,
  color: string,
) => {
  context.strokeStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.stroke();
};

export const drawBurst = (
  context: Context,
  burst: Burst,
  time_s: number,
  is_motion_reduced: boolean,
) => {
  const { x, y, judgement, color } = burst;
  const { shards, reach } = HIT_LOOKS[judgement];
  const age_s = Math.max(0, time_s - burst.from_s);
  const t = age_s / 0.4;
  if (t >= 1) return;
  const out = 1 - (1 - t) ** 3;
  const left = 1 - t;

  context.save();
  context.globalAlpha = left;
  context.lineWidth = judgement === "good" ? 4 * left : 11 * left;
  const radius = is_motion_reduced ? 44 : 34 + out * reach;
  const split =
    is_motion_reduced || judgement !== "perfect" ? 0 : 10 * left ** 2;
  if (split > 1) {
    // The colours come apart for a moment, on the wave only: cheap to draw.
    drawWave(context, x - split, y, radius, RED);
    drawWave(context, x + split, y, radius, BLUE);
  }
  drawWave(context, x, y, radius, judgement === "good" ? GREY : HOT);

  if (!is_motion_reduced) {
    // Uneven, and turned differently on each hit.
    for (let i = 0; i < shards; i++) {
      const angle = (i / shards) * Math.PI * 2 + burst.from_s * 7;
      const far = 30 + out * reach * (i % 2 ? 1.5 : 1);
      const size = 16 * left;
      context.save();
      context.translate(x, y);
      context.rotate(angle);
      context.fillStyle = i % 2 ? color : HOT;
      context.beginPath();
      context.moveTo(far + size * 2.2, 0);
      context.lineTo(far, size / 2);
      context.lineTo(far - size, 0);
      context.lineTo(far, -size / 2);
      context.fill();
      context.restore();
    }
    if (age_s < HIT_STOP_S && judgement !== "good") {
      context.globalAlpha = 0.85;
      context.fillStyle = WHITE;
      context.beginPath();
      context.arc(x, y, judgement === "perfect" ? 50 : 36, 0, Math.PI * 2);
      context.fill();
    }
  }
  context.restore();
};

/** The trace of a move, drawn even when nothing is hit. */
export const drawSwoosh = (
  context: Context,
  x: number,
  y: number,
  sign: number,
  age_s: number,
  color: string,
) => {
  const pop = getPop(age_s);
  if (!pop) return;
  context.save();
  context.translate(x, y);
  context.scale(sign, 1);
  context.globalAlpha = pop * 0.8;
  context.strokeStyle = color;
  context.lineCap = "round";
  context.lineWidth = 12 * pop;
  context.beginPath();
  context.arc(0, 0, 78, -0.9, 0.9 - pop * 0.8);
  context.stroke();
  context.restore();
};
