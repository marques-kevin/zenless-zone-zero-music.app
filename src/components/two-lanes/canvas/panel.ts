import { Camera } from "./camera";
import { getHudHeight, Screen } from "./stage";

/** Where a sign stands on the screen: around its anchor, then moved. */
export type Pose = { x: number; y: number; angle: number; scale: number };

const clamp = (value: number, max: number) =>
  Math.max(-max, Math.min(max, value));

/**
 * The statistics belong to the street: a sign on the ground and one hung above
 * the lanes. They follow the camera less than the rest, and never out of the
 * picture. `closeness` goes from 1 with both sides to 1.2 on one side.
 */
export const getPoses = (
  screen: Screen,
  camera: Pick<Camera, "zoom" | "angle" | "x" | "y">,
  framing: { pan: number; closeness: number },
) => {
  const { width, height } = screen;
  const hud_height = getHudHeight(screen);
  const scale = Math.min(
    0.97,
    0.9 * (1 + 0.5 * (camera.zoom - 1) + 0.35 * (framing.closeness - 1)),
  );
  // The room left on each side, and hardly more: the texts have a margin.
  const x = clamp(
    camera.x * 0.4 - framing.pan * width * 0.02,
    ((1 - scale) / 2 + 0.008) * width,
  );
  const y = clamp(camera.y * 0.3, hud_height * 0.03);
  const angle = camera.angle * 0.6;
  // How far the corners may go up and down.
  const corner = hud_height * 0.11;
  const ground: Pose = {
    x,
    y: y - hud_height * 0.14,
    angle: clamp(angle, corner / (width / 2)),
    scale,
  };
  const life: Pose = {
    x,
    y: clamp(camera.y * 0.3, 4) + height * 0.004,
    angle: clamp(angle, 7 / Math.min(160, width * 0.22)),
    scale: Math.min(1.08, scale * 1.08),
  };
  return { ground, life };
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
