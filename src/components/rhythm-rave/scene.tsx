import React from "react";

const Cone: React.FC<{ cx: number; cy: number; r: number }> = ({
  cx,
  cy,
  r,
}) => (
  <g>
    <circle cx={cx} cy={cy + r * 0.06} r={r * 1.1} fill="#000" opacity="0.35" />
    <circle cx={cx} cy={cy} r={r} fill="url(#rhythm-rave-ring)" />
    <circle cx={cx} cy={cy} r={r * 0.86} fill="#1d0b10" />
    <circle cx={cx} cy={cy} r={r * 0.8} fill="url(#rhythm-rave-cone)" />
    <circle cx={cx} cy={cy} r={r * 0.3} fill="url(#rhythm-rave-cap)" />
  </g>
);

type Box = { x: number; y: number; w: number; h: number };

const Speaker: React.FC<Box & { cones: Array<[number, number]> }> = ({
  x,
  y,
  w,
  h,
  cones,
}) => (
  <g>
    <rect
      x={x - 10}
      y={y + 14}
      width={w + 24}
      height={h}
      rx={10}
      fill="#000"
      opacity="0.35"
    />
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx={8}
      fill="url(#rhythm-rave-cabinet)"
    />
    <rect
      x={x + 8}
      y={y + 8}
      width={w - 16}
      height={h - 16}
      rx={5}
      fill="none"
      stroke="#000"
      strokeOpacity="0.35"
      strokeWidth="3"
    />
    <path
      d={`M${x + 6} ${y + 2}H${x + w - 6}`}
      stroke="#ff9d8a"
      strokeOpacity="0.5"
      strokeWidth="3"
    />
    {cones.map(([position, size]) => (
      <Cone key={position} cx={x + w / 2} cy={y + h * position} r={w * size} />
    ))}
  </g>
);

const Barrel: React.FC<{ x: number; w: number }> = ({ x, w }) => (
  <g>
    <rect
      x={x}
      y="394"
      width={w}
      height="326"
      fill="url(#rhythm-rave-barrel)"
    />
    {[430, 446, 462, 560, 576, 592].map((y) => (
      <g key={y}>
        <path
          d={`M${x} ${y}Q${x + w / 2} ${y + 14} ${x + w} ${y}`}
          fill="none"
          stroke="#ffb08a"
          strokeOpacity="0.4"
          strokeWidth="3"
        />
        <path
          d={`M${x} ${y + 5}Q${x + w / 2} ${y + 19} ${x + w} ${y + 5}`}
          fill="none"
          stroke="#000"
          strokeOpacity="0.4"
          strokeWidth="5"
        />
      </g>
    ))}
  </g>
);

