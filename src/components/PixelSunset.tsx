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
  /** літнє озеро: дерева на тому березі, відображення у воді, трава й плед для пікніка */
  lake?: boolean;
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

/** "Літо 2" малюється окремо, растром (див. summerPhotoScene.tsx), тому тут його немає. */
const SCENES: Record<Exclude<ThemeId, 'summer2'>, Scene> = {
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
  summer: {
    // рожево-лавандове небо на заході; сонце й решту малює lake()
    sky: ['#b9a2dc', '#e3a6cf', '#f5aab9', '#ffc59c'],
    orb: [],
    orbX: 0,
    orbBottom: 0,
    orbR: 0,
    stripes: false,
    clouds: [
      [4, 18, 30, '#f7c3d6'],
      [12, 20, 40, '#e9a8cc'],
      [44, 22, 36, '#f9cfdc'],
      [96, 18, 44, '#f3b5d0'],
      [108, 20, 40, '#d9a0d0'],
      [60, 28, 40, '#ffd0c4'],
      [120, 28, 36, '#fbc2c8'],
      [20, 32, 30, '#ffd6b8'],
    ],
    hillBack: '#4f6b45',
    hillFront: '#7f9a52',
    lake: true,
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

const SHORE = 42; // лінія дальнього берега
const WATER_END = 50; // де починається ближній берег з травою

/**
 * Літнє озеро на заході (тема "Літо"). Усе — з прямокутників 2×2:
 * дерева — кола-крони, верба — крона з довгими "пасмами", відображення —
 * ті самі дерева, віддзеркалені вниз і порізані "брижами".
 */
function lake() {
  const els = [];
  const sunX = 66; // правіше від заголовка, щоб не ховалося за текстом
  // сонце низько над берегом + м'яке сяйво
  els.push(<circle key="sunglow" cx={sunX} cy={SHORE - 3} r={12} fill="url(#sunglow)" />);
  els.push(<rect key="sun1" x={sunX - 3} y={SHORE - 7} width={6} height={2} fill="#fff4c8" />);
  els.push(<rect key="sun2" x={sunX - 4} y={SHORE - 5} width={8} height={4} fill="#ffe7a3" />);

  // дерева на тому березі: [центр x, радіус крони, колір]
  const trees: [number, number, string][] = [
    [6, 4, '#4a6640'], [16, 5, '#3f5a3a'], [26, 4, '#557048'],
    [80, 5, '#4a6640'], [104, 5, '#46613e'], [114, 6, '#3a5236'], [124, 5, '#4f6b45'],
    [134, 7, '#3f5a3a'], [145, 6, '#4a6640'], [155, 7, '#3a5236'],
  ];
  const crowns: { x: number; y: number; c: string }[] = [];
  for (const [cx, r, c] of trees) {
    const cy = SHORE - r - 3;
    for (let y = cy - r; y < cy + r; y += PX)
      for (let x = cx - r; x < cx + r; x += PX)
        if ((x + 1 - cx) ** 2 + (y + 1 - cy) ** 2 < r * r) crowns.push({ x, y, c: hash(x, y) > 0.88 ? '#6a8a52' : c });
    els.push(<rect key={`tr${cx}`} x={cx - 1} y={cy + r - 2} width={2} height={SHORE - (cy + r - 2)} fill="#2f3d2a" />);
  }
  crowns.forEach(({ x, y, c }, i) => els.push(<rect key={`cr${i}`} x={x} y={y} width={PX} height={PX} fill={c} />));
  // плакуча верба: світліша крона й пасма до самої води
  const wx = 92;
  for (let y = SHORE - 14; y < SHORE - 7; y += PX)
    for (let x = wx - 6; x < wx + 6; x += PX)
      if ((x + 1 - wx) ** 2 + (y + 1 - (SHORE - 9)) ** 2 < 36) els.push(<rect key={`wc${x}-${y}`} x={x} y={y} width={PX} height={PX} fill={hash(x, y) > 0.5 ? '#9db56e' : '#89a45e'} />);
  for (let x = wx - 7; x <= wx + 6; x += 2) {
    const len = 5 + Math.round(hash(x, 7) * 3);
    els.push(<rect key={`ws${x}`} x={x} y={SHORE - 9} width={1} height={len} fill={hash(x, 9) > 0.5 ? '#9db56e' : '#7f9a52'} />);
  }
  // смужка трави на тому березі
  els.push(<rect key="farbank" x={0} y={SHORE} width={W} height={1} fill="#6f8a4c" />);

  // вода: рожеве небо в ній + темні віддзеркалені крони, порізані брижами
  els.push(<rect key="water" x={0} y={SHORE + 1} width={W} height={WATER_END - SHORE - 1} fill="url(#water)" />);
  crowns.forEach(({ x, y }, i) => {
    const ry = SHORE + (SHORE - y); // дзеркально від лінії берега
    if (ry < WATER_END && hash(x, ry) > 0.25) els.push(<rect key={`rf${i}`} x={x} y={ry} width={PX} height={1} fill="#4d4a5a" opacity={0.45} />);
  });
  // сонячна доріжка
  for (let y = SHORE + 2; y < WATER_END; y += 2) {
    const w = 2 + Math.round(hash(y, 5) * 4);
    els.push(<rect key={`sp${y}`} x={sunX - w / 2} y={y} width={w} height={1} fill="#fff1c2" opacity={0.85} />);
  }
  // брижі
  for (let i = 0; i < 14; i++) {
    const x = Math.round(hash(i, 11) * (W / 2)) * 2;
    const y = SHORE + 3 + Math.round(hash(i, 13) * 3) * 2;
    els.push(<rect key={`rp${i}`} x={x} y={y} width={6} height={1} fill="#fbe0ea" opacity={0.6} />);
  }

  // ближній берег: трава з нерівним краєм і рожевими квіточками
  els.push(<rect key="grass" x={0} y={WATER_END} width={W} height={H - WATER_END} fill="#7f9a52" />);
  for (let x = 0; x < W; x += 2) {
    const up = Math.round(hash(x, 21) * 2) * 1;
    els.push(<rect key={`gb${x}`} x={x} y={WATER_END - up} width={2} height={up + 1} fill={hash(x, 23) > 0.5 ? '#9ab868' : '#8aa85c'} />);
    if (hash(x, 25) > 0.78) els.push(<rect key={`fl${x}`} x={x} y={WATER_END + 2 + Math.round(hash(x, 27) * 3) * 2} width={1} height={1} fill={hash(x, 29) > 0.5 ? '#ffc2d6' : '#ffffff'} />);
  }

  // плед для пікніка (трохи в перспективі) з книжкою, чашкою, тюльпанами й випічкою.
  // Стоїть у нижньому центрі: зліва внизу шапки — прогрес дня, справа — кнопки.
  for (let y = 53; y < H; y++) {
    const x0 = 76 - (y - 53);
    els.push(<rect key={`bl${y}`} x={x0} y={y} width={34} height={1} fill={y % 3 === 0 ? '#f3dbe5' : '#fdf1f5'} />);
  }
  els.push(<rect key="book" x={76} y={55} width={7} height={2} fill="#f5e6cc" />);
  els.push(<rect key="book2" x={79} y={55} width={1} height={2} fill="#d9c3a0" />);
  els.push(<rect key="cup" x={86} y={55} width={3} height={3} fill="#ffffff" />);
  els.push(<rect key="coffee" x={86} y={55} width={3} height={1} fill="#c58a5a" />);
  const tulips: [number, number, string][] = [
    [92, 54, '#f48fb1'], [94, 55, '#ffd1dc'], [96, 54, '#f7a1c0'], [98, 55, '#ffe3ea'], [100, 54, '#f48fb1'],
  ];
  tulips.forEach(([x, y, c], i) => {
    els.push(<rect key={`ts${i}`} x={x + 1} y={y + 2} width={1} height={3} fill="#6f9a52" />);
    els.push(<rect key={`tp${i}`} x={x} y={y} width={2} height={2} fill={c} />);
  });
  els.push(<rect key="cake" x={103} y={56} width={5} height={2} fill="#f2c9a0" />);
  els.push(<rect key="cake2" x={104} y={58} width={3} height={1} fill="#ffffff" />);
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

export function PixelSunset({ className }: { className?: string }) {
  const { theme } = useTheme();
  if (theme === 'summer2')
    return (
      <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden>
        {summerPhotoScene()}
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
        <radialGradient id="sunglow">
          <stop offset="0" stopColor="#fff2c0" stopOpacity="0.9" />
          <stop offset="0.5" stopColor="#ffd59a" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffc59c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2b3c4" />
          <stop offset="1" stopColor="#c99bc4" />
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
      {!s.lake && hills(HORIZON + 2, 4, 1.3, s.hillBack, s.snowCap)}
      {s.lake ? lake() : s.park ? park(s.park) : hills(H, 5, 4.1, s.hillFront, s.snowCap)}
    </svg>
  );
}
