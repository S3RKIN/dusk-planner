/**
 * Піксельний пейзаж у шапці дня, згенерований кодом (SVG з прямокутників).
 * Намальований з нуля; без чужої графіки.
 * shape-rendering="crispEdges" не дає браузеру згладжувати краї — звідси "пікселі".
 *
 * Для кожної теми — своя палітра того самого пейзажу:
 *  - "Захід": сонце на горизонті, рожеві хмари;
 *  - "Зима": нічне небо, зорі, місяць, сніг на пагорбах;
 *  - "Шавлія": туманне світанкове небо, бліде сонце, сіро-зелені пагорби.
 */
import { useTheme, type ThemeId } from '../lib/theme';

const W = 160;
const H = 60;
const HORIZON = 48;
const PX = 2; // розмір "пікселя" у координатах viewBox

interface Scene {
  sky: [string, string, string, string];
  /** рядки сонця/місяця згори вниз */
  orb: string[];
  /** центр і радіус; місяць висить у небі, сонце сідає за горизонт */
  orbX: number;
  orbBottom: number;
  orbR: number;
  /** true — сонце на горизонті (півдиск із ретро-смужками), false — місяць у небі (повне коло) */
  stripes: boolean;
  clouds: [number, number, number, string][]; // x, y, ширина, колір
  hillBack: string;
  hillFront: string;
  /** сніг на верхівках пагорбів */
  snowCap?: string;
  stars?: boolean;
}

const SCENES: Record<ThemeId, Scene> = {
  dusk: {
    sky: ['#14123a', '#3a2463', '#8c3f78', '#c0577f'],
    orb: ['#ffe6a8', '#ffd890', '#ffc97a', '#ffb86a', '#ffa65e', '#f8935a', '#f38a5a'],
    orbX: 104,
    orbBottom: HORIZON,
    orbR: 20,
    stripes: true,
    clouds: [
      [8, 18, 34, '#4a3a7a'],
      [14, 20, 40, '#5a4185'],
      [120, 12, 30, '#4a3a7a'],
      [112, 14, 42, '#6a4a8a'],
      [56, 30, 24, '#8c4f86'],
      [0, 36, 46, '#a2577f'],
      [128, 34, 32, '#a2577f'],
    ],
    hillBack: '#2a1f4d',
    hillFront: '#1a1636',
  },
  winter: {
    sky: ['#070d1a', '#0f1f3a', '#1c3a66', '#2f5a8e'],
    orb: ['#f4f9ff', '#e6f0ff', '#d6e6fb'],
    orbX: 122,
    orbBottom: 40,
    orbR: 7,
    stripes: false,
    clouds: [
      [10, 22, 36, '#1f3560'],
      [18, 24, 30, '#264275'],
      [96, 34, 40, '#2c4c80'],
    ],
    // засніжені пагорби: у місячному світлі сніг блакитний, ближчий — світліший
    hillBack: '#5f7fae',
    hillFront: '#9fbbe0',
    snowCap: '#e6f0ff',
    stars: true,
  },
  deep: {
    sky: ['#191d30', '#272640', '#3e1f47', '#4d194d'],
    orb: ['#9ff0e6', '#6fd9d2', '#3fb7b5', '#139097', '#0b7a80', '#065a60'],
    orbX: 108,
    orbBottom: HORIZON,
    orbR: 18,
    stripes: true,
    clouds: [
      [6, 20, 36, '#312244'],
      [16, 22, 30, '#3e1f47'],
      [118, 16, 34, '#312244'],
      [0, 38, 44, '#5a2a5e'],
      [126, 36, 34, '#5a2a5e'],
    ],
    hillBack: '#144552',
    hillFront: '#0e2a38',
  },
  pastel: {
    sky: ['#c0fdff', '#d0d1ff', '#e5b3fe', '#ffcbf2'],
    orb: ['#ffffff', '#fff6fd', '#ffeefa', '#ffe3f6', '#ffd6f1'],
    orbX: 112,
    orbBottom: HORIZON,
    orbR: 16,
    stripes: true,
    clouds: [
      [8, 18, 36, '#ffffff'],
      [16, 20, 28, '#f3e9ff'],
      [116, 14, 36, '#ffffff'],
      [40, 32, 30, '#fbe4ff'],
    ],
    hillBack: '#deaaff',
    hillFront: '#c69bf5',
  },
  latte: {
    sky: ['#ede0d4', '#e6ccb2', '#ddb892', '#c99a72'],
    orb: ['#fffaf3', '#fff3e4', '#ffebd3', '#fbe0c2'],
    orbX: 110,
    orbBottom: HORIZON,
    orbR: 16,
    stripes: true,
    clouds: [
      [8, 18, 36, '#f6eee6'],
      [118, 14, 34, '#f6eee6'],
      [30, 34, 40, '#e6ccb2'],
      [100, 36, 40, '#d9b48e'],
    ],
    hillBack: '#b08968',
    hillFront: '#7f5539',
  },
  sakura: {
    sky: ['#ffe5ec', '#ffd3de', '#ffc2d1', '#ffb3c6'],
    orb: ['#ffffff', '#fff7f9', '#ffeef3', '#ffe5ec'],
    orbX: 112,
    orbBottom: HORIZON,
    orbR: 16,
    stripes: true,
    clouds: [
      [10, 18, 34, '#ffffff'],
      [120, 14, 32, '#fff5f8'],
      [36, 32, 30, '#ffd6e0'],
    ],
    hillBack: '#ff8fab',
    hillFront: '#fb6f92',
  },
  mist: {
    sky: ['#d6e2de', '#c2d3cd', '#afbfc0', '#9fa4a9'],
    orb: ['#ffffff', '#f6f9f8', '#eef3f1', '#e3ebe8'],
    orbX: 114,
    orbBottom: HORIZON,
    orbR: 15,
    stripes: true,
    clouds: [
      [6, 18, 40, '#e3ebe8'],
      [112, 14, 40, '#e3ebe8'],
      [30, 34, 44, '#b9c8c4'],
      [96, 38, 50, '#a9b3b5'],
    ],
    hillBack: '#847e89',
    hillFront: '#56494c',
  },
  peach: {
    sky: ['#f8edeb', '#fae1dd', '#fcd5ce', '#fec5bb'],
    orb: ['#ffffff', '#fff6f1', '#ffece2', '#ffe5d9'],
    orbX: 110,
    orbBottom: HORIZON,
    orbR: 16,
    stripes: true,
    clouds: [
      [10, 18, 34, '#ffffff'],
      [118, 14, 34, '#fffaf8'],
      [36, 34, 34, '#ffd7ba'],
    ],
    hillBack: '#ffd7ba',
    hillFront: '#fec89a',
  },
  amber: {
    sky: ['#000000', '#0b1222', '#14213d', '#24365f'],
    orb: ['#ffe0a0', '#ffd27a', '#fcb93a', '#fca311', '#e08c00'],
    orbX: 108,
    orbBottom: HORIZON,
    orbR: 18,
    stripes: true,
    clouds: [
      [8, 20, 36, '#14213d'],
      [120, 16, 32, '#14213d'],
      [0, 38, 44, '#1b2b4f'],
      [128, 36, 32, '#1b2b4f'],
    ],
    hillBack: '#14213d',
    hillFront: '#05070d',
  },
  sage: {
    sky: ['#2f3e46', '#354f52', '#52796f', '#84a98c'],
    orb: ['#eef1ea', '#e2e8dd', '#d6ddd0', '#cad2c5'],
    orbX: 118,
    orbBottom: HORIZON,
    orbR: 14,
    stripes: true,
    clouds: [
      [4, 16, 40, '#3e575a'],
      [110, 12, 44, '#3e575a'],
      [0, 34, 60, '#6f9580'],
      [96, 38, 64, '#9cb9a2'],
    ],
    hillBack: '#3f5d5a',
    hillFront: '#26363b',
  },
};

