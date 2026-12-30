import { getHudHeight, Screen } from "./stage";

const COLORS = { plate: "#0e4f52", text: "#f4f1e6", last: "#ffe45c" };

/** 3, 2, 1: one on each of the three beats before the first one. */
export const getCount = (beat: number) =>
  beat >= -3 && beat < 0 ? Math.ceil(-beat) : null;

/**
 * Lands on its beat and leaves before the next one. Drawn under the enemies: the
 * first ones are already on their way.
 */
export const drawCountdown = (
  context: CanvasRenderingContext2D,
  screen: Screen,
  beat: number,
  is_still: boolean,
) => {
  const count = getCount(beat);
  if (count === null) return;
  const age = beat + count;
  const size = Math.min(screen.width * 0.4, screen.height * 0.34);
  const pop = is_still ? 0 : Math.max(0, 1 - age / 0.35) ** 3;
  const leave = is_still ? 0 : Math.max(0, (age - 0.6) / 0.4);

  context.save();
  context.globalAlpha *= 1 - leave;
  context.translate(
    screen.width / 2,
    (screen.height - getHudHeight(screen)) * 0.56,
  );
  context.scale(1 + pop * 0.45, 1 + pop * 0.45);
  context.font = `italic 800 ${size.toFixed(1)}px Lexend, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = COLORS.plate;
  context.fillText(String(count), size * 0.05, size * 0.05);
  context.fillStyle = count === 1 ? COLORS.last : COLORS.text;
  context.fillText(String(count), 0, 0);
  context.restore();
};
