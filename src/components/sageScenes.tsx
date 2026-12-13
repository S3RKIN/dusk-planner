/**
 * Чотири варіанти пейзажу для "Шавлії" (приглушені сіро-зелені відтінки):
 * туманний ліс, дзен-сад, озеро з човном і водоспад.
 * Так само, як "Бурштин" і "Глибина": растр 160×60 (pixelRaster.tsx) + живі шари,
 * якими керує CSS (класи .scene-* у global.css). Сцени рахуються один раз і кешуються.
 * Верхні ~18 рядків на широкому екрані обрізаються, тож головне — нижче.
 */
import type { ReactElement } from 'react';
import { type Grid, W, H, emptyGrid, hash, mix, ramp, toRects } from './pixelRaster';

export type SageScene = 'forest' | 'garden' | 'lake' | 'falls';

// палітра "Шавлії": від найтемнішого до найсвітлішого
const S0 = '#1f2a30';
const S1 = '#2f3e46';
const S2 = '#354f52';
const S3 = '#52796f';
const S4 = '#84a98c';
const S5 = '#cad2c5';
const FOG = '202, 210, 197'; // S5 у вигляді rgb для напівпрозорого туману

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

/** Хвиляста лінія хребта: висота залежить від x через кілька синусоїд. */
const ridge = (x: number, base: number, amp: number, seed: number) =>
  Math.round(base - amp * (0.55 * Math.sin(x / 17 + seed) + 0.3 * Math.sin(x / 7.3 + seed * 2) + 0.15 * Math.sin(x / 3.1 + seed * 3)));

/** Піксельна ялина: ярусами, що ширшають донизу, зі світлим краєм з одного боку. */
const pine = (set: ReturnType<typeof setter>, cx: number, base: number, h: number, col: string, edge?: string) => {
  for (let t = 0; t < h; t++) {
    const half = Math.round((t % 5) * 0.45 + t * 0.24);
    for (let dx = -half; dx <= half; dx++) set(cx + dx, base - h + t, edge && dx === -half ? edge : col);
  }
  set(cx, base, col);
  set(cx, base + 1, col);
};

/** Смуга туману: напівпрозора, з м'якими "клаптями" по x. */
const fogBand = (g: Grid, y0: number, y1: number, alpha: number, seed: number) => {
  const mid = (y0 + y1) / 2;
  const half = (y1 - y0) / 2;
  for (let y = y0; y <= y1; y++)
    for (let x = 0; x < W; x++) {
      const v = 0.55 + 0.45 * Math.sin(x / 11 + seed) * Math.sin(x / 5.7 + seed * 1.7);
      const a = alpha * v * (1 - Math.abs(y - mid) / (half + 1));
      if (a > 0.02 && y >= 0 && y < H) g[y][x] = `rgba(${FOG}, ${a.toFixed(3)})`;
    }
};

