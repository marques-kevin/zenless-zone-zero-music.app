import React from "react";
import clsx from "clsx";

/** Refs of the parts that the game loop moves. */
type Moving = React.MutableRefObject<Array<SVGGElement | null>>;

/** Fixed part of a woofer: its frame. The rest moves, see `Woofers`. */
const Cone: React.FC<{ cx: number; cy: number; r: number }> = ({
  cx,
  cy,
  r,
}) => (
  <g>
    <circle cx={cx} cy={cy + r * 0.1} r={r * 1.12} fill="#000" opacity="0.4" />
    <circle cx={cx} cy={cy} r={r} fill="url(#rhythm-rave-ring)" />
    <circle cx={cx} cy={cy} r={r * 0.88} fill="#14070d" />
    {[45, 135, 225, 315].map((angle) => (
      <circle
        key={angle}
        cx={cx}
        cy={cy - r * 0.94}
        r={r * 0.035}
        fill="#1d0b10"
        transform={`rotate(${angle} ${cx} ${cy})`}
      />
    ))}
  </g>
);

type Point = { cx: number; cy: number; r: number };
type Cabinet = {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Width of the visible side, negative when it is on the left. */
  side: number;
  /** Position from the top and radius, both as a ratio. */
  cones: Array<[number, number]>;
};

const conesOf = ({ x, y, w, h, cones }: Cabinet): Point[] =>
  cones.map(([top, size]) => ({ cx: x + w / 2, cy: y + h * top, r: w * size }));

const Speaker: React.FC<{ cabinet: Cabinet }> = ({ cabinet }) => {
  const { x, y, w, h, side } = cabinet;
  const edge = side > 0 ? x + w : x;

  return (
    <g>
      <path d={`M${edge} ${y}l${side} 16V${y + h}H${edge}Z`} fill="#1f0a16" />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={6}
        fill="url(#rhythm-rave-cabinet)"
      />
      <rect
        x={x + 9}
        y={y + 9}
        width={w - 18}
        height={h - 18}
        rx={4}
        fill="#000"
        fillOpacity="0.16"
        stroke="#1a0810"
        strokeOpacity="0.7"
        strokeWidth="3"
      />
      <path
        d={`M${x + 4} ${y + 2}H${x + w - 4}`}
        stroke="#ffb199"
        strokeOpacity="0.55"
        strokeWidth="3"
      />
      {conesOf(cabinet).map((cone) => (
        <Cone key={cone.cy} {...cone} />
      ))}
    </g>
  );
};

const Barrel: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  tone: "warm" | "cold";
}> = ({ x, y, w, h, tone }) => (
  <g>
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      fill={`url(#rhythm-rave-barrel-${tone})`}
    />
    {[36, 54, 72, 176, 194, 212].map((top) => (
      <g key={top} fill="none">
        <path
          d={`M${x} ${y + top}q${w / 2} 14 ${w} 0`}
          stroke={tone === "warm" ? "#ffb08a" : "#b9c3e6"}
          strokeOpacity="0.3"
          strokeWidth="3"
        />
        <path
          d={`M${x} ${y + top + 5}q${w / 2} 14 ${w} 0`}
          stroke="#000"
          strokeOpacity="0.4"
          strokeWidth="5"
        />
      </g>
    ))}
  </g>
);

