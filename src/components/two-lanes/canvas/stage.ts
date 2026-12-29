import { Lane, Level, Side } from "@/lib/two-lanes/types";

const VIEW_CHANGE_S = 0.8;
/** How long an enemy is visible before its strike circle. */
const SOLO_LEAD_S = 1.6;
const DUO_LEAD_S = 1.2;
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
  /** 0 when everything comes from the right, 1 when the hero is in the middle. */
  duo: number;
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

const ease = (t: number) => t * t * (3 - 2 * t);

const getDuo = (level: Level, time_s: number) => {
  let duo = 0;
  level.views.forEach(({ time_s: from_s, view }, i) => {
    const goal = view === "duo" ? 1 : 0;
    // The camera is in place when the first enemies of the part arrive.
    const progress = i === 0 ? 1 : (time_s - from_s) / VIEW_CHANGE_S + 1;
    duo += (goal - duo) * ease(Math.max(0, Math.min(1, progress)));
  });
  return duo;
};

export const getStage = (
  level: Level,
  time_s: number,
  screen: Screen,
): Stage => {
  const duo = getDuo(level, time_s);
  const base = Math.min(
    screen.width / WORLD_WIDTH,
    screen.height / WORLD_HEIGHT,
  );
  const scale = base * (1.12 - 0.12 * duo);
  const width = screen.width / scale;
  const height = screen.height / scale;
  const solo_x = Math.max(110, width * 0.16);

  return {
    scale,
    width,
    height,
    duo,
    hero_x: solo_x + (width / 2 - solo_x) * duo,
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
  const lead_s = SOLO_LEAD_S + (DUO_LEAD_S - SOLO_LEAD_S) * stage.duo;
  return (
    bar_x + (getSign(side) * (distance + 60) * (target_s - time_s)) / lead_s
  );
};
