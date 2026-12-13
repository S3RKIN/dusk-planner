/**
 * П'ять варіантів пейзажу для "Глибини" (бірюза, глибокий синій, фіолетовий):
 * грибний ліс, глибоке море, північне сяйво, світні хвилі й кришталева печера.
 * Як і "Бурштин": растр 160×60 (pixelRaster.tsx) + живі шари, якими керує CSS
 * (класи .scene-* у global.css). Сцени рахуються один раз і кешуються.
 * Верхні ~18 рядків на широкому екрані обрізаються, тож головне — нижче.
 */
import type { ReactElement } from 'react';
import { type Grid, W, H, emptyGrid, hash, mix, ramp, toRects } from './pixelRaster';

export type DeepScene = 'fungi' | 'sea' | 'aurora' | 'waves' | 'crystal';

const TEAL = '#17c3b2';
const TEAL_LIGHT = '#7ff5e6';
const TEAL_DARK = '#0b6e70';
const PURPLE_DARK = '#3e1f47';

const layer = (key: string, className: string, g: Grid) => (
  <g key={key} className={className}>
    {toRects(g)}
  </g>
);
const canvas = (fill: string): Grid => Array.from({ length: H }, () => Array<string>(W).fill(fill));
const setter = (g: Grid) => (x: number, y: number, c: string) => {
  x = Math.round(x);
  y = Math.round(y);
  if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c;
};
const gradient = (g: Grid, from: number, to: number, stops: [number, string][]) => {
  for (let y = from; y < to; y++) for (let x = 0; x < W; x++) g[y][x] = ramp(stops, y);
};
const stars = (g: Grid, to: number, density = 0.988) => {
  for (let y = 0; y < to; y++) for (let x = 0; x < W; x++) if (hash(x * 5, y * 11) > density) g[y][x] = hash(x, y) > 0.5 ? '#ffffff' : '#a9c7ff';
};
const twinkles = (to: number) => {
  const t = emptyGrid();
  for (let y = 0; y < to; y++) for (let x = 0; x < W; x++) if (hash(x * 17, y * 3) > 0.993) t[y][x] = '#ffffff';
  return t;
};