// ───────────────────────── 1. Туманний ліс ─────────────────────────
function forest(): ReactElement[] {
  const g = canvas(S2);
  const set = setter(g);
  gradient(g, 0, H, [
    [0, S2],
    [18, '#5f8579'],
    [32, '#a9bdb0'],
    [40, S5],
  ]);
  // бліде сонце за туманом
  const sun = emptyGrid();
  for (let y = 8; y < 40; y++)
    for (let x = 96; x < 136; x++) {
      const d = Math.hypot(x - 116, y - 23);
      if (d < 6) set(x, y, '#e6ebe2');
      else if (d < 16) sun[y][x] = `rgba(240, 244, 236, ${(0.3 * (1 - (d - 6) / 10)).toFixed(3)})`;
    }
  // далекі гори
  for (let x = 0; x < W; x++) for (let y = ridge(x, 33, 7, 1); y < H; y++) set(x, y, '#9db3a5');
  // три ряди лісу: що ближче, то темніший і вищий
  const rows: [number, number, number, string, number][] = [
    // [лінія землі, висота ялин, крок, колір, зерно]
    [40, 7, 4, '#86a394', 3],
    [46, 11, 5, S3, 7],
    [52, 15, 7, S2, 11],
  ];
  const fogs: Grid[] = [];
  rows.forEach(([base, h, step, col, seed], i) => {
    for (let x = 0; x < W; x++) for (let y = base; y < H; y++) set(x, y, col);
    for (let x = -2; x < W + 2; x += step) {
      const hh = h - Math.round(hash(x, seed) * h * 0.35);
      pine(set, x + Math.round(hash(x, seed + 1) * 2), base, hh, col);
    }
    // туман між рядами — у власному шарі, щоб повільно дрейфувати
    const f = emptyGrid();
    fogBand(f, base - 3, base + 2, 0.42 - i * 0.12, seed);
    fogs.push(f);
  });
  // великі ялини на передньому плані по краях (у тіні) — над туманом, окремим шаром
  const front = emptyGrid();
  const fset = setter(front);
  for (const [cx, h] of [[6, 30], [17, 22], [146, 34], [156, 26]] as const) pine(fset, cx, H - 1, h, S0, S1);
  for (let x = 0; x < W; x++) for (let y = 57; y < H; y++) fset(x, y, S1);
  // зграйка птахів, що пролітає (як метеор — рух і пауза)
  const birds = emptyGrid();
  for (const [bx, by] of [[104, 22], [108, 20], [112, 23]] as const) {
    birds[by][bx] = S1;
    birds[by - 1][bx - 1] = S1;
    birds[by - 1][bx + 1] = S1;
  }
  return [
    ...toRects(g),
    layer('sun', 'scene-breathe', sun),
    ...fogs.map((f, i) => layer(`f${i}`, `scene-drift scene-drift--${i}`, f)),
    layer('birds', 'scene-birds', birds),
    layer('front', '', front),
  ];
}

