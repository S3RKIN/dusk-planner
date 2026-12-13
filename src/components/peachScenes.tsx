/**
 * Чотири варіанти пейзажу для "Персика" (світла тема: корал, персик, теплий крем):
 * персиковий сад з гойдалкою, пляж на заході, повітряні кулі й коралова лагуна.
 * Як і решта живих сцен: растр 160×60 (pixelRaster.tsx) + шари, які анімує CSS.
 * Рух тут зсувами (translate/rotate), а не кадрами, — так він плавний.
 * На широкому екрані верхні ~18 рядків обрізаються, тож головне — нижче.
 */
import type { ReactElement } from 'react';
import { type Grid, W, H, emptyGrid, hash, mix, ramp, toRects } from './pixelRaster';
import { canvas, gradient, layer, ridge, setter, type Set } from './sceneKit';

export type PeachScene = 'orchard' | 'beach' | 'balloons' | 'lagoon';

const WHITE = '#ffffff';
const CREAM = '#f8edeb';
const BLUSH = '#fae1dd';
const PINK = '#fcd5ce';
const SALMON = '#fec5bb';
const APRICOT = '#ffd7ba';
const PEACH = '#fec89a';
const CORAL = '#f7a58f';
const CORAL_DEEP = '#e07a5f';
const TERRACOTTA = '#c0603f';
const SAGE = '#d8e2dc';
const LEAF = '#9cbf8f';
const LEAF_DARK = '#7da37a';
const INK = '#3a2a28';

/** Пастельне небо з сонцем і ореолом; повертає шар ореолу для .scene-breathe. */
function sky(g: Grid, to: number, stops: [number, string][], sunX: number, sunY: number, sunR: number): Grid {
  gradient(g, 0, to, stops);
  const halo = emptyGrid();
  for (let y = 0; y < to; y++)
    for (let x = 0; x < W; x++) {
      const d = Math.hypot(x - sunX, y - sunY);
      if (d < sunR) g[y][x] = d < sunR - 1.5 ? '#fffaf6' : '#fff0e4';
      else if (d < sunR + 11) halo[y][x] = `rgba(255, 244, 236, ${(0.5 * (1 - (d - sunR) / 11)).toFixed(3)})`;
    }
  return halo;
}

/** Пухка хмаринка з кількох кругів. */
function cloud(set: Set, cx: number, cy: number, w: number, top = WHITE, under = BLUSH) {
  for (const [dx, r] of [[-w * 0.35, w * 0.28], [0, w * 0.38], [w * 0.35, w * 0.26]] as const)
    for (let y = Math.floor(cy - r); y <= cy + 1; y++)
      for (let x = Math.floor(cx + dx - r); x <= cx + dx + r; x++)
        if (Math.hypot(x - cx - dx, (y - cy) * 1.6) <= r) set(x, y, y > cy - 1 ? under : top);
}

/** Пташки "галочками" — для .scene-birds. */
function birdsAt(points: [number, number][], col: string): Grid {
  const b = emptyGrid();
  for (const [x, y] of points) {
    b[y][x] = col;
    b[y - 1][x - 1] = col;
    b[y - 1][x + 1] = col;
  }
  return b;
}