// ───────────────────────── 1. Грибний ліс ─────────────────────────
function fungi(): ReactElement[] {
  const g = canvas('#12081f');
  const set = setter(g);
  const GROUND = 49;
  gradient(g, 0, GROUND, [
    [0, '#0b0515'],
    [22, '#1e0f33'],
    [40, PURPLE_DARK],
    [GROUND, '#4d2a5c'],
  ]);
  // дальні гриби — фіолетові силуети в тумані
  const capShape = (g2: (x: number, y: number, c: string) => void, cx: number, cy: number, rx: number, ry: number, top: string, under: string, rim: string) => {
    for (let y = Math.floor(cy - ry); y <= cy + 1; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (y <= cy && d > 1) continue;
        if (y > cy && Math.abs(x - cx) > rx - 1) continue;
        g2(x, y, y > cy - 0.5 ? under : d > 0.72 ? rim : hash(x, y) > 0.86 ? TEAL_LIGHT : top);
      }
  };
  const stem = (cx: number, top: number, w: number, c: string, edge: string) => {
    for (let y = top; y < GROUND + 1; y++) {
      const bend = Math.sin(y * 0.12 + cx) * 0.8;
      for (let x = Math.round(cx - w / 2 + bend); x <= Math.round(cx + w / 2 + bend); x++) set(x, y, x === Math.round(cx + w / 2 + bend) ? edge : c);
    }
  };
  [
    [18, 34, 9, 3],
    [62, 36, 8, 3],
    [92, 33, 10, 4],
    [150, 35, 9, 3],
  ].forEach(([cx, cy, rx, ry]) => {
    stem(cx, cy, 2, '#3b2150', '#3b2150');
    capShape(set, cx, cy, rx, ry, '#4a2a63', '#2f1840', '#5a3477');
  });
  // земля: темний бірюзовий мох з вкрапленнями
  for (let y = GROUND; y < H; y++)
    for (let x = 0; x < W; x++) set(x, y, hash(x, y) > 0.88 ? '#12464a' : y === GROUND ? '#1b5e5f' : '#0a2a2e');
  // великі гриби: ніжка, шапка, світні нитки знизу
  const glow = emptyGrid(); // ореол навколо шапок — "дихає"
  const threads = emptyGrid(); // нитки під шапками — мерехтять
  const big: [number, number, number, number, number][] = [
    // cx, cy (низ шапки), rx, ry, товщина ніжки
    [116, 27, 22, 7, 5],
    [42, 31, 15, 5, 4],
    [80, 38, 9, 3, 3],
    [150, 39, 8, 3, 2],
  ];
  for (const [cx, cy, rx, ry, w] of big) {
    stem(cx, cy, w, TEAL_DARK, '#0e8c8a');
    for (let y = Math.floor(cy - ry - 4); y < cy + 8; y++)
      for (let x = Math.floor(cx - rx - 5); x <= cx + rx + 5; x++) {
        const d = Math.hypot((x - cx) / (rx + 5), (y - cy + ry / 2) / (ry + 6));
        if (d < 1 && y >= 0 && y < H && x >= 0 && x < W) glow[y][x] = `rgba(23, 195, 178, ${(0.16 * (1 - d)).toFixed(2)})`;
      }
    capShape(set, cx, cy, rx, ry, TEAL, '#085a5c', '#0e9b94');
    for (let x = Math.round(cx - rx + 2); x <= cx + rx - 2; x += 2) {
      if (hash(x, cy) < 0.45) continue;
      const len = 2 + Math.round(hash(x, 7) * (ry + 2));
      for (let y = cy + 1; y < cy + 1 + len && y < GROUND; y++) threads[y][x] = y === cy + len ? TEAL_LIGHT : '#2fd6c4';
    }
  }
  // маленькі світні грибочки на землі
  const nubs = emptyGrid();
  for (let x = 4; x < W - 4; x += 3)
    if (hash(x, 99) > 0.72) {
      nubs[GROUND - 1][x] = hash(x, 5) > 0.5 ? TEAL_LIGHT : '#c18ef0';
      nubs[GROUND][x] = '#0e8c8a';
    }
  return [...toRects(g), layer('gl', 'scene-breathe', glow), layer('th', 'scene-shimmer', threads), layer('nb', 'scene-sparkle', nubs)];
}

