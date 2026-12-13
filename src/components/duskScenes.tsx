/**
 * П'ять живих варіантів "Заходу" (темна тема: індиго, фіолетовий, рожевий і тепле ретро-сонце):
 * море з вітрильником, дорога з пальмами, поле високої трави, дахи міста й озеро з птахами.
 * Як і решта живих сцен: растр 160×60 + шари, які анімує CSS (класи .scene-* у global.css).
 * На широкому екрані верхні ~19 рядків обрізаються, тож головне — нижче 21-го.
 */
import type { ReactElement } from 'react';
import { type Grid, W, H, emptyGrid, hash, mix, toRects } from './pixelRaster';
import { canvas, gradient, layer, ridge, setter, type Set } from './sceneKit';

export type DuskScene = 'sea' | 'road' | 'field' | 'roofs' | 'lake';

const INK = '#1a0f2e'; // силуети
const INK2 = '#2a1840';
const SUN = ['#ffe6a8', '#ffd890', '#ffc97a', '#ffb86a', '#ffa65e', '#f8935a', '#f38a5a'];

/** Небо заходу: індиго вгорі → фіолетовий → рожевий → помаранчевий біля обрію. */
function duskSky(g: Grid, horizon: number) {
  gradient(g, 0, horizon, [
    [0, '#14123a'],
    [18, '#3a2463'],
    [horizon - 12, '#8c3f78'],
    [horizon - 4, '#c0577f'],
    [horizon, '#f38a5a'],
  ]);
}

/** Ретро-сонце на обрії: півдиск із горизонтальними прорізами в нижній частині. */
function retroSun(set: Set, sky: (y: number) => string, cx: number, horizon: number, r: number) {
  for (let y = horizon - r; y < horizon; y++)
    for (let x = cx - r; x <= cx + r; x++) {
      if (Math.hypot(x - cx, y - horizon) > r - 0.5) continue;
      const k = (y - (horizon - r)) / r;
      const gap = k > 0.45 && (horizon - y) % 3 === 0 && (horizon - y) < r * 0.55;
      set(x, y, gap ? sky(y) : SUN[Math.min(SUN.length - 1, Math.floor(k * SUN.length))]);
    }
}

/** Ореол навколо сонця — окремий шар, що повільно "дихає". */
function sunHalo(cx: number, cy: number, r: number, rgb = '255, 190, 120'): Grid {
  const h = emptyGrid();
  for (let y = Math.max(0, cy - r); y < Math.min(H, cy + r); y++)
    for (let x = Math.max(0, cx - r); x < Math.min(W, cx + r); x++) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d < 1) h[y][x] = `rgba(${rgb}, ${(0.22 * (1 - d)).toFixed(3)})`;
    }
  return h;
}

/** Довгі пласкі хмарки-смужки, підсвічені знизу. */
function streaks(set: Set, list: [number, number, number][]) {
  for (const [x0, y, w] of list)
    for (let x = x0; x < x0 + w; x++) {
      const t = Math.abs(x - x0 - w / 2) / (w / 2);
      set(x, y, '#d2668a');
      if (t < 0.7) set(x, y - 1, '#a84a7e');
      if (t < 0.85) set(x, y + 1, '#ff9a7a');
    }
}

/** Птах-"галочка" з двох крил. */
function bird(set: Set, x: number, y: number, c = INK) {
  set(x - 1, y - 1, c);
  set(x, y, c);
  set(x + 1, y - 1, c);
}

/** Шар зграйки, що пролітає небом і зникає (.scene-birds). */
function flock(key: string, pts: [number, number][], cls = 'scene-birds') {
  const g = emptyGrid();
  const s = setter(g);
  for (const [x, y] of pts) bird(s, x, y);
  return layer(key, cls, g);
}

