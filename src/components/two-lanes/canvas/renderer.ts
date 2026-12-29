import { getHeroLane } from "@/lib/two-lanes/engine";
import { getStaging } from "@/lib/two-lanes/shots";
import {
  Game,
  GameEvent,
  Judgement,
  Lane,
  Note,
  Side,
} from "@/lib/two-lanes/types";
import { getOutroProgress } from "@/lib/two-lanes/outro";
import { drawCountdown } from "./countdown";
import { drawLetterbox, EdgeHit, HIT_S } from "./letterbox";
import { drawBackdrop, getPalette, getSkyColor } from "./backdrop";
import {
  Camera,
  calm,
  getCamera,
  getFocusGoal,
  getPictureTime,
  Impact,
  smoothFocus,
  STILL,
} from "./camera";
import {
  Burst,
  drawBurst,
  drawSwoosh,
  getFlight,
  getPop,
  HIT_LOOKS,
  HIT_STOP_S,
  POP_S,
} from "./effects";
import {
  drawCharge,
  drawRelease,
  drawTrail,
  getCharge,
  getCharges,
  getPull,
  getTension,
  Release,
  RELEASE_S,
} from "./charge";
import { Hud, NEAR } from "./hud";
import { Art, Frame, getFrames, HeroPose, Images } from "./sprites";
import {
  BAR_OFFSET,
  getBarX,
  getEnemyX,
  getLaneY,
  getRingRadius,
  getStage,
  getWideScale,
  LANE_GAP,
  RING_S,
  Stage,
  STRIKE_RADIUS,
} from "./stage";

// Simple shapes, drawn for everything that has no picture in the art.
const COLORS = {
  line: "#3d4763",
  ink: "#07090f",
  tap: "#f4f1e6",
  hold: "#55d68b",
  bounce: "#4ea3ff",
  series: "#f0504f",
  trap: "#ffa62b",
  hot: "#ffe45c",
  hero: "#19c4b4",
};

const LABEL_COLORS: Record<Judgement, string> = {
  perfect: COLORS.hot,
  great: COLORS.tap,
  good: "#93a0bf",
  miss: COLORS.series,
};

/** Long before any game. */
const NEVER_S = -99;
const HOT_S = 0.12;
const FLY_S = 0.7;
const PASS_S = 0.45;
const LABEL_S = 0.55;
const SWING_S = 0.16;
/** Forces of a hit on the camera. A miss pushes it down instead. */
const FORCES: Record<Judgement, number> = {
  perfect: 1,
  great: 0.75,
  good: 0.5,
  miss: 1,
};
/** How long a bar vibrates after a hit. */
const PLUCK_S = 0.3;
const RADIUS = 34;
/** How long a picture of a hit stays, longer than the move itself. */
const HIT_POSE_S = 0.24;
const HURT_POSE_S = 0.35;
/** From the strike circle of the bottom lane down to the ground. */
const FOOT_OFFSET = 50;
/** Sizes in the world. The hero's one is its guard pose, the others follow. */
const HERO_HEIGHT = 150;
const ENEMY_HEIGHT: Record<Note["type"], number> = {
  tap: 92,
  hold: 92,
  bounce: 98,
  series: 120,
  giant: LANE_GAP + 110,
  trap: 86,
};

type Flying = {
  x: number;
  y: number;
  sign: number;
  from_s: number;
  note: Note;
  judgement: Judgement;
  /** See `getFlight`. */
  force?: number;
};
/** An enemy that was missed or avoided: it goes on, past the hero. */
type Passing = {
  note: Note;
  lane: Lane | null;
  target_s: number;
  from_s: number;
};
type Label = {
  text: string;
  lane: Lane | null;
  from_s: number;
  color: string;
  size: number;
};

export type Labels = Record<
  "perfect" | "great" | "good" | "miss" | "dodge",
  string
>;

