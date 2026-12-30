import { advance, press, release } from "./engine";
import { getOutro } from "./outro";
import { CALM_S, getOpening } from "./shots";
import { Game, GameEvent, Lane, Level } from "./types";

/**
 * Everything that changes a game, at the time of the level where it happened.
 * `advance` is a frame that judged something, `let-go` a pause.
 */
export type Action =
  | { type: "press" | "release"; time_s: number; lane: Lane }
  | { type: "advance" | "let-go"; time_s: number };

/** Enough to play the same game again, to the last point. */
export type Recording = { level: Level; actions: Action[] };

/** The only way to change a game, live or replayed: both give the same one. */
export const applyAction = (game: Game, action: Action): GameEvent[] => {
  switch (action.type) {
    case "press":
      return press(game, action.lane, action.time_s);
    case "release":
      return release(game, action.lane, action.time_s);
    case "advance":
      return advance(game, action.time_s);
    case "let-go":
      game.held = { top: false, bottom: false };
      return [];
  }
};

/** Plays an action, and keeps it unless it is a frame where nothing happened. */
export const playAction = (
  game: Game,
  actions: Action[],
  action: Action,
): GameEvent[] => {
  const events = applyAction(game, action);
  if (action.type !== "advance" || events.length > 0) actions.push(action);
  return events;
};

/** To see the last blow of a lost game. */
const KNOCK_OUT_S = 0.8;

/** From the calm before the countdown to the end, or to the knock-out. */
export const getSpan = ({ level, actions }: Recording, is_over: boolean) => {
  const last_s = actions.reduce(
    (last, { time_s }) => Math.max(last, time_s),
    0,
  );
  return {
    from_s: getOpening(level.bpm) - CALM_S,
    to_s: is_over ? last_s + KNOCK_OUT_S : getOutro(level).end_s,
  };
};