// ───────────────────────── 1. Море з вітрильником ─────────────────────────
function sea(): ReactElement[] {
  const HZ = 44;
  const g = canvas('#14123a');
  const set = setter(g);
  duskSky(g, HZ);
  const skyAt = (y: number) => g[y][0];
  streaks(set, [[14, 26, 30], [118, 24, 34], [60, 33, 22], [134, 36, 18]]);
  retroSun(set, skyAt, 100, HZ, 15);
  // море: від рожевого біля обрію до темного індиго
  for (let y = HZ; y < H; y++) for (let x = 0; x < W; x++) set(x, y, mix('#7a3a72', '#1c1440', (y - HZ) / (H - HZ)));
  // сонячна доріжка: дві групи мазків мерехтять по черзі
  const a = emptyGrid();
  const b = emptyGrid();
  for (let y = HZ + 1; y < H; y++) {
    const half = 3 + (y - HZ) * 0.7;
    for (let x = Math.round(100 - half); x <= 100 + half; x++) {
      const n = hash(x * 3, y * 7);
      if (n > 0.55 && (y + Math.floor(x / 3)) % 2 === 0) ((x + y) % 4 < 2 ? a : b)[y][x] = n > 0.85 ? '#ffd890' : '#f8935a';
    }
  }
  // брижі
  const rip = emptyGrid();
  for (let y = HZ + 2; y < H; y += 2) for (let x = 0; x < W; x++) if (hash(x * 5, y * 11) > 0.95) rip[y][x] = 'rgba(255, 170, 140, 0.55)';
  // вітрильник-силует, погойдується
  const boat = emptyGrid();
  const bs = setter(boat);
  const BX = 42;
  const BY = 50;
  for (let x = BX - 8; x <= BX + 8; x++) bs(x, BY, INK);
  for (let x = BX - 6; x <= BX + 7; x++) bs(x, BY + 1, INK);
  for (let y = BY - 16; y < BY; y++) bs(BX, y, INK);
  for (let y = BY - 15; y < BY - 1; y++) {
    const k = (y - (BY - 15)) / 14;
    for (let x = BX + 1; x <= BX + 1 + Math.round(k * 8); x++) bs(x, y, INK2);
    for (let x = BX - 1 - Math.round(k * 5); x < BX; x++) bs(x, y, INK2);
  }
  bs(BX, BY - 17, '#ff9a7a'); // вимпел
  bs(BX + 1, BY - 17, '#ff9a7a');
  // відображення човна
  for (let y = BY + 2; y < BY + 6; y++) for (let x = BX - 5; x <= BX + 5; x += 2) if (hash(x, y) > 0.4) bs(x + (y % 2), y, 'rgba(26, 15, 46, 0.5)');
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', sunHalo(100, HZ - 5, 26)),
    layer('rip', 'scene-shimmer', rip),
    layer('sa', 'scene-shimmer', a),
    layer('sb', 'scene-shimmer scene-shimmer--late', b),
    layer('boat', 'scene-bob', boat),
    flock('gulls', [[120, 30], [125, 28], [129, 31]]),
  ];
}