// ───────────────────────── 2. Глибоке море ─────────────────────────
function sea(): ReactElement[] {
  const g = canvas('#071b33');
  const set = setter(g);
  const SAND = 52;
  gradient(g, 0, SAND, [
    [0, '#1f8a8f'],
    [14, '#0f5560'],
    [30, '#0a2d47'],
    [SAND, '#0a1630'],
  ]);
  // пісок і каміння
  for (let y = SAND; y < H; y++) for (let x = 0; x < W; x++) set(x, y, hash(x, y) > 0.8 ? '#24375a' : y === SAND ? '#2c4268' : '#1a2a48');
  for (const [cx, r] of [
    [20, 4],
    [104, 5],
    [146, 3],
  ])
    for (let y = SAND - r; y < SAND + 1; y++)
      for (let x = cx - r * 1.5; x <= cx + r * 1.5; x++) if (Math.hypot((x - cx) / 1.5, y - SAND) < r) set(x, y, y < SAND - r / 2 ? '#2e4470' : '#1d2c4d');
  // корали: фіолетові "віяла"
  const coral = (cx: number, h: number, c: string) => {
    for (let i = 0; i < 5; i++) {
      const a = -0.9 + i * 0.45;
      for (let t = 0; t < h; t++) set(cx + Math.sin(a) * t * 0.7, SAND - Math.cos(a) * t, c);
    }
  };
  coral(58, 7, '#9b4dca');
  coral(126, 6, '#c062b8');
  coral(34, 5, '#7b3fa0'); // фіолетовий — з палітри теми
  // промені світла згори: три кадри, що повільно змінюють один одного
  const rays = [emptyGrid(), emptyGrid(), emptyGrid()];
  rays.forEach((r, k) => {
    for (let i = 0; i < 5; i++) {
      const x0 = 14 + i * 34 + k * 5;
      for (let y = 0; y < SAND; y++) {
        const cx = x0 + y * 0.35;
        const w = 2 + y * 0.06;
        const a = Math.max(0, 0.16 - y * 0.0028);
        for (let x = Math.round(cx - w); x <= Math.round(cx + w); x++) if (x >= 0 && x < W) r[y][x] = `rgba(160, 245, 235, ${a.toFixed(3)})`;
      }
    }
  });
  // водорості: два кадри гойдання
  const weed = [emptyGrid(), emptyGrid(), emptyGrid()];
  weed.forEach((wg, k) => {
    for (const [bx, h, c] of [
      [10, 16, '#1b8a6b'],
      [26, 12, '#16a37f'],
      [74, 18, '#1b8a6b'],
      [88, 11, '#16a37f'],
      [138, 15, '#1b8a6b'],
      [154, 12, '#16a37f'],
    ] as const)
      for (let t = 0; t < h; t++) {
        const x = bx + Math.sin(t * 0.35 + k * 2.1) * (t / h) * 2.2;
        wg[SAND - t][Math.round(x)] = c;
        if (t % 3 === 0) wg[SAND - t][Math.round(x) + 1] = c;
      }
  });
  // медузи: світні купола з щупальцями, кожна плаває вгору-вниз окремо
  const jellies: ReactElement[] = [];
  (
    [
      [48, 26, '#c18ef0', '#7b3fa0'],
      [98, 32, TEAL_LIGHT, TEAL],
      [138, 22, '#e3a6ff', '#9b4dca'],
    ] as const
  ).forEach(([cx, cy, light, dark], k) => {
    const j = emptyGrid();
    for (let y = cy - 3; y <= cy; y++)
      for (let x = cx - 4; x <= cx + 4; x++) if (Math.hypot((x - cx) / 4, (y - cy) / 3.4) <= 1) j[y][x] = y < cy - 1 ? light : dark;
    for (let x = cx - 3; x <= cx + 3; x += 2) for (let y = cy + 1; y < cy + 6 + ((x + k) % 3); y++) j[y][x + ((y + k) % 2)] = `rgba(193, 142, 240, 0.55)`;
    // ореол
    for (let y = cy - 7; y <= cy + 4; y++)
      for (let x = cx - 8; x <= cx + 8; x++) {
        const d = Math.hypot((x - cx) / 8, (y - cy + 1) / 6);
        if (d < 1 && !j[y][x]) j[y][x] = `rgba(193, 142, 240, ${(0.12 * (1 - d)).toFixed(2)})`;
      }
    jellies.push(layer(`j${k}`, `scene-float scene-float--${k}`, j));
  });
  return [
    ...toRects(g),
    ...rays.map((r, k) => layer(`r${k}`, `scene-fade3 scene-fade3--${k}`, r)),
    ...weed.map((wg, k) => layer(`w${k}`, `scene-slow3 scene-slow3--${k}`, wg)),
    ...jellies,
  ];
}

