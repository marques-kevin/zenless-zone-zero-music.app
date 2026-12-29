import {
  Game,
  GameEvent,
  Judgement,
  Lane,
  Level,
  Note,
  Rank,
  Result,
  Target,
} from "./types";

export const PERFECT_S = 0.045;
export const GREAT_S = 0.085;
export const GOOD_S = 0.13;
/** After a press on the top lane, the hero falls back down. */
export const AIR_S = 0.45;
/** A trap forgives a move that is a little early or late. */
const DODGE_GRACE_S = 0.08;
const GIANT_LEAD_S = 0.15;

export const MAX_SCORE = 1_000_000;
const COMBO_SHARE = 0.1;
const COMBO_CAP = 50;

const WEIGHTS: Record<Judgement, number> = {
  perfect: 1,
  great: 0.75,
  good: 0.45,
  miss: 0,
};
const LIFE_GAIN: Record<Judgement, number> = {
  perfect: 1.5,
  great: 1,
  good: 0,
  miss: -12,
};
/** A series and a rebound have many targets: each one costs less. */
const LIGHT_MISS = -6;

const FREE_SWINGS = 10;
const SWING_COST = 0.2;

export const other = (lane: Lane): Lane => (lane === "top" ? "bottom" : "top");

type Draft = Pick<Target, "kind" | "lane" | "time_s">;

const getDrafts = (note: Note): Draft[] => {
  switch (note.type) {
    case "tap":
      return [{ kind: "press", lane: note.lane, time_s: note.time_s }];
    case "hold":
      return [
        { kind: "press", lane: note.lane, time_s: note.time_s },
        { kind: "release", lane: note.lane, time_s: note.end_s },
      ];
    case "bounce":
      return [
        { kind: "press", lane: note.lane, time_s: note.time_s },
        { kind: "press", lane: note.second_lane, time_s: note.second_s },
      ];
    case "series":
      return note.hits_s.map((time_s) => ({
        kind: "press",
        lane: null,
        time_s,
      }));
    case "giant":
      return [{ kind: "giant", lane: null, time_s: note.end_s }];
    case "trap":
      return [{ kind: "dodge", lane: note.lane, time_s: note.time_s }];
  }
};

/** The game is changed in place: it is drawn on a canvas, 60 times a second. */
export const createGame = (level: Level, is_safe = false): Game => {
  const by_note = level.notes.map((note, note_index) =>
    getDrafts(note).map((draft, step): Target => ({
      ...draft,
      note_index,
      step,
      judgement: null,
      judged_s: 0,
    })),
  );

  return {
    level,
    by_note,
    targets: by_note.flat().sort((a, b) => a.time_s - b.time_s),
    giant_hits: {},
    held: { top: false, bottom: false },
    moves: [],
    swings: 0,
    score: 0,
    combo: 0,
    max_combo: 0,
    life: 100,
    is_over: false,
    first_pending: 0,
    is_safe,
  };
};

/** Lane of the hero, who is on the ground unless they just jumped. */
export const getHeroLane = (game: Game, time_s: number): Lane => {
  for (let i = game.moves.length - 1; i >= 0; i--) {
    const move = game.moves[i];
    if (move.time_s > time_s) continue;
    if (move.lane === "bottom") return "bottom";
    return game.held.top || time_s - move.time_s < AIR_S ? "top" : "bottom";
  }
  return "bottom";
};

const getMaxComboPoints = (count: number) => {
  const ramp = Math.min(count, COMBO_CAP);
  return (ramp * (ramp + 1)) / 2 + (count - ramp) * COMBO_CAP;
};

const countsForCombo = (game: Game, target: Target) => {
  // A series is a single enemy: only its last hit counts.
  const targets = game.by_note[target.note_index];
  return (
    game.level.notes[target.note_index].type !== "series" ||
    target.step === targets.length - 1
  );
};

const getComboTotal = (game: Game) =>
  game.targets.filter((target) => countsForCombo(game, target)).length;

