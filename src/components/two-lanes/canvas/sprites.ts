import { Note } from "@/lib/two-lanes/types";

/** One picture on a transparent background, in its own pixels. */
export type Frame = {
  src: string;
  width: number;
  height: number;
  /** Middle of the body: a stretched arm must not move the character. */
  body_x: number;
  /** Where the feet touch the ground. */
  foot_y: number;
};

/** `guard`: on the spot between two hits. The hero never runs. */
export type HeroPose = "guard" | "low" | "high" | "hold" | "hurt";

/** Every hero faces right. A pose that is not drawn yet falls back to another. */
export type Hero = {
  id: string;
  poses: { guard: Frame[] } & Partial<Record<HeroPose, Frame[]>>;
};

/** Every enemy faces left. A kind without a picture keeps its simple shape. */
export type Enemies = Partial<Record<Note["type"], Frame>>;

/** Heroes and enemies are apart, so that one can change without the other. */
export type Art = { hero: Hero; enemies: Enemies };

const FALLBACKS: Record<HeroPose, HeroPose[]> = {
  guard: [],
  low: [],
  high: ["low"],
  hold: ["low"],
  hurt: [],
};

export const getFrames = (hero: Hero, pose: HeroPose): Frame[] => {
  const found = [pose, ...FALLBACKS[pose]].find((name) => hero.poses[name]?.length);
  return (found && hero.poses[found]) || hero.poses.guard;
};

export const getSources = ({ hero, enemies }: Art): string[] => [
  ...new Set(
    [...Object.values(hero.poses).flat(), ...Object.values(enemies)].map(
      ({ src }) => src,
    ),
  ),
];

export type Images = Map<string, HTMLImageElement>;

/** A picture that fails is left out: the game stays playable with its shape. */
export const loadImages = async (art: Art): Promise<Images> => {
  const images: Images = new Map();
  await Promise.all(
    getSources(art).map(async (src) => {
      const image = new Image();
      image.src = src;
      try {
        await image.decode();
        images.set(src, image);
      } catch (error) {
        console.error(error);
      }
    }),
  );
  return images;
};