// ───────────────────────── 2. Дзен-сад ─────────────────────────
function garden(): ReactElement[] {
  const g = canvas(S2);
  const set = setter(g);
  const GROUND = 41;
  gradient(g, 0, GROUND, [
    [0, S2],
    [20, '#6f9083'],
    [GROUND, '#b3c4b8'],
  ]);
  // пагорби в серпанку
  for (let x = 0; x < W; x++) for (let y = ridge(x, 36, 5, 4); y < GROUND; y++) set(x, y, '#93ab9c');
  // низька кам'яна стіна з дахом з черепиці
  for (let x = 0; x < W; x++) {
    for (let y = GROUND - 6; y < GROUND; y++) set(x, y, y === GROUND - 6 ? '#e3e8df' : hash(x * 3, y) > 0.85 ? '#b9c5b9' : '#cdd6cb');
    set(x, GROUND - 7, S1);
    set(x, GROUND - 8, x % 3 === 0 ? S2 : S1);
  }
  // гравій, розчесаний граблями: світлі й тіньові лінії
  const rocks: [number, number, number, number][] = [
    // [x, y, піврадіус по x, по y]
    [46, 50, 7, 4],
    [58, 53, 4, 2],
    [96, 49, 5, 3],
  ];
  const ringAt = (x: number, y: number) => {
    for (const [rx, ry, ax, ay] of rocks) {
      const d = Math.hypot((x - rx) / (ax + 0.5), (y - ry) / (ay + 0.5));
      if (d < 3.2) return d;
    }
    return 0;
  };
  for (let y = GROUND; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d = ringAt(x, y);
      const line = d ? Math.round(d * 3) % 2 === 0 : y % 2 === 0;
      set(x, y, line ? '#bccabd' : '#d9e0d4');
    }
  // камені з мохом
  for (const [rx, ry, ax, ay] of rocks)
    for (let y = ry - ay - 1; y <= ry + 1; y++)
      for (let x = rx - ax; x <= rx + ax; x++) {
        const d = Math.hypot((x - rx) / ax, (y - ry) / (ay + 1));
        if (d > 1) continue;
        const moss = y < ry - ay + 1 + hash(x, y) * 1.5;
        set(x, y, moss ? (x < rx ? S4 : S3) : x < rx - ax / 3 ? '#7d8a86' : x > rx + ax / 3 ? '#4a5557' : '#636f6e');
      }
  // кам'яний ліхтар (торо): широка основа, товстий стовп, вогнище й дах з піднятими краями
  const LX = 74;
  const stone = '#8a9692';
  const stoneDark = '#5a6663';
  const box = (x0: number, x1: number, y0: number, y1: number) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, x === x1 ? stoneDark : stone);
  };
  box(LX - 4, LX + 4, 52, 53); // основа
  box(LX - 1, LX + 1, 45, 51); // стовп
  box(LX - 4, LX + 4, 44, 44); // полиця
  box(LX - 3, LX + 3, 39, 43); // вогнище (вікно — у шарі світла)
  box(LX - 6, LX + 6, 37, 38); // дах
  set(LX - 7, 36, stone);
  set(LX + 7, 36, stoneDark);
  box(LX - 3, LX + 3, 36, 36);
  box(LX - 1, LX + 1, 34, 35); // верхівка
  const glow = emptyGrid();
  for (let y = 40; y < 43; y++) for (let x = LX - 1; x <= LX + 1; x++) glow[y][x] = '#ffd98a';
  for (let y = 33; y < 56; y++)
    for (let x = LX - 14; x <= LX + 14; x++) {
      const d = Math.hypot(x - LX, (y - 41) * 1.3) / 15;
      if (d < 1 && !glow[y][x]) glow[y][x] = `rgba(255, 214, 140, ${(0.22 * (1 - d)).toFixed(3)})`;
    }
  // бамбук праворуч: три кадри гойдання (CSS: .scene-slow3)
  const frames = [emptyGrid(), emptyGrid(), emptyGrid()];
  const stalks = [118, 124, 129, 135, 141, 148, 154];
  frames.forEach((f, k) => {
    const sway = [-1, 0, 1][k];
    const fset = setter(f);
    for (const sx of stalks) {
      const top = 2 + Math.round(hash(sx, 2) * 8);
      const bend = (y: number) => Math.round(sway * ((GROUND - y) / (GROUND - top)) ** 2 * (1.5 + hash(sx, 6)));
      for (let y = top; y <= GROUND; y++) {
        const x = sx + bend(y);
        const knot = (y - top) % 7 === 0;
        fset(x, y, knot ? S2 : S4);
        fset(x + 1, y, knot ? S1 : S3);
      }
      // листя: вузькі пучки, що звисають униз-убік, лише у верхній половині
      for (let y = top + 3; y < top + (GROUND - top) * 0.6; y += 5) {
        const dir = hash(sx, y) > 0.5 ? 1 : -1;
        const x0 = sx + bend(y) + (dir > 0 ? 2 : -1);
        for (let i = 0; i < 5; i++) {
          fset(x0 + dir * i + sway, y + Math.floor(i * 0.6), i < 2 ? S3 : S4);
          if (i > 1) fset(x0 + dir * i + sway, y + Math.floor(i * 0.6) + 1, S3);
        }
      }
    }
  });
  return [
    ...toRects(g),
    layer('glow', 'lamp-glow', glow),
    ...frames.map((f, k) => layer(`b${k}`, `scene-slow3${k ? ` scene-slow3--${k}` : ''}`, f)),
  ];
}