const judge = (
  game: Game,
  target: Target,
  judgement: Judgement,
  time_s: number,
  delta_ms: number | null,
  events: GameEvent[],
) => {
  const note = game.level.notes[target.note_index];
  target.judgement = judgement;
  target.judged_s = time_s;

  if (judgement === "miss") {
    game.combo = 0;
    const is_light = note.type === "series" || target.step > 0;
    game.life += is_light ? LIGHT_MISS : LIFE_GAIN.miss;
  } else {
    game.life += LIFE_GAIN[judgement];
    game.score +=
      (WEIGHTS[judgement] / game.targets.length) *
      MAX_SCORE *
      (1 - COMBO_SHARE);
    if (countsForCombo(game, target)) {
      game.combo += 1;
      game.max_combo = Math.max(game.max_combo, game.combo);
      game.score +=
        (Math.min(game.combo, COMBO_CAP) /
          getMaxComboPoints(getComboTotal(game))) *
        MAX_SCORE *
        COMBO_SHARE;
    }
  }
  game.life = Math.min(100, Math.max(game.is_safe ? 10 : 0, game.life));

  events.push({ type: "judged", time_s, target, note, judgement, delta_ms });

  // What follows a missed first step can't be played any more.
  if (
    judgement === "miss" &&
    (note.type === "hold" || note.type === "bounce")
  ) {
    game.by_note[target.note_index].forEach((next) => {
      if (next.step <= target.step || next.judgement) return;
      next.judgement = "miss";
      next.judged_s = time_s;
    });
  }

  if (game.life <= 0 && !game.is_over) {
    game.is_over = true;
    events.push({ type: "game-over", time_s });
  }
};

const getJudgement = (delta_s: number): Judgement => {
  const distance_s = Math.abs(delta_s);
  if (distance_s <= PERFECT_S) return "perfect";
  return distance_s <= GREAT_S ? "great" : "good";
};

const getPending = (game: Game, before_s: number) => {
  const pending: Target[] = [];
  for (let i = game.first_pending; i < game.targets.length; i++) {
    const target = game.targets[i];
    if (target.time_s > before_s) break;
    if (!target.judgement) pending.push(target);
  }
  return pending;
};

const getActiveGiant = (game: Game, time_s: number) =>
  game.level.notes.findIndex(
    (note) =>
      note.type === "giant" &&
      time_s >= note.time_s - GIANT_LEAD_S &&
      time_s <= note.end_s,
  );

/** Judges what the player let go by. To call on each frame. */
export const advance = (game: Game, time_s: number): GameEvent[] => {
  const events: GameEvent[] = [];
  if (game.is_over) return events;

  for (const target of getPending(game, time_s)) {
    if (target.judgement || game.is_over) continue;
    const late_s = time_s - target.time_s;

    if (target.kind === "dodge") {
      if (late_s < DODGE_GRACE_S) continue;
      const is_hit = [-DODGE_GRACE_S, 0, DODGE_GRACE_S].every(
        (shift_s) => getHeroLane(game, target.time_s + shift_s) === target.lane,
      );
      judge(game, target, is_hit ? "miss" : "perfect", time_s, null, events);
    } else if (target.kind === "giant") {
      judge(game, target, "miss", time_s, null, events);
    } else if (late_s > GOOD_S) {
      // Still pressing at the end of a hold: the enemy is beaten anyway.
      const is_held = target.kind === "release";
      judge(game, target, is_held ? "good" : "miss", time_s, null, events);
    }
  }

  while (game.targets[game.first_pending]?.judgement) game.first_pending++;
  return events;
};

