import { pose, Poses } from "./panel";
import { getHudHeight, Screen } from "./stage";

/** Of the edges, from one side of the screen to the other: a cut, not a frame. */
const SLANT = 0.012;
/** Height of a light of the bars, and the gap before the next one. */
const LIGHT = 5;
const GAP = 2;

/** Heights of the two bands, in pixels, at the middle of the screen. */
export const getBands = (screen: Screen, tightness: number) => ({
  top: (0.065 + 0.04 * tightness) * screen.height,
  // The bottom one carries the statistics.
  bottom: (0.84 + 0.06 * tightness) * getHudHeight(screen),
});

const getColor = (heat: number, party: number) => {
  if (heat > 0.5) return "#ff7a3c";
  return party > 0.7 ? "#b18cff" : "#a3e635";
};

/**
 * Two cinema bands with a slanted edge, and an equalizer in each: columns of
 * lights that hang from the top and stand on the bottom, the low sounds in the
 * middle. Drawn before the statistics and the enemies: nothing is hidden.
 */
export const drawLetterbox = (
  context: CanvasRenderingContext2D,
  screen: Screen,
  look: { tightness: number; heat: number; party: number; bars: number[] },
  poses: Poses,
) => {
  const { width, height } = screen;
  const { top, bottom } = getBands(screen, look.tightness);
  const cut = SLANT * height;
  const color = getColor(look.heat, look.party);

  const drawBand = (edge_y: number, out_y: number) => {
    const toY = (x: number) => edge_y + cut * (1 - (2 * x) / width);
    context.fillStyle = "#000";
    context.beginPath();
    // Wider than the screen, for when it leans.
    context.moveTo(-width, out_y);
    context.lineTo(-width, toY(-width));
    context.lineTo(width * 2, toY(width * 2));
    context.lineTo(width * 2, out_y);
    context.fill();
  };

  const step = width / 2 / look.bars.length;
  const bar_width = step * 0.68;
  /** `way` is 1 for bars that go down, -1 for bars that go up. */
  const drawBars = (from_y: number, way: number, size: number) => {
    context.fillStyle = color;
    context.beginPath();
    look.bars.forEach((bar, i) => {
      const lights = Math.round((bar ** 1.4 * size) / (LIGHT + GAP));
      for (let light = 0; light < lights; light++) {
        const y = from_y + way * light * (LIGHT + GAP) - (way < 0 ? LIGHT : 0);
        const x = i * step + (step - bar_width) / 2;
        context.rect(width / 2 + x, y, bar_width, LIGHT);
        context.rect(width / 2 - x - bar_width, y, bar_width, LIGHT);
      }
    });
    context.fill();
  };

  drawBand(top, -height);
  context.save();
  context.globalAlpha *= 0.75;
  drawBars(0, 1, top - cut);
  context.restore();

  context.save();
  pose(context, poses.band, { x: width / 2, y: height });
  drawBand(height - bottom, height * 2);
  // Behind the statistics: darker, to read them.
  context.globalAlpha *= 0.27;
  drawBars(height, -1, bottom - cut);
  context.restore();
};
