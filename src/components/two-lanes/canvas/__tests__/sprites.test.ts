import { describe, expect, it } from "vitest";
import { Frame, getFrames, getSources, Hero } from "../sprites";

const frame = (src: string): Frame => ({
  src,
  width: 10,
  height: 10,
  body_x: 5,
  foot_y: 10,
});
const hero: Hero = {
  id: "test",
  poses: { idle: [frame("idle")], low: [frame("low")], hurt: [] },
};

describe("sprites of a hero", () => {
  it("uses the pose when it is drawn", () => {
    expect(getFrames(hero, "low")).toBe(hero.poses.low);
  });

  it("falls back to a close pose, then to idle", () => {
    expect(getFrames(hero, "high")).toBe(hero.poses.low);
    expect(getFrames(hero, "run")).toBe(hero.poses.idle);
    expect(getFrames(hero, "hurt")).toBe(hero.poses.idle);
  });

  it("loads each picture once, whichever the hero", () => {
    const enemies = { tap: frame("one"), hold: frame("one") };
    expect(getSources({ hero, enemies })).toEqual(["idle", "low", "one"]);
  });
});