/** Drawn in a box of 430 by 290, from its top left corner. */
const Boombox: React.FC<{ x: number; y: number; scale?: number }> = ({
  x,
  y,
  scale = 1,
}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path
      d="M34 92V14Q34 6 42 6H388Q396 6 396 14V92"
      fill="none"
      stroke="#4a2629"
      strokeWidth="16"
    />
    <path
      d="M34 90V12Q34 4 42 4H388Q396 4 396 12V90"
      fill="none"
      stroke="#c98f74"
      strokeWidth="7"
    />
    <rect
      x="-8"
      y="86"
      width="446"
      height="212"
      rx="16"
      fill="#1a0610"
      fillOpacity="0.5"
    />
    {[70, 108, 146].map((left) => (
      <rect
        key={left}
        x={left}
        y="60"
        width="26"
        height="18"
        rx="3"
        fill="#7d4640"
      />
    ))}
    {[270, 292, 314, 336].map((left, i) => (
      <rect
        key={left}
        x={left}
        y="66"
        width="18"
        height="12"
        rx="2"
        fill={i === 3 ? "#e83e6f" : "#5b3033"}
      />
    ))}
    <rect
      y="74"
      width="430"
      height="216"
      rx="14"
      fill="url(#rhythm-rave-radio)"
    />
    <path d="M12 77H418" stroke="#ffe9cf" strokeOpacity="0.9" strokeWidth="3" />
    <rect x="16" y="90" width="398" height="36" rx="6" fill="#3a1c22" />
    <circle cx="42" cy="108" r="13" fill="url(#rhythm-rave-cap)" />
    <rect x="72" y="97" width="264" height="22" rx="3" fill="#ffcf8f" />
    <path
      d="M84 108H326"
      stroke="#7a3f35"
      strokeWidth="9"
      strokeDasharray="2 10"
    />
    <path d="M176 97V119" stroke="#e11d48" strokeWidth="3" />
    {["#a3e635", "#a3e635", "#fbbf24"].map((color, i) => (
      <circle key={i} cx={356 + i * 18} cy="108" r="5" fill={color} />
    ))}
    {[82, 348].map((cx) => (
      <g key={cx}>
        <circle cx={cx} cy="212" r="66" fill="#3a1c22" />
        <circle cx={cx} cy="209" r="62" fill="url(#rhythm-rave-ring)" />
        <circle cx={cx} cy="209" r="52" fill="url(#rhythm-rave-grille)" />
        {[42, 30, 18].map((r) => (
          <circle
            key={r}
            cx={cx}
            cy="209"
            r={r}
            fill="none"
            stroke="#1d0b10"
            strokeOpacity="0.5"
            strokeWidth="4"
            strokeDasharray="3 4"
          />
        ))}
      </g>
    ))}
    <rect x="164" y="142" width="102" height="66" rx="7" fill="#3a1c22" />
    <rect x="172" y="150" width="86" height="50" rx="4" fill="#9a5a4a" />
    <rect x="184" y="160" width="62" height="28" rx="14" fill="#2a1218" />
    {[198, 232].map((cx) => (
      <circle
        key={cx}
        cx={cx}
        cy="174"
        r="9"
        fill="#ffd9ae"
        stroke="#7a3f35"
        strokeWidth="3"
      />
    ))}
    {[166, 187, 208, 229, 250].map((left, i) => (
      <rect
        key={left}
        x={left}
        y="224"
        width="16"
        height="20"
        rx="3"
        fill={i === 3 ? "#e83e6f" : "#4a2629"}
      />
    ))}
  </g>
);

/** A cone of light from the ceiling. */
const Spot: React.FC<{
  from: [number, number];
  to: [number, number];
  spread: number;
  color: "pink" | "violet";
}> = ({ from: [x1, y1], to: [x2, y2], spread, color }) => (
  <path
    d={`M${x1 - 10} ${y1}H${x1 + 10}L${x2 + spread} ${y2}H${x2 - spread}Z`}
    fill={`url(#rhythm-rave-spot-${color})`}
  />
);

