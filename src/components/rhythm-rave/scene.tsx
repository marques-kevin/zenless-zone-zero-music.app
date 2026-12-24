import React from "react";

const Speaker: React.FC<{ x: number; y: number; w: number; h: number }> = ({
  x,
  y,
  w,
  h,
}) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={8} fill="#4a1526" />
    <rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} rx={6} fill="#5e1c30" />
    {[0.3, 0.72].map((position) => (
      <g key={position}>
        <circle cx={x + w / 2} cy={y + h * position} r={w * 0.36} fill="#2b0c17" />
        <circle cx={x + w / 2} cy={y + h * position} r={w * 0.27} fill="#7a2f42" />
        <circle cx={x + w / 2} cy={y + h * position} r={w * 0.1} fill="#2b0c17" />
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
      <radialGradient id="rhythm-rave-wall" cx="50%" cy="35%" r="75%">
        <stop offset="0" stopColor="#a3183f" />
        <stop offset="0.6" stopColor="#5b1030" />
        <stop offset="1" stopColor="#1c0712" />
      </radialGradient>
    </defs>
    <rect width="1280" height="720" fill="url(#rhythm-rave-wall)" />
    <path d="M0 0H330L210 300H0Z" fill="#7d1240" opacity="0.5" />
    <path d="M1280 0H900L1090 300H1280Z" fill="#7d1240" opacity="0.5" />

    <Speaker x={40} y={90} w={170} h={400} />
    <Speaker x={225} y={150} w={150} h={330} />
    <Speaker x={905} y={150} w={150} h={330} />
    <Speaker x={1070} y={90} w={170} h={400} />

    <path d="M460 170V100H820V170" fill="none" stroke="#c98d72" strokeWidth="12" />
    <rect x="435" y="160" width="410" height="190" rx="14" fill="#c98d72" />
    <rect x="450" y="174" width="380" height="26" rx="5" fill="#8a5043" />
    {[525, 755].map((cx) => (
      <g key={cx}>
        <circle cx={cx} cy="272" r="58" fill="#8a5043" />
        <circle cx={cx} cy="272" r="44" fill="#6b3a35" />
      </g>
    ))}
    <rect x="597" y="222" width="86" height="54" rx="6" fill="#6b3a35" />
    <circle cx="622" cy="249" r="10" fill="#f0c19a" />
    <circle cx="658" cy="249" r="10" fill="#f0c19a" />

    <rect x="180" y="380" width="920" height="14" fill="#8f2338" />
    {[230, 520, 810].map((x) => (
      <g key={x}>
        <rect x={x} y="394" width="240" height="326" rx="10" fill="#6e1a26" />
        <path
          d={`M${x} 470H${x + 240}M${x} 560H${x + 240}`}
          stroke="#8f2338"
          strokeWidth="10"
        />
      </g>
    ))}
    <rect y="480" width="1280" height="240" fill="#1c0712" opacity="0.45" />
  </svg>
));

const FANS = [
  { x: 90, scale: 1.05, color: "#5f7190" },
  { x: 370, scale: 0.9, color: "#d9482b" },
  { x: 650, scale: 1.1, color: "#6d80a1" },
  { x: 920, scale: 0.95, color: "#5f7190" },
  { x: 1200, scale: 1.1, color: "#6d80a1" },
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
      {FANS.map((fan, i) => (
        <g
          key={fan.x}
          ref={(element) => {
            const fans = (ref as React.MutableRefObject<
              Array<SVGGElement | null>
            > | null)?.current;
            if (fans) fans[i] = element;
          }}
        >
          <g transform={`translate(${fan.x} 270) scale(${fan.scale})`} fill={fan.color}>
            <ellipse cx="-52" cy="-160" rx="24" ry="70" transform="rotate(-14 -52 -160)" />
            <ellipse cx="52" cy="-160" rx="24" ry="70" transform="rotate(14 52 -160)" />
            <ellipse cx="0" cy="-10" rx="135" ry="115" />
            <ellipse cx="0" cy="-60" rx="80" ry="40" fill="#fff" opacity="0.06" />
          </g>
        </g>
      ))}
    </svg>
  ))
);
