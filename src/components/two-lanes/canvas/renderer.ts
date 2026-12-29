import { getAccuracy, getHeroLane } from "@/lib/two-lanes/engine";
import { Game, GameEvent, Lane, Note, Side } from "@/lib/two-lanes/types";
import { Art, Frame, getFrames, HeroPose, Images } from "./sprites";
import { getBarX, getEnemyX, getLaneY, getStage, LANE_GAP, Stage } from "./stage";

// Simple shapes, drawn for everything that has no picture in the art.
const COLORS = {
  sky: "#10131f",
  far: "#1a2032",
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

/** Long before any game. */
const NEVER_S = -99;
const HOT_S = 0.12;
const RING_S = 0.7;
const FLY_S = 0.6;
const LABEL_S = 0.55;
const SWING_S = 0.16;
const SHAKE_S = 0.18;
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

type Flying = { x: number; y: number; sign: number; from_s: number; note: Note };
type Label = { text: string; lane: Lane | null; from_s: number; color: string };

export type Labels = Record<"perfect" | "great" | "good" | "miss" | "dodge", string>;

export class Renderer {
  private flying: Flying[] = [];
  private labels: Label[] = [];
  private swing: { from_s: number; lane: Lane } = { from_s: NEVER_S, lane: "bottom" };
  private hurt_s = NEVER_S;
  private shake_s = NEVER_S;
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
    this.labels = [];
    this.facing = "right";
    this.hurt_s = this.shake_s = this.swing.from_s = NEVER_S;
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
    const frame = this.getEnemyFrame(note);
    const image = frame && this.images.get(frame.src);
    if (!image) return drawShape(context, note, x, y, color, angle);
    const height = ENEMY_HEIGHT[note.type];
    const width = (height * frame.width) / frame.height;
    context.save();
    context.translate(x, y);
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
    events.forEach((event) => {
      if (event.type === "swing") {
        this.swing = { from_s: event.time_s, lane: event.lane };
        return;
      }
      if (event.type === "giant-hit") {
        this.swing = { from_s: event.time_s, lane: event.lane };
        this.shake_s = event.time_s;
        this.facing = game.level.notes[event.note_index].side;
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
          text: delta_ms === null ? word : `${word} ${sign}${Math.abs(delta_ms)}`,
          lane: target.lane,
          from_s: time_s,
          color: judgement === "miss" ? COLORS.series : COLORS.hot,
        },
      ];
      if (judgement === "miss") {
        this.hurt_s = time_s;
        return;
      }
      if (is_dodge) return;

      this.facing = note.side;
      this.shake_s = time_s;
      if (target.kind === "press") {
        const lane = target.lane ?? (target.step % 2 ? "top" : "bottom");
        this.swing = { from_s: time_s, lane };
      }
      const is_beaten = target.step === game.by_note[target.note_index].length - 1;
      if (is_beaten) {
        const stage = getStage(game.level, time_s, this.getScreen());
        this.flying.push({
          x: getBarX(stage, note.side),
          y: getLaneY(stage, target.lane),
          sign: note.side === "right" ? 1 : -1,
          from_s: time_s,
          note,
        });
      }
    });
  }

  draw(game: Game, time_s: number) {
    const context = this.canvas.getContext("2d");
    if (!context) return;
    const screen = this.getScreen();
    const stage = getStage(game.level, time_s, screen);
    const beat = (time_s * game.level.bpm) / 60;
    const pulse = this.is_motion_reduced ? 0 : 1 - (((beat % 1) + 1) % 1);

    context.setTransform(screen.ratio, 0, 0, screen.ratio, 0, 0);
    context.fillStyle = COLORS.sky;
    context.fillRect(0, 0, screen.width, screen.height);
    context.scale(stage.scale, stage.scale);

    const shake = 1 - (time_s - this.shake_s) / SHAKE_S;
    if (shake > 0 && shake <= 1 && !this.is_motion_reduced) {
      context.translate(Math.sin(time_s * 90) * 5 * shake, 4 * shake);
    }

    this.drawBackdrop(context, stage, pulse);
    this.drawBars(context, stage, game);
    this.drawNotes(context, stage, game, time_s);
    this.drawHero(context, stage, game, time_s);
    this.drawFlying(context, time_s);
    this.drawLabels(context, stage, time_s);

    context.setTransform(screen.ratio, 0, 0, screen.ratio, 0, 0);
    drawHud(context, screen, game);
  }

  private drawBackdrop(
    context: CanvasRenderingContext2D,
    stage: Stage,
    pulse: number,
  ) {
    context.fillStyle = COLORS.far;
    const count = Math.ceil(stage.width / 140) + 2;
    for (let i = 0; i < count; i++) {
      const height = 150 + ((i * 67) % 130) + pulse * 10;
      context.fillRect(i * 140, stage.ground_y + 50 - height, 96, height);
    }
    context.fillStyle = COLORS.ink;
    context.fillRect(0, stage.ground_y + 50, stage.width, stage.height);
  }

  private drawBars(context: CanvasRenderingContext2D, stage: Stage, game: Game) {
    (["right", "left"] as const).forEach((side) => {
      context.globalAlpha = side === "right" ? 1 : stage.duo;
      const x = getBarX(stage, side);
      context.strokeStyle = COLORS.line;
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(x, stage.ground_y - LANE_GAP - 80);
      context.lineTo(x, stage.ground_y + 60);
      context.stroke();
      (["top", "bottom"] as const).forEach((lane) => {
        context.beginPath();
        context.arc(x, getLaneY(stage, lane), RADIUS - 6, 0, Math.PI * 2);
        context.fillStyle = game.held[lane] ? COLORS.line : COLORS.ink;
        context.fill();
        context.strokeStyle = COLORS.tap;
        context.lineWidth = 4;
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
        context.fillStyle = color;
        context.fillRect(Math.min(from_x, end_x), y - 11, Math.abs(end_x - from_x), 22);
        drawStar(context, end_x, y, 30, COLORS.hot);
        this.drawEnemy(context, note, from_x, y, color);
        drawRing(context, is_started ? end_x : from_x, y, next.time_s - time_s);
      } else if (note.type === "bounce" && is_started) {
        // Up in the air between its two hits.
        const total_s = note.second_s - targets[0].judged_s;
        const t = Math.min(1, (time_s - targets[0].judged_s) / total_s);
        const from_y = getLaneY(stage, note.lane);
        const sign = note.side === "right" ? 1 : -1;
        const arc_x = bar_x + sign * Math.sin(t * Math.PI) * 130;
        const arc_y = from_y + (y - from_y) * t - Math.sin(t * Math.PI) * 90;
        this.drawEnemy(context, note, arc_x, arc_y, color, t * 9);
        drawRing(context, bar_x, y, next.time_s - time_s);
      } else if (note.type === "series") {
        note.hits_s.slice(next.step + (is_started ? 0 : 1)).forEach((hit_s) => {
          const hit_x = getEnemyX(stage, note.side, hit_s, time_s);
          context.fillStyle = color;
          context.fillRect(hit_x - 11, y - 11, 22, 22);
        });
        const body_x = is_started ? bar_x : x;
        this.drawEnemy(context, note, body_x, y, color);
        drawRing(context, body_x, y, next.time_s - time_s);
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
        if (note.type !== "trap") drawRing(context, x, y, next.time_s - time_s);
      }
    }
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
    if (this.drawHeroSprite(context, stage, game, time_s)) return;

    const bend = this.getBend(game, time_s);

    context.save();
    // From the feet, so that they stay in place when the knees bend.
    context.translate(stage.hero_x + sign * swing * 22, y + 44);
    context.scale(sign * (1 + bend / 2), 1 - bend);
    context.translate(0, -44);
    context.rotate(swing * 0.25);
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
    drawFist(14, 2 + bend * 60);
    drawFist(32 + swing * 34, -12 + swing * 8 + bend * 60);
    context.restore();
  }

  private getHeroPose(game: Game, time_s: number): HeroPose {
    if (time_s >= this.hurt_s && time_s - this.hurt_s < HURT_POSE_S) return "hurt";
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
    const scale = HERO_HEIGHT / hero.poses.guard[0].height;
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
    this.flying.forEach(({ x, y, sign, from_s, note }) => {
      const age_s = time_s - from_s;
      const t = age_s / FLY_S;
      context.globalAlpha = 1 - t;
      context.strokeStyle = COLORS.hot;
      context.lineWidth = 10 * (1 - t);
      context.beginPath();
      context.arc(x, y, RADIUS + t * 90, 0, Math.PI * 2);
      context.stroke();
      if (!this.is_motion_reduced) {
        const fly_x = x + sign * age_s * 900;
        const fly_y = y - age_s * 620 + age_s * age_s * 900;
        this.drawEnemy(context, note, fly_x, fly_y, getColor(note), age_s * 14);
      }
      context.globalAlpha = 1;
    });
  }

  private drawLabels(
    context: CanvasRenderingContext2D,
    stage: Stage,
    time_s: number,
  ) {
    this.labels = this.labels.filter(({ from_s }) => time_s - from_s < LABEL_S);
    this.labels.forEach(({ text, lane, from_s, color }) => {
      const t = (time_s - from_s) / LABEL_S;
      const x = stage.hero_x;
      context.globalAlpha = Math.min(1, 3 * (1 - t));
      context.font = "italic 800 30px Lexend, sans-serif";
      context.textAlign = "center";
      context.lineWidth = 8;
      context.lineJoin = "round";
      context.strokeStyle = COLORS.ink;
      context.fillStyle = color;
      const y = getLaneY(stage, lane) - (this.art ? 122 : 78) - t * 14;
      context.strokeText(text, x, y);
      context.fillText(text, x, y);
      context.globalAlpha = 1;
    });
  }
}

const getColor = (note: Note) =>
  note.type === "giant" ? COLORS.series : COLORS[note.type];

const drawRing = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  left_s: number,
) => {
  if (left_s > RING_S || left_s < -0.13) return;
  const size = RADIUS + 8 + Math.max(0, left_s / RING_S) * 60;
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
    context.arc(0, 0, RADIUS - 6, 0, Math.PI * 2);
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

const drawHud = (
  context: CanvasRenderingContext2D,
  screen: { width: number; height: number },
  game: Game,
) => {
  const size = Math.max(15, Math.min(26, screen.height / 22, screen.width / 24));
  const width = Math.min(320, screen.width * 0.44);
  const x = (screen.width - width) / 2;
  context.fillStyle = COLORS.ink;
  context.fillRect(x - 3, 17, width + 6, 16);
  context.fillStyle = game.life > 30 ? COLORS.hero : COLORS.series;
  context.fillRect(x, 20, (width * game.life) / 100, 10);

  const y = screen.height - size;
  context.fillStyle = COLORS.tap;
  context.font = `italic 800 ${size}px Lexend, sans-serif`;
  context.textAlign = "left";
  context.fillText(`x${game.combo}`, size, y);
  context.textAlign = "center";
  const score = String(Math.round(game.score)).padStart(7, "0");
  context.fillText(score, screen.width / 2, y);
  context.textAlign = "right";
  context.fillText(`${getAccuracy(game).toFixed(1)}%`, screen.width - size, y);
};