// ───────────────────────── 1. Персиковий сад ─────────────────────────
function orchard(): ReactElement[] {
  const g = canvas(CREAM);
  const set = setter(g);
  const halo = sky(g, H, [[0, PINK], [26, BLUSH], [40, CREAM]], 36, 27, 5);
  const clouds = emptyGrid();
  const cs = setter(clouds);
  cloud(cs, 70, 24, 16);
  cloud(cs, 140, 21, 12);
  // далекі пагорби
  for (let x = 0; x < W; x++) for (let y = ridge(x, 39, 3, 2); y < H; y++) set(x, y, SAGE);
  for (let x = 0; x < W; x++) for (let y = ridge(x, 43, 2, 6); y < H; y++) set(x, y, '#c9d8c4');
  // трава
  for (let y = 46; y < H; y++) for (let x = 0; x < W; x++) set(x, y, hash(x * 3, y * 7) > 0.9 ? '#b7d0a8' : ramp([[46, '#c3d9b4'], [H, '#a9c79a']], y));
  // персикові дерева: кругла крона, плоди й цвіт
  // крона — з кількох кругів (два знизу, один зверху), тож верх заокруглений, а не пласкій
  const tree = (cx: number, base: number, r: number) => {
    const trunk = Math.max(2, Math.round(r * 0.7));
    for (let y = base - trunk; y <= base; y++) set(cx, y, '#8a6a58');
    const cy = base - trunk - r + 1;
    const blobs: [number, number, number][] = [
      [cx - r * 0.45, cy + r * 0.25, r * 0.75],
      [cx + r * 0.45, cy + r * 0.25, r * 0.75],
      [cx, cy - r * 0.3, r * 0.8],
    ];
    for (let y = Math.floor(cy - r * 1.2); y <= cy + r; y++)
      for (let x = Math.floor(cx - r * 1.3); x <= cx + r * 1.3; x++) {
        const d = Math.min(...blobs.map(([bx, by, br]) => Math.hypot(x - bx, y - by) / br));
        if (d > 1 - hash(x, y) * 0.1) continue;
        const n = hash(x * 5, y * 3);
        const lit = x - cx + (y - cy) < -r * 0.3; // світло зліва згори
        set(x, y, n > 0.93 ? CORAL : n > 0.86 ? SALMON : lit ? LEAF : LEAF_DARK);
      }
  };
  for (let x = 6; x < W; x += 13) if (x < 84 || x > 124) tree(x + Math.round(hash(x, 1) * 3), 44, 3);
  for (const x of [14, 40, 64, 136, 156]) tree(x, 50, 5);
  // велике дерево з гойдалкою
  const BX = 104;
  for (let y = 31; y < 51; y++) for (let dx = -1; dx <= 1; dx++) set(BX + dx, y, dx === 1 ? '#6f5444' : '#8a6a58');
  for (let i = 0; i < 18; i++) {
    set(BX - 1 - i, 32 - Math.round(i * 0.15), '#8a6a58'); // гілка для гойдалки
    set(BX - 1 - i, 33 - Math.round(i * 0.15), '#6f5444');
  }
  for (let y = 18; y < 35; y++)
    for (let x = BX - 24; x <= BX + 16; x++) {
      const d = Math.min(Math.hypot((x - BX + 4) / 20, (y - 26) / 7), Math.hypot((x - BX - 8) / 9, (y - 28) / 6));
      if (d > 1 - hash(x, y) * 0.12) continue;
      if (y > 30 && x < BX - 6 && x > BX - 20) continue; // просвіт під гілкою
      const n = hash(x * 5, y * 3);
      set(x, y, n > 0.94 ? CORAL : n > 0.87 ? SALMON : x < BX - 4 && y < 26 ? LEAF : LEAF_DARK);
    }
  // гойдалка: мотузки й сидіння — векторні, хитаються навколо гілки (.scene-swing)
  const PX = BX - 12;
  const PY = 31.5;
  const swing = (
    <g key="swing" className="scene-swing" shapeRendering="geometricPrecision" style={{ transformBox: 'view-box', transformOrigin: `${PX}px ${PY}px` }}>
      <rect x={PX - 4.3} y={PY} width={0.5} height={13} fill="#8a6a58" />
      <rect x={PX + 3.8} y={PY} width={0.5} height={13} fill="#8a6a58" />
      <rect x={PX - 5} y={PY + 13} width={10} height={1.3} fill={TERRACOTTA} />
    </g>
  );
  // метелики, що пурхають
  const butterflies = [0, 1].map((k) => {
    const b = emptyGrid();
    const [x, y] = k ? [62, 36] : [128, 33];
    b[y][x] = INK;
    b[y - 1][x - 1] = k ? CORAL : '#f6b26b';
    b[y - 1][x + 1] = k ? CORAL : '#f6b26b';
    b[y][x - 1] = k ? SALMON : PEACH;
    b[y][x + 1] = k ? SALMON : PEACH;
    return layer(`bf${k}`, `scene-flutter${k ? ' scene-flutter--1' : ''}`, b);
  });
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('clouds', 'scene-drift scene-drift--1', clouds),
    swing,
    ...butterflies,
  ];
}

