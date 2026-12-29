import { getPop } from "./effects";
import { getBands } from "./letterbox";
import { getPlayedTop, Screen } from "./stage";

type Context = CanvasRenderingContext2D;

const GLASS = "#dfe9e4";
const EMPTY = "#141b24";
const INK = "#07090f";
const HURT_S = 0.35;
const LOW_LIFE = 30;

/** Always at the same place: in the middle, right above what is played. */
export const getHeartPlace = (screen: Screen) => {
  const size = Math.max(36, Math.min(56, screen.height * 0.075));
  const band_y = getBands(screen, 1).top + screen.height * 0.024;
  return {
    x: screen.width / 2,
    // Under the cinema band, even at its thickest.
    y: Math.max(band_y + size * 0.6, getPlayedTop(screen) - size * 0.6),
    size,
  };
};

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

/** The size that the shakes are written for. */
const USUAL_SIZE = 46;

/** Life: a glass heart full of a glowing liquid. */
export const drawHeart = (
  context: Context,
  place: { x: number; y: number; size: number },
  look: { life: number; time_s: number; pulse: number; hurt_age_s: number },
) => {
  const { life, time_s, pulse, hurt_age_s } = look;
  const { size } = place;
  const color = getLifeColor(life);
  const shake = getShake(life, pulse, hurt_age_s);
  shake.size *= size / USUAL_SIZE;
  const level = Math.max(0, Math.min(1, life / 100));

  context.save();
  context.translate(
    place.x + Math.sin(time_s * 95) * shake.size,
    place.y + Math.cos(time_s * 71) * shake.size * 0.6,
  );
  context.rotate(Math.sin(time_s * 83) * shake.size * 0.006);
  context.lineCap = "round";

  const swell = 1 + 0.07 * shake.beat + 0.14 * getPop(hurt_age_s);
  context.scale(swell, swell);
  // Dark around it, to stand out on any backdrop.
  traceHeart(context, size);
  context.strokeStyle = INK;
  context.lineWidth = size * 0.26;
  context.stroke();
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
  context.lineWidth = Math.max(2, size * 0.075);
  context.stroke();
  // A shine on the glass.
  context.strokeStyle = GLASS;
  context.lineWidth = size * 0.06;
  context.beginPath();
  context.arc(-size * 0.28, -size * 0.14, size * 0.16, Math.PI, Math.PI * 1.5);
  context.stroke();
  context.restore();
};
