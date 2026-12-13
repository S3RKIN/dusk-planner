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
import { summerPhotoScene } from './summerPhotoScene';
import { japanScene } from './japanScene';
import { amberScene, type AmberScene } from './amberScenes';
import { deepScene, type DeepScene } from './deepScenes';
import { sageScene, type SageScene } from './sageScenes';
import { mistScene, type MistScene } from './mistScenes';
import { latteScene, type LatteScene } from './latteScenes';
import { peachScene, type PeachScene } from './peachScenes';
import { pastelScene, type PastelScene } from './pastelScenes';
import { sakuraScene, type SakuraScene } from './sakuraScenes';
import { winterScene, type WinterScene } from './winterScenes';
import { duskScene, type DuskScene } from './duskScenes';
import { autumnScene, type AutumnScene } from './autumnScenes';
import { rainScene, type RainScene } from './rainScenes';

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
  /** "парк": рівна земля, дерево, лавочка й ліхтар (теми "Осінь" і "Дощ") */
  park?: Park;
}

interface Park {
  leaves: string[]; // кольори крони від світлого до темного
  trunk: string;
  ground: string;
  /** опале листя на землі */
  fallen: boolean;
  /** калюжі з відблиском ліхтаря */
  puddles: boolean;
}

/** "Літо" і "Японія" малюються окремо, растром (див. summerPhotoScene.tsx), тому тут його немає. */
const SCENES: Record<Exclude<ThemeId, 'summer2' | 'summerNight' | 'japan' | `amber-${AmberScene}` | `deep-${DeepScene}` | `sage-${SageScene}` | `mist-${MistScene}` | `latte-${LatteScene}` | `peach-${PeachScene}` | `pastel-${PastelScene}` | `sakura-${SakuraScene}` | `winter-${WinterScene}` | `dusk-${DuskScene}` | `autumn-${AutumnScene}` | `rain-${RainScene}`>, Scene> = {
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
  'winter-park': {
    // той самий парк, що в "Осені": дерево під снігом, лавочка й теплий ліхтар у морозній ночі
    sky: ['#070d1a', '#0f1f3a', '#1c3a66', '#2f5a8e'],
    orb: ['#f4f9ff', '#e6f0ff', '#d6e6fb'],
    orbX: 40,
    orbBottom: 34,
    orbR: 6,
    stripes: false,
    clouds: [[70, 26, 36, '#1f3560']],
    hillBack: '#5f7fae',
    hillFront: '#9fbbe0',
    snowCap: '#e6f0ff',
    stars: true,
    park: { leaves: ['#ffffff', '#eef5ff', '#dbe8fb', '#c3d6f2', '#a9c2e6', '#8fa9d0'], trunk: '#2a2230', ground: '#c9dbf2', fallen: false, puddles: false },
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
    // той самий парк, що в "Осені", але весняний: квітуча сакура, рожевий захід
    sky: ['#ffc9d9', '#ffb3c6', '#ff9eb5', '#ffd6a5'],
    orb: ['#fff6e6', '#ffeacc', '#ffdcb3', '#ffcda0', '#ffbe96', '#ffae96'],
    orbX: 70,
    orbBottom: HORIZON,
    orbR: 20,
    stripes: true,
    clouds: [
      [6, 16, 38, '#ffffff'],
      [14, 18, 30, '#fff0f4'],
      [108, 12, 40, '#ffe5ec'],
      [30, 32, 34, '#ffc2d1'],
      [96, 36, 30, '#ffb3c6'],
    ],
    hillBack: '#f47c9c',
    hillFront: '#c8587a',
    park: { leaves: ['#ffd1dc', '#ffb3c6', '#ff8fab', '#fb6f92', '#f0567f', '#d94470'], trunk: '#4a2430', ground: '#c8587a', fallen: true, puddles: false },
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
  autumn: {
    sky: ['#2a0f2e', '#7a1f2a', '#ff4800', '#ffaa00'],
    orb: ['#fff2a8', '#ffe066', '#ffcf33', '#ffb600', '#ff9100', '#ff6d00'],
    orbX: 70,
    orbBottom: HORIZON,
    orbR: 20,
    stripes: true,
    clouds: [
      [6, 16, 38, '#5a1a3a'],
      [14, 18, 30, '#7a2440'],
      [108, 12, 40, '#6a1f3c'],
      [30, 32, 34, '#ff6000'],
      [96, 36, 30, '#ff7900'],
    ],
    hillBack: '#5a1f14',
    hillFront: '#1f0e08',
    park: { leaves: ['#ffb600', '#ffaa00', '#ff9e00', '#ff9100', '#ff7900', '#ff6d00'], trunk: '#3a1d10', ground: '#1f0e08', fallen: true, puddles: false },
  },
  rain: {
    // затягнуте хмарами небо без сонця
    sky: ['#011f38', '#012a4a', '#013a63', '#2a6f97'],
    orb: [],
    orbX: 0,
    orbBottom: 0,
    orbR: 0,
    stripes: false,
    clouds: [
      [0, 18, 60, '#01304f'],
      [10, 20, 50, '#013a63'],
      [70, 16, 70, '#01304f'],
      [90, 18, 60, '#014f86'],
      [20, 26, 44, '#01497c'],
      [110, 24, 50, '#01497c'],
      [40, 34, 50, '#2a6f97'],
    ],
    hillBack: '#013a63',
    hillFront: '#01182b',
    park: { leaves: ['#61a5c2', '#468faf', '#2c7da0', '#2a6f97', '#1f5f80', '#174e6b'], trunk: '#0b1a26', ground: '#01182b', fallen: false, puddles: true },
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

/** Детермінований "випадковий" вибір: однаковий при кожному рендері. */
const hash = (x: number, y: number) => Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;

const GROUND = 52;

/**
 * Осінній парк: дерево з жовто-помаранчевою кроною, ліворуч лавочка й ліхтар.
 * Крона — кілька кіл, "розкладених" на пікселі 2×2; колір кожного пікселя
 * обирається хешем координат, а низ крони трохи темніший — з'являється об'єм.
 */
function park(p: Park) {
  const LEAVES = p.leaves;
  const els = [];
  // земля
  els.push(<rect key="ground" x={0} y={GROUND} width={W} height={H - GROUND} fill={p.ground} />);
  // світло ліхтаря: м'яке сяйво і пляма на землі (анімація мерехтіння — у CSS)
  els.push(
    <g key="glow" className="lamp-glow">
      <circle cx={92} cy={31} r={16} fill="url(#lamp)" />
      <ellipse cx={94} cy={GROUND + 1} rx={16} ry={2.5} fill="#ffd24d" opacity={0.28} />
    </g>,
  );
  // калюжі: блідо-блакитні, а та, що під ліхтарем, — з жовтим відблиском
  if (p.puddles) {
    const puddles: [number, number, number][] = [
      [70, 18, 0.35],
      [102, 22, 0.3],
      [140, 14, 0.3],
    ];
    puddles.forEach(([x, w, o], i) => {
      els.push(<rect key={`pd${i}`} x={x} y={GROUND + 2} width={w} height={2} fill="#61a5c2" opacity={o} />);
      els.push(<rect key={`pdh${i}`} x={x + 4} y={GROUND + 2} width={w / 3} height={1} fill="#a9d6e5" opacity={o + 0.2} />);
    });
    els.push(<rect key="pdlamp" x={88} y={GROUND + 3} width={10} height={1} fill="#ffd24d" opacity={0.55} />);
  }
  // опале листя на землі
  for (let x = 60; x < 150 && p.fallen; x += 2) {
    if (hash(x, 1) > 0.72) els.push(<rect key={`gl${x}`} x={x} y={GROUND + (hash(x, 2) > 0.5 ? 0 : 2)} width={2} height={1} fill={LEAVES[Math.floor(hash(x, 3) * LEAVES.length)]} />);
  }
  // стовбур і гілки
  els.push(<rect key="trunk" x={118} y={36} width={4} height={GROUND - 36} fill={p.trunk} />);
  els.push(<rect key="b1" x={113} y={39} width={5} height={2} fill={p.trunk} />);
  els.push(<rect key="b2" x={122} y={37} width={6} height={2} fill={p.trunk} />);
  // крона
  const blobs: [number, number, number][] = [
    [111, 31, 7],
    [123, 27, 9],
    [134, 32, 7],
    [121, 35, 6],
  ];
  for (let y = 18; y < 42; y += PX) {
    for (let x = 100; x < 144; x += PX) {
      const inside = blobs.some(([cx, cy, r]) => (x + 1 - cx) ** 2 + (y + 1 - cy) ** 2 < r * r);
      if (!inside) continue;
      // низ крони темніший: зсуваємо вибір кольору в бік помаранчевих
      const shade = Math.min(LEAVES.length - 1, Math.floor(hash(x, y) * 3 + ((y - 18) / 24) * 3.5));
      els.push(<rect key={`l${x}-${y}`} x={x} y={y} width={PX} height={PX} fill={LEAVES[shade]} />);
    }
  }
  // лавочка (спинка з двох дощок, сидіння, ніжки); верхні краї підсвічені ліхтарем
  const wood = '#5a2e18';
  const lit = '#a35a2a';
  els.push(<rect key="back1" x={97} y={40} width={16} height={1} fill={lit} />);
  els.push(<rect key="back2" x={97} y={42} width={16} height={1} fill={wood} />);
  els.push(<rect key="post1" x={98} y={40} width={1} height={6} fill={wood} />);
  els.push(<rect key="post2" x={111} y={40} width={1} height={6} fill={wood} />);
  els.push(<rect key="seat" x={96} y={46} width={18} height={1} fill={lit} />);
  els.push(<rect key="seat2" x={96} y={47} width={18} height={1} fill={wood} />);
  els.push(<rect key="leg1" x={98} y={48} width={1} height={4} fill={wood} />);
  els.push(<rect key="leg2" x={111} y={48} width={1} height={4} fill={wood} />);
  // ліхтар: основа, стовп, ковпак, скло, що світиться
  els.push(<rect key="lbase" x={89} y={GROUND - 2} width={6} height={2} fill="#140906" />);
  els.push(<rect key="lpost" x={91} y={33} width={2} height={GROUND - 35} fill="#140906" />);
  els.push(<rect key="lcap" x={89} y={27} width={6} height={2} fill="#140906" />);
  els.push(<rect key="ltop" x={91} y={26} width={2} height={1} fill="#140906" />);
  els.push(<rect key="lglass" x={90} y={29} width={4} height={4} fill="#ffe680" />);
  els.push(<rect key="lglass2" x={91} y={30} width={2} height={2} fill="#fffbe0" />);
  return els;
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

/** Тип-гард: TypeScript після нього знає, що це один із варіантів "Бурштину". */
const isAmberVariant = (t: ThemeId): t is `amber-${AmberScene}` => t.startsWith('amber-');
const isDeepVariant = (t: ThemeId): t is `deep-${DeepScene}` => t.startsWith('deep-');
const isSageVariant = (t: ThemeId): t is `sage-${SageScene}` => t.startsWith('sage-');
const isMistVariant = (t: ThemeId): t is `mist-${MistScene}` => t.startsWith('mist-');
const isLatteVariant = (t: ThemeId): t is `latte-${LatteScene}` => t.startsWith('latte-');
const isPeachVariant = (t: ThemeId): t is `peach-${PeachScene}` => t.startsWith('peach-');
const isPastelVariant = (t: ThemeId): t is `pastel-${PastelScene}` => t.startsWith('pastel-');

const isRainVariant = (t: ThemeId): t is `rain-${RainScene}` => t.startsWith('rain-');
const isAutumnVariant = (t: ThemeId): t is `autumn-${AutumnScene}` => t.startsWith('autumn-');
const isDuskVariant = (t: ThemeId): t is `dusk-${DuskScene}` => t.startsWith('dusk-');
const isWinterVariant = (t: ThemeId): t is `winter-${WinterScene}` => t.startsWith('winter-') && t !== 'winter-park';
const isSakuraVariant = (t: ThemeId): t is `sakura-${SakuraScene}` => t.startsWith('sakura-');

/** Пейзаж шапки дня. theme — щоб показати пейзаж іншої теми (прев'ю в налаштуваннях), інакше поточна. */
export function PixelSunset({ className, theme: forced }: { className?: string; theme?: ThemeId }) {
  const current = useTheme().theme;
  const theme = forced ?? current;
  if (isRainVariant(theme))
    return (
      <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
        {rainScene(theme.slice(5) as RainScene)}
      </svg>
    );
  if (isAutumnVariant(theme))
    return (
      <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
        {autumnScene(theme.slice(7) as AutumnScene)}
      </svg>
    );
  if (isDuskVariant(theme))
    return (
      <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
        {duskScene(theme.slice(5) as DuskScene)}
      </svg>
    );
  if (isWinterVariant(theme))
    return (
      <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
        {winterScene(theme.slice(7) as WinterScene)}
      </svg>
    );
  if (isSakuraVariant(theme))
    return (
      <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
        {sakuraScene(theme.slice(7) as SakuraScene)}
      </svg>
    );
  if (isPastelVariant(theme))
    return (
      <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
        {pastelScene(theme.slice(7) as PastelScene)}
      </svg>
    );
  if (isPeachVariant(theme))
    return (
      <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
        {peachScene(theme.slice(6) as PeachScene)}
      </svg>
    );
  if (isLatteVariant(theme))
    return (
      <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
        {latteScene(theme.slice(6) as LatteScene)}
      </svg>
    );
  if (isMistVariant(theme))
    return (
      <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
        {mistScene(theme.slice(5) as MistScene)}
      </svg>
    );
  if (isSageVariant(theme))
    return (
      <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
        {sageScene(theme.slice(5) as SageScene)}
      </svg>
    );
  if (isDeepVariant(theme))
    return (
      <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
        {deepScene(theme.slice(5) as DeepScene)}
      </svg>
    );
  if (isAmberVariant(theme))
    return (
      <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
        {amberScene(theme.slice(6) as AmberScene)}
      </svg>
    );
  if (theme === 'summer2' || theme === 'summerNight' || theme === 'japan')
    return (
      <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
        {theme === 'japan' ? japanScene() : summerPhotoScene(theme === 'summerNight')}
      </svg>
    );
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
        <radialGradient id="lamp">
          <stop offset="0" stopColor="#ffe066" stopOpacity="0.75" />
          <stop offset="0.4" stopColor="#ffcf33" stopOpacity="0.3" />
          <stop offset="1" stopColor="#ffb600" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id})`} />
      {s.stars && stars()}
      {s.clouds.map(([x, y, w, c], i) => (
        <rect key={`c${i}`} x={x} y={y} width={w} height={PX} fill={c} opacity={0.85} />
      ))}
      {orbRects(s)}
      {hills(HORIZON + 2, 4, 1.3, s.hillBack, s.snowCap)}
      {s.park ? park(s.park) : hills(H, 5, 4.1, s.hillFront, s.snowCap)}
    </svg>
  );
}