// ───────────────────────── 2. Пляж на заході ─────────────────────────
function beach(): ReactElement[] {
  const g = canvas(CREAM);
  const set = setter(g);
  const SEA = 40;
  const halo = sky(g, SEA, [[0, '#f9c6b5'], [24, '#fdd9c4'], [SEA, '#ffeedd']], 92, 39, 9);
  const clouds = emptyGrid();
  const cs = setter(clouds);
  cloud(cs, 40, 25, 18, '#fff4ee', SALMON);
  cloud(cs, 132, 22, 14, '#fff4ee', SALMON);
  // море
  for (let y = SEA; y < 51; y++) for (let x = 0; x < W; x++) set(x, y, ramp([[SEA, '#f7c3b0'], [51, '#e9a593']], y));
  for (let x = 0; x < W; x++) set(x, SEA, '#fde3d6');
  // сонячна доріжка: дві групи відблисків, що мерехтять по черзі
  const pathA = emptyGrid();
  const pathB = emptyGrid();
  for (let y = SEA + 1; y < 51; y++) {
    const half = 3 + (y - SEA) * 0.9;
    for (let x = Math.round(92 - half); x <= 92 + half; x++)
      if (hash(x * 3, y * 7) > 0.55) ((x + y) % 2 ? pathA : pathB)[y][x] = hash(x, y) > 0.5 ? '#fff6ee' : '#ffe2cc';
  }
  // пісок
  for (let y = 51; y < H; y++) for (let x = 0; x < W; x++) set(x, y, hash(x * 7, y * 3) > 0.92 ? '#f2cfae' : ramp([[51, '#fbe1c8'], [H, '#f5cfaa']], y));
  // хвиля: смужка піни, що накочується й відходить (.scene-wave)
  const wave = emptyGrid();
  for (let x = 0; x < W; x++) {
    const y = 51 + Math.round(Math.sin(x / 9) * 0.7);
    wave[y][x] = WHITE;
    if (hash(x, 4) > 0.5) wave[y + 1][x] = 'rgba(255, 255, 255, 0.6)';
    wave[y - 1][x] = 'rgba(233, 165, 147, 0.7)';
  }
  // пальми: стовбур на основній картинці, листя окремо — гойдається (.scene-sway)
  const fronds = emptyGrid();
  const fs = setter(fronds);
  const palm = (bx: number, h: number, lean: number) => {
    let tx = bx;
    let ty = 57;
    for (let t = 0; t < h; t++) {
      tx = bx + lean * (t / h) ** 2 * h * 0.35;
      ty = 57 - t;
      set(tx, ty, t % 3 === 0 ? '#a77b5c' : '#c19272');
      set(tx + 1, ty, '#8f6649');
    }
    for (const [dx, dy, len] of [[-1, -0.25, 9], [1, -0.2, 9], [-0.9, 0.35, 8], [0.95, 0.4, 8], [-0.4, -0.9, 6], [0.4, -0.85, 6]] as const)
      for (let i = 0; i < len; i++) {
        const fx = tx + dx * i;
        const fy = ty + dy * i + (i * i) / 18;
        fs(fx, fy, i > len - 3 ? '#8fb889' : '#6f9e6b');
        fs(fx, fy + 1, '#5b8a5a');
      }
    for (const [cx, cy] of [[0, 1], [1, 1], [0, 2]] as const) set(tx + cx, ty + cy, '#8f6649'); // кокоси
  };
  palm(18, 30, 1);
  palm(148, 26, -1);
  // шезлонг під парасолькою
  for (let y = 37; y < 57; y++) set(120, y, '#8f6649');
  for (let t = 0; t < 5; t++) for (let x = 120 - 10 + t * 2; x <= 120 + 10 - t * 2; x++) set(x, 37 - t, Math.floor((x - 110) / 3) % 2 ? WHITE : CORAL_DEEP);
  for (let x = 108; x <= 117; x++) set(x, 55 - Math.round((x - 108) * 0.3), WHITE);
  for (let x = 108; x <= 117; x++) set(x, 56 - Math.round((x - 108) * 0.3), CORAL);
  const gulls = birdsAt([[60, 28], [65, 25], [69, 29]], '#a1665a');
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('clouds', 'scene-drift', clouds),
    layer('pa', 'scene-shimmer', pathA),
    layer('pb', 'scene-shimmer scene-shimmer--late', pathB),
    layer('wave', 'scene-wave', wave),
    layer('fronds', 'scene-sway', fronds),
    layer('gulls', 'scene-birds', gulls),
  ];
}