function orbRects(s: Scene) {
  const { orbR: r, orbX: cx } = s;
  // Сонце сідає: видно верхню половину диска над лінією orbBottom.
  // Місяць висить у небі: повне коло з центром на r вище за orbBottom.
  const cy = s.stripes ? s.orbBottom : s.orbBottom - r;
  const top = cy - r;
  const bottom = s.stripes ? cy : cy + r;
  const rects = [];
  for (let y = top; y < bottom; y += PX) {
    const dy = Math.abs(y + PX / 2 - cy);
    if (dy >= r) continue;
    const half = Math.round(Math.sqrt(r * r - dy * dy) / PX) * PX;
    if (s.stripes && (bottom - y === 6 || bottom - y === 2)) continue; // ретро-смужки
    const color = s.orb[Math.min(s.orb.length - 1, Math.floor(((y - top) / (bottom - top)) * s.orb.length))];
    rects.push(<rect key={`o${y}`} x={cx - half} y={y} width={half * 2} height={PX} fill={color} />);
  }
  return rects;
}

/** Детермінований "шум" для силуету пагорбів — однаковий при кожному рендері. */
function hills(base: number, amp: number, seed: number, color: string, cap?: string) {
  const rects = [];
  for (let x = 0; x < W; x += 4) {
    const h = Math.round((Math.sin(x * 0.045 + seed) * 0.6 + Math.sin(x * 0.11 + seed * 2) * 0.4) * amp) + amp;
    const top = Math.round((base - h) / PX) * PX;
    rects.push(<rect key={`${seed}-${x}`} x={x} y={top} width={4} height={H - top} fill={color} />);
    if (cap) rects.push(<rect key={`${seed}-${x}c`} x={x} y={top} width={4} height={PX} fill={cap} />);
  }
  return rects;
}

/** Зорі: фіксовані псевдовипадкові точки у верхній частині неба. */
function stars() {
  const rects = [];
  for (let i = 0; i < 26; i++) {
    const x = Math.round((Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * (W / PX)) * PX;
    const y = 16 + Math.round((Math.sin(i * 78.233) * 12345.678 % 1 + 1) % 1 * 10) * PX;
    rects.push(<rect key={`st${i}`} x={x} y={y} width={1} height={1} fill="#ffffff" opacity={i % 3 === 0 ? 0.9 : 0.5} />);
  }
  return rects;
}

export function PixelSunset({ className }: { className?: string }) {
  const { theme } = useTheme();
  const s = SCENES[theme];
  const id = `sky-${theme}`;
  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={s.sky[0]} />
          <stop offset="0.45" stopColor={s.sky[1]} />
          <stop offset="0.8" stopColor={s.sky[2]} />
          <stop offset="1" stopColor={s.sky[3]} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id})`} />
      {s.stars && stars()}
      {s.clouds.map(([x, y, w, c], i) => (
        <rect key={`c${i}`} x={x} y={y} width={w} height={PX} fill={c} opacity={0.85} />
      ))}
      {orbRects(s)}
      {hills(HORIZON + 2, 4, 1.3, s.hillBack, s.snowCap)}
      {hills(H, 5, 4.1, s.hillFront, s.snowCap)}
    </svg>
  );
}
