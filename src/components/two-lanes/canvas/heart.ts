import { getPop } from "./effects";
import { getBands } from "./letterbox";
import { Screen } from "./stage";

type Context = CanvasRenderingContext2D;

const GLASS = "#dfe9e4";
const EMPTY = "#141b24";
const PIPE = "#b8743a";
const PIPE_LIGHT = "#e2a765";
const BULB_OFF = "#3b2a1c";
const HURT_S = 0.35;
const LOW_LIFE = 30;

/** Easy to read on a phone, and above the top lane everywhere. */
export const getHeartSize = (screen: Screen) =>
  Math.max(34, Math.min(50, screen.height * 0.068));

export const getHeartAnchor = (screen: Screen) => ({
  x: screen.width / 2,
  // Under the cinema band, even at its thickest.
  y: getBands(screen, 1).top + getHeartSize(screen) * 0.62 + 4,
});

export const getLifeColor = (life: number) => {
  if (life <= LOW_LIFE) return "#ff5a4a";
  return life <= 60 ? "#ffb02e" : "#19c4b4";
};

/** Shakes on the beat, more and more as life goes down, and much more on a miss. */
export const getShake = (life: number, pulse: number, hurt_age_s: number) => {
  const danger = 1 - Math.max(0, Math.min(100, life)) / 100;
  const beat = Math.max(0, pulse * 1.6 - 0.6) ** 2;
  const is_hurt = hurt_age_s >= 0 && hurt_age_s < HURT_S;
  const hurt = is_hurt ? (1 - hurt_age_s / HURT_S) ** 2 : 0;
  return { size: beat * (1.2 + 3.3 * danger) + hurt * 7, beat, hurt };
};

/** Round and full, with its two lobes side by side: a flask rather than a sign. */
const traceHeart = (context: Context, size: number) => {
  const r = size / 2;
  context.beginPath();
  context.moveTo(0, -r * 0.5);
  context.bezierCurveTo(
    r * 0.2,
    -r * 1.05,
    r * 1.12,
    -r * 1.05,
    r * 1.12,
    -r * 0.22,
  );
  context.bezierCurveTo(r * 1.12, r * 0.42, r * 0.4, r * 0.72, 0, r);
  context.bezierCurveTo(
    -r * 0.4,
    r * 0.72,
    -r * 1.12,
    r * 0.42,
    -r * 1.12,
    -r * 0.22,
  );
  context.bezierCurveTo(-r * 1.12, -r * 1.05, -r * 0.2, -r * 1.05, 0, -r * 0.5);
  context.closePath();
};

/**
 * Life: a glass heart full of a glowing liquid, held by a copper pipe that hangs
 * above the street. The bulbs on the pipe go out from the ends as it empties.
 */
export const drawHeart = (
  context: Context,
  screen: Screen,
  look: { life: number; time_s: number; pulse: number; hurt_age_s: number },
) => {
  const { life, time_s, pulse, hurt_age_s } = look;
  const size = getHeartSize(screen);
  const anchor = getHeartAnchor(screen);
  const color = getLifeColor(life);
  const shake = getShake(life, pulse, hurt_age_s);
  // Shorter on a phone, away from the buttons of the corners.
  const bulbs = screen.width < 480 ? 3 : 5;
  const half = size * (0.75 + bulbs * 0.27);
  const level = Math.max(0, Math.min(1, life / 100));

  context.save();
  context.translate(
    anchor.x + Math.sin(time_s * 95) * shake.size,
    anchor.y + Math.cos(time_s * 71) * shake.size * 0.6,
  );
  context.rotate(Math.sin(time_s * 83) * shake.size * 0.006);
  context.lineCap = "round";

  // Hung from the top of the picture.
  context.strokeStyle = BULB_OFF;
  context.lineWidth = 3;
  context.beginPath();
  [-1, 1].forEach((side) => {
    context.moveTo(side * half * 0.8, -size * 3);
    context.lineTo(side * half * 0.8, 0);
  });
  context.stroke();
  [
    { width: size * 0.24, color: PIPE },
    { width: size * 0.07, color: PIPE_LIGHT },
  ].forEach((line) => {
    context.strokeStyle = line.color;
    context.lineWidth = line.width;
    context.beginPath();
    context.moveTo(-half, 0);
    context.lineTo(half, 0);
    context.stroke();
  });
  for (let i = 0; i < bulbs; i++) {
    const is_lit = level * bulbs > i;
    const x = size * (0.82 + i * 0.27);
    context.fillStyle = is_lit ? color : BULB_OFF;
    context.beginPath();
    [-x, x].forEach((bulb_x) => {
      context.moveTo(bulb_x + size * 0.085, 0);
      context.arc(bulb_x, 0, size * 0.085, 0, Math.PI * 2);
    });
    context.fill();
  }

  const swell = 1 + 0.07 * shake.beat + 0.14 * getPop(hurt_age_s);
  context.scale(swell, swell);
  traceHeart(context, size);
  context.fillStyle = EMPTY;
  context.fill();
  context.save();
  context.clip();
  // The surface tilts for an instant when the block is shaken.
  const surface = size * (0.46 - 0.9 * level);
  const wave = Math.sin(time_s * 20) * Math.min(4, shake.size);
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(-size, surface + wave);
  context.lineTo(size, surface - wave);
  context.lineTo(size, size);
  context.lineTo(-size, size);
  context.fill();
  context.restore();

  traceHeart(context, size);
  context.strokeStyle = shake.hurt > 0.3 ? "#ff5a4a" : GLASS;
  context.lineWidth = Math.max(3, size * 0.075);
  context.stroke();
  // A shine on the glass.
  context.strokeStyle = GLASS;
  context.lineWidth = size * 0.06;
  context.beginPath();
  context.arc(-size * 0.28, -size * 0.14, size * 0.16, Math.PI, Math.PI * 1.5);
  context.stroke();
  context.restore();
};