// ───────────────────────── 2. Дорога з пальмами ─────────────────────────
function road(): ReactElement[] {
  const HZ = 42;
  const g = canvas('#14123a');
  const set = setter(g);
  duskSky(g, HZ);
  const skyAt = (y: number) => g[y][0];
  streaks(set, [[8, 25, 34], [112, 27, 30]]);
  retroSun(set, skyAt, 80, HZ, 17);
  // гори-силуети
  for (let x = 0; x < W; x++) for (let y = ridge(x, HZ, 4, 3); y < HZ + 1; y++) set(x, y, '#3a1f52');
  // земля пустелі й шосе
  for (let y = HZ; y < H; y++) for (let x = 0; x < W; x++) set(x, y, mix('#5a2a5e', '#2a1840', (y - HZ) / (H - HZ)));
  const R0 = 51;
  const R1 = 57;
  for (let y = R0; y < R1; y++) for (let x = 0; x < W; x++) set(x, y, y === R0 ? '#ff9a7a' : '#22142e');
  for (let x = 0; x < W; x++) if (x % 8 < 4) set(x, 54, '#ffc97a'); // розмітка
  // пальми обабіч: стовбур нерухомий, листя гойдається
  const fronds = emptyGrid();
  const fs = setter(fronds);
  for (const [px, top] of [[16, 26], [30, 32], [134, 27], [148, 31]] as const) {
    for (let y = top; y < R0; y++) set(px + Math.round(Math.sin((y - top) / 9) * 1.5), y, INK);
    for (const [dx, dy] of [[-1, 0], [1, 0], [-1, 1], [1, 1]] as const)
      for (let i = 1; i < 8; i++) fs(px + dx * i, top + dy + Math.round((i * i) / 12) + (dy ? i / 3 : 0), INK);
    for (let i = 1; i < 5; i++) fs(px, top - i, INK);
    fs(px - 1, top - 4, INK);
    fs(px + 1, top - 4, INK);
  }
  // машина: ретро-кабріолет з фарами; проїжджає шосе (.scene-drive)
  const car = emptyGrid();
  const cs = setter(car);
  const CX = 10;
  const CY = 53;
  for (let x = CX; x < CX + 14; x++) cs(x, CY, '#e2556b');
  for (let x = CX + 1; x < CX + 13; x++) cs(x, CY - 1, '#e2556b');
  for (let x = CX + 4; x < CX + 9; x++) cs(x, CY - 2, '#ffb3a0');
  cs(CX + 9, CY - 2, '#8ad8ff'); // лобове скло
  cs(CX + 9, CY - 3, '#8ad8ff');
  cs(CX + 13, CY - 1, '#ffe6a8'); // фара
  cs(CX, CY - 1, '#ff3b5c'); // стоп
  for (const wx of [CX + 2, CX + 11]) {
    cs(wx, CY + 1, '#0d0816');
    cs(wx + 1, CY + 1, '#0d0816');
  }
  const beam = emptyGrid();
  for (let i = 1; i < 10; i++) for (let dy = -Math.floor(i / 4); dy <= Math.floor(i / 4); dy++) beam[CY - 1 + dy][CX + 13 + i] = `rgba(255, 230, 168, ${(0.35 * (1 - i / 10)).toFixed(3)})`;
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', sunHalo(80, HZ - 6, 30)),
    layer('fr', 'scene-sway', fronds),
    <g key="car" className="scene-drive">
      {toRects(beam)}
      {toRects(car)}
    </g>,
    flock('birds', [[40, 30], [45, 28], [49, 31]]),
  ];
}

// ───────────────────────── 3. Поле високої трави ─────────────────────────
function field(): ReactElement[] {
  const HZ = 45;
  const g = canvas('#14123a');
  const set = setter(g);
  duskSky(g, HZ);
  const skyAt = (y: number) => g[y][0];
  streaks(set, [[20, 28, 28], [96, 25, 40]]);
  retroSun(set, skyAt, 112, HZ, 13);
  for (let x = 0; x < W; x++) for (let y = ridge(x, HZ, 3, 6); y < H; y++) set(x, y, '#4a2350');
  for (let x = 0; x < W; x++) for (let y = ridge(x, HZ + 4, 2, 2); y < H; y++) set(x, y, '#2f1a40');
  // самотнє дерево-силует
  const TX = 34;
  for (let y = 33; y < HZ + 3; y++) set(TX, y, INK);
  for (let y = 36; y < HZ + 3; y++) set(TX + 1, y, INK);
  for (let y = 22; y < 38; y++)
    for (let x = TX - 13; x <= TX + 13; x++) {
      const d = Math.min(Math.hypot((x - TX + 5) / 9, (y - 31) / 6), Math.hypot((x - TX - 5) / 9, (y - 32) / 5.5), Math.hypot((x - TX) / 8, (y - 28) / 6));
      if (d < 1 - hash(x, y) * 0.15) set(x, y, INK);
    }
  // трава: дальній ряд нерухомий, ближній гойдається
  const near = emptyGrid();
  const ns = setter(near);
  for (let x = 0; x < W; x++) {
    const h1 = 3 + Math.round(hash(x, 3) * 4);
    for (let y = H - 9 - h1; y < H; y++) set(x, y, y > H - 9 ? '#1f1230' : '#2a1840');
    if (x % 2 === 0) {
      const h2 = 6 + Math.round(hash(x * 7, 5) * 7);
      const lean = hash(x, 9) > 0.5 ? 1 : -1;
      for (let i = 0; i < h2; i++) ns(x + (i > h2 * 0.6 ? lean : 0), H - 1 - i, i > h2 - 2 && hash(x, 2) > 0.7 ? '#c0577f' : INK);
    }
  }
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', sunHalo(112, HZ - 5, 24)),
    layer('grass', 'scene-sway', near),
    flock('birds', [[90, 31], [95, 29], [99, 32], [104, 30]]),
  ];
}