const DEFS = (
  <defs>
    <radialGradient id="rhythm-rave-wall" cx="50%" cy="32%" r="70%">
      <stop offset="0" stopColor="#f0316f" />
      <stop offset="0.4" stopColor="#a5164f" />
      <stop offset="0.75" stopColor="#4b0c34" />
      <stop offset="1" stopColor="#1d0620" />
    </radialGradient>
    <linearGradient id="rhythm-rave-cabinet" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0" stopColor="#a4473f" />
      <stop offset="0.5" stopColor="#6d2733" />
      <stop offset="1" stopColor="#2c0f1f" />
    </linearGradient>
    <linearGradient id="rhythm-rave-ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#e6b395" />
      <stop offset="0.5" stopColor="#7c4a45" />
      <stop offset="1" stopColor="#33181d" />
    </linearGradient>
    <radialGradient id="rhythm-rave-cone" cx="50%" cy="50%" r="50%">
      <stop offset="0" stopColor="#1a0a10" />
      <stop offset="0.55" stopColor="#4a262b" />
      <stop offset="0.9" stopColor="#8a564f" />
      <stop offset="1" stopColor="#4a262b" />
    </radialGradient>
    <radialGradient id="rhythm-rave-cap" cx="35%" cy="28%" r="75%">
      <stop offset="0" stopColor="#ecb79b" />
      <stop offset="1" stopColor="#3c1c20" />
    </radialGradient>
    <linearGradient id="rhythm-rave-radio" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ffd9ae" />
      <stop offset="0.3" stopColor="#d79a78" />
      <stop offset="1" stopColor="#84493f" />
    </linearGradient>
    <radialGradient id="rhythm-rave-grille" cx="40%" cy="30%" r="75%">
      <stop offset="0" stopColor="#a8705c" />
      <stop offset="1" stopColor="#45211f" />
    </radialGradient>
    <linearGradient id="rhythm-rave-barrel-warm" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#3d0f18" />
      <stop offset="0.28" stopColor="#d4472e" />
      <stop offset="0.5" stopColor="#a52f29" />
      <stop offset="1" stopColor="#2e0b14" />
    </linearGradient>
    <linearGradient id="rhythm-rave-barrel-cold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#1f1433" />
      <stop offset="0.28" stopColor="#7565ad" />
      <stop offset="0.5" stopColor="#4e4380" />
      <stop offset="1" stopColor="#170d26" />
    </linearGradient>
    <linearGradient id="rhythm-rave-table" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ef6a52" />
      <stop offset="0.25" stopColor="#a52f34" />
      <stop offset="1" stopColor="#4d1220" />
    </linearGradient>
    <radialGradient id="rhythm-rave-vignette" cx="50%" cy="40%" r="75%">
      <stop offset="0.45" stopColor="#10031a" stopOpacity="0" />
      <stop offset="1" stopColor="#10031a" stopOpacity="0.8" />
    </radialGradient>
    <linearGradient id="rhythm-rave-floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#10031a" stopOpacity="0" />
      <stop offset="1" stopColor="#10031a" stopOpacity="0.85" />
    </linearGradient>
    <linearGradient id="rhythm-rave-top" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#10031a" stopOpacity="0.75" />
      <stop offset="1" stopColor="#10031a" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="rhythm-rave-spot-pink" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ffd0dc" stopOpacity="0.55" />
      <stop offset="1" stopColor="#ff7aa5" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="rhythm-rave-spot-violet" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#e2d4ff" stopOpacity="0.6" />
      <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
    </linearGradient>
  </defs>
);

type Stage = {
  width: number;
  height: number;
  /** Shown for this orientation only. */
  className: string;
  cabinets: Cabinet[];
  /** Left end and top of the table that carries the radio, behind the discs. */
  table_x: number;
  table_y: number;
  props: React.ReactNode;
  spots: React.ReactNode;
};

const WIDE_STAGE: Stage = {
  width: 1280,
  height: 720,
  className: "portrait:hidden",
  table_x: 212,
  table_y: 336,
  cabinets: [
    {
      x: 232,
      y: 96,
      w: 176,
      h: 250,
      side: 22,
      cones: [
        [0.24, 0.17],
        [0.65, 0.35],
      ],
    },
    {
      x: 872,
      y: 70,
      w: 176,
      h: 276,
      side: -22,
      cones: [
        [0.2, 0.17],
        [0.6, 0.38],
      ],
    },
    {
      x: 16,
      y: 40,
      w: 188,
      h: 640,
      side: 26,
      cones: [
        [0.17, 0.4],
        [0.43, 0.4],
        [0.68, 0.4],
      ],
    },
    {
      x: 1076,
      y: 40,
      w: 188,
      h: 640,
      side: -26,
      cones: [
        [0.17, 0.4],
        [0.43, 0.4],
        [0.68, 0.4],
      ],
    },
  ],
  props: (
    <>
      <Barrel x={236} y={352} w={236} h={368} tone="cold" />
      <Barrel x={522} y={352} w={236} h={368} tone="warm" />
      <Barrel x={808} y={352} w={236} h={368} tone="warm" />
      <Boombox x={432} y={64} scale={0.96} />
    </>
  ),
  spots: (
    <>
      <Spot from={[300, -60]} to={[150, 560]} spread={150} color="violet" />
      <Spot from={[980, -60]} to={[1130, 560]} spread={150} color="pink" />
      <Spot from={[640, -80]} to={[640, 420]} spread={260} color="pink" />
    </>
  ),
};