// ───────────────────────── 3. Північне сяйво ─────────────────────────
function aurora(): ReactElement[] {
  const g = canvas('#050816');
  const set = setter(g);
  const WATER = 46;
  gradient(g, 0, WATER, [
    [0, '#03050f'],
    [20, '#0a1430'],
    [WATER, '#16294a'],
  ]);
  stars(g, 40);
  const tw = twinkles(40);
  // сяйво: три кадри "штор", що переливаються одна в одну
  const curtains = [emptyGrid(), emptyGrid(), emptyGrid()];
  const reflect = [emptyGrid(), emptyGrid(), emptyGrid()];
  curtains.forEach((cg, k) => {
    for (let x = 0; x < W; x++) {
      const base = 30 + Math.sin(x * 0.045 + k * 0.9) * 4 + Math.sin(x * 0.11 + k * 2) * 1.5;
      const height = 9 + Math.sin(x * 0.07 + k * 1.7) * 4 + (hash(x, k) - 0.5) * 2;
      for (let y = Math.round(base - height); y <= Math.round(base); y++) {
        if (y < 0) continue;
        const t = (base - y) / height; // 0 — низ, 1 — верх
        const a = (1 - t) * 0.5 * (0.6 + 0.4 * Math.abs(Math.sin(x * 0.3 + k)));
        const c = t < 0.45 ? `rgba(63, 245, 200, ${a.toFixed(2)})` : `rgba(170, 110, 230, ${(a * 0.9).toFixed(2)})`;
        cg[y][x] = c;
        const ry = WATER + 1 + Math.round((WATER - y) * 0.35);
        if (ry < H && (ry + x) % 2 === 0) reflect[k][ry][x] = c;
      }
    }
  });
  // гори з засніженими вершинами
  for (let x = 0; x < W; x++) {
    const top = 36 + Math.abs(Math.sin(x * 0.04 + 0.7)) * -8 + Math.sin(x * 0.13) * 1.5 + (x > 60 && x < 100 ? 4 : 0);
    for (let y = Math.round(top); y < WATER; y++) set(x, y, y < top + 2 ? '#8fa6c8' : '#0c152b');
  }
  // вода фіорду
  for (let y = WATER; y < H; y++) for (let x = 0; x < W; x++) set(x, y, mix('#0b1830', '#040814', (y - WATER) / (H - WATER)));
  // берег зліва: будиночок з вогником і ялини
  for (let y = WATER - 2; y < WATER + 1; y++) for (let x = 0; x < 50; x++) set(x, y, '#060a16');
  for (let y = WATER - 8; y < WATER - 2; y++) for (let x = 26; x < 36; x++) set(x, y, '#2a1e1a');
  for (let y = WATER - 12; y < WATER - 8; y++) {
    const half = WATER - 8 - y + 1;
    for (let x = 31 - half - 1; x <= 30 + half + 1; x++) set(x, y, '#1a1220');
  }
  const win = emptyGrid();
  for (let y = WATER - 6; y < WATER - 4; y++) for (let x = 29; x < 32; x++) win[y][x] = '#ffc46b';
  for (let y = WATER - 7; y < WATER + 4; y++)
    for (let x = 20; x < 42; x++) {
      const d = Math.hypot((x - 30) / 11, (y - WATER + 5) / 6);
      if (d < 1 && !win[y][x]) win[y][x] = `rgba(255, 196, 107, ${(0.16 * (1 - d)).toFixed(2)})`;
    }
  const pine = (cx: number, top: number) => {
    for (let y = top; y < WATER; y++) {
      const half = Math.floor((y - top) / 2.3);
      for (let x = cx - half; x <= cx + half; x++) set(x, y, '#03060e');
    }
  };
  [8, 15, 44, 140, 148, 156].forEach((x, i) => pine(x, 32 + (i % 3) * 2));
  return [
    ...toRects(g),
    layer('tw', 'scene-sparkle', tw),
    ...curtains.map((c, k) => layer(`a${k}`, `scene-fade3 scene-fade3--${k}`, c)),
    ...reflect.map((c, k) => layer(`ar${k}`, `scene-fade3 scene-fade3--${k}`, c)),
    layer('win', 'lamp-glow', win),
  ];
}

