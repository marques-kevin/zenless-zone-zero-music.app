import { Camera } from "./camera";
import { getHudHeight, isPortrait, Screen } from "./stage";

/** Where a sign stands on the screen: around its anchor, then moved. */
export type Pose = { x: number; y: number; angle: number; scale: number };

const clamp = (value: number, max: number) =>
  Math.max(-max, Math.min(max, value));

/** From the bottom of the screen to the top of the texts, in heights of HUD. */
const TEXT_TOP = 0.84;

/** The point that the statistics grow from: they never go up to the lanes. */
export const getStatsAnchor = (screen: Screen) => ({
  x: screen.width / 2,
  y: screen.height - getHudHeight(screen) * TEXT_TOP,
});

/**
 * The statistics belong to the street: written on the ground, with the life bar
 * hung above the lanes. They zoom with the camera, but less: they are whole in a
 * wide shot, and cross the edges in a close one. The digits stay readable.
 * `closeness` goes from 1 with both sides to 1.2 on one side.
 */
export const getPoses = (
  screen: Screen,
  camera: Pick<Camera, "zoom" | "angle" | "x" | "y">,
  framing: { pan: number; closeness: number },
) => {
  const { width, height } = screen;
  const hud_height = getHudHeight(screen);
  const zoom = camera.zoom * framing.closeness;
  // The score fills a portrait screen: less room to go over the edges.
  const max_scale = isPortrait(screen) ? 1.1 : 1.15;
  const scale = Math.min(max_scale, 0.93 * (1 + 0.8 * (zoom - 1)));
  const x = clamp(camera.x * 0.3 - framing.pan * width * 0.01, 0.015 * width);
  const angle = camera.angle * 0.6;
  // How far the corners may go up and down.
  const corner = hud_height * 0.13;
  const stats: Pose = {
    x,
    y: clamp(camera.y * 0.4, hud_height * 0.06),
    angle: clamp(angle, corner / (width / 2)),
    scale,
  };
  /** The black band under them. */
  const band: Pose = { x: 0, y: 0, angle: stats.angle, scale: 1 };
  const life: Pose = {
    x,
    y: clamp(camera.y * 0.3, 4) + height * 0.004,
    angle: clamp(angle, 7 / Math.min(160, width * 0.22)),
    scale: clamp(scale, 1.08),
  };
  return { stats, band, life };
};

export type Poses = ReturnType<typeof getPoses>;

/** Moves the context to a pose, around a point of the screen. */
export const pose = (
  context: CanvasRenderingContext2D,
  { x, y, angle, scale }: Pose,
  anchor: { x: number; y: number },
) => {
  context.translate(anchor.x + x, anchor.y + y);
  context.rotate(angle);
  context.scale(scale, scale);
  context.translate(-anchor.x, -anchor.y);
};