const TALL_STAGE: Stage = {
  width: 720,
  height: 1440,
  className: "landscape:hidden",
  table_x: 40,
  table_y: 668,
  cabinets: [
    {
      x: -76,
      y: 210,
      w: 236,
      h: 900,
      side: 30,
      cones: [
        [0.09, 0.2],
        [0.29, 0.4],
        [0.57, 0.4],
      ],
    },
    {
      x: 560,
      y: 210,
      w: 236,
      h: 900,
      side: -30,
      cones: [
        [0.09, 0.2],
        [0.29, 0.4],
        [0.57, 0.4],
      ],
    },
  ],
  props: (
    <>
      <Barrel x={62} y={684} w={280} h={756} tone="cold" />
      <Barrel x={378} y={684} w={280} h={756} tone="warm" />
      <Boombox x={156} y={322} scale={0.95} />
    </>
  ),
  spots: (
    <>
      <Spot from={[190, -60]} to={[110, 900]} spread={190} color="violet" />
      <Spot from={[530, -60]} to={[610, 900]} spread={190} color="pink" />
      <Spot from={[360, -80]} to={[360, 700]} spread={230} color="pink" />
    </>
  ),
};

const STAGES = [WIDE_STAGE, TALL_STAGE];
const WOOFERS = STAGES.map(({ cabinets }) => cabinets.flatMap(conesOf));

const svg_class = "pointer-events-none absolute inset-0 h-full w-full";

const StageBackdrop: React.FC<{ stage: Stage }> = ({ stage }) => {
  const { width, height, table_x, table_y } = stage;
  const middle = width / 2;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid slice"
      className={clsx(svg_class, stage.className)}
    >
      <rect width={width} height={height} fill="url(#rhythm-rave-wall)" />
      {/* Paint on the wall: rays from behind the radio. */}
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          d={`M${middle} ${table_y - 130}l-${height * 0.1} -${height}h${height * 0.2}Z`}
          fill={i % 2 ? "#ff8a3d" : "#1d0620"}
          opacity={i % 2 ? 0.16 : 0.28}
          transform={`rotate(${i * 30 + 15} ${middle} ${table_y - 130})`}
        />
      ))}

      {stage.spots}
      {/* In the shadow of the table. */}
      <rect
        y={table_y}
        width={width}
        height={height - table_y}
        fill="#1d0620"
        opacity="0.75"
      />

      {stage.cabinets.map((cabinet) => (
        <Speaker key={cabinet.x} cabinet={cabinet} />
      ))}
      {stage.props}
      <rect
        x={table_x}
        y={table_y}
        width={width - 2 * table_x}
        height="26"
        rx="4"
        fill="url(#rhythm-rave-table)"
      />
      <rect
        x={table_x}
        y={table_y + 26}
        width={width - 2 * table_x}
        height="26"
        fill="#10031a"
        opacity="0.5"
      />

      <rect width={width} height={height} fill="url(#rhythm-rave-vignette)" />
      <rect
        y={height * 0.55}
        width={width}
        height={height * 0.45}
        fill="url(#rhythm-rave-floor)"
      />
      <rect width={width} height={height * 0.2} fill="url(#rhythm-rave-top)" />
    </svg>
  );
};

/**
 * Back of the stage, one drawing per orientation. Drawn once, it never changes
 * during a game: what moves is in `Woofers` and `Crowd`.
 */
export const Backdrop = React.memo(() => (
  <div aria-hidden>
    {/* Not in the drawings: a hidden one would hide its gradients too. */}
    <svg className="absolute h-0 w-0">{DEFS}</svg>
    {STAGES.map((stage) => (
      <StageBackdrop key={stage.className} stage={stage} />
    ))}
  </div>
));

/** Moving part of the speakers, each one drawn around its own centre. */
export const Woofers = React.memo(
  React.forwardRef<Array<SVGGElement | null>>((_, ref) => (
    <>
      {STAGES.map((stage, stage_index) => (
        <svg
          key={stage.className}
          aria-hidden
          viewBox={`0 0 ${stage.width} ${stage.height}`}
          preserveAspectRatio="xMidYMid slice"
          className={clsx(svg_class, stage.className)}
        >
          {WOOFERS[stage_index].map(({ cx, cy, r }, i) => (
            <g key={`${cx}-${cy}`} transform={`translate(${cx} ${cy})`}>
              <g
                ref={(element) => {
                  const offset = stage_index === 0 ? 0 : WOOFERS[0].length;
                  (ref as Moving).current[offset + i] = element;
                }}
              >
                <circle r={r * 0.8} fill="url(#rhythm-rave-cone)" />
                <circle r={r * 0.3} fill="url(#rhythm-rave-cap)" />
              </g>
            </g>
          ))}
        </svg>
      ))}
    </>
  )),
);

type Fan = {
  x: number;
  /** Raised for a row further back. */
  y?: number;
  scale: number;
  color: "blue" | "red" | "shadow";
  tilt: number;
};