// ───────────────────────── 4. Світні хвилі ─────────────────────────
function waves(): ReactElement[] {
  const g = canvas('#050816');
  const set = setter(g);
  const SEA = 32;
  const SHORE = 46;
  gradient(g, 0, SEA, [
    [0, '#03050f'],
    [18, '#0b1030'],
    [SEA, '#23194a'],
  ]);
  stars(g, SEA - 2);
  const tw = twinkles(SEA - 2);
  // місяць-серп
  for (let y = 14; y < 30; y++)
    for (let x = 30; x < 46; x++) {
      const d = Math.hypot(x - 38, y - 22);
      if (d < 4.5 && Math.hypot(x - 40, y - 20.5) > 3.8) set(x, y, '#e8f4ff');
    }
  // море: темне, з дальніми бірюзовими гребенями
  for (let y = SEA; y < SHORE; y++)
    for (let x = 0; x < W; x++) set(x, y, mix('#101a3a', '#0a1a34', (y - SEA) / (SHORE - SEA)));
  const far = emptyGrid();
  for (let y = SEA + 1; y < SHORE - 3; y++)
    for (let x = 0; x < W; x++) if (Math.sin(x * 0.2 + y * 3.1) + (hash(x, y) - 0.5) * 0.8 > 1.25) far[y][x] = y < SEA + 5 ? '#1f6f8a' : '#2fb5b0';
  // пісок
  for (let y = SHORE; y < H; y++) for (let x = 0; x < W; x++) set(x, y, hash(x, y) > 0.85 ? '#2a2440' : mix('#1d1935', '#110e22', (y - SHORE) / (H - SHORE)));
  // три кадри хвилі, що набігає: смуга піни спалахує бірюзовим
  const surf = [emptyGrid(), emptyGrid(), emptyGrid()];
  surf.forEach((sg, k) => {
    const reach = SHORE - 2 + k * 2; // як далеко хвиля забігає на пісок
    for (let x = 0; x < W; x++) {
      const edge = Math.round(reach + Math.sin(x * 0.09 + k) * 1.5 + Math.sin(x * 0.27) * 0.7);
      for (let y = SHORE - 3; y <= edge && y < H; y++) {
        const front = edge - y;
        sg[y][x] = front === 0 ? TEAL_LIGHT : front === 1 ? '#3ff5e0' : front < 4 ? 'rgba(23, 195, 178, 0.55)' : 'rgba(23, 195, 178, 0.25)';
      }
    }
  });
  // світні сліди на піску, що згасають
  const trail = emptyGrid();
  for (let x = 0; x < W; x++)
    for (let y = SHORE + 3; y < SHORE + 9 && y < H; y++) if (hash(x * 3, y * 7) > 0.94) trail[y][x] = hash(x, y) > 0.5 ? '#3ff5e0' : '#1aa6a0';
  return [
    ...toRects(g),
    layer('tw', 'scene-sparkle', tw),
    layer('far', 'scene-shimmer', far),
    ...surf.map((s, k) => layer(`s${k}`, `scene-fade3 scene-fade3--${k}`, s)),
    layer('tr', 'scene-sparkle scene-sparkle--late', trail),
  ];
}