// ───────────────────────── 4. Дахи міста ─────────────────────────
function roofs(): ReactElement[] {
  const HZ = 46;
  const g = canvas('#14123a');
  const set = setter(g);
  duskSky(g, HZ);
  const skyAt = (y: number) => g[y][0];
  streaks(set, [[96, 26, 34], [10, 30, 26]]);
  retroSun(set, skyAt, 62, HZ, 16);
  // далекі будинки
  for (let x = 0; x < W; x++) {
    const h = 6 + Math.round(hash(Math.floor(x / 9), 1) * 9);
    for (let y = HZ - h; y < H; y++) set(x, y, '#3a2052');
  }
  // ближні дахи: схили, димарі, антени; вікна вмикаються по черзі
  const wa = emptyGrid();
  const wb = emptyGrid();
  const blocks: [number, number, number][] = [
    [0, 26, 40],
    [26, 22, 44],
    [48, 30, 46],
    [78, 24, 42],
    [102, 30, 45],
    [132, 28, 41],
  ];
  blocks.forEach(([x0, w, top], i) => {
    for (let y = top; y < H; y++) for (let x = x0; x < x0 + w; x++) set(x, y, INK);
    for (let x = x0; x < x0 + w; x++) set(x, top, '#3a2052'); // парапет, підсвічений небом
    // димар
    const cx = x0 + 3 + Math.round(hash(i, 2) * (w - 8));
    for (let y = top - 4; y < top; y++) for (let x = cx; x < cx + 2; x++) set(x, y, INK);
    for (let y = top + 3; y < H - 1; y += 4)
      for (let x = x0 + 3; x < x0 + w - 3; x += 5) {
        if (hash(x * 3, y + i) < 0.35) continue;
        const t = hash(x, y * 5) > 0.5 ? wa : wb;
        t[y][x] = '#ffc97a';
        t[y][x + 1] = '#ffc97a';
        t[y + 1][x] = '#f8935a';
        t[y + 1][x + 1] = '#f8935a';
      }
  });
  // антена з вогником
  for (let y = 28; y < 38; y++) set(118, y, INK);
  for (let x = 115; x < 122; x++) set(x, 31, INK);
  const blink = emptyGrid();
  blink[27][118] = '#ff5a6e';
  // мотузка з білизною між дахами: гойдається
  const line = emptyGrid();
  const ls = setter(line);
  const L0 = 51;
  const L1 = 75;
  for (const px of [L0, L1]) for (let y = 38; y < 46; y++) set(px, y, INK); // стовпчики на даху
  for (let x = L0; x <= L1; x++) ls(x, 38 + Math.round(Math.sin(((x - L0) / (L1 - L0)) * Math.PI) * 2), '#0d0816');
  for (const [cx, col, h] of [[55, '#c0577f', 4], [62, '#5b4ef0', 3], [69, '#ffc97a', 4], [74, '#8ad8ff', 3]] as const) {
    const y0 = 39 + Math.round(Math.sin(((cx - L0) / (L1 - L0)) * Math.PI) * 2);
    for (let y = y0; y < y0 + h; y++) for (let x = cx - 1; x <= cx + 1; x++) ls(x, y, mix(col, INK, 0.45));
  }
  // кіт на даху
  const KX = 32;
  const KY = 43;
  for (let x = KX; x < KX + 4; x++) set(x, KY, INK);
  for (let x = KX; x < KX + 3; x++) set(x, KY - 1, INK);
  set(KX + 3, KY - 2, INK);
  set(KX + 4, KY - 2, INK);
  set(KX + 3, KY - 3, INK);
  set(KX + 4, KY - 3, INK);
  set(KX - 1, KY, INK);
  set(KX - 2, KY - 1, INK);
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', sunHalo(62, HZ - 6, 28)),
    layer('wa', 'scene-windows', wa),
    layer('wb', 'scene-windows scene-windows--late', wb),
    layer('bl', 'scene-blink', blink),
    layer('line', 'scene-sway', line),
    flock('pigeons', [[100, 30], [104, 32], [108, 29]]),
  ];
}

