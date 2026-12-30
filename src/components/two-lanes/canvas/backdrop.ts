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
/**
 * Every other tower, under the paint. Night blues: far from the red, green,
 * yellow and orange of what is played, and much darker than its blue.
 */
export const PAINT: Color[] = [
  [24, 38, 102],
  [26, 54, 84],
];
/** The same grey as the towers, lit up. */
export const LIT: Color = [48, 57, 84];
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

/**
 * In beats, over two bars: straight kicks, then the last ones off the beat, as
 * the kick drum of the song does before its changes.
 */
const DANCE = [0, 1, 2, 3, 4, 5, 6, 6.75, 7.5];
const DANCE_BEATS = 8;
const STEP_BEATS = 0.3;

/** The last kick, the way it sends the hips, and the beats since then. */
const getKick = (beat: number) => {
  const round = Math.floor(beat / DANCE_BEATS);
  const position = beat - round * DANCE_BEATS;
  const step = DANCE.filter((kick) => kick <= position).length - 1;
  return {
    way: (round * DANCE.length + step) % 2 === 0 ? 1 : -1,
    age: position - DANCE[step],
  };
};

/** From -1 to 1: the side of the hips. Quick on a kick, then in place. */
export const getHips = (beat: number) => {
  const { way, age } = getKick(beat);
  return way * (1 - 2 * (1 - Math.min(1, age / STEP_BEATS)) ** 3);
};

/**
 * From 0 to 1, for the towers of a parity. A soft glow rather than a flash: it
 * rises, fades out, and a tower is only lit on every other kick.
 */
export const getGlow = (beat: number, is_odd: boolean) => {
  const last = getKick(beat);
  let age = last.age;
  // The kick before: its towers finish fading, even when the next one is early.
  if (last.way > 0 !== is_odd) age += 0.001 + getKick(beat - age - 0.001).age;
  return Math.min(1, age / 0.15) * Math.max(0, Math.min(1, (1 - age) / 0.75));
};

const HIPS = 42;
/** From the roof, where the hips are. */
const HIPS_AT = 0.6;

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
    groove: number;
    light: number;
  },
) => {
  const { time_s, beat, pulse, low, heat, party, flip } = look;
  const { float, wave, flat, swing, paint, groove, light } = look;
  // Quick at the start of the beat, then in place.
  const side = (Math.floor(beat) % 2 ? 1 : -1) * (1 - 2 * pulse ** 6);
  const hips = groove ? getHips(beat) : 0;
  // Less from the ground, where the towers are already huge.
  const knees = Math.max(0, groove - 0.5) * 0.5 * (1 - 0.6 * low);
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
      (1 - 0.97 * flat) *
      (1 + (i % 2 ? knees : -knees) * hips);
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
    if (light) {
      context.fillStyle = mix(FAR, LIT, light * getGlow(beat, i % 2 !== 0));
    }
    if (float) context.fillStyle = mix(FAR, ASLEEP[(i + 50) % 2], float);
    if (swing) context.fillStyle = mix(FAR, SWING[(i + 50) % 2], swing);
    if (wave) context.fillStyle = mix(WAVE[0], WAVE[1], wave * crest);
    // The hips go to one side and the shoulders to the other, over still feet.
    const hip = groove * hips * (i % 2 ? HIPS : -HIPS);
    const bend = (t: number) =>
      t < HIPS_AT
        ? hip * (1.4 * (t / HIPS_AT) - 0.4)
        : (hip * (1 - t)) / (1 - HIPS_AT);
    // From 0 at the roof to 1 at the feet.
    const toLeft = (t: number) => top_x + (x - top_x) * t + bend(t);
    const toRight = (t: number) =>
      toLeft(t) + top_width + (WIDTH - top_width) * t;
    const toSideY = (t: number) => toY(roof_y + (bottom_y - roof_y) * t);
    context.beginPath();
    context.moveTo(x, toY(bottom_y));
    context.lineTo(toLeft(HIPS_AT), toSideY(HIPS_AT));
    context.lineTo(toLeft(0), toY(roof_y));
    context.lineTo(top_x + top_width * 0.3, toY(roof_y - 70 * heat));
    context.lineTo(top_x + top_width * 0.55, toY(roof_y - 15 * heat));
    context.lineTo(top_x + top_width * 0.75, toY(roof_y - 45 * heat));
    context.lineTo(toRight(0), toY(roof_y));
    context.lineTo(toRight(HIPS_AT), toSideY(HIPS_AT));
    context.lineTo(x + WIDTH, toY(bottom_y));
    context.fill();

    if (paint < 0.02) continue;
    // Each tower has its own run, longer on one side. At 1, it is all covered.
    const run = Math.min(1, paint * (0.8 + (((i + 50) * 29) % 50) / 100));
    const drip = paint < 1 ? 0.12 : 0;
    const left = paint < 1 ? run * (i % 2 ? 1 : 1 - drip) : 1;
    const right = paint < 1 ? run * (i % 2 ? 1 - drip : 1) : 1;
    const [red, green, blue] = PAINT[(i + 50) % 2];
    context.fillStyle = `rgb(${red},${green},${blue})`;
    context.beginPath();
    context.moveTo(toLeft(0), toSideY(0));
    context.lineTo(toRight(0), toSideY(0));
    if (right > HIPS_AT) context.lineTo(toRight(HIPS_AT), toSideY(HIPS_AT));
    context.lineTo(toRight(right), toSideY(right));
    context.lineTo(toLeft(left), toSideY(left));
    if (left > HIPS_AT) context.lineTo(toLeft(HIPS_AT), toSideY(HIPS_AT));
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