/** Back of the stage. Drawn once, it never changes during a game. */
export const Backdrop = React.memo(() => (
  <svg
    aria-hidden
    viewBox="0 0 1280 720"
    preserveAspectRatio="xMidYMid slice"
    className="absolute inset-0 h-full w-full"
  >
    <defs>
      <radialGradient id="rhythm-rave-wall" cx="50%" cy="30%" r="75%">
        <stop offset="0" stopColor="#e0245e" />
        <stop offset="0.55" stopColor="#8a1244" />
        <stop offset="1" stopColor="#2a0a1c" />
      </radialGradient>
      <linearGradient id="rhythm-rave-cabinet" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#b5483f" />
        <stop offset="0.45" stopColor="#7d2c33" />
        <stop offset="1" stopColor="#3a1420" />
      </linearGradient>
      <linearGradient id="rhythm-rave-ring" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#e2b39a" />
        <stop offset="0.5" stopColor="#7c4a45" />
        <stop offset="1" stopColor="#33181d" />
      </linearGradient>
      <radialGradient id="rhythm-rave-cone" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#1f0d11" />
        <stop offset="0.6" stopColor="#5a3030" />
        <stop offset="1" stopColor="#96605a" />
      </radialGradient>
      <radialGradient id="rhythm-rave-cap" cx="35%" cy="30%" r="75%">
        <stop offset="0" stopColor="#d9a08a" />
        <stop offset="1" stopColor="#3c1c20" />
      </radialGradient>
      <linearGradient id="rhythm-rave-radio" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffdcb4" />
        <stop offset="0.25" stopColor="#dda583" />
        <stop offset="1" stopColor="#8f5748" />
      </linearGradient>
      <radialGradient id="rhythm-rave-grille" cx="40%" cy="30%" r="75%">
        <stop offset="0" stopColor="#a8705c" />
        <stop offset="1" stopColor="#4a2524" />
      </radialGradient>
      <linearGradient id="rhythm-rave-barrel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#3d0f18" />
        <stop offset="0.3" stopColor="#d9482f" />
        <stop offset="0.5" stopColor="#b03328" />
        <stop offset="1" stopColor="#2e0b14" />
      </linearGradient>
      <linearGradient id="rhythm-rave-table" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e0584a" />
        <stop offset="1" stopColor="#6e1a26" />
      </linearGradient>
      <radialGradient id="rhythm-rave-vignette" cx="50%" cy="42%" r="72%">
        <stop offset="0.5" stopColor="#12040c" stopOpacity="0" />
        <stop offset="1" stopColor="#12040c" stopOpacity="0.75" />
      </radialGradient>
      <linearGradient id="rhythm-rave-floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#12040c" stopOpacity="0" />
        <stop offset="1" stopColor="#12040c" stopOpacity="0.7" />
      </linearGradient>
    </defs>

    <rect width="1280" height="720" fill="url(#rhythm-rave-wall)" />
    <path d="M420 0H560L470 160H300Z" fill="#ff5c8a" opacity="0.35" />
    <path d="M700 0H900L800 130H640Z" fill="#5b0d33" opacity="0.6" />

    <Speaker
      x={215}
      y={36}
      w={215}
      h={360}
      cones={[
        [0.24, 0.16],
        [0.63, 0.29],
      ]}
    />
    <Speaker
      x={850}
      y={20}
      w={200}
      h={376}
      cones={[
        [0.16, 0.15],
        [0.52, 0.36],
      ]}
    />
    <Speaker
      x={30}
      y={58}
      w={175}
      h={600}
      cones={[
        [0.22, 0.4],
        [0.54, 0.4],
      ]}
    />
    <Speaker
      x={1075}
      y={58}
      w={175}
      h={600}
      cones={[
        [0.22, 0.4],
        [0.54, 0.4],
      ]}
    />

    <Barrel x={225} w={250} />
    <Barrel x={515} w={250} />
    <Barrel x={805} w={250} />
    <rect
      x="195"
      y="376"
      width="890"
      height="22"
      rx="4"
      fill="url(#rhythm-rave-table)"
    />
    <rect x="195" y="398" width="890" height="16" fill="#000" opacity="0.4" />

    <path
      d="M462 180V108H818V180"
      fill="none"
      stroke="#5c332e"
      strokeWidth="14"
    />
    <path
      d="M462 176V104H818V176"
      fill="none"
      stroke="#e8b592"
      strokeWidth="7"
    />
    <rect
      x="425"
      y="172"
      width="430"
      height="210"
      rx="14"
      fill="#000"
      opacity="0.35"
    />
    <rect
      x="435"
      y="160"
      width="410"
      height="216"
      rx="14"
      fill="url(#rhythm-rave-radio)"
    />
    <path
      d="M448 163H832"
      stroke="#fff3dd"
      strokeOpacity="0.8"
      strokeWidth="3"
    />
    {[500, 540].map((x) => (
      <rect
        key={x}
        x={x}
        y="148"
        width="28"
        height="14"
        rx="3"
        fill="#8a5043"
      />
    ))}
    <rect x="452" y="176" width="376" height="32" rx="5" fill="#5f342f" />
    <rect x="540" y="182" width="230" height="20" rx="3" fill="#efc49d" />
    <path
      d="M552 192H758"
      stroke="#8a5043"
      strokeWidth="8"
      strokeDasharray="2 10"
    />
    <circle cx="500" cy="192" r="12" fill="url(#rhythm-rave-cap)" />
    {[525, 755].map((cx) => (
      <g key={cx}>
        <circle cx={cx} cy="286" r="63" fill="#000" opacity="0.3" />
        <circle cx={cx} cy="282" r="60" fill="url(#rhythm-rave-ring)" />
        <circle cx={cx} cy="282" r="50" fill="url(#rhythm-rave-grille)" />
      </g>
    ))}
    <rect x="597" y="226" width="86" height="54" rx="6" fill="#4a2524" />
    <rect x="603" y="232" width="74" height="42" rx="4" fill="#8a5043" />
    <circle cx="624" cy="253" r="10" fill="#ffdcb4" />
    <circle cx="656" cy="253" r="10" fill="#ffdcb4" />
    {[602, 620, 638, 656].map((x) => (
      <rect
        key={x}
        x={x}
        y="296"
        width="14"
        height="10"
        rx="2"
        fill="#5f342f"
      />
    ))}

    <rect width="1280" height="720" fill="url(#rhythm-rave-vignette)" />
    <rect y="420" width="1280" height="300" fill="url(#rhythm-rave-floor)" />
  </svg>
));

