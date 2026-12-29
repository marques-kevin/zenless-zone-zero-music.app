import { Stage } from "./stage";

type Context = CanvasRenderingContext2D;
type Color = readonly [number, number, number];

const SKY: Color = [16, 19, 31];
const SKY_ON_FIRE: Color = [38, 13, 20];
const FAR: Color = [26, 32, 50];
const FAR_ON_FIRE: Color = [92, 30, 26];

/** Every other tower, for a party. */
const PARTY: Color[] = [
  [58, 42, 112],
  [20, 78, 84],
];

const STEP = 140;
const WIDTH = 96;
const EMBERS = 22;

const mix = (from: Color, to: Color, t: number) =>
  `rgb(${from.map((value, i) => Math.round(value + (to[i] - value) * t)).join(",")})`;

const mixParty = (i: number, party: number) =>
  mix(FAR, PARTY[(i + 50) % PARTY.length], party);

/** Stays dark whatever the heat: the enemies are read over it. */
export const getSkyColor = (heat: number) => mix(SKY, SKY_ON_FIRE, heat);

export const drawBackdrop = (
  context: Context,
  stage: Stage,
  look: {
    time_s: number;
    beat: number;
    /** From 1 on the beat down to 0. */
    pulse: number;
    /** See `CameraMove`. */
    low: number;
    heat: number;
    party: number;
    flip: number;
  },
) => {
  const { time_s, beat, pulse, low, heat, party, flip } = look;
  const ground_y = stage.ground_y + 50;
  // Wider than the screen, for when the camera leans or steps back.
  // It slides when the camera turns to the other side, less than the hero.
  const shift = (stage.hero_x - stage.width / 2) * 0.5;
  const first = Math.floor(-shift / STEP) - 3;
  const count = Math.ceil(stage.width / STEP) + 7;

  // Folds up to the top of the picture, and opens again from there.
  const toY = (y: number) => y + (ground_y - 2 * y) * flip;

  for (let i = first; i < first + count; i++) {
    const size = ((i + 50) * 67) % 130;
    // On fire, the towers jump on the beat, each one to its own height.
    const own_jump = heat * (20 + (((i + 50) * 41) % 50));
    const is_turn = (i + Math.floor(beat)) % 2 === 0;
    const jump = pulse * (10 + own_jump + (is_turn ? party * 45 : 0));
    const height = (150 + size + jump) * (1 + low * 1.3);
    const x = i * STEP + shift;
    // From the ground, the towers lean towards each other as they go up.
    const top_x = x + (stage.width / 2 - x - WIDTH / 2) * 0.35 * low;
    const top_width = WIDTH * (1 - low * 0.45);
    const color = mix(FAR, FAR_ON_FIRE, heat);
    context.fillStyle = party ? mixParty(i, party) : color;
    context.beginPath();
    context.moveTo(x, toY(ground_y + 80));
    context.lineTo(top_x, toY(ground_y - height));
    // The roof grows into a flame.
    context.lineTo(top_x + top_width * 0.3, toY(ground_y - height - 70 * heat));
    context.lineTo(
      top_x + top_width * 0.55,
      toY(ground_y - height - 15 * heat),
    );
    context.lineTo(
      top_x + top_width * 0.75,
      toY(ground_y - height - 45 * heat),
    );
    context.lineTo(top_x + top_width, toY(ground_y - height));
    context.lineTo(x + WIDTH, toY(ground_y + 80));
    context.fill();
  }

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