export const press = (game: Game, lane: Lane, time_s: number): GameEvent[] => {
  const events = advance(game, time_s);
  if (game.is_over) return events;

  game.held[lane] = true;
  game.moves.push({ time_s, lane });

  const target = getPending(game, time_s + GOOD_S).find(
    (pending) =>
      pending.kind === "press" &&
      (pending.lane === null || pending.lane === lane) &&
      Math.abs(time_s - pending.time_s) <= GOOD_S,
  );
  if (target) {
    const delta_s = time_s - target.time_s;
    const delta_ms = Math.round(delta_s * 1000);
    judge(game, target, getJudgement(delta_s), time_s, delta_ms, events);
    return events;
  }

  const giant_index = getActiveGiant(game, time_s);
  const giant = game.level.notes[giant_index];
  if (giant?.type === "giant") {
    const [giant_target] = game.by_note[giant_index];
    const hits = (game.giant_hits[giant_index] ?? 0) + 1;
    game.giant_hits[giant_index] = hits;
    if (!giant_target.judgement) {
      events.push({
        type: "giant-hit",
        time_s,
        lane,
        note_index: giant_index,
      });
      if (hits >= giant.hits_needed) {
        judge(game, giant_target, "perfect", time_s, null, events);
      }
      return events;
    }
  }

  game.swings += 1;
  events.push({ type: "swing", time_s, lane });
  return events;
};

export const release = (
  game: Game,
  lane: Lane,
  time_s: number,
): GameEvent[] => {
  const events = advance(game, time_s);
  // The jump of a long hold ends with it.
  if (lane === "top" && game.held.top) {
    const last = game.moves[game.moves.length - 1];
    if (last?.lane === "top" && time_s - last.time_s > AIR_S) {
      game.moves.push({ time_s, lane: "bottom" });
    }
  }
  game.held[lane] = false;
  if (game.is_over) return events;

  const target = game.targets.find(
    ({ kind, judgement, note_index, lane: target_lane }) =>
      kind === "release" &&
      !judgement &&
      target_lane === lane &&
      game.by_note[note_index][0].judgement !== null,
  );
  if (!target) return events;

  const delta_s = time_s - target.time_s;
  const is_early = delta_s < -GOOD_S;
  judge(
    game,
    target,
    is_early ? "miss" : getJudgement(delta_s),
    time_s,
    is_early ? null : Math.round(delta_s * 1000),
    events,
  );
  return events;
};

export const getAccuracy = (game: Game) => {
  const judged = game.targets.filter(({ judgement }) => judgement);
  if (judged.length === 0) return 100;
  const sum = judged.reduce((acc, t) => acc + WEIGHTS[t.judgement!], 0);
  // Pressing all the time hits everything: what hits nothing has a cost, past
  // the jumps over the traps and a few mistakes.
  const free_swings =
    FREE_SWINGS + 2 * judged.filter(({ kind }) => kind === "dodge").length;
  const excess = Math.max(0, game.swings - free_swings);
  return (sum / (judged.length + excess * SWING_COST)) * 100;
};

const getRank = (accuracy: number, misses: number): Rank | null => {
  if (misses === 0 && accuracy >= 95) return "S+";
  if (accuracy >= 93) return "S";
  if (accuracy >= 85) return "A";
  if (accuracy >= 72) return "B";
  return accuracy >= 55 ? "C" : null;
};

export const getResult = (game: Game): Result => {
  const counts = { perfect: 0, great: 0, good: 0, miss: 0 };
  game.targets.forEach(({ judgement }) => {
    if (judgement) counts[judgement] += 1;
  });
  const accuracy = getAccuracy(game);

  return {
    level_id: game.level.id,
    score: Math.round(game.score),
    accuracy,
    max_combo: game.max_combo,
    counts,
    is_over: game.is_over,
    rank: game.is_over ? null : getRank(accuracy, counts.miss),
  };
};

export const getLastTime = (level: Level) =>
  Math.max(
    ...level.notes.map((note) => {
      if (note.type === "hold" || note.type === "giant") return note.end_s;
      if (note.type === "bounce") return note.second_s;
      if (note.type === "series") return Math.max(...note.hits_s);
      return note.time_s;
    }),
  );
