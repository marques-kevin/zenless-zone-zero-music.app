import { Stage } from "./stage";

type Context = CanvasRenderingContext2D;
type Color = readonly [number, number, number];

const SKY: Color = [16, 19, 31];
const SKY_ON_FIRE: Color = [38, 13, 20];
const FAR: Color = [26, 32, 50];
const FAR_ON_FIRE: Color = [92, 30, 26];

const STEP = 140;
const WIDTH = 96;
const EMBERS = 22;

const mix = (from: Color, to: Color, t: number) =>
  `rgb(${from.map((value, i) => Math.round(value + (to[i] - value) * t)).join(",")})`;

/** Stays dark whatever the heat: the enemies are read over it. */
export const getSkyColor = (heat: number) => mix(SKY, SKY_ON_FIRE, heat);

export const drawBackdrop = (
  context: Context,
  stage: Stage,
  look: {
    time_s: number;
    /** From 1 on the beat down to 0. */
    pulse: number;
    /** See `CameraMove`. */
    low: number;
    heat: number;
  },
) => {
  const { time_s, pulse, low, heat } = look;
  const ground_y = stage.ground_y + 50;
  // Wider than the screen, for when the camera leans or steps back.
  // It slides when the camera turns to the other side, less than the hero.
  const shift = (stage.hero_x - stage.width / 2) * 0.5;
  const first = Math.floor(-shift / STEP) - 3;
  const count = Math.ceil(stage.width / STEP) + 7;

  context.fillStyle = mix(FAR, FAR_ON_FIRE, heat);
  context.beginPath();
  for (let i = first; i < first + count; i++) {
    const size = ((i + 50) * 67) % 130;
    // On fire, the towers jump on the beat, each one to its own height.
    const jump = pulse * (10 + heat * (20 + (((i + 50) * 41) % 50)));
    const height = (150 + size + jump) * (1 + low * 1.3);
    const x = i * STEP + shift;
    // From the ground, the towers lean towards each other as they go up.
    const top_x = x + (stage.width / 2 - x - WIDTH / 2) * 0.35 * low;
    const top_width = WIDTH * (1 - low * 0.45);
    context.moveTo(x, ground_y + 10);
    context.lineTo(top_x, ground_y - height);
    // The roof grows into a flame.
    context.lineTo(top_x + top_width * 0.3, ground_y - height - 70 * heat);
    context.lineTo(top_x + top_width * 0.55, ground_y - height - 15 * heat);
    context.lineTo(top_x + top_width * 0.75, ground_y - height - 45 * heat);
    context.lineTo(top_x + top_width, ground_y - height);
    context.lineTo(x + WIDTH, ground_y + 10);
  }
  context.fill();

  if (heat < 0.02) return;
  // Embers go up behind the enemies, small enough not to be taken for one.
  const alpha = context.globalAlpha;
  context.fillStyle = "#ff7a3c";
  for (let i = 0; i < EMBERS; i++) {
    const climb = (time_s * (0.16 + (i % 5) * 0.03) + i * 0.37) % 1;
    const x = ((i * 0.618) % 1) * stage.width + Math.sin(time_s + i) * 14;
    const size = 4 + (i % 3) * 2;
    context.globalAlpha = alpha * heat * 0.55 * (1 - climb);
    context.fillRect(x, ground_y - climb * ground_y, size, size);
  }
  context.globalAlpha = alpha;
};
