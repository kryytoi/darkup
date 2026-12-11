import {
  FINISH,
  JUMP,
  LANDING,
  laneY,
  traffic,
  type FlightObject,
  type World,
} from "@/lib/games/engine";
export function FlightScene({
  w,
  objects,
}: {
  w: World;
  objects: FlightObject[];
}) {
  const drift = w.distance * 0.15,
    plat = 135 + LANDING - w.distance;
  return (
    <svg
      viewBox="0 0 640 300"
      role="img"
      aria-label="Самолётик над ледяной бухтой"
    >
      <rect width="640" height="300" fill="#a1cbd5" />
      <circle cx="526" cy="44" r="24" fill="#ffe1a7" />
      <g transform={"translate(" + (-drift % 640) + " 0)"}>
        {[0, 640].map((off) => (
          <g key={off} transform={"translate(" + off + " 0)"}>
            <path
              d="M0 147 91 72 147 119 218 44 310 124 390 66 482 124 552 70 640 131V167H0Z"
              fill="#8eafba"
            />
            <path
              d="m63 95 28-23 29 24-20-9-9 7-8-9ZM190 73l28-29 40 38-24-11-9 5-9-14-9 15Zm171 17 29-24 24 21-20-5-8 5-5-5Z"
              fill="#e7efe6"
            />
            <path
              d="M0 151 87 127 187 147 250 132 339 146 429 119 543 147 640 129V178H0Z"
              fill="#70959f"
            />
          </g>
        ))}
      </g>
      <path d="M0 161Q121 145 222 156T420 157T640 149V300H0Z" fill="#679aaa" />
      <g stroke="#b9d6d5" strokeWidth="2">
        {Array.from({ length: 22 }, (_, i) => (
          <path
            key={i}
            d={
              "M" +
              (((((i * 113 - w.distance * 0.4) % 690) + 690) % 690) - 25) +
              " " +
              (178 + ((i * 37) % 117)) +
              "h" +
              (9 + (i % 5) * 5)
            }
          />
        ))}
      </g>
      {[135 - w.distance, plat].map((x, i) => (
        <g key={i} transform={"translate(" + x + " 0)"}>
          <path d="m-68 233 19-9h93l21 9-15 12h-92Z" fill="#e8efdf" />
          <path
            d="m-68 233 26 12h92l15-12-8 17-25 7h-66l-24-9Z"
            fill="#9ac4c7"
          />
          <path
            d="M40 224v-31l21 6-21 6"
            fill="#e48261"
            stroke="#6d7372"
            strokeWidth="2"
          />
        </g>
      ))}
      {objects
        .slice(w.cursor)
        .filter((o) => o.at - w.distance < 540)
        .map((o) => (
          <g
            key={o.at}
            transform={
              "translate(" +
              (135 + o.at - w.distance) +
              " " +
              laneY(o.lane) +
              ")"
            }
          >
            {o.kind === "rocket" ? (
              <g>
                <path d="m-20 0 12-6 21 1 8 5-8 5H-8Z" fill="#bd624c" />
                <path d="m14-5 9-5-2 8 4 4-12 3Z" fill="#e4ab70" />
              </g>
            ) : o.kind === "heli" ? (
              <g stroke="#435d65" strokeWidth="3">
                <ellipse rx="14" ry="8" fill="#91a794" />
                <path d="M0-8v-6m-20 0h40m-33 12-14-5" fill="none" />
              </g>
            ) : (
              <g>
                <path
                  d="m0-12 4 8 9 1-6 6 1 9-8-4-8 4 1-9-6-6 9-1Z"
                  fill={o.kind === "clock" ? "#d2eee6" : "#ffda85"}
                  stroke="#b18e53"
                />
                {o.kind !== "star" && (
                  <text
                    y="-16"
                    textAnchor="middle"
                    fontSize="11"
                    fill="#233e4a"
                  >
                    {o.kind === "clock"
                      ? "+2 с"
                      : o.kind === "gold"
                        ? "×1.5"
                        : "×2"}
                  </text>
                )}
              </g>
            )}
          </g>
        ))}
      <ellipse cx="135" cy="243" rx="31" ry="4" fill="#3f737d66" />
      <g
        transform={
          "translate(135 " +
          (w.y + Math.sin(w.tick / 7) * 1.4) +
          ") rotate(" +
          ((laneY(w.lane) - w.y) * 0.22 - (w.slow ? 3 : 0)) +
          ")"
        }
        opacity={w.hit && w.tick % 4 < 2 ? 0.5 : 1}
      >
        <image href="/art/pilot.svg" x="-60" y="-59" width="120" height="120" />
        <ellipse
          cx="49"
          cy="-3"
          rx="2"
          ry={4 + Math.abs(Math.sin(w.tick * 2)) * 7}
          fill="#fff3d7bb"
        />
      </g>
    </svg>
  );
}
const pitch = 54;
export function CowScene({
  w,
  seed,
  difficulty,
}: {
  w: World;
  seed: number;
  difficulty: number;
}) {
  const advance = w.steps + (w.hop ? w.hop / JUMP : 0),
    y = (i: number) => 248 - (i - advance) * pitch;
  const first = Math.max(0, w.steps - 2),
    lanes = Array.from(
      { length: Math.min(9, FINISH - first) },
      (_, i) => first + i,
    );
  return (
    <svg
      viewBox="0 0 640 300"
      role="img"
      aria-label="Заснеженная дорога с люками и коровкой"
    >
      <rect width="640" height="300" fill="#d4e2dd" />
      {lanes.map((i) => (
        <g key={i}>
          <rect
            x="0"
            y={y(i + 1)}
            width="640"
            height={pitch + 1}
            fill={i % 2 ? "#576976" : "#50616e"}
          />
          <path
            d={"M0 " + y(i) + "h640"}
            stroke="#c7c2a2"
            strokeWidth="2"
            strokeDasharray="24 22"
          />
          <g transform={"translate(320 " + y(i) + ")"}>
            <ellipse rx="22" ry="10" fill="#293c48" />
            <ellipse rx="17" ry="7" fill="#869aa4" />
            <path d="M-10-2H9m-16 4H7" stroke="#576b76" strokeWidth="2" />
          </g>
          {traffic(seed, i, w.tick, difficulty).map((x, index) => (
            <g
              key={index}
              transform={
                "translate(" +
                x +
                " " +
                (y(i) - pitch / 2) +
                ") rotate(" +
                (i % 2 ? 0 : 180) +
                ")"
              }
            >
              <rect
                x="-30"
                y="-12"
                width="60"
                height="24"
                rx="7"
                fill={["#d68a68", "#9db4bf", "#c9ad70", "#82a49c"][i % 4]}
              />
              <path d="m-15-10 6 2v16l-6 2zm23 1 6-1v20l-6-2Z" fill="#526b76" />
              <path d="M25-8h3m-3 16h3" stroke="#ffe5aa" strokeWidth="3" />
            </g>
          ))}
        </g>
      ))}
      <g transform={"translate(0 " + y(FINISH) + ")"}>
        <path d="M0-7H640V7H0Z" fill="#f1eee4" />
        {Array.from({ length: 32 }, (_, i) => (
          <rect
            key={i}
            x={i * 20}
            y={i % 2 ? -7 : 0}
            width="10"
            height="7"
            fill="#3c4e57"
          />
        ))}
      </g>
      <g
        transform={
          "translate(320 " +
          (244 - Math.sin((w.hop / JUMP) * Math.PI) * 15) +
          ")"
        }
        opacity={w.hit ? 0.68 : 1}
      >
        <ellipse cy="9" rx="13" ry="15" fill="#273e4955" />
        <ellipse cy="2" rx="13" ry="17" fill="#ede7d5" />
        <path d="M-11-3q11-9 13 1t-9 12Z" fill="#474953" />
        <path d="m-8-13-10-2q-4 7 8 8m18-6 10-2q4 7-8 8" fill="#4a4b52" />
        <ellipse cy="-11" rx="12" ry="10" fill="#eee8d7" />
        <ellipse cy="-17" rx="8" ry="5" fill="#e4a9a0" />
        <path d="M-10-5q9 6 20 0l1 4q-11 6-21 0Z" fill="#cf725b" />
        <circle cx="-6" cy="-12" r="1.5" fill="#28323a" />
        <circle cx="6" cy="-12" r="1.5" fill="#28323a" />
      </g>
    </svg>
  );
}