// ───────────────────────── 3. Озеро з човном ─────────────────────────
function lake(): ReactElement[] {
  const g = canvas(S2);
  const set = setter(g);
  const WATER = 40;
  gradient(g, 0, WATER, [
    [0, '#3e5a5b'],
    [22, '#7f9e90'],
    [WATER, '#c3cfc1'],
  ]);
  // гори в три плани
  const plans: [number, number, number, string][] = [
    [30, 10, 2, '#a3b8aa'],
    [35, 8, 5, '#7f9c8e'],
    [WATER, 5, 9, S3],
  ];
  for (const [base, amp, seed, col] of plans) for (let x = 0; x < W; x++) for (let y = ridge(x, base, amp, seed); y < WATER; y++) set(x, y, col);
  // ялини на ближньому березі
  for (let x = 2; x < W; x += 3) if (hash(x, 5) > 0.35) pine(set, x, WATER - 1, 3 + Math.round(hash(x, 8) * 4), S2);
  // вода: відображення + легке затемнення донизу
  for (let y = WATER; y < H; y++) {
    const k = (y - WATER) / (H - WATER);
    for (let x = 0; x < W; x++) {
      const my = WATER - 1 - (y - WATER);
      const src = my >= 0 ? g[my][x] : S2;
      g[y][x] = mix(mix(src, '#9fb5aa', 0.45), S2, k * 0.55);
    }
  }
  // брижі
  const ripples = emptyGrid();
  for (let y = WATER + 2; y < H; y += 2)
    for (let x = 0; x < W; x++) if (hash(x * 5, y * 3) > 0.975) ripples[y][x] = ripples[y][Math.min(W - 1, x + 1)] = 'rgba(223, 230, 219, 0.7)';
  // човен з рибалкою: окремий шар, що погойдується
  const boat = emptyGrid();
  const BX = 92;
  const BY = 47;
  for (let x = BX - 9; x <= BX + 9; x++) {
    boat[BY][x] = S1;
    if (Math.abs(x - BX) < 8) boat[BY + 1][x] = S0;
  }
  boat[BY - 1][BX - 9] = S1;
  boat[BY - 1][BX + 9] = S1;
  // рибалка сидить на кормі: тулуб, голова, широкий капелюх
  for (let y = BY - 5; y < BY; y++) for (let x = BX - 4; x <= BX - 2; x++) boat[y][x] = S0;
  for (let y = BY - 7; y < BY - 5; y++) for (let x = BX - 4; x <= BX - 3; x++) boat[y][x] = S0;
  for (let x = BX - 6; x <= BX - 1; x++) boat[BY - 8][x] = S0;
  for (let x = BX - 5; x <= BX - 2; x++) boat[BY - 9][x] = S0;
  // вудка від рук угору-вправо, волосінь звисає з кінчика у воду
  for (let i = 0; i <= 11; i++) boat[BY - 4 - Math.round(i * 0.6)][BX - 1 + i] = S1;
  for (let y = BY - 10; y < BY + 2; y++) boat[y][BX + 10] = 'rgba(31, 42, 48, 0.35)';
  // відображення човна у воді
  for (let x = BX - 8; x <= BX + 8; x++) boat[BY + 2][x] = 'rgba(31, 42, 48, 0.3)';
  // туман над водою
  const fogA = emptyGrid();
  const fogB = emptyGrid();
  fogBand(fogA, WATER - 3, WATER + 3, 0.5, 2);
  fogBand(fogB, 30, 36, 0.35, 5);
  // очерет у кутах: три кадри гойдання
  const frames = [emptyGrid(), emptyGrid(), emptyGrid()];
  frames.forEach((f, k) => {
    const sway = [-1, 0, 1][k];
    for (const [cx, n] of [[8, 9], [148, 8]] as const)
      for (let i = 0; i < n; i++) {
        const sx = cx + i * 1.4 + hash(cx, i) * 2;
        const h = 9 + Math.round(hash(i, cx) * 9);
        for (let t = 0; t < h; t++) {
          const x = Math.round(sx + sway * (t / h) * 1.5);
          if (x >= 0 && x < W) f[H - 1 - t][x] = t > h - 3 && i % 3 === 0 ? '#6b4f3a' : i % 2 ? S1 : S2;
        }
      }
  });
  return [
    ...toRects(g),
    layer('rp', 'scene-shimmer', ripples),
    layer('fb', 'scene-drift scene-drift--1', fogB),
    layer('boat', 'scene-bob', boat),
    layer('fa', 'scene-drift', fogA),
    ...frames.map((f, k) => layer(`r${k}`, `scene-slow3${k ? ` scene-slow3--${k}` : ''}`, f)),
  ];
}