export class Renderer {
  private flying: Flying[] = [];
  private bursts: Burst[] = [];
  private passing: Passing[] = [];
  private releases: Release[] = [];
  private pressed_s: Record<Lane, number> = { top: NEVER_S, bottom: NEVER_S };
  private labels: Label[] = [];
  private swing: { from_s: number; lane: Lane } = {
    from_s: NEVER_S,
    lane: "bottom",
  };
  private hurt_s = NEVER_S;
  private impact: Impact | null = null;
  private focus = 0;
  private pull = 0;
  /** Of the hero and the enemies: bigger when seen from the ground. */
  private figure_scale = 1;
  private edge_hits: EdgeHit[] = [];
  /** Last hit on each bar, which vibrates like a string. */
  private plucked: Record<Side, { from_s: number; force: number }> = {
    left: { from_s: NEVER_S, force: 0 },
    right: { from_s: NEVER_S, force: 0 },
  };
  private hud = new Hud();
  private last_draw_s = NEVER_S;
  private facing: Side = "right";
  private art: Art | null = null;
  private images: Images = new Map();
  is_motion_reduced = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private words: Labels,
  ) {}

  reset() {
    this.flying = [];
    this.bursts = [];
    this.passing = [];
    this.releases = [];
    this.pressed_s = { top: NEVER_S, bottom: NEVER_S };
    this.labels = [];
    this.facing = "right";
    this.hurt_s = this.swing.from_s = NEVER_S;
    this.impact = null;
    this.hud.reset();
    this.focus = 0;
    this.pull = 0;
    this.last_draw_s = NEVER_S;
    this.edge_hits = [];
    this.plucked.left.from_s = this.plucked.right.from_s = NEVER_S;
  }

  /** Can be called at any time, to change the hero or the enemies. */
  setArt(art: Art | null, images: Images = new Map()) {
    this.art = art;
    this.images = images;
  }

  private getEnemyFrame(note: Note) {
    const frame = this.art?.enemies[note.type];
    return frame && this.images.has(frame.src) ? frame : null;
  }

  private drawEnemy(
    context: CanvasRenderingContext2D,
    note: Note,
    x: number,
    y: number,
    color: string,
    angle = 0,
  ) {
    context.save();
    context.translate(x, y);
    // A giant already fills both lanes.
    const scale = note.type === "giant" ? 1 : this.figure_scale;
    context.scale(scale, scale);
    this.drawFigure(context, note, color, angle);
    context.restore();
  }

  private drawFigure(
    context: CanvasRenderingContext2D,
    note: Note,
    color: string,
    angle: number,
  ) {
    const frame = this.getEnemyFrame(note);
    const image = frame && this.images.get(frame.src);
    if (!image) return drawShape(context, note, 0, 0, color, angle);
    const height = ENEMY_HEIGHT[note.type];
    const width = (height * frame.width) / frame.height;
    context.save();
    if (note.side === "left") context.scale(-1, 1);
    context.rotate(angle);
    context.drawImage(image, -width / 2, -height / 2, width, height);
    context.restore();
  }

  private getScreen() {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const pixel_width = Math.round(width * ratio);
    const pixel_height = Math.round(height * ratio);
    if (
      this.canvas.width !== pixel_width ||
      this.canvas.height !== pixel_height
    ) {
      this.canvas.width = pixel_width;
      this.canvas.height = pixel_height;
    }
    return { width, height, ratio };
  }

  /** Turns what happened in the game into effects. */
  react(game: Game, events: GameEvent[]) {
    events.forEach((played) => {
      const event = { ...played, time_s: this.getTime(game, played.time_s) };
      if (event.type === "swing") {
        this.swing = { from_s: event.time_s, lane: event.lane };
        this.pressed_s[event.lane] = event.time_s;
        return;
      }
      if (event.type === "giant-hit") {
        this.swing = { from_s: event.time_s, lane: event.lane };
        this.pressed_s[event.lane] = event.time_s;
        this.facing = game.level.notes[event.note_index].side;
        this.addBurst(game, event.time_s, {
          side: this.facing,
          lane: event.lane,
          judgement: "great",
          color: COLORS.series,
        });
        this.impact = {
          from_s: event.time_s,
          force: 0.6,
          side: this.facing,
          lane: event.lane,
          is_miss: false,
        };
        return;
      }
      if (event.type !== "judged") return;

      const { target, note, judgement, time_s, delta_ms } = event;
      const is_dodge = target.kind === "dodge" && judgement !== "miss";
      const word = this.words[is_dodge ? "dodge" : judgement];
      const sign = (delta_ms ?? 0) < 0 ? "-" : "+";
      this.labels = [
        ...this.labels.filter(({ lane }) => lane !== target.lane),
        {
          text:
            delta_ms === null ? word : `${word} ${sign}${Math.abs(delta_ms)}`,
          lane: target.lane,
          from_s: time_s,
          color: is_dodge ? COLORS.hot : LABEL_COLORS[judgement],
          size: HIT_LOOKS[judgement].label_size,
        },
      ];
      const charge = this.addRelease(game, event);
      if (!is_dodge) {
        // A hold bites when it is caught, and kicks back with what it stored.
        const is_caught = note.type === "hold" && target.step === 0;
        this.impact = {
          from_s: time_s,
          force: FORCES[judgement] * (is_caught ? 1.4 : 1 + charge * 0.7),
          side: note.side,
          lane: target.lane,
          is_miss: judgement === "miss",
        };
      }
      const is_whole = target.step === 0 && note.type !== "giant";
      if ((judgement === "miss" && is_whole) || is_dodge) {
        const { lane } = target;
        this.passing.push({
          note,
          lane,
          target_s: target.time_s,
          from_s: time_s,
        });
      }
      if (judgement === "miss") {
        this.hurt_s = time_s;
        const stage = getStage(game.level, time_s, this.getScreen());
        this.edge_hits.push({
          from_s: time_s,
          lane: target.lane,
          x: getBarX(stage, note.side) / stage.width,
          force: 0.6,
          color: COLORS.series,
        });
        return;
      }
      if (is_dodge) return;

      this.facing = note.side;
      if (target.kind === "press") {
        const lane = target.lane ?? (target.step % 2 ? "top" : "bottom");
        this.swing = { from_s: time_s, lane };
        this.pressed_s[lane] = time_s;
      }
      this.addBurst(game, time_s, {
        side: note.side,
        lane: target.lane,
        judgement,
        color: getColor(note),
      });
      const is_beaten =
        target.step === game.by_note[target.note_index].length - 1;
      if (is_beaten) {
        const stage = getStage(game.level, time_s, this.getScreen());
        this.flying.push({
          x: getBarX(stage, note.side) - stage.hero_x,
          y: getLaneY(stage, target.lane) - stage.ground_y,
          sign: note.side === "right" ? 1 : -1,
          from_s: time_s,
          note,
          judgement,
          force: 1 + charge * 0.45,
        });
      }
    });
  }

  /** Returns what a hold had stored when its button went up. */
  private addRelease(game: Game, event: GameEvent & { type: "judged" }) {
    const { note, target, judgement, time_s } = event;
    if (note.type !== "hold" || target.step === 0) return 0;
    const [first] = game.by_note[target.note_index];
    const charge = getCharge(first.judged_s, note.end_s, time_s);
    const stage = getStage(game.level, time_s, this.getScreen());
    const x = getBarX(stage, note.side);
    const y = getLaneY(stage, note.lane);
    const sign = note.side === "right" ? 1 : -1;
    this.releases.push({
      x: x - stage.hero_x,
      y: y - stage.ground_y,
      sign,
      from_s: time_s,
      charge,
      judgement,
    });
    if (judgement === "miss") {
      // Let go too early: the enemy drops without any strength.
      this.flying.push({
        x: x - stage.hero_x,
        y: y - stage.ground_y,
        sign,
        from_s: time_s,
        note,
        judgement: "good",
      });
    }
    return charge;
  }

  private addBurst(
    game: Game,
    time_s: number,
    hit: { side: Side; lane: Lane | null; judgement: Judgement; color: string },
  ) {
    const stage = getStage(game.level, time_s, this.getScreen());
    this.plucked[hit.side] = { from_s: time_s, force: FORCES[hit.judgement] };
    this.edge_hits.push({
      from_s: time_s,
      lane: hit.lane,
      x: getBarX(stage, hit.side) / stage.width,
      force: FORCES[hit.judgement],
      // A simple enemy has no color of its own: the judgement gives it.
      color: hit.color === COLORS.tap ? LABEL_COLORS[hit.judgement] : hit.color,
    });
    this.bursts.push({
      x: getBarX(stage, hit.side) - stage.hero_x,
      y: getLaneY(stage, hit.lane) - stage.ground_y,
      from_s: time_s,
      judgement: hit.judgement,
      color: hit.color,
    });
  }

  private getTime(game: Game, time_s: number) {
    return this.is_motion_reduced ? time_s : getPictureTime(game.level, time_s);
  }

  draw(game: Game, played_s: number) {
    const time_s = this.getTime(game, played_s);
    const context = this.canvas.getContext("2d");
    if (!context) return;
    const screen = this.getScreen();
    const framed = getStage(game.level, time_s, screen);
    const closing = getOutroProgress(game.level, played_s);
    const filmed = this.film(game, framed, time_s);
    const camera = this.is_motion_reduced ? filmed : calm(filmed, closing);
    this.figure_scale = 1 + 0.2 * camera.low;
    // The camera steps back or comes closer, the enemies keep their pace.
    const stage = { ...framed, speed: framed.speed / camera.zoom };
    const beat = (time_s * game.level.bpm) / 60;
    const pulse = this.is_motion_reduced ? 0 : 1 - (((beat % 1) + 1) % 1);

    context.setTransform(screen.ratio, 0, 0, screen.ratio, 0, 0);
    const palette = getPalette(game.level.palettes, camera.paint);
    context.fillStyle = getSkyColor(palette, camera.heat);
    context.fillRect(0, 0, screen.width, screen.height);
    context.scale(stage.scale, stage.scale);

    // The backdrop is far away: it moves half as much.
    context.save();
    aim(context, stage, {
      ...camera,
      zoom: 1 + (camera.zoom - 1) / 2,
      angle: camera.angle / 2,
      x: camera.x / 2,
      y: camera.y / 2,
    });
    context.globalAlpha = 1 - camera.dark;
    drawBackdrop(context, stage, { ...camera, time_s, beat, pulse, palette });
    context.restore();

    context.save();
    aim(context, stage, camera);
    context.fillStyle = COLORS.ink;
    context.fillRect(
      -stage.width,
      stage.ground_y + 50,
      stage.width * 3,
      stage.height,
    );
    context.restore();

    context.save();
    context.setTransform(screen.ratio, 0, 0, screen.ratio, 0, 0);
    // Under everything that is played.
    this.edge_hits = this.edge_hits.filter(
      ({ from_s }) => time_s - from_s < HIT_S,
    );
    const drawBands = () => {
      drawLetterbox(context, screen, {
        tightness: camera.tightness,
        beat,
        time_s,
        hits: this.edge_hits,
        is_still: this.is_motion_reduced,
        // Without motion, the picture only goes black.
        closing: this.is_motion_reduced ? 0 : closing,
      });
      context.save();
      context.globalAlpha *= 1 - closing;
      this.hud.draw(context, screen, game, time_s, this.is_motion_reduced);
      context.restore();
    };
    // Under everything that is played.
    if (!closing) drawBands();
    drawCountdown(context, screen, beat, this.is_motion_reduced);
    // Between the lanes, next to the hero, under everything that is played.
    // Only smaller when the camera leaves the hero alone, far away.
    const unit = getWideScale(screen) * Math.min(1, camera.zoom / 0.92);
    const place = getAimed(stage, camera, stage.hero_x);
    const margin = (NEAR.width / 2 + 8) * unit;
    const near_x = place.x * stage.scale - NEAR.shift * stage.pan * unit;
    context.globalAlpha *= 1 - closing;
    this.hud.drawNear(
      context,
      {
        x: Math.max(margin, Math.min(screen.width - margin, near_x)),
        y: place.y * stage.scale,
        unit,
      },
      game,
      time_s,
      pulse,
      this.is_motion_reduced,
    );
    context.restore();

    aim(context, stage, camera);
    this.drawBars(context, stage, game, time_s);
    // Under the enemies, so that the next ones stay readable.
    this.releases = this.releases.filter(
      ({ from_s }) => time_s - from_s < RELEASE_S,
    );
    // Placed from the hero's feet: they follow a change of framing.
    context.save();
    context.translate(stage.hero_x, stage.ground_y);
    this.releases.forEach((release) =>
      drawRelease(context, release, time_s, this.is_motion_reduced),
    );
    context.restore();
    this.drawNotes(context, stage, game, time_s);
    this.drawPassing(context, stage, time_s);
    this.drawHero(context, stage, game, time_s);
    context.save();
    context.translate(stage.hero_x, stage.ground_y);
    this.drawFlying(context, time_s);
    this.bursts = this.bursts.filter(({ from_s }) => time_s - from_s < 0.4);
    this.bursts.forEach((burst) =>
      drawBurst(context, burst, time_s, this.is_motion_reduced),
    );
    context.restore();
    this.drawLabels(context, stage, time_s);

    if (!closing) return;
    // The end: the bands close over the street, and the statistics go out.
    context.setTransform(screen.ratio, 0, 0, screen.ratio, 0, 0);
    drawBands();
    if (!this.is_motion_reduced) return;
    context.globalAlpha = closing;
    context.fillStyle = "#000";
    context.fillRect(0, 0, screen.width, screen.height);
    context.globalAlpha = 1;
  }

  private film(game: Game, stage: Stage, time_s: number): Camera {
    const elapsed_s = Math.min(0.1, time_s - this.last_draw_s);
    this.last_draw_s = time_s;
    if (this.is_motion_reduced) return STILL;
    this.focus = smoothFocus(this.focus, getFocusGoal(game, time_s), elapsed_s);
    this.pull = smoothFocus(this.pull, getPull(game, time_s), elapsed_s);
    return getCamera({
      time_s,
      bpm: game.level.bpm,
      staging: getStaging(game.level.camera ?? [], time_s),
      focus: this.focus,
      tension: getTension(getCharges(game, time_s)),
      pull: this.pull,
      impact: this.impact,
    });
  }

  private drawBars(
    context: CanvasRenderingContext2D,
    stage: Stage,
    game: Game,
    time_s: number,
  ) {
    (["right", "left"] as const).forEach((side) => {
      context.globalAlpha =
        1 - Math.max(0, side === "right" ? -stage.pan : stage.pan);
      const x = getBarX(stage, side);
      context.strokeStyle = COLORS.line;
      context.lineWidth = 5;
      context.beginPath();
      const top_y = stage.ground_y - LANE_GAP - 80;
      const bottom_y = stage.ground_y + 60;
      const { from_s, force } = this.plucked[side];
      const left = Math.max(0, 1 - (time_s - from_s) / PLUCK_S);
      const bend =
        this.is_motion_reduced || left > 1
          ? 0
          : Math.sin((time_s - from_s) * 75) * 26 * force * left ** 2;
      context.moveTo(x, top_y);
      context.quadraticCurveTo(x + bend, (top_y + bottom_y) / 2, x, bottom_y);
      context.stroke();
      (["top", "bottom"] as const).forEach((lane) => {
        // Answers each press at once, even when it hits nothing.
        const pop = getPop(time_s - this.pressed_s[lane]);
        const size =
          STRIKE_RADIUS * this.figure_scale +
          (this.is_motion_reduced ? 0 : pop * 9);
        context.beginPath();
        context.arc(x, getLaneY(stage, lane), size, 0, Math.PI * 2);
        context.fillStyle =
          game.held[lane] || pop > 0.5 ? COLORS.line : COLORS.ink;
        context.fill();
        context.strokeStyle = COLORS.tap;
        context.lineWidth = 4 + pop * 5;
        context.stroke();
      });
    });
    context.globalAlpha = 1;
  }

  private drawNotes(
    context: CanvasRenderingContext2D,
    stage: Stage,
    game: Game,
    time_s: number,
  ) {
    // The next ones are drawn last, over the ones behind them.
    for (let i = game.level.notes.length - 1; i >= 0; i--) {
      const note = game.level.notes[i];
      if (note.time_s - time_s > 3) continue;
      const targets = game.by_note[i];
      const next = targets.find(({ judgement }) => !judgement);
      if (!next) continue;

      const color = getColor(note);
      const bar_x = getBarX(stage, note.side);
      const y = getLaneY(stage, next.lane);
      const x = getEnemyX(stage, note.side, next.time_s, time_s);
      const is_started = targets[0].judgement !== null;
      const ring = (ring_x: number, ring_y: number) => {
        const left_s = next.time_s - time_s;
        const size = getRingRadius(note.type, left_s) * this.figure_scale;
        drawRing(context, ring_x, ring_y, size, left_s);
      };

      if (note.type === "tap" && note.is_linked && note.lane === "top") {
        context.strokeStyle = COLORS.tap;
        context.lineWidth = 8;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x, y + LANE_GAP);
        context.stroke();
      }

      if (note.type === "hold") {
        const from_x = is_started
          ? bar_x
          : getEnemyX(stage, note.side, note.time_s, time_s);
        const end_x = getEnemyX(stage, note.side, note.end_s, time_s);
        const is_still = this.is_motion_reduced;
        const charge = is_started
          ? getCharge(targets[0].judged_s, note.end_s, time_s)
          : null;
        drawTrail(context, { from_x, end_x, y }, charge, time_s, is_still);
        if (charge !== null) {
          const is_double = Object.keys(getCharges(game, time_s)).length > 1;
          const beat = (time_s * game.level.bpm) / 60;
          const look = { time_s, beat, is_double, is_still };
          drawCharge(context, { x: from_x, y }, charge, look);
        }
        drawStar(context, end_x, y, 30 + 10 * (charge ?? 0), COLORS.hot);
        // It struggles more and more, and swells.
        const age_s = time_s - targets[0].judged_s;
        const crush = charge === null || is_still ? 0 : getPop(age_s);
        const shiver = is_still ? 0 : (charge ?? 0) * 5;
        const swell = 1 + 0.3 * (charge ?? 0);
        context.save();
        context.translate(
          from_x + Math.sin(time_s * 97) * shiver,
          y + Math.sin(time_s * 83) * shiver * 0.6,
        );
        context.scale(swell * (1 - crush * 0.4), swell * (1 + crush * 0.3));
        this.drawEnemy(context, note, 0, 0, crush > 0.3 ? COLORS.tap : color);
        context.restore();
        ring(is_started ? end_x : from_x, y);
      } else if (note.type === "bounce" && is_started) {
        // Up in the air between its two hits.
        const total_s = note.second_s - targets[0].judged_s;
        const t = Math.min(1, (time_s - targets[0].judged_s) / total_s);
        const from_y = getLaneY(stage, note.lane);
        const sign = note.side === "right" ? 1 : -1;
        const arc_x = bar_x + sign * Math.sin(t * Math.PI) * 130;
        const arc_y = from_y + (y - from_y) * t - Math.sin(t * Math.PI) * 90;
        this.drawEnemy(context, note, arc_x, arc_y, color, t * 9);
        ring(bar_x, y);
      } else if (note.type === "series") {
        note.hits_s.slice(next.step + (is_started ? 0 : 1)).forEach((hit_s) => {
          const hit_x = getEnemyX(stage, note.side, hit_s, time_s);
          context.fillStyle = color;
          context.fillRect(hit_x - 11, y - 11, 22, 22);
        });
        const body_x = is_started ? bar_x : x;
        this.drawEnemy(context, note, body_x, y, color);
        ring(body_x, y);
      } else if (note.type === "giant") {
        const start_x = getEnemyX(stage, note.side, note.time_s, time_s);
        const is_here = time_s >= note.time_s;
        const hits = game.giant_hits[i] ?? 0;
        const giant_x = is_here ? bar_x : start_x;
        this.drawEnemy(context, note, giant_x, y, color);
        // What is left of it.
        context.fillStyle = COLORS.hot;
        const left = 1 - hits / note.hits_needed;
        context.fillRect(giant_x - 40, y - LANE_GAP / 2 - 75, 80 * left, 10);
      } else {
        const is_hot =
          note.type !== "trap" && Math.abs(next.time_s - time_s) < HOT_S;
        this.drawEnemy(context, note, x, y, is_hot ? COLORS.hot : color);
        if (note.type !== "trap") ring(x, y);
      }
    }
  }

  private drawPassing(
    context: CanvasRenderingContext2D,
    stage: Stage,
    time_s: number,
  ) {
    this.passing = this.passing.filter(
      ({ from_s }) => time_s - from_s < PASS_S,
    );
    this.passing.forEach(({ note, lane, target_s, from_s }) => {
      const x = getEnemyX(stage, note.side, target_s, time_s);
      context.globalAlpha = 0.6 * (1 - (time_s - from_s) / PASS_S);
      this.drawEnemy(context, note, x, getLaneY(stage, lane), getColor(note));
      context.globalAlpha = 1;
    });
  }

  private drawHero(
    context: CanvasRenderingContext2D,
    stage: Stage,
    game: Game,
    time_s: number,
  ) {
    const swing = Math.max(0, 1 - (time_s - this.swing.from_s) / SWING_S);
    const lane = getHeroLane(game, time_s);
    const sign = this.facing === "right" ? 1 : -1;
    const y = getLaneY(stage, lane) + FOOT_OFFSET - 44;
    const is_hurt = time_s - this.hurt_s < 0.3;
    const hurt = this.is_motion_reduced
      ? 0
      : getPop((time_s - this.hurt_s) * (POP_S / HURT_POSE_S));
    if (this.drawHeroSprite(context, stage, game, time_s)) return;

    const bend = this.getBend(game, time_s);
    // Braced against the enemy while it holds one, shaking more and more.
    const charge = getCharges(game, time_s)[lane];
    const brace = charge === undefined || is_hurt ? 0 : 1;
    const shiver =
      brace && !this.is_motion_reduced
        ? Math.sin(time_s * 91) * (1 + 3 * (charge ?? 0))
        : 0;
    if (!this.is_motion_reduced) {
      const swing_y = getLaneY(stage, this.swing.lane);
      const age_s = time_s - this.swing.from_s;
      drawSwoosh(context, stage.hero_x, swing_y, sign, age_s, COLORS.tap);
    }

    context.save();
    // From the feet, so that they stay in place when the knees bend.
    context.translate(
      stage.hero_x + sign * (swing * 22 - hurt * 26) + shiver,
      y + 44,
    );
    context.scale(
      sign * (1 + bend / 2) * this.figure_scale,
      (1 - bend) * this.figure_scale,
    );
    context.translate(0, -44);
    context.rotate(Math.max(swing * 0.25, brace * 0.3) - hurt * 0.35);
    context.strokeStyle = COLORS.ink;
    context.lineWidth = 6;
    const drawFist = (x: number, fist_y: number) => {
      context.fillStyle = COLORS.tap;
      context.beginPath();
      context.arc(x, fist_y, 14, 0, Math.PI * 2);
      context.stroke();
      context.fill();
    };
    context.fillStyle = is_hurt ? COLORS.series : COLORS.hero;
    context.beginPath();
    context.roundRect(-24, -44, 48, 88, 24);
    context.stroke();
    context.fill();
    // Both fists up on guard. The front one goes out for a hit.
    drawFist(14 + brace * 30, 2 + bend * 60);
    drawFist(
      32 + Math.max(swing * 34, brace * 28),
      -12 + swing * 8 + bend * 60,
    );
    context.restore();
  }

  private getHeroPose(game: Game, time_s: number): HeroPose {
    if (time_s >= this.hurt_s && time_s - this.hurt_s < HURT_POSE_S)
      return "hurt";
    const is_holding = game.targets.some(
      ({ kind, judgement, note_index }) =>
        kind === "release" &&
        !judgement &&
        game.by_note[note_index][0].judgement !== null &&
        game.by_note[note_index][0].judgement !== "miss",
    );
    if (time_s - this.swing.from_s < HIT_POSE_S) {
      return this.swing.lane === "top" ? "high" : "low";
    }
    if (is_holding) return "hold";
    return "guard";
  }

  /** On guard, the knees bend on the beat and the feet stay on the ground. */
  private getBend(game: Game, time_s: number) {
    if (this.is_motion_reduced || this.getHeroPose(game, time_s) !== "guard") {
      return 0;
    }
    const beat = (time_s * game.level.bpm) / 60;
    return 0.05 * Math.cos(beat * Math.PI) ** 2;
  }

  /** Returns false when there is no picture to draw. */
  private drawHeroSprite(
    context: CanvasRenderingContext2D,
    stage: Stage,
    game: Game,
    time_s: number,
  ) {
    if (!this.art) return false;
    const { hero } = this.art;
    const pose = this.getHeroPose(game, time_s);
    const frames = getFrames(hero, pose);
    const beat = (time_s * game.level.bpm) / 60;
    // Two pictures per beat, so that the guard follows the music.
    const step = this.is_motion_reduced ? 0 : Math.floor(Math.max(0, beat) * 2);
    const frame: Frame = frames[step % frames.length];
    const image = this.images.get(frame.src);
    if (!image) return false;

    const sign = this.facing === "right" ? 1 : -1;
    const scale =
      (this.figure_scale * HERO_HEIGHT) / hero.poses.guard[0].height;
    const swing = Math.max(0, 1 - (time_s - this.swing.from_s) / SWING_S);
    const bend = this.getBend(game, time_s);
    const y = getLaneY(stage, getHeroLane(game, time_s)) + FOOT_OFFSET;

    context.save();
    context.translate(stage.hero_x + sign * swing * 18, y);
    context.scale(sign * scale * (1 + bend / 2), scale * (1 - bend));
    context.drawImage(
      image,
      -frame.body_x,
      -frame.foot_y,
      frame.width,
      frame.height,
    );
    context.restore();
    return true;
  }

  private drawFlying(context: CanvasRenderingContext2D, time_s: number) {
    this.flying = this.flying.filter(({ from_s }) => time_s - from_s < FLY_S);
    this.flying.forEach(({ x, y, sign, from_s, note, judgement, force }) => {
      const age_s = time_s - from_s;
      if (this.is_motion_reduced) return;
      // Crushed on the spot for an instant: that is what gives it weight.
      const is_stopped = age_s < HIT_STOP_S;
      const flight = getFlight(
        Math.max(0, age_s - HIT_STOP_S),
        judgement,
        force,
      );
      const color =
        is_stopped && judgement !== "good" ? COLORS.tap : getColor(note);
      context.save();
      context.globalAlpha = Math.min(1, 2.5 * (1 - age_s / FLY_S));
      context.translate(x + sign * flight.x, y + flight.y);
      if (is_stopped) context.scale(0.72, 1.25);
      this.drawEnemy(context, note, 0, 0, color, flight.angle);
      context.restore();
    });
  }

  private drawLabels(
    context: CanvasRenderingContext2D,
    stage: Stage,
    time_s: number,
  ) {
    this.labels = this.labels.filter(({ from_s }) => time_s - from_s < LABEL_S);
    this.labels.forEach(({ text, lane, from_s, color, size }) => {
      const t = (time_s - from_s) / LABEL_S;
      // A little towards the notes: whole on a phone, where the hero is aside.
      const x = stage.hero_x + stage.pan * 28;
      context.globalAlpha = Math.min(1, 3 * (1 - t));
      const pop = this.is_motion_reduced ? 0 : getPop(time_s - from_s);
      context.font = `italic 800 ${size * (1 + pop * 0.35)}px Lexend, sans-serif`;
      context.textAlign = "center";
      context.lineWidth = 8;
      context.lineJoin = "round";
      context.strokeStyle = COLORS.ink;
      context.fillStyle = color;
      // Outside of the lanes: the life and the combo are between them.
      const y =
        lane === "bottom"
          ? getLaneY(stage, lane) + 84 + t * 10
          : getLaneY(stage, lane) - (this.art ? 122 : 78) - t * 14;
      context.strokeText(text, x, y);
      context.fillText(text, x, y);
      context.globalAlpha = 1;
    });
  }
}