const CROWDS: Array<{ width: number; className: string; fans: Fan[] }> = [
  {
    width: 1280,
    className: "portrait:hidden",
    fans: [
      { x: 70, scale: 1.05, color: "blue", tilt: 14 },
      { x: 360, scale: 0.92, color: "red", tilt: 40 },
      { x: 640, scale: 1.08, color: "blue", tilt: 22 },
      { x: 920, scale: 0.95, color: "blue", tilt: 10 },
      { x: 1215, scale: 1.1, color: "blue", tilt: 18 },
    ],
  },
  {
    width: 560,
    className: "landscape:hidden",
    fans: [
      { x: 150, y: -112, scale: 0.6, color: "shadow", tilt: 12 },
      { x: 290, y: -118, scale: 0.56, color: "shadow", tilt: 34 },
      { x: 425, y: -110, scale: 0.6, color: "shadow", tilt: 18 },
      { x: 40, scale: 0.84, color: "blue", tilt: 16 },
      { x: 262, scale: 0.78, color: "red", tilt: 40 },
      { x: 500, scale: 0.88, color: "blue", tilt: 12 },
    ],
  },
];

const FAN_COLORS = {
  blue: {
    light: "#8fa8d8",
    base: "#4c628f",
    dark: "#1b2142",
    scarf: "#a5741f",
    rim: "#ffc2a3",
  },
  shadow: {
    light: "#4b4a86",
    base: "#2c2856",
    dark: "#150e2e",
    scarf: "#1c1538",
    rim: "#c98bb0",
  },
  red: {
    light: "#ff7d4d",
    base: "#bb3223",
    dark: "#4a0f1f",
    scarf: "#3f7d2c",
    rim: "#ffd9a3",
  },
};

/**
 * The crowd, seen from behind and lit from the stage. The game loop moves each
 * fan on the beat.
 */
export const Crowd = React.memo(
  React.forwardRef<Array<SVGGElement | null>>((_, ref) => (
    <>
      <svg aria-hidden className="absolute h-0 w-0">
        <defs>
          {Object.entries(FAN_COLORS).map(([id, { light, base, dark }]) => (
            <linearGradient
              key={id}
              id={`rhythm-rave-fan-${id}`}
              gradientUnits="userSpaceOnUse"
              x1="0"
              y1="-220"
              x2="0"
              y2="40"
            >
              <stop offset="0" stopColor={light} />
              <stop offset="0.5" stopColor={base} />
              <stop offset="1" stopColor={dark} />
            </linearGradient>
          ))}
        </defs>
      </svg>
      {CROWDS.map((crowd, crowd_index) => (
        <svg
          key={crowd.className}
          aria-hidden
          viewBox={`0 0 ${crowd.width} 260`}
          preserveAspectRatio="xMidYMax slice"
          className={clsx(
            "pointer-events-none absolute inset-x-0 bottom-0 h-[32%] w-full overflow-visible",
            crowd.className,
          )}
        >
          {crowd.fans.map((fan, i) => (
            <g
              key={fan.x}
              ref={(element) => {
                const offset = crowd_index === 0 ? 0 : CROWDS[0].fans.length;
                (ref as Moving).current[offset + i] = element;
              }}
            >
              <g
                transform={`translate(${fan.x} ${270 + (fan.y ?? 0)}) scale(${fan.scale})`}
                fill={`url(#rhythm-rave-fan-${fan.color})`}
                stroke="#120a20"
                strokeWidth="4"
                strokeLinejoin="round"
              >
                <path
                  d="M-24 -96C-34 -150 -40 -222 -66 -222C-94 -222 -92 -150 -72 -88Z"
                  transform="rotate(-6 -48 -96)"
                />
                {/* This ear is folded, each fan its own way. */}
                <path
                  d="M24 -96C28 -150 34 -222 62 -222C92 -222 92 -150 72 -88Z"
                  transform={`rotate(${fan.tilt} 48 -96)`}
                />
                <path d="M-138 60C-150 -60 -86 -122 0 -122C86 -122 150 -60 138 60V200H-138Z" />
                <path
                  d="M-108 -62C-84 -98 -44 -114 0 -114C44 -114 84 -98 108 -62"
                  fill="none"
                  stroke={FAN_COLORS[fan.color].rim}
                  strokeOpacity="0.75"
                  strokeLinecap="round"
                />
                <path
                  d="M-139 4Q0 -58 139 4V60H-139Z"
                  fill={FAN_COLORS[fan.color].scarf}
                />
                <path
                  d="M-134 8Q0 -52 134 8"
                  fill="none"
                  stroke={FAN_COLORS[fan.color].rim}
                  strokeOpacity="0.4"
                  strokeWidth="3"
                />
              </g>
            </g>
          ))}
        </svg>
      ))}
    </>
  )),
);

