import { carColor } from "./colors";

export type RadarSeries = { slot: number; name: string; values: number[] };

type Props = {
  axes: string[];
  series: RadarSeries[];
  size?: number;
};

const RINGS = [25, 50, 75, 100];

/** Dependency-free SVG radar chart; values are 0–100. */
export function RadarChart({ axes, series, size = 360 }: Props) {
  const pad = 64;
  const c = size / 2;
  const r = c - pad;
  const n = axes.length;

  const point = (axis: number, value: number) => {
    const angle = (Math.PI * 2 * axis) / n - Math.PI / 2;
    const d = (Math.max(0, Math.min(100, value)) / 100) * r;
    return [c + d * Math.cos(angle), c + d * Math.sin(angle)] as const;
  };

  const polygon = (values: number[]) => values.map((v, i) => point(i, v).join(",")).join(" ");

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="h-auto w-full max-w-[420px]"
      role="img"
      aria-label={`Radar chart comparing ${series.map((s) => s.name).join(", ")} across ${axes.join(", ")}`}
    >
      {RINGS.map((ring) => (
        <polygon
          key={ring}
          points={polygon(axes.map(() => ring))}
          fill="none"
          className="stroke-line"
          strokeWidth={1}
        />
      ))}
      {axes.map((label, i) => {
        const [x, y] = point(i, 100);
        const [lx, ly] = point(i, 122);
        const anchor = Math.abs(lx - c) < 4 ? "middle" : lx > c ? "start" : "end";
        return (
          <g key={label}>
            <line x1={c} y1={c} x2={x} y2={y} className="stroke-line" strokeWidth={1} />
            <text
              x={lx}
              y={ly}
              textAnchor={anchor}
              dominantBaseline="middle"
              className="fill-muted text-[11px] font-medium"
            >
              {label}
            </text>
          </g>
        );
      })}
      {series.map((s) => (
        <g key={s.slot} style={{ color: carColor(s.slot) }}>
          <polygon
            points={polygon(s.values)}
            fill="currentColor"
            fillOpacity={0.12}
            stroke="currentColor"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          {s.values.map((v, i) => {
            const [x, y] = point(i, v);
            return <circle key={i} cx={x} cy={y} r={3} fill="currentColor" />;
          })}
        </g>
      ))}
    </svg>
  );
}