/** Where the camera shows a point halfway between the lanes. */
const getAimed = (stage: Stage, camera: Camera, x: number) => {
  const pivot_x = stage.hero_x + BAR_OFFSET * stage.pan;
  const distance = (x - pivot_x) * camera.zoom;
  return {
    x: pivot_x + camera.x + distance * Math.cos(camera.angle),
    y:
      stage.ground_y -
      LANE_GAP / 2 +
      camera.y +
      distance * Math.sin(camera.angle),
  };
};

/** Turns around the middle of the strike circles, which hardly move. */
const aim = (
  context: CanvasRenderingContext2D,
  stage: Stage,
  camera: Camera,
) => {
  const x = stage.hero_x + BAR_OFFSET * stage.pan;
  const y = stage.ground_y - LANE_GAP / 2;
  context.translate(x + camera.x, y + camera.y);
  context.rotate(camera.angle);
  context.scale(camera.zoom, camera.zoom);
  context.translate(-x, -y);
};

const getColor = (note: Note) =>
  note.type === "giant" ? COLORS.series : COLORS[note.type];

const drawRing = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  left_s: number,
) => {
  if (left_s > RING_S || left_s < -0.13) return;
  context.strokeStyle = Math.abs(left_s) < HOT_S ? COLORS.hot : COLORS.tap;
  context.lineWidth = 5;
  context.beginPath();
  context.arc(x, y, size, 0, Math.PI * 2);
  context.stroke();
};

