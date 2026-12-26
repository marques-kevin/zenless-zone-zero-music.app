import { describe, expect, it } from "vitest";
import {
  LESSONS,
  Tutorial,
  advanceTutorial,
  createTutorial,
  getCount,
  isDone,
  isOver,
  pressTutorial,
} from "../tutorial";

const getHit = (tutorial: Tutorial) => tutorial.game.sequences[0].hit_s;
/** Goes to the next try, once the result was shown. */
const goOn = (tutorial: Tutorial) =>
  advanceTutorial(tutorial, getHit(tutorial) + 1);
const pass = (tutorial: Tutorial) =>
  goOn(pressTutorial(tutorial, getHit(tutorial)));
const miss = (tutorial: Tutorial) =>
  goOn(advanceTutorial(tutorial, getHit(tutorial) + 0.2));

describe("tutorial", () => {
  it("goes through every lesson, then ends", () => {
    let tutorial = createTutorial();
    LESSONS.forEach((_, index) => {
      expect(tutorial.lesson).toBe(index);
      tutorial = pass(tutorial);
    });

    expect(isDone(tutorial)).toBe(true);
    expect(tutorial.misses).toBe(0);
    expect(isOver(tutorial, getHit(tutorial) + 1)).toBe(false);
    expect(isOver(tutorial, getHit(tutorial) + 2.5)).toBe(true);
  });

  it("puts every hit on the first beat of a bar, after a pause to read", () => {
    let tutorial = createTutorial();
    let end_s = 0;
    while (!isDone(tutorial)) {
      expect(getHit(tutorial) % 2).toBe(0);
      expect(tutorial.game.sequences[0].start_s - end_s).toBeGreaterThanOrEqual(
        1.5,
      );
      end_s = getHit(tutorial) + 1;
      tutorial = pass(tutorial);
    }
  });

  it("repeats a lesson that is missed, but not forever", () => {
    let tutorial = miss(createTutorial());
    expect(tutorial).toMatchObject({ lesson: 0, tries: 2, mistake: "missed" });
    expect(tutorial.game.judgements).toEqual([null]);

    tutorial = miss(miss(tutorial));
    expect(tutorial).toMatchObject({ lesson: 1, misses: 3, mistake: null });
  });

  it("tells an early press from a late one", () => {
    const tutorial = createTutorial();
    const early = pressTutorial(tutorial, getHit(tutorial) - 1);
    expect(early.mistake).toBe("early");
    // Pressing again on the beat does not save the try.
    expect(pressTutorial(early, getHit(tutorial))).toBe(early);
    expect(pressTutorial(early, getHit(tutorial) + 0.3)).toBe(early);

    const missed = advanceTutorial(tutorial, getHit(tutorial) + 0.2);
    expect(missed.mistake).toBe("missed");
    expect(pressTutorial(missed, getHit(tutorial) + 0.3).mistake).toBe("late");
    expect(pressTutorial(tutorial, getHit(tutorial) + 0.3).mistake).toBe(
      "late",
    );
  });

  it("ignores a press before the first disc", () => {
    const tutorial = createTutorial();
    expect(pressTutorial(tutorial, 0.5)).toBe(tutorial);
  });

  it("counts down to the hit in the slow lessons", () => {
    const tutorial = createTutorial();
    const hit_s = getHit(tutorial);
    const count = (delay_s: number) => getCount(tutorial, hit_s + delay_s);

    expect(count(-1.6)).toBeNull();
    expect(count(-1.4)).toBe(3);
    expect(count(-0.4)).toBe(1);
    expect(count(0)).toBe(0);
    expect(getCount(pressTutorial(tutorial, hit_s), hit_s)).toBeNull();

    const missed = advanceTutorial(tutorial, hit_s + 0.2);
    expect(getCount(missed, hit_s + 0.3)).toBe(0);
    expect(getCount(missed, hit_s + 0.6)).toBeNull();

    const last = pass(pass(tutorial));
    expect(getCount(last, getHit(last))).toBeNull();
  });
});
