import { siteUrl } from "@/constants/config";
import { Result } from "@/lib/two-lanes/types";
import { getPop } from "../canvas/effects";

/** An upright video, 9 by 16, in the units of the drawings. */
export const FRAME_SIZE = { width: 360, height: 640 };
/** The apps write over the top and the bottom of a video: nothing is there. */
export const GAME_SIZE = { width: 360, height: 470 };
const GAME_Y = 62;

export type Card = {
  title: string;
  result: Result;
  score: string;
  accuracy: string;
  combo: string;
};

const HOT = "#ffe45c";
const TEXT = "#f4f1e6";
const DIM = "#93a0bf";
const SITE = siteUrl.replace("https://", "");

type Context = CanvasRenderingContext2D;

const write = (
  context: Context,
  text: string,
  place: {
    x: number;
    y: number;
    size: number;
    color: string;
    is_italic?: boolean;
  },
) => {
  const { x, y, size, color, is_italic = false } = place;
  context.font = `${is_italic ? "italic " : ""}800 ${size}px Lexend, sans-serif`;
  context.fillStyle = color;
  context.fillText(text, x, y, FRAME_SIZE.width - 40);
};

const drawCard = (context: Context, card: Card, age_s: number) => {
  const { width, height } = FRAME_SIZE;
  const { result } = card;
  const middle = width / 2;
  context.fillStyle = "rgba(9, 9, 11, 0.93)";
  context.fillRect(0, 0, width, height);
  write(context, "TWO LANES", {
    x: middle,
    y: 130,
    size: 26,
    color: HOT,
    is_italic: true,
  });
  write(context, card.title, { x: middle, y: 156, size: 17, color: TEXT });

  // Stamped, like a hit.
  context.save();
  context.translate(middle, 296);
  const scale = 1 + 0.6 * getPop(age_s);
  context.scale(scale, scale);
  const has_rank = result.rank !== null;
  write(context, result.rank ?? String(result.score), {
    x: 0,
    y: 0,
    size: has_rank ? 130 : 64,
    color: HOT,
    is_italic: true,
  });
  context.restore();

  const stats = [
    ...(has_rank ? [[card.score, String(result.score)]] : []),
    [card.accuracy, `${result.accuracy.toFixed(1)}%`],
    [card.combo, String(result.max_combo)],
  ];
  stats.forEach(([label, value], i) => {
    const y = 346 + i * 38;
    context.textAlign = "left";
    context.font = "600 15px Lexend, sans-serif";
    context.fillStyle = DIM;
    context.fillText(label, 60, y, 140);
    context.textAlign = "right";
    write(context, value, {
      x: width - 60,
      y,
      size: 24,
      color: TEXT,
      is_italic: true,
    });
  });
  context.textAlign = "center";
  write(context, SITE, { x: middle, y: 486, size: 14, color: TEXT });
};

/** `card_age_s` is negative until the result is shown. */
export const drawFrame = (
  canvas: HTMLCanvasElement,
  ratio: number,
  game: HTMLCanvasElement,
  card: Card,
  card_age_s: number,
) => {
  const { width, height } = FRAME_SIZE;
  if (canvas.width !== width * ratio) {
    canvas.width = width * ratio;
    canvas.height = height * ratio;
  }
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("No canvas");
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  context.fillStyle = "#000";
  context.fillRect(0, 0, width, height);
  context.drawImage(game, 0, GAME_Y, GAME_SIZE.width, GAME_SIZE.height);
  if (card_age_s >= 0) return drawCard(context, card, card_age_s);
  write(context, "TWO LANES", {
    x: width / 2,
    y: 66,
    size: 18,
    color: HOT,
    is_italic: true,
  });
  write(context, card.title, { x: width / 2, y: 86, size: 13, color: TEXT });
};