const drawPolygon = (
  context: CanvasRenderingContext2D,
  points: number,
  radius: (i: number) => number,
) => {
  context.beginPath();
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2 - Math.PI / 2;
    context.lineTo(Math.cos(angle) * radius(i), Math.sin(angle) * radius(i));
  }
  context.closePath();
};

const drawStar = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
) => {
  context.save();
  context.translate(x, y);
  drawPolygon(context, 10, (i) => (i % 2 ? size / 2 : size));
  context.fillStyle = color;
  context.strokeStyle = COLORS.ink;
  context.lineWidth = 5;
  context.stroke();
  context.fill();
  context.restore();
};

/** One outline per kind, so that colour is never the only difference. */
const drawShape = (
  context: CanvasRenderingContext2D,
  note: Note,
  x: number,
  y: number,
  color: string,
  angle = 0,
) => {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  if (note.type === "tap" || note.type === "hold") {
    context.beginPath();
    context.arc(0, 0, STRIKE_RADIUS, 0, Math.PI * 2);
  } else if (note.type === "bounce") {
    drawPolygon(context, 6, () => RADIUS);
  } else if (note.type === "trap") {
    drawPolygon(context, 3, () => RADIUS + 4);
  } else {
    const height = note.type === "giant" ? LANE_GAP + 110 : 96;
    const width = note.type === "giant" ? 100 : 80;
    context.beginPath();
    context.roundRect(-width / 2, -height / 2, width, height, 14);
  }
  context.fillStyle = color;
  context.strokeStyle = COLORS.ink;
  context.lineWidth = 6;
  context.stroke();
  context.fill();
  context.restore();
};