// ───────────────────────── 5. Озеро з птахами ─────────────────────────
function lake(): ReactElement[] {
  const HZ = 45;
  const g = canvas('#14123a');
  const set = setter(g);
  duskSky(g, HZ);
  const skyAt = (y: number) => g[y][0];
  streaks(set, [[30, 27, 30], [110, 29, 26]]);
  retroSun(set, skyAt, 84, HZ, 14);
  // гори з двох планів
  for (let x = 0; x < W; x++) for (let y = ridge(x, HZ - 3, 7, 2); y < HZ; y++) set(x, y, '#5a2a62');
  for (let x = 0; x < W; x++) for (let y = ridge(x, HZ, 4, 8); y < HZ + 1; y++) set(x, y, '#3a1f52');
  // вода з дзеркальним відображенням неба, гір і сонця
  for (let y = HZ + 1; y < H; y++) {
    const src = Math.max(0, 2 * HZ - y);
    for (let x = 0; x < W; x++) set(x, y, mix(g[src][x], '#1c1440', 0.35 + (y - HZ) * 0.02));
  }
  const rip = emptyGrid();
  for (let y = HZ + 2; y < H; y += 2) for (let x = 0; x < W; x++) if (hash(x * 7, y * 3) > 0.93) rip[y][x] = 'rgba(255, 200, 150, 0.45)';
  // очерет на передньому плані: гойдається
  const reeds = emptyGrid();
  const rs = setter(reeds);
  for (const [x0, x1] of [[0, 22], [136, 160]] as const)
    for (let x = x0; x < x1; x++) {
      if (hash(x, 4) < 0.45) continue;
      const h = 6 + Math.round(hash(x * 3, 7) * 9);
      for (let i = 0; i < h; i++) rs(x + (i > h - 3 ? 1 : 0), H - 1 - i, INK);
      if (hash(x, 8) > 0.7) {
        rs(x + 1, H - h - 1, '#3a1f30');
        rs(x + 1, H - h, '#3a1f30');
      }
    }
  // ключ птахів (клином)
  const vee: [number, number][] = [];
  for (let i = 0; i < 5; i++) {
    vee.push([110 + i * 4, 28 + i * 1.5]);
    if (i) vee.push([110 + i * 4, 28 - i * 1.5 + 0.5]);
  }
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', sunHalo(84, HZ - 5, 24)),
    layer('rip', 'scene-shimmer', rip),
    layer('reeds', 'scene-sway', reeds),
    flock('vee', vee.map(([x, y]) => [x, Math.round(y)])),
  ];
}

const PAINTERS: Record<DuskScene, () => ReactElement[]> = { sea, road, field, roofs, lake };
const cache: Partial<Record<DuskScene, ReactElement[]>> = {};
export function duskScene(kind: DuskScene): ReactElement[] {
  return (cache[kind] ??= PAINTERS[kind]());
}
