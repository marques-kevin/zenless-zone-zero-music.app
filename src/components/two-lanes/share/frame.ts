import { siteUrl } from "@/constants/config";
import { Result } from "@/lib/two-lanes/types";
import { getPop } from "../canvas/effects";

export type Format = "portrait" | "landscape";
/** The short side of the pictures. */
export type Lines = 720 | 1080;

/**
 * In the units of the drawings, always with the same layout of the game,
 * whatever the screen it was played on.
 */
export const FORMATS = {
  // The apps write over the top and the bottom of an upright video: the game
  // stays away from them.
  portrait: {
    width: 360,
    height: 640,
    game: { width: 360, height: 470 },
    game_y: 62,
    card_scale: 1,
  },
  // As on a computer.
  landscape: {
    width: 1280,
    height: 720,
    game: { width: 1280, height: 720 },
    game_y: 0,
    card_scale: 1.6,
  },
};

/** Pixels for one unit of the drawings. */
export const getRatio = (format: Format, lines: Lines) =>
  lines / Math.min(FORMATS[format].width, FORMATS[format].height);

/** Of the result, drawn around its middle. */
const CARD_WIDTH = 360;
const CARD_MIDDLE_Y = 308;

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
  context.fillText(text, x, y, CARD_WIDTH - 40);
};

const drawCard = (
  context: Context,
  format: Format,
  card: Card,
  age_s: number,
) => {
  const { width: frame_width, height, card_scale } = FORMATS[format];
  const width = CARD_WIDTH;
  const { result } = card;
  const middle = width / 2;
  context.fillStyle = "rgba(9, 9, 11, 0.93)";
  context.fillRect(0, 0, frame_width, height);
  context.save();
  context.translate(frame_width / 2, height / 2);
  context.scale(card_scale, card_scale);
  context.translate(-middle, -CARD_MIDDLE_Y);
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
  context.restore();
};

/** Straight to the canvas of the video: a second one had to be copied. */
export const drawFrame = (
  context: Context,
  params: {
    format: Format;
    ratio: number;
    drawGame: () => void;
    card: Card;
    /** Negative until the result is shown. */
    card_age_s: number;
  },
) => {
  const { format, ratio, drawGame, card, card_age_s } = params;
  const { width, height, game, game_y } = FORMATS[format];
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.fillStyle = "#000";
  context.fillRect(0, 0, width, height);
  context.save();
  context.beginPath();
  context.rect(0, game_y, game.width, game.height);
  context.clip();
  drawGame();
  context.restore();

  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  if (card_age_s >= 0) return drawCard(context, format, card, card_age_s);
  // Lying down, the game fills the picture: only the result has the title.
  if (format === "landscape") return;
  write(context, "TWO LANES", {
    x: width / 2,
    y: 66,
    size: 18,
    color: HOT,
    is_italic: true,
  });
  write(context, card.title, { x: width / 2, y: 86, size: 13, color: TEXT });
};