// ───────────────────────── 4. Водоспад ─────────────────────────
function falls(): ReactElement[] {
  const g = canvas(S2);
  const set = setter(g);
  const POOL = 47;
  const FX = 80; // центр водоспаду
  const FW = 7; // півширина
  const LIP = 16; // де вода зривається зі скелі
  gradient(g, 0, H, [
    [0, '#4a6766'],
    [26, '#94ad9f'],
    [40, '#b8c7bb'],
  ]);
  // далекі гори в серпанку
  for (let x = 0; x < W; x++) for (let y = ridge(x, 30, 6, 6); y < POOL; y++) set(x, y, '#a2b6a9');
  // скелі: уступ, з якого падає вода, і схили по боках
  for (let x = 0; x < W; x++) {
    const d = Math.abs(x - FX);
    const top = d < FW + 3 ? LIP : Math.round(LIP + 2 - (d - FW) * 0.12 + hash(x, 3) * 2 + Math.sin(x / 6) * 2);
    for (let y = Math.max(0, top); y < POOL; y++) {
      const shade = hash(x * 7, y * 5);
      const strata = hash(x, Math.floor(y / 4)) > 0.75; // вертикальні тріщини й шари
      const face = x < FX ? (x > FX - FW - 10 ? S3 : '#46655f') : x < FX + FW + 10 ? S2 : '#3d5658';
      set(x, y, shade > 0.97 ? S1 : strata ? mix(face, S1, 0.35) : face);
    }
    // мох і трава по верху
    set(x, top, S4);
    set(x, top + 1, '#6f9383');
  }
  // ялини на скелях
  for (let x = 4; x < W - 2; x += 4) {
    if (Math.abs(x - FX) < FW + 6 || hash(x, 9) < 0.3) continue;
    const top = Math.round(LIP + 2 - (Math.abs(x - FX) - FW) * 0.12 + hash(x, 3) * 2 + Math.sin(x / 6) * 2);
    pine(set, x, top, 6 + Math.round(hash(x, 4) * 6), S1, S3);
  }
  // папороті біля води
  for (const fx of [30, 44, 118, 132])
    for (let i = -4; i <= 4; i++) {
      const h = 4 - Math.abs(i);
      for (let t = 0; t <= h; t++) set(fx + i + Math.sign(i) * Math.floor(t / 2), POOL - 1 - t, t === h ? S4 : '#6f9383');
    }
  // водойма
  for (let y = POOL; y < H; y++) for (let x = 0; x < W; x++) set(x, y, ramp([[POOL, '#8fb0a6'], [H, '#4c6f6a']], y));
  // сам водоспад: три кадри, смуги "течуть" вниз (CSS: .scene-flow)
  const frames = [emptyGrid(), emptyGrid(), emptyGrid()];
  frames.forEach((f, k) => {
    for (let y = LIP; y < POOL + 1; y++)
      for (let x = FX - FW; x <= FX + FW; x++) {
        const stripe = (y + k * 2 + Math.round(hash(x, 1) * 5)) % 6;
        f[y][x] = stripe === 0 ? '#ffffff' : stripe < 3 ? '#e6eee8' : x === FX - FW || x === FX + FW ? '#a9c4b8' : '#cfded6';
      }
    // піна в чаші
    for (let x = FX - FW - 6; x <= FX + FW + 6; x++)
      if (hash(x * 3, k) > 0.35) f[POOL + (hash(x, k) > 0.5 ? 0 : 1)][x] = '#f4f7f2';
  });
  // бризки й туман біля підніжжя
  const mist = emptyGrid();
  for (let y = POOL - 8; y < POOL + 5; y++)
    for (let x = FX - FW - 16; x <= FX + FW + 16; x++) {
      const d = Math.hypot((x - FX) / (FW + 16), (y - POOL) / 8);
      if (d < 1 && !frames[0][y]?.[x]) mist[y][x] = `rgba(240, 246, 240, ${(0.45 * (1 - d)).toFixed(3)})`;
    }
  // брижі в водоймі
  const ripples = emptyGrid();
  for (let y = POOL + 3; y < H; y += 2)
    for (let x = 0; x < W; x++) if (hash(x * 3, y * 7) > 0.965) ripples[y][x] = 'rgba(214, 227, 220, 0.75)';
  return [
    ...toRects(g),
    ...frames.map((f, k) => layer(`w${k}`, `scene-flow${k ? ` scene-flow--${k}` : ''}`, f)),
    layer('mist', 'scene-breathe', mist),
    layer('rp', 'scene-shimmer', ripples),
  ];
}

const PAINTERS: Record<SageScene, () => ReactElement[]> = { forest, garden, lake, falls };
const cache: Partial<Record<SageScene, ReactElement[]>> = {};
export function sageScene(kind: SageScene): ReactElement[] {
  return (cache[kind] ??= PAINTERS[kind]());
}