// ───────────────────────── 3. Повітряні кулі ─────────────────────────
function balloons(): ReactElement[] {
  const g = canvas(CREAM);
  const set = setter(g);
  const halo = sky(g, H, [[0, '#fbd3c8'], [30, BLUSH], [44, CREAM]], 132, 30, 5);
  const clouds = emptyGrid();
  const cs = setter(clouds);
  cloud(cs, 24, 30, 16);
  cloud(cs, 96, 38, 20);
  cloud(cs, 150, 24, 10);
  // клаптикові поля на пагорбах
  const FIELDS = [SAGE, '#c9d8c4', APRICOT, '#f3d9c0', '#b7d0a8', PINK];
  for (let x = 0; x < W; x++) {
    const top = ridge(x, 46, 3, 3);
    for (let y = top; y < H; y++) {
      const patch = Math.floor((x + (y - top) * 2.2) / 14) + Math.floor((y - top) / 4) * 3;
      set(x, y, y === top ? '#a9c79a' : FIELDS[Math.abs(patch) % FIELDS.length]);
    }
  }
  // кущики й дерева на межах полів
  for (let x = 3; x < W; x += 11) {
    if (hash(x, 5) < 0.3) continue;
    const top = ridge(x, 46, 3, 3);
    const r = hash(x, 8) > 0.6 ? 2 : 1;
    for (let y = top - r * 2; y <= top; y++)
      for (let dx = -r; dx <= r; dx++) if (Math.hypot(dx, y - (top - r)) <= r + 0.4) set(x + dx, y, dx < 0 ? LEAF : LEAF_DARK);
  }
  // кулі: смугаста оболонка, стропи й кошик; кожна пливе у своєму ритмі (.scene-float)
  const balloon = (cx: number, cy: number, r: number, colors: string[]): Grid => {
    const b = emptyGrid();
    const bs = setter(b);
    for (let y = Math.floor(cy - r); y <= cy + r * 1.15; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const ny = (y - cy) / (y < cy ? r : r * 1.15);
        const nx = (x - cx) / (r * (y > cy ? 1 - ny * 0.45 : 1));
        if (nx * nx + ny * ny > 1) continue;
        const stripe = Math.floor(((Math.asin(Math.max(-1, Math.min(1, nx))) / Math.PI + 0.5) * 6)) % colors.length;
        const lit = nx < -0.35 && ny < 0;
        bs(x, y, lit ? mix(colors[stripe], WHITE, 0.35) : nx > 0.5 ? mix(colors[stripe], INK, 0.12) : colors[stripe]);
      }
    const bottom = Math.round(cy + r * 1.15);
    const basketY = bottom + Math.round(r * 0.5) + 1;
    for (let y = bottom; y < basketY; y++) {
      bs(cx - Math.round(r * 0.35) + Math.round(((y - bottom) / (basketY - bottom)) * r * 0.15), y, '#8a6a58');
      bs(cx + Math.round(r * 0.35) - Math.round(((y - bottom) / (basketY - bottom)) * r * 0.15), y, '#8a6a58');
    }
    const bw = Math.max(1, Math.round(r * 0.25));
    for (let y = basketY; y < basketY + bw + 1; y++) for (let x = cx - bw; x <= cx + bw; x++) bs(x, y, y === basketY ? '#6f5444' : '#a77b5c');
    return b;
  };
  const list: [number, number, number, string[], string][] = [
    [56, 31, 7, [CORAL_DEEP, CREAM, PEACH], ''],
    [86, 36, 4, [LEAF_DARK, APRICOT], ' scene-float--1'],
    [118, 29, 6, [CORAL, '#fff0e4', SALMON], ' scene-float--2'],
    [30, 39, 3, [TERRACOTTA, PINK], ' scene-float--1'],
  ];
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('clouds', 'scene-drift scene-drift--2', clouds),
    ...list.map(([x, y, r, cols, extra], i) => layer(`b${i}`, `scene-float${extra}`, balloon(x, y, r, cols))),
  ];
}

