import { Camera } from "./camera";
import { Screen } from "./stage";

/** Where a sign stands on the screen: around its anchor, then moved. */
export type Pose = { x: number; y: number; angle: number; scale: number };

const clamp = (value: number, max: number) =>
  Math.max(-max, Math.min(max, value));

/**
 * The heart hangs in the street: it follows the camera, less than the enemies.
 * The statistics do not: they never move, to be read at a glance.
 * `closeness` is 1 with both sides, more on one side.
 */
export const getHeartPose = (
  screen: Screen,
  camera: Pick<Camera, "zoom" | "angle" | "x" | "y">,
  framing: { pan: number; closeness: number },
): Pose => ({
  x: clamp(
    camera.x * 0.3 - framing.pan * screen.width * 0.01,
    0.015 * screen.width,
  ),
  y: clamp(camera.y * 0.3, 4),
  angle: clamp(camera.angle * 0.6, 7 / Math.min(160, screen.width * 0.22)),
  scale: Math.max(
    0.92,
    Math.min(1.08, 1 + 0.6 * (camera.zoom * framing.closeness - 1)),
  ),
});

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