const FANS = [
  { x: 90, scale: 1.05, color: "blue" },
  { x: 370, scale: 0.9, color: "red" },
  { x: 650, scale: 1.1, color: "blue" },
  { x: 920, scale: 0.95, color: "blue" },
  { x: 1200, scale: 1.1, color: "blue" },
];

export const FANS_COUNT = FANS.length;

/** The crowd, seen from behind. The game loop moves each fan on the beat. */
export const Crowd = React.memo(
  React.forwardRef<Array<SVGGElement | null>>((_, ref) => (
    <svg
      aria-hidden
      viewBox="0 0 1280 260"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] w-full overflow-visible"
    >
      <defs>
        {[
          { id: "blue", light: "#9db4d6", base: "#61789f", dark: "#2b3654" },
          { id: "red", light: "#ff8a5c", base: "#d8412a", dark: "#6b1520" },
        ].map(({ id, light, base, dark }) => (
          <radialGradient
            key={id}
            id={`rhythm-rave-fan-${id}`}
            cx="42%"
            cy="12%"
            r="95%"
          >
            <stop offset="0" stopColor={light} />
            <stop offset="0.4" stopColor={base} />
            <stop offset="1" stopColor={dark} />
          </radialGradient>
        ))}
      </defs>
      {FANS.map((fan, i) => (
        <g
          key={fan.x}
          ref={(element) => {
            const fans = (
              ref as React.MutableRefObject<Array<SVGGElement | null>> | null
            )?.current;
            if (fans) fans[i] = element;
          }}
        >
          <g
            transform={`translate(${fan.x} 270) scale(${fan.scale})`}
            fill={`url(#rhythm-rave-fan-${fan.color})`}
            stroke="#1a1226"
            strokeWidth="3"
          >
            <ellipse
              cx="-52"
              cy="-160"
              rx="25"
              ry="70"
              transform="rotate(-14 -52 -160)"
            />
            <ellipse
              cx="52"
              cy="-160"
              rx="25"
              ry="70"
              transform="rotate(14 52 -160)"
            />
            <ellipse cx="0" cy="-10" rx="135" ry="115" />
            <path d="M-134 -14Q0 -74 134 -14V60H-134Z" fill="#c79a2c" />
            <path
              d="M-130 -8Q0 -66 130 -8"
              fill="none"
              stroke="#ffe08a"
              strokeOpacity="0.6"
            />
          </g>
        </g>
      ))}
    </svg>
  )),
);

/** Glowing edge of the stage, in front of the crowd. */
export const StageEdge = () => (
  <div
    aria-hidden
    className="pointer-events-none absolute inset-x-0 bottom-[6%] h-[3px] bg-orange-200 shadow-[0_0_14px_4px_#f9734f]"
  />
);

const SPARKS = Array.from({ length: 8 }, (_, i) => i * 45 + 20);

/**
 * Burst on the last disc after a Perfect. Only small areas are animated: a
 * glow over the whole screen makes the browser drop frames on each press.
 */
export const PerfectBurst = () => (
  <>
    <div className="pointer-events-none fixed inset-y-0 left-0 w-[7%] bg-gradient-to-r from-amber-400 to-transparent duration-500 animate-out fade-out fill-mode-forwards motion-reduce:hidden" />
    <div className="pointer-events-none fixed inset-y-0 right-0 w-[7%] bg-gradient-to-l from-amber-400 to-transparent duration-500 animate-out fade-out fill-mode-forwards motion-reduce:hidden" />
    <div className="absolute aspect-square w-full max-w-[128px] rounded-full bg-[radial-gradient(circle,#fff_30%,#fde68a_50%,#f59e0b_66%,transparent_70%)] duration-300 animate-out fade-out zoom-out-125 fill-mode-forwards motion-reduce:hidden" />
    <svg
      aria-hidden
      viewBox="-50 -50 100 100"
      className="absolute aspect-square w-full max-w-[128px] overflow-visible duration-500 animate-out fade-out zoom-out-[2.2] fill-mode-forwards motion-reduce:hidden"
    >
      <circle
        r="49"
        fill="none"
        stroke="#f97316"
        strokeWidth="7"
        strokeOpacity="0.5"
      />
      <circle r="49" fill="none" stroke="#fff7d6" strokeWidth="3" />
      {SPARKS.map((angle, i) => (
        <path
          key={angle}
          d="M0 -6L1.5 -1.5L6 0L1.5 1.5L0 6L-1.5 1.5L-6 0L-1.5 -1.5Z"
          fill="#fff1b8"
          stroke="#f59e0b"
          strokeWidth="0.7"
          transform={`rotate(${angle}) translate(${i % 2 ? 38 : 58} 0)`}
        />
      ))}
    </svg>
  </>
);