// A flat line with a few bumps, like a sound wave.
const EDGE = `M0 28${[
  [90, 14],
  [170, 7],
  [560, 18],
  [640, 9],
  [710, 5],
  [1020, 14],
]
  .map(
    ([x, height]) =>
      `H${x}c18 0 20 -${height} 34 -${height}s16 ${height} 34 ${height}`,
  )
  .join("")}H1200`;

/** Glowing edge of the stage, in front of the crowd. */
export const StageEdge = React.memo(() => (
  <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0">
    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#10031a] to-transparent" />
    <svg
      viewBox="0 0 1200 40"
      preserveAspectRatio="none"
      className="absolute bottom-3 h-8 w-full md:bottom-6 md:h-10"
    >
      {[
        { width: 16, color: "#fb5f45", opacity: 0.18 },
        { width: 8, color: "#ff8a5c", opacity: 0.4 },
        { width: 2.5, color: "#ffe7d1", opacity: 1 },
      ].map(({ width, color, opacity }) => (
        <path
          key={width}
          d={EDGE}
          fill="none"
          stroke={color}
          strokeOpacity={opacity}
          strokeWidth={width}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  </div>
));

type Refs = {
  fans: Array<SVGGElement | null>;
  woofers: Array<SVGGElement | null>;
};

/** Moves the crowd and the speakers. `beat` counts from the start of the song. */
export const moveScene = ({ fans, woofers }: Refs, beat: number) => {
  // Up on the beat, one fan out of two on each side of the beat.
  fans.forEach((fan, i) => {
    const jump = Math.abs(Math.cos(Math.PI * (beat + (i % 2) / 2)));
    fan?.setAttribute("transform", `translate(0 ${(-20 * jump).toFixed(1)})`);
  });

  // Pushed on the beat, then back in place. At rest most of the time, so they
  // are only drawn again when they move.
  const push = Math.max(0, 1 - 2 * (beat - Math.floor(beat))) ** 2;
  const transform = `scale(${(1 + 0.09 * push).toFixed(3)})`;
  woofers.forEach((woofer) => {
    if (woofer && woofer.getAttribute("transform") !== transform) {
      woofer.setAttribute("transform", transform);
    }
  });
};

const SPARKS = Array.from({ length: 8 }, (_, i) => i * 45 + 20);

/**
 * Burst on the last disc after a Perfect. Only small areas are animated: a
 * glow over the whole screen makes the browser drop frames on each press.
 */
export const PerfectBurst = () => (
  <>
    {["left-0 bg-gradient-to-r", "right-0 bg-gradient-to-l"].map((side) => (
      <div
        key={side}
        className={clsx(
          "pointer-events-none fixed inset-y-0 w-[5%] from-amber-300 to-transparent duration-500 animate-out fade-out fill-mode-forwards motion-reduce:hidden",
          side,
        )}
      />
    ))}
    {/* White at first, long enough to be seen. */}
    <div className="absolute aspect-square w-[112%] max-w-[148px] rounded-full bg-[radial-gradient(circle,#fff_38%,#fff3c4_50%,#fbbf24_62%,#f9731699_67%,transparent_71%)] duration-500 ease-in animate-out fade-out fill-mode-forwards motion-reduce:hidden" />
    <svg
      aria-hidden
      viewBox="-50 -50 100 100"
      className="absolute aspect-square w-full max-w-[128px] overflow-visible duration-700 ease-out animate-out fade-out zoom-out-[2.4] fill-mode-forwards motion-reduce:hidden"
    >
      <circle
        r="49"
        fill="none"
        stroke="#f97316"
        strokeWidth="9"
        strokeOpacity="0.55"
      />
      <circle r="49" fill="none" stroke="#fff" strokeWidth="4" />
      {SPARKS.map((angle, i) => (
        <path
          key={angle}
          d="M0 -8L1.8 -1.8L8 0L1.8 1.8L0 8L-1.8 1.8L-8 0L-1.8 -1.8Z"
          fill={i % 2 ? "#fff1b8" : "#fbbf24"}
          stroke="#c2410c"
          strokeWidth="0.7"
          transform={`rotate(${angle}) translate(${i % 2 ? 36 : 60} 0)`}
        />
      ))}
    </svg>
  </>
);
