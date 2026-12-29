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

/** Every other tower, up in the air. */
const ASLEEP: Color[] = [
  [24, 52, 88],
  [40, 40, 84],
];
/** Every other tower, when they swing. */
export const SWING: Color[] = [
  [98, 36, 66],
  [34, 44, 78],
];
/** Every other tower, under the paint. */
export const PAINT: Color[] = [
  [14, 64, 44],
  [76, 34, 90],
];
/** From the bottom to the top of the wave. */
const WAVE: Color[] = [
  [22, 40, 42],
  [92, 74, 26],
];

const STEP = 140;
const WIDTH = 96;
const EMBERS = 22;

const mix = (from: Color, to: Color, t: number) =>
  `rgb(${from.map((value, i) => Math.round(value + (to[i] - value) * t)).join(",")})`;

const mixParty = (i: number, party: number) =>
  mix(FAR, PARTY[(i + 50) % PARTY.length], party);

const CREST_EVERY = 4;

/** From 0 to 1: how much a tower is on the wave. It moves on the beat only. */
const getCrest = (i: number, beat: number, pulse: number) => {
  // Quick at the start of the beat, then in place.
  const step = Math.floor(beat) - pulse ** 6;
  const distance = (((i - step) % CREST_EVERY) + CREST_EVERY) % CREST_EVERY;
  return Math.max(0, 1 - Math.min(distance, CREST_EVERY - distance) / 1.6);
};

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
    float: number;
    wave: number;
    flat: number;
    swing: number;
    paint: number;
  },
) => {
  const { time_s, beat, pulse, low, heat, party, flip } = look;
  const { float, wave, flat, swing, paint } = look;
  // Quick at the start of the beat, then in place.
  const side = (Math.floor(beat) % 2 ? 1 : -1) * (1 - 2 * pulse ** 6);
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
    // The top of the wave goes one tower further on each beat.
    const crest = wave && getCrest(i, beat, pulse);
    const height =
      (150 + size * (1 - wave) + jump + wave * crest * 170) *
      (1 + low * 1.3) *
      (1 - 0.97 * flat);
    const rise = float * (60 + (((i + 50) * 53) % 90) + pulse * 14);
    const bottom_y = ground_y + 80 - float * 80 - rise;
    const roof_y = ground_y - height - rise;
    const x = i * STEP + shift;
    // From the ground, the towers lean towards each other as they go up.
    const top_x =
      x +
      (stage.width / 2 - x - WIDTH / 2) * 0.35 * low +
      swing * side * (i % 2 ? 46 : -46);
    const top_width = WIDTH * (1 - low * 0.45);
    const color = mix(FAR, FAR_ON_FIRE, heat);
    context.fillStyle = party ? mixParty(i, party) : color;
    if (float) context.fillStyle = mix(FAR, ASLEEP[(i + 50) % 2], float);
    if (swing) context.fillStyle = mix(FAR, SWING[(i + 50) % 2], swing);
    if (wave) context.fillStyle = mix(WAVE[0], WAVE[1], wave * crest);
    context.beginPath();
    context.moveTo(x, toY(bottom_y));
    context.lineTo(top_x, toY(roof_y));
    // The roof grows into a flame.
    context.lineTo(top_x + top_width * 0.3, toY(roof_y - 70 * heat));
    context.lineTo(top_x + top_width * 0.55, toY(roof_y - 15 * heat));
    context.lineTo(top_x + top_width * 0.75, toY(roof_y - 45 * heat));
    context.lineTo(top_x + top_width, toY(roof_y));
    context.lineTo(x + WIDTH, toY(bottom_y));
    context.fill();

    if (paint < 0.02) continue;
    // Each tower has its own run, longer on one side. At 1, it is all covered.
    const run = Math.min(1, paint * (0.8 + (((i + 50) * 29) % 50) / 100));
    const drip = paint < 1 ? 0.12 : 0;
    const toLeft = (t: number) => top_x + (x - top_x) * t;
    const toRight = (t: number) =>
      top_x + top_width + (x + WIDTH - top_x - top_width) * t;
    const toRunY = (t: number) => toY(roof_y + (bottom_y - roof_y) * t);
    const left = paint < 1 ? run * (i % 2 ? 1 : 1 - drip) : 1;
    const right = paint < 1 ? run * (i % 2 ? 1 - drip : 1) : 1;
    const [red, green, blue] = PAINT[(i + 50) % 2];
    context.fillStyle = `rgb(${red},${green},${blue})`;
    context.beginPath();
    context.moveTo(toLeft(0), toRunY(0));
    context.lineTo(toRight(0), toRunY(0));
    context.lineTo(toRight(right), toRunY(right));
    context.lineTo(toLeft(left), toRunY(left));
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