// ───────────────────────── 4. Коралова лагуна ─────────────────────────
function lagoon(): ReactElement[] {
  const g = canvas('#bfe3dd');
  const set = setter(g);
  const FLOOR = 50;
  gradient(g, 0, H, [
    [0, '#d7efe9'],
    [20, '#b9e0da'],
    [FLOOR, '#93cbc6'],
  ]);
  // промені світла крізь воду — повільно "дихають"
  const rays = emptyGrid();
  for (const [x0, w] of [[30, 5], [70, 7], [112, 4], [140, 6]] as const)
    for (let y = 0; y < FLOOR; y++)
      for (let x = Math.round(x0 + y * 0.35); x < x0 + y * 0.35 + w + y * 0.08; x++) if (x < W) rays[y][x] = `rgba(255, 255, 255, ${(0.22 * (1 - y / FLOOR)).toFixed(3)})`;
  // піщане дно з брижами світла
  for (let x = 0; x < W; x++) {
    const top = FLOOR + Math.round(Math.sin(x / 13) * 1.2);
    for (let y = top; y < H; y++) set(x, y, hash(x * 5, y * 3) > 0.9 ? '#f2d6b8' : ramp([[FLOOR, '#fbe4cc'], [H, '#f3cfa9']], y));
  }
  const caustics = emptyGrid();
  for (let y = FLOOR + 1; y < H; y++)
    for (let x = 0; x < W; x++) if (Math.sin(x / 2.3 + y * 1.7) * Math.sin(x / 5.1 - y) > 0.75) caustics[y][x] = 'rgba(255, 255, 255, 0.55)';
  // корали: гіллясті, віяла й "мозкові"
  const branch = (x: number, y: number, len: number, dir: number, col: string, depth: number) => {
    for (let i = 0; i < len; i++) set(x + Math.round(dir * i * 0.4), y - i, col);
    if (depth > 0) {
      branch(x + Math.round(dir * len * 0.4), y - len, Math.round(len * 0.65), -dir || 1, col, depth - 1);
      branch(x + Math.round(dir * len * 0.4), y - len, Math.round(len * 0.6), dir || -1, col, depth - 1);
    }
  };
  branch(44, FLOOR, 6, -1, CORAL_DEEP, 2);
  branch(48, FLOOR, 7, 1, CORAL, 2);
  branch(104, FLOOR, 7, 1, CORAL_DEEP, 2);
  branch(100, FLOOR, 5, -1, '#f28b74', 2);
  for (const [fx, fy, r, col] of [[72, FLOOR - 7, 7, SALMON], [132, FLOOR - 6, 6, PEACH]] as const)
    for (let y = fy - r; y <= fy + r; y++)
      for (let x = fx - r; x <= fx + r; x++) {
        const d = Math.hypot(x - fx, (y - fy) * 1.2);
        if (d <= r && y <= fy + 1 && (Math.round(Math.atan2(y - fy, x - fx) * 6) % 2 === 0 || d > r - 1)) set(x, y, col);
      }
  for (let y = FLOOR - 6; y < FLOOR + 1; y++) set(72, y, TERRACOTTA);
  for (let y = FLOOR - 5; y < FLOOR + 1; y++) set(132, y, TERRACOTTA);
  for (const [bx, r] of [[86, 4], [120, 3], [22, 5]] as const)
    for (let y = FLOOR - r; y <= FLOOR; y++)
      for (let x = bx - r; x <= bx + r; x++) if (Math.hypot(x - bx, (y - FLOOR) * 1.4) <= r) set(x, y, (x + y) % 3 === 0 ? '#e8a07c' : APRICOT);
  // водорості гойдаються (.scene-sway)
  const weed = emptyGrid();
  const ws = setter(weed);
  for (const sx of [10, 14, 60, 92, 146, 152])
    for (let t = 0; t < 10 + Math.round(hash(sx, 2) * 6); t++) ws(sx + Math.round(Math.sin(t / 2.5 + sx) * 1.2), FLOOR - t, t % 2 ? LEAF : LEAF_DARK);
  // рибки: зграйки пливуть через лагуну в обидва боки (.scene-swim)
  const fish = (points: [number, number][], body: string, fin: string, left: boolean): Grid => {
    const f = emptyGrid();
    const s = setter(f);
    for (const [x, y] of points) {
      const d = left ? -1 : 1;
      for (let i = -2; i <= 1; i++) s(x + i * d, y, body);
      s(x - d, y - 1, body);
      s(x, y - 1, body);
      s(x - d, y + 1, body);
      s(x, y + 1, body);
      s(x - 3 * d, y - 1, fin); // хвіст
      s(x - 3 * d, y + 1, fin);
      s(x + d, y, INK); // око
    }
    return f;
  };
  return [
    ...toRects(g),
    layer('rays', 'scene-breathe', rays),
    layer('caus', 'scene-shimmer', caustics),
    layer('weed', 'scene-sway', weed),
    layer('f1', 'scene-swim', fish([[10, 30], [18, 27], [16, 33]], '#f6a04d', WHITE, false)),
    layer('f2', 'scene-swim scene-swim--rev', fish([[130, 38], [138, 40]], CORAL_DEEP, PEACH, true)),
    layer('f3', 'scene-swim scene-swim--slow', fish([[40, 22]], '#7fb3d5', '#d7efe9', false)),
  ];
}

const PAINTERS: Record<PeachScene, () => ReactElement[]> = { orchard, beach, balloons, lagoon };
const cache: Partial<Record<PeachScene, ReactElement[]>> = {};
export function peachScene(kind: PeachScene): ReactElement[] {
  return (cache[kind] ??= PAINTERS[kind]());
}
