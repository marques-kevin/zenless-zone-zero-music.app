import { Lane } from "@/lib/two-lanes/types";
import {
  getCloseGround,
  getFoldSize,
  getHudHeight,
  getUprightScene,
  isPortrait,
  Screen,
} from "./stage";

/** Of the edges, from one side of the screen to the other: a cut, not a frame. */
const SLANT = 0.012;
/** Pieces of an edge, from one side of the screen to the other. */
const PIECES = 9;
export const HIT_S = 0.4;
/** How far the color of a hit goes along the edge, in widths of the screen. */
const REACH = 0.42;

/** A hit, as the edges of the bands feel it. */
export type EdgeHit = {
  from_s: number;
  lane: Lane | null;
  /** Of the strike circle, from 0 to 1 across the screen. */
  x: number;
  /** 1 for a perfect hit, less for the others. */
  force: number;
  color: string;
};

/**
 * Of the picture between the bands on a computer, like a film. null brings the
 * thinner bands of before back.
 */
const CINEMA_RATIO = 2.35 as number | null;
/** How tight the bands are when nothing happens: see `Camera`. */
export const REST = 0.35;
/** A phone lying down has no height to give. */
const MIN_CINEMA_HEIGHT = 500;

/** The bands without the cinema format. */
const getThinBands = (screen: Screen, tightness: number) => ({
  top: (0.065 + 0.04 * tightness) * screen.height,
  // The bottom one carries the statistics.
  bottom: (0.84 + 0.06 * tightness) * getHudHeight(screen),
});

/**
 * The top band grows until the heart, and the bottom one takes the rest from the
 * street, under the feet of the hero.
 */
const getCinemaBands = (screen: Screen, tightness: number, ratio: number) => {
  const { height } = screen;
  const rest = getThinBands(screen, REST);
  const missing = height - rest.top - rest.bottom - screen.width / ratio;
  const thin = getThinBands(screen, tightness);
  if (missing <= 0) return thin;

  const { ground_y, scale } = getCloseGround(screen);
  const more_top = Math.min(missing, height * 0.02);
  const room = height - rest.bottom - (ground_y + 120 * scale);
  const more_bottom = Math.max(0, Math.min(missing - more_top, room));
  const top = Math.min(thin.top + more_top, getThinBands(screen, 1).top);
  // What the top can't close, the bottom does.
  const left = thin.top + more_top - top;
  const max_bottom = height - (ground_y + 95 * scale);
  return {
    top,
    bottom: Math.max(
      thin.bottom,
      Math.min(thin.bottom + more_bottom + left, max_bottom),
    ),
  };
};

/** Heights of the two bands, in pixels, at the middle of the screen. */
export const getBands = (screen: Screen, tightness: number) => {
  if (isPortrait(screen)) {
    // Around the scene, wherever it is on the screen: the rest is black.
    const scene = getUprightScene(screen);
    const loose = 40 * scene.scale * (1 - tightness);
    return {
      top: scene.top - loose,
      bottom: screen.height - scene.bottom - loose,
    };
  }
  if (CINEMA_RATIO && screen.height >= MIN_CINEMA_HEIGHT) {
    return getCinemaBands(screen, tightness, CINEMA_RATIO);
  }
  return getThinBands(screen, tightness);
};

/** Always the same number for the same seed, from -1 to 1. */
const getNoise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return (value - Math.floor(value)) * 2 - 1;
};

/**
 * How far each fold of an edge goes, from -1 to 1. The edge crumples on the beat
 * and is flat again before the next one. Never the same way twice.
 */
export const getFolds = (beat: number, seed: number) => {
  const index = Math.floor(beat);
  const left = Math.max(0, 1 - (beat - index) * 1.7) ** 2;
  // The first beat of a bar is the strongest.
  const size = left * (index % 4 === 0 ? 1 : 0.6);
  return Array.from({ length: PIECES * 2 }, (_, i) =>
    size === 0 ? 0 : size * getNoise(index * 31 + i + seed),
  );
};

