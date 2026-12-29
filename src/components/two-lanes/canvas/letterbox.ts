import { pose, Poses } from "./panel";
import { getHudHeight, Screen } from "./stage";

/** Of the edges, from one side of the screen to the other: a cut, not a frame. */
const SLANT = 0.012;

/** Heights of the two bands, in pixels, at the middle of the screen. */
export const getBands = (screen: Screen, tightness: number, pulse: number) => {
  // Sharp on the beat, and still for the second half of it.
  const beat = Math.max(0, pulse * 2 - 1) ** 2;
  return {
    top: (0.045 + 0.05 * tightness + 0.014 * beat) * screen.height,
    // The bottom one carries the statistics.
    bottom: (0.84 + 0.06 * tightness + 0.05 * beat) * getHudHeight(screen),
    beat,
  };
};

/**
 * Two cinema bands with a slanted edge. A line grows from the middle of each
 * edge on the beat, and shrinks. The bottom one is part of the street, with the
 * statistics on it. Drawn before the enemies: they are never hidden.
 */
export const drawLetterbox = (
  context: CanvasRenderingContext2D,
  screen: Screen,
  look: { tightness: number; pulse: number; heat: number; party: number },
  poses: Poses,
) => {
  const { width, height } = screen;
  const { top, bottom, beat } = getBands(screen, look.tightness, look.pulse);
  const cut = SLANT * height;
  const color =
    look.heat > 0.5 ? "#ff7a3c" : look.party > 0.7 ? "#8f6bff" : "#19c4b4";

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

    const half = width * (0.12 + 0.3 * beat);
    context.strokeStyle = color;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(width / 2 - half, toY(width / 2 - half));
    context.lineTo(width / 2 + half, toY(width / 2 + half));
    context.stroke();
  };

  drawBand(top, -height);
  context.save();
  pose(context, poses.ground, { x: width / 2, y: height });
  drawBand(height - bottom, height * 2);
  context.restore();
};
