import {
  getFraming,
  getOpening,
  WIDE_LEAD_S,
} from "../../../lib/two-lanes/shots";
import { Lane, Level, Note, Side, View } from "@/lib/two-lanes/types";

/** How much closer the camera is when it frames one side. */
const SIDE_ZOOM = 0.12;
/** Smallest size of the world that has to fit in the screen. */
const WORLD_WIDTH = 1000;
const WORLD_HEIGHT = 800;
/** A phone stays closer: its enemies would be too small. */
const PHONE_WIDTH = 830;
const PHONE_HEIGHT = 720;

export const LANE_GAP = 210;
export const BAR_OFFSET = 105;

/** Where things are in the world, for a screen and a time. */
export type Stage = {
  scale: number;
  width: number;
  height: number;
  /** From -1 when it frames the left to 1 for the right. 0 shows both sides. */
  pan: number;
  hero_x: number;
  ground_y: number;
  /** Of the enemies, per second. Always the same once on the screen. */
  speed: number;
};

export type Screen = { width: number; height: number };

export const isPortrait = ({ width, height }: Screen) => height > width * 1.1;

/** Bottom of the screen, kept for the score: nothing is played there. */
export const getHudHeight = (screen: Screen) =>
  isPortrait(screen)
    ? Math.min(160, screen.height * 0.2, screen.width * 0.36)
    : Math.min(125, screen.height * 0.155);

/** Out of the picture, where an enemy sets off. */
const ENTRY = 60;

/** From the bottom lane to the ground, and some room for the camera. */
const GROUND_MARGIN = 62;

const PANS: Record<View, number> = {
  left: -1,
  center: 0,
  both: 0,
  right: 1,
};

/** One framing, in pixels of the screen. */
const getFrame = (view: View, screen: Screen) => {
  const pan = PANS[view];
  const base = Math.min(
    screen.width / (isPortrait(screen) ? PHONE_WIDTH : WORLD_WIDTH),
    screen.height / (screen.height < 500 ? PHONE_HEIGHT : WORLD_HEIGHT),
  );
  const scale = base * (view === "both" ? 1 : 1 + SIDE_ZOOM);
  const side_x = Math.max(110 * scale, screen.width * 0.16);
  return {
    pan,
    scale,
    hero_x: screen.width / 2 - (screen.width / 2 - side_x) * pan,
    ground_y: Math.min(
      screen.height / 2 + (LANE_GAP / 2 + 10) * scale,
      screen.height - getHudHeight(screen) - GROUND_MARGIN * scale,
    ),
  };
};

/** In pixels of the screen, for a side of the wide framing. */
const getSpeed = (screen: Screen) => {
  const { scale, hero_x } = getFrame("both", screen);
  return (hero_x - (BAR_OFFSET - ENTRY) * scale) / WIDE_LEAD_S;
};

/** Top of what is played over the hero, judgements included, seen from far. */
export const getPlayedTop = (screen: Screen) => {
  const { ground_y, scale } = getFrame("both", screen);
  return ground_y - (LANE_GAP + 140) * scale;
};

/** Where the bottom lane is, seen from close, and the size of the world there. */
export const getCloseGround = (screen: Screen) => {
  const { ground_y, scale } = getFrame("right", screen);
  return { ground_y, scale };
};

export const getHeartSize = (screen: Screen) =>
  Math.max(36, Math.min(56, screen.height * 0.075));

/** How far the edges of the bands can crumple, in pixels. */
export const getFoldSize = (screen: Screen) =>
  Math.min(20, screen.height * 0.024);

/**
 * Top and bottom of the scene on an upright screen, in pixels, at its smallest.
 * It follows the game rather than the screen: the heart fits under the top, and
 * the street over the bottom.
 */
export const getUprightScene = (screen: Screen) => {
  const { ground_y, scale } = getFrame("both", screen);
  const heart_top = getPlayedTop(screen) - getHeartSize(screen) * 1.2;
  return {
    top: heart_top - getFoldSize(screen),
    bottom: Math.min(
      ground_y + 150 * scale,
      screen.height - 0.9 * getHudHeight(screen),
    ),
    scale,
  };
};

export const getStage = (
  level: Level,
  time_s: number,
  screen: Screen,
): Stage => {
  const { from, to, progress } = getFraming(
    level.shots,
    time_s,
    getOpening(level.bpm),
  );
  const a = getFrame(from, screen);
  const b = getFrame(to, screen);
  // All together and in a straight line on the screen, not in the world.
  const mix = (key: keyof typeof a) => a[key] + (b[key] - a[key]) * progress;
  const scale = mix("scale");
  return {
    scale,
    width: screen.width / scale,
    height: screen.height / scale,
    pan: mix("pan"),
    hero_x: mix("hero_x") / scale,
    ground_y: mix("ground_y") / scale,
    speed: getSpeed(screen) / scale,
  };
};

const getSign = (side: Side) => (side === "right" ? 1 : -1);

export const getBarX = (stage: Stage, side: Side) =>
  stage.hero_x + getSign(side) * BAR_OFFSET;

export const getLaneY = (stage: Stage, lane: Lane | null) => {
  if (lane === null) return stage.ground_y - LANE_GAP / 2;
  return lane === "bottom" ? stage.ground_y : stage.ground_y - LANE_GAP;
};

/** Position of something that reaches the strike circle at `target_s`. */
export const getEnemyX = (
  stage: Stage,
  side: Side,
  target_s: number,
  time_s: number,
) => getBarX(stage, side) + getSign(side) * stage.speed * (target_s - time_s);

/** Of the strike circles, and of the round enemies that land on them. */
export const STRIKE_RADIUS = 28;
/** A series is hit between the lanes, where there is no circle: on its body. */
const SERIES_RADIUS = 40;
const RING_START = 74;
export const RING_S = 0.7;

/** Closes at a steady pace, exactly on the strike circle at the right time. */
export const getRingRadius = (type: Note["type"], left_s: number) =>
  (type === "series" ? SERIES_RADIUS : STRIKE_RADIUS) +
  Math.max(0, left_s / RING_S) * RING_START;