/** What a hit does to a point of the edge: a dent that runs away from it. */
export const getDent = (hit: EdgeHit, x: number, time_s: number) => {
  const t = (time_s - hit.from_s) / HIT_S;
  if (t < 0 || t >= 1) return 0;
  const front = REACH * Math.sqrt(t);
  const distance = Math.abs(Math.abs(x - hit.x) - front);
  return hit.force * (1 - t) ** 2 * Math.max(0, 1 - distance / 0.11);
};

type Point = { x: number; y: number };

/**
 * Two cinema bands cut like folded paper. Their edges crumple on the beat, and
 * a hit sends a dent and its color along the edge of its lane. Drawn before the
 * statistics and the enemies: nothing is hidden.
 */
export const drawLetterbox = (
  context: CanvasRenderingContext2D,
  screen: Screen,
  look: {
    tightness: number;
    beat: number;
    time_s: number;
    hits: EdgeHit[];
    is_still: boolean;
    /** From 0 to 1, when they meet in the middle, at the end of a game. */
    closing: number;
  },
) => {
  const { width, height } = screen;
  const { time_s, is_still, closing } = look;
  const bands = getBands(screen, look.tightness);
  // They meet in the middle of the scene, and a little further: no light between
  // the two edges.
  const middle = isPortrait(screen)
    ? (bands.top + height - bands.bottom) / 2
    : height / 2;
  const over = height * 0.04;
  const top = bands.top + (middle + over - bands.top) * closing;
  const bottom =
    bands.bottom + (height - middle + over - bands.bottom) * closing;
  const cut = SLANT * height;
  const fold = getFoldSize(screen);

  /** `way` is 1 for the top band, which grows downwards, -1 for the bottom one. */
  const drawBand = (edge_y: number, way: number, lane: Lane) => {
    const folds = getFolds(is_still ? 0.99 : look.beat, way * 7);
    const hits = is_still
      ? []
      : look.hits.filter((hit) => hit.lane === lane || hit.lane === null);
    const toPoint = (x: number, bend: number): Point => {
      const dent = hits.reduce((sum, hit) => sum + getDent(hit, x, time_s), 0);
      return {
        x: x * width,
        y:
          edge_y +
          cut * (1 - 2 * x) +
          way * fold * (bend - 1.3 * Math.min(1.2, dent)),
      };
    };
    // Uneven pieces: sharp folds, closer two by two.
    const points = folds.map((bend, i) => {
      const piece = Math.floor(i / 2);
      const x = (piece + (i % 2 ? 0.86 : 0.22) + getNoise(i) * 0.12) / PIECES;
      return toPoint(x, bend);
    });
    const edge = [toPoint(-0.05, 0), ...points, toPoint(1.05, 0)];
    const out_y = way > 0 ? -20 : height + 20;

    const trace = (offset: number) => {
      context.beginPath();
      context.moveTo(edge[0].x, out_y);
      edge.forEach(({ x, y }) => context.lineTo(x, y + way * offset));
      context.lineTo(edge[edge.length - 1].x, out_y);
      context.closePath();
    };

    // The color of a hit, between the band and the street.
    hits.forEach((hit) => {
      const t = (time_s - hit.from_s) / HIT_S;
      if (t < 0 || t >= 1) return;
      const reach = REACH * Math.sqrt(t) + 0.06;
      const from_x = (hit.x - reach) * width;
      const to_x = (hit.x + reach) * width;
      const gradient = context.createLinearGradient(from_x, 0, to_x, 0);
      gradient.addColorStop(0, `${hit.color}00`);
      gradient.addColorStop(0.2, hit.color);
      gradient.addColorStop(0.5, `${hit.color}66`);
      gradient.addColorStop(0.8, hit.color);
      gradient.addColorStop(1, `${hit.color}00`);
      context.save();
      context.globalAlpha *= 0.85 * (1 - t);
      context.fillStyle = gradient;
      trace(3 + fold * 0.8 * hit.force * (1 - t));
      context.fill();
      context.restore();
    });
    trace(0);
    context.fillStyle = "#000";
    context.fill();
  };

  drawBand(top, 1, "top");
  drawBand(height - bottom, -1, "bottom");
};