// ───────────────────────── 5. Кришталева печера ─────────────────────────
function crystal(): ReactElement[] {
  const g = canvas('#0b0718');
  const set = setter(g);
  const LAKE = 46;
  gradient(g, 0, LAKE, [
    [0, '#05030c'],
    [26, '#120b26'],
    [LAKE, '#1d1236'],
  ]);
  // стіни печери з фактурою
  for (let y = 0; y < LAKE; y++)
    for (let x = 0; x < W; x++) if (hash(x * 3, y * 5) > 0.93) set(x, y, mix(g[y][x], '#2a1e48', 0.6));
  // сталактити згори (довгі — щоб їх було видно й на широкому екрані)
  for (let x = 2; x < W; x += 5) {
    const len = 18 + Math.round(hash(x, 1) * 10);
    for (let y = 0; y < len; y++) {
      const half = Math.max(0, Math.round((1 - y / len) * 2.2));
      for (let dx = -half; dx <= half; dx++) set(x + dx, y, dx === half ? '#2a1e48' : '#150e2a');
    }
  }
  // кристали: витягнуті призми з гострою верхівкою, світла грань ліворуч
  const glowA = emptyGrid();
  const glowB = emptyGrid();
  const prism = (cx: number, base: number, h: number, w: number, lean: number, light: string, mid: string, dark: string, gl: Grid) => {
    for (let t = 0; t < h; t++) {
      const y = base - t;
      const tip = t > h - w;
      const half = tip ? Math.max(0, w - (t - (h - w)) - 1) : w;
      const x0 = cx + lean * t;
      for (let dx = -half; dx <= half; dx++) set(x0 + dx, y, dx < 0 ? light : dx === 0 ? mid : dark);
    }
    // ореол — окремим шаром
    for (let y = base - h - 3; y <= base + 1; y++)
      for (let x = cx - w - 5; x <= cx + w + 5 + lean * h; x++) {
        const d = Math.hypot((x - cx - lean * (base - y)) / (w + 5), (y - base + h / 2) / (h / 2 + 3));
        if (d < 1 && y >= 0 && y < H && x >= 0 && x < W) gl[y][Math.round(x)] = `rgba(${light === TEAL_LIGHT ? '63, 245, 220' : '193, 142, 240'}, ${(0.15 * (1 - d)).toFixed(2)})`;
      }
  };
  const T = [TEAL_LIGHT, TEAL, TEAL_DARK] as const;
  const P = ['#e3a6ff', '#9b4dca', '#4d194d'] as const;
  prism(30, LAKE, 14, 2, -0.15, ...T, glowA);
  prism(38, LAKE, 9, 2, 0.2, ...P, glowB);
  prism(24, LAKE, 7, 1, -0.3, ...P, glowB);
  prism(70, LAKE, 6, 1, 0.1, ...T, glowB);
  prism(112, LAKE, 17, 3, 0.1, ...P, glowA);
  prism(121, LAKE, 11, 2, 0.3, ...T, glowB);
  prism(104, LAKE, 8, 1, -0.3, ...T, glowA);
  prism(148, LAKE, 12, 2, -0.1, ...T, glowB);
  // підземне озеро: відображення кристалів і сталактитів
  for (let y = LAKE; y < H; y++)
    for (let x = 0; x < W; x++) {
      const my = LAKE - 1 - (y - LAKE);
      const src = my >= 0 ? g[my][x + (y % 2)] ?? g[my][x] : '#0b0718';
      set(x, y, mix(mix(src, '#0a0820', 0.55), '#05030c', (y - LAKE) / (H - LAKE) * 0.6));
    }
  for (let x = 0; x < W; x++) set(x, LAKE, '#2a1e48');
  // краплі: падають зі сталактитів у озеро (CSS: .scene-drip)
  const drips: ReactElement[] = [];
  [47, 92, 132].forEach((x, k) => {
    const d = emptyGrid();
    d[20][x] = TEAL_LIGHT;
    d[21][x] = 'rgba(127, 245, 230, 0.5)';
    drips.push(layer(`d${k}`, `scene-drip scene-drip--${k}`, d));
  });
  return [...toRects(g), layer('ga', 'scene-breathe', glowA), layer('gb', 'scene-breathe scene-breathe--late', glowB), ...drips];
}

const PAINTERS: Record<DeepScene, () => ReactElement[]> = { fungi, sea, aurora, waves, crystal };
const cache: Partial<Record<DeepScene, ReactElement[]>> = {};
export function deepScene(kind: DeepScene): ReactElement[] {
  return (cache[kind] ??= PAINTERS[kind]());
}
