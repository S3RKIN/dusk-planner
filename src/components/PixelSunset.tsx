/**
 * Піксельний захід сонця, згенерований кодом (SVG з прямокутників).
 * Намальований з нуля в дусі сутінкової гами; без чужої графіки.
 * shape-rendering="crispEdges" не дає браузеру згладжувати краї — звідси "пікселі".
 */
const W = 160;
const H = 60;
const HORIZON = 48;
const PX = 2; // розмір "пікселя" у координатах viewBox

const SUN_ROWS = ['#ffe6a8', '#ffd890', '#ffc97a', '#ffb86a', '#ffa65e', '#f8935a', '#f38a5a'];

function sunRects() {
  const r = 20;
  const cx = 104;
  const rects = [];
  for (let y = HORIZON - r; y < HORIZON; y += PX) {
    const dy = HORIZON - y;
    const half = Math.round(Math.sqrt(r * r - dy * dy) / PX) * PX;
    // ретро-смужки на нижній частині сонця
    if (dy < 9 && (dy === 6 || dy === 2)) continue;
    const color = SUN_ROWS[Math.min(SUN_ROWS.length - 1, Math.floor(((y - (HORIZON - r)) / r) * SUN_ROWS.length))];
    rects.push(<rect key={`s${y}`} x={cx - half} y={y} width={half * 2} height={PX} fill={color} />);
  }
  return rects;
}

/** Детермінований "шум" для силуету пагорбів — однаковий при кожному рендері. */
function hills(base: number, amp: number, seed: number, color: string) {
  const rects = [];
  for (let x = 0; x < W; x += 4) {
    const h = Math.round((Math.sin(x * 0.045 + seed) * 0.6 + Math.sin(x * 0.11 + seed * 2) * 0.4) * amp) + amp;
    const top = Math.round((base - h) / PX) * PX;
    rects.push(<rect key={`${seed}-${x}`} x={x} y={top} width={4} height={H - top} fill={color} />);
  }
  return rects;
}

const CLOUDS: [number, number, number, string][] = [
  // x, y, width, color
  [8, 18, 34, '#4a3a7a'],
  [14, 20, 40, '#5a4185'],
  [120, 12, 30, '#4a3a7a'],
  [112, 14, 42, '#6a4a8a'],
  [56, 30, 24, '#8c4f86'],
  [0, 36, 46, '#a2577f'],
  [128, 34, 32, '#a2577f'],
];

export function PixelSunset({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
      aria-hidden
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14123a" />
          <stop offset="0.45" stopColor="#3a2463" />
          <stop offset="0.8" stopColor="#8c3f78" />
          <stop offset="1" stopColor="#c0577f" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#sky)" />
      {CLOUDS.map(([x, y, w, c], i) => (
        <rect key={`c${i}`} x={x} y={y} width={w} height={PX} fill={c} opacity={0.85} />
      ))}
      {sunRects()}
      {hills(HORIZON + 2, 4, 1.3, '#2a1f4d')}
      {hills(H, 5, 4.1, '#1a1636')}
    </svg>
  );
}
