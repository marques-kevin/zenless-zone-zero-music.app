import { getPan } from "../../../lib/two-lanes/shots";
import { Lane, Level, Side } from "@/lib/two-lanes/types";

/** How long an enemy is visible before its strike circle. */
const SIDE_LEAD_S = 1.6;
const BOTH_LEAD_S = 1.2;
/** How much closer the camera is when it frames one side. */
const SIDE_ZOOM = 0.2;
/** Smallest size of the world that has to fit in the screen. */
const WORLD_WIDTH = 760;
const WORLD_HEIGHT = 640;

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
};

export type Screen = { width: number; height: number };

export const isPortrait = ({ width, height }: Screen) => height > width * 1.1;

/** Bottom of the screen, kept for the score: nothing is played there. */
export const getHudHeight = (screen: Screen) =>
  isPortrait(screen)
    ? Math.min(190, screen.height * 0.24, screen.width * 0.42)
    : Math.min(160, screen.height * 0.19);

/** From the bottom lane to the ground, and some room for the camera. */
const GROUND_MARGIN = 62;

export const getStage = (
  level: Level,
  time_s: number,
  screen: Screen,
): Stage => {
  const pan = getPan(level.shots, time_s);
  const closeness = Math.abs(pan);
  const base = Math.min(
    screen.width / WORLD_WIDTH,
    screen.height / WORLD_HEIGHT,
  );
  const scale = base * (1 + SIDE_ZOOM * closeness);
  const width = screen.width / scale;
  const height = screen.height / scale;
  const side_x = Math.max(110, width * 0.16);

  return {
    scale,
    width,
    height,
    pan,
    hero_x: width / 2 - (width / 2 - side_x) * pan,
    ground_y: Math.min(
      height / 2 + LANE_GAP / 2 + 10,
      (screen.height - getHudHeight(screen)) / scale - GROUND_MARGIN,
    ),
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
) => {
  const bar_x = getBarX(stage, side);
  const distance = side === "right" ? stage.width - bar_x : bar_x;
  const lead_s = BOTH_LEAD_S + (SIDE_LEAD_S - BOTH_LEAD_S) * Math.abs(stage.pan);
  return (
    bar_x + (getSign(side) * (distance + 60) * (target_s - time_s)) / lead_s
  );
};
