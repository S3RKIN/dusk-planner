/**
 * П'ять живих варіантів "Осені" (темна тема: теплий захід, помаранчеве й жовте листя):
 * лісова стежка з їжачком, гарбузове поле, озеро з пристанню, водяний млин і пагорби з ключем гусей.
 * Як і решта живих сцен: растр 160×60 + шари, які анімує CSS (класи .scene-* у global.css).
 * Листя падає частинками (тема має particles: 'leaves').
 * На широкому екрані верхні ~19 рядків обрізаються, тож головне — нижче 21-го.
 */
import type { ReactElement } from 'react';
import { type Grid, W, H, emptyGrid, hash, mix, toRects } from './pixelRaster';
import { canvas, fogBand, gradient, layer, ridge, setter, type Set } from './sceneKit';

export type AutumnScene = 'forest' | 'pumpkins' | 'lake' | 'mill' | 'hills';

const LEAVES = ['#ffb600', '#ff9100', '#ff6d00', '#e04a12', '#b8320e'];
const TRUNK = '#3a1d10';
const DARK = '#1f0e08';
const WARM = '#ffd24d';

/** Небо осіннього заходу: темна слива → цегляний → помаранчевий → жовтий біля обрію. */
function autumnSky(g: Grid, horizon: number) {
  gradient(g, 0, horizon, [
    [0, '#2a0f2e'],
    [20, '#5a1a3a'],
    [horizon - 12, '#a8322a'],
    [horizon - 4, '#ff6d00'],
    [horizon, '#ffaa00'],
  ]);
}

/** Сонце (повне коло) з ореолом, що "дихає". */
function sun(set: Set, cx: number, cy: number, r: number): Grid {
  const halo = emptyGrid();
  for (let y = cy - r * 3; y <= cy + r * 3; y++)
    for (let x = cx - r * 3; x <= cx + r * 3; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d < r) set(x, y, d < r * 0.6 ? '#fff2a8' : '#ffe066');
      else if (d < r * 3 && y >= 0 && y < H && x >= 0 && x < W) halo[y][x] = `rgba(255, 200, 90, ${(0.25 * (1 - (d - r) / (r * 2))).toFixed(3)})`;
    }
  return halo;
}

/** Осіннє дерево: стовбур і кругла крона з кількох "хмаринок" листя, світліша з боку сонця. */
function tree(set: Set, cx: number, base: number, r: number, tones = LEAVES, light = -1) {
  const top = base - Math.round(r * 1.2);
  for (let y = top; y <= base; y++) {
    set(cx, y, TRUNK);
    if (r > 5) set(cx + 1, y, TRUNK);
  }
  const blobs: [number, number, number][] = [
    [cx - r * 0.55, top + 1, r * 0.62],
    [cx + r * 0.6, top + 1.5, r * 0.6],
    [cx, top - r * 0.4, r * 0.72],
  ];
  for (let y = Math.floor(top - r * 1.2); y <= top + r; y++)
    for (let x = Math.floor(cx - r * 1.3); x <= cx + r * 1.3; x++) {
      const d = Math.min(...blobs.map(([bx, by, br]) => Math.hypot(x - bx, y - by) / br));
      if (d > 1 - hash(x, y) * 0.14) continue;
      const lit = (x - cx) * light + (top - y) > r * 0.1;
      const n = hash(x * 5, y * 3);
      const k = Math.min(tones.length - 1, (lit ? 0 : 2) + (d > 0.65 ? 1 : 0) + (n > 0.88 ? 1 : 0));
      set(x, y, tones[k]);
    }
}

/** Птах-"галочка". */
function bird(set: Set, x: number, y: number, c = DARK) {
  set(x - 1, y - 1, c);
  set(x, y, c);
  set(x + 1, y - 1, c);
}

// ───────────────────────── 1. Лісова стежка з їжачком ─────────────────────────
function forest(): ReactElement[] {
  const HZ = 44;
  const g = canvas('#2a0f2e');
  const set = setter(g);
  autumnSky(g, HZ);
  const halo = sun(set, 80, 36, 5);
  for (let x = 0; x < W; x++) for (let y = ridge(x, HZ, 3, 4); y < H; y++) set(x, y, '#5a1f14');
  // дальній ряд дерев
  for (let x = 4; x < W; x += 11) tree(set, x + Math.round(hash(x, 2) * 4), 47, 5 + Math.round(hash(x, 7) * 2), ['#c8501a', '#a8401a', '#8a3216', '#6a2612', '#5a1f14']);
  // земля й стежка, що звужується до обрію
  for (let y = 47; y < H; y++) for (let x = 0; x < W; x++) set(x, y, hash(x * 3, y * 7) > 0.955 ? LEAVES[2 + Math.floor(hash(x, y) * 3)] : hash(x * 5, y) > 0.8 ? '#3a1a0e' : '#2a140c');
  for (let y = 47; y < H; y++) {
    const half = 2 + (y - 47) * 1.6;
    for (let x = Math.round(80 - half + Math.sin(y / 3) * 2); x <= 80 + half + Math.sin(y / 3) * 2; x++) set(x, y, hash(x, y * 3) > 0.94 ? '#c8641a' : '#6a3a20');
  }
  // великі дерева обабіч стежки
  tree(set, 16, 57, 12, LEAVES, 1);
  tree(set, 46, 52, 8, LEAVES, 1);
  tree(set, 116, 52, 8);
  tree(set, 146, 58, 12);
  // гриби під деревом
  for (const mx of [26, 132]) {
    set(mx, 57, '#f6e6d8');
    for (let dx = -1; dx <= 1; dx++) set(mx + dx, 56, '#d93a1a');
    set(mx, 56, '#ffffff');
  }
  // їжачок іде стежкою (.scene-walk)
  const h = emptyGrid();
  const hs = setter(h);
  const X = 25;
  const Y = 56;
  for (let dx = 0; dx < 6; dx++) hs(X + dx, Y - 2, dx % 2 ? '#4a3020' : '#6a4a30');
  for (let dx = 0; dx < 7; dx++) hs(X + dx, Y - 1, dx % 2 ? '#6a4a30' : '#4a3020');
  hs(X + 1, Y - 3, '#4a3020');
  hs(X + 3, Y - 3, '#4a3020');
  hs(X + 7, Y - 1, '#c8a080'); // мордочка
  hs(X + 8, Y - 1, '#1a0a06');
  hs(X + 1, Y, '#1a0a06');
  hs(X + 5, Y, '#1a0a06');
  return [...toRects(g), layer('halo', 'scene-breathe', halo), layer('hog', 'scene-walk', h)];
}

// ───────────────────────── 2. Гарбузове поле ─────────────────────────
function pumpkins(): ReactElement[] {
  const HZ = 42;
  const g = canvas('#2a0f2e');
  const set = setter(g);
  autumnSky(g, HZ);
  const halo = sun(set, 122, 33, 6);
  for (let x = 0; x < W; x++) for (let y = ridge(x, HZ, 3, 2); y < H; y++) set(x, y, '#5a1f14');
  // ферма на пагорбі: будинок і комора з теплими вікнами
  const glow = emptyGrid();
  const barn = (x0: number, w: number, top: number, col: string) => {
    for (let y = top; y < 46; y++) for (let x = x0; x < x0 + w; x++) set(x, y, col);
    for (let t = 1; t <= Math.ceil(w / 2); t++) for (let x = x0 - 1 + t; x <= x0 + w - t; x++) set(x, top - t, '#2a120c');
  };
  barn(22, 14, 39, '#8a2a1a');
  barn(38, 9, 41, '#5a3020');
  for (const wx of [27, 41]) {
    set(wx, 43, WARM);
    set(wx + 1, 43, WARM);
    for (let y = 39; y < 48; y++) for (let x = wx - 4; x <= wx + 5; x++) {
      const d = Math.hypot(x - wx - 0.5, y - 43) / 5;
      if (d < 1) glow[y][x] = `rgba(255, 210, 77, ${(0.25 * (1 - d)).toFixed(3)})`;
    }
  }
  // поле: ряди землі й лози
  for (let y = 46; y < H; y++) for (let x = 0; x < W; x++) set(x, y, (y + Math.floor(x / 20)) % 3 === 0 ? '#3a1d10' : '#2a140c');
  for (let x = 0; x < W; x++) if (hash(x, 5) > 0.5) set(x, 47 + Math.round(hash(x, 6) * 12), '#4a5a20');
  // гарбузи; кілька — ліхтарі з вирізаними обличчями, що мерехтять
  const faces = emptyGrid();
  const pumpkin = (cx: number, cy: number, r: number, lantern: boolean) => {
    for (let y = cy - r; y <= cy + r; y++)
      for (let x = cx - r - 1; x <= cx + r + 1; x++) {
        if (Math.hypot((x - cx) / (r + 1), (y - cy) / r) > 1) continue;
        set(x, y, (x - cx) % 2 === 0 ? '#e06a10' : '#ff8a1a');
      }
    set(cx, cy - r - 1, '#4a5a20');
    if (lantern) {
      faces[cy - 1][cx - 1] = WARM;
      faces[cy - 1][cx + 1] = WARM;
      for (let dx = -1; dx <= 1; dx++) faces[cy + 1][cx + dx] = '#ffaa00';
      for (let y = cy - r - 3; y <= cy + r + 3; y++)
        for (let x = cx - r - 4; x <= cx + r + 4; x++) {
          const d = Math.hypot(x - cx, y - cy) / (r + 4);
          if (d < 1 && !faces[y]?.[x] && y < H) glow[y][x] = `rgba(255, 170, 0, ${(0.3 * (1 - d)).toFixed(3)})`;
        }
    }
  };
  pumpkin(60, 50, 2, false);
  pumpkin(96, 49, 2, false);
  pumpkin(132, 52, 3, false);
  pumpkin(20, 54, 3, true);
  pumpkin(78, 55, 3, true);
  pumpkin(112, 57, 2, false);
  pumpkin(148, 56, 3, true);
  // опудало: хрест, капелюх, сорочка — гойдається
  const scare = emptyGrid();
  const ss = setter(scare);
  const SX = 104;
  for (let y = 36; y < 52; y++) ss(SX, y, TRUNK);
  for (let x = SX - 6; x <= SX + 6; x++) ss(x, 40, TRUNK);
  for (let y = 40; y < 46; y++) for (let x = SX - 3; x <= SX + 3; x++) ss(x, y, y === 43 ? '#3a1d10' : '#4a6a8a');
  for (let y = 36; y < 39; y++) for (let x = SX - 1; x <= SX + 1; x++) ss(x, y, '#e8c88a');
  for (let x = SX - 3; x <= SX + 3; x++) ss(x, 35, '#5a3a20');
  for (let x = SX - 1; x <= SX + 1; x++) ss(x, 34, '#5a3a20');
  ss(SX - 7, 40, '#e8c88a'); // солома з рукавів
  ss(SX + 7, 40, '#e8c88a');
  // ворони кружляють
  const crows = emptyGrid();
  const cs = setter(crows);
  bird(cs, 130, 30, '#120806');
  bird(cs, 136, 27, '#120806');
  bird(cs, 141, 31, '#120806');
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('glow', 'lamp-glow', glow),
    layer('faces', 'lamp-glow', faces),
    layer('scare', 'scene-sway', scare),
    layer('crows', 'scene-birds', crows),
  ];
}

// ───────────────────────── 3. Озеро з пристанню ─────────────────────────
function lake(): ReactElement[] {
  const HZ = 44;
  const g = canvas('#2a0f2e');
  const set = setter(g);
  autumnSky(g, HZ);
  const halo = sun(set, 92, 37, 5);
  // протилежний берег: дерева
  for (let x = 0; x < W; x++) for (let y = ridge(x, HZ, 2, 5); y < HZ + 1; y++) set(x, y, '#5a1f14');
  for (let x = 2; x < W; x += 9) tree(set, x + Math.round(hash(x, 3) * 4), HZ, 3 + Math.round(hash(x, 4) * 4), hash(x, 6) > 0.5 ? LEAVES : ['#e04a12', '#b8320e', '#8a2a10', '#6a1f0e', '#5a1a0c']);
  // вода з дзеркальним відображенням
  for (let y = HZ + 1; y < H; y++) {
    const src = Math.max(0, 2 * HZ - y);
    for (let x = 0; x < W; x++) set(x, y, mix(g[src][x], '#2a0a14', 0.42 + (y - HZ) * 0.02));
  }
  const rip = emptyGrid();
  for (let y = HZ + 2; y < H; y += 2) for (let x = 0; x < W; x++) if (hash(x * 7, y * 5) > 0.93) rip[y][x] = 'rgba(255, 190, 90, 0.45)';
  // дерев'яна пристань праворуч
  for (let x = 108; x < W; x++) {
    set(x, 50, '#a8643a');
    set(x, 51, '#6a3a20');
  }
  for (const px of [110, 122, 134, 146, 158]) for (let y = 52; y < 57; y++) set(px, y, '#5a2a14');
  // човен біля пристані, погойдується
  const boat = emptyGrid();
  const bs = setter(boat);
  for (let x = 88; x < 104; x++) bs(x, 53, '#8a3a1a');
  for (let x = 89; x < 103; x++) bs(x, 54, '#5a2410');
  for (let x = 91; x < 101; x++) bs(x, 55, '#5a2410');
  for (let x = 92; x < 100; x++) bs(x, 52, '#a8501a');
  for (let i = 0; i < 6; i++) bs(94 + i, 51 - Math.round(i * 0.4), '#d9a070'); // весло
  // туман над водою
  const fogA = emptyGrid();
  fogBand(fogA, HZ, HZ + 4, 0.3, 1, '255, 200, 150');
  // клен на передньому плані зліва
  tree(set, 14, 58, 13, LEAVES, 1);
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('rip', 'scene-shimmer', rip),
    layer('fog', 'scene-drift', fogA),
    layer('boat', 'scene-bob', boat),
  ];
}

// ───────────────────────── 4. Водяний млин ─────────────────────────
function mill(): ReactElement[] {
  const HZ = 42;
  const g = canvas('#2a0f2e');
  const set = setter(g);
  autumnSky(g, HZ);
  const halo = sun(set, 40, 34, 5);
  for (let x = 0; x < W; x++) for (let y = ridge(x, HZ, 4, 6); y < H; y++) set(x, y, '#5a1f14');
  for (let x = 0; x < W; x++) for (let y = 48; y < H; y++) set(x, y, '#2a140c');
  // річка через усю сцену
  const R0 = 52;
  for (let y = R0; y < H; y++)
    for (let x = 0; x < W; x++) set(x, y, (y + Math.floor(x / 7)) % 3 === 0 ? mix('#ff9a4a', '#5a2a3a', (y - R0) / (H - R0)) : mix('#c8583a', '#2a1428', (y - R0) / (H - R0)));
  for (let x = 0; x < W; x++) set(x, R0, '#ffaa5a');
  const rip = emptyGrid();
  for (let y = R0 + 1; y < H; y++) for (let x = 0; x < W; x++) if (hash(x * 11, y * 3) > 0.92) rip[y][x] = 'rgba(255, 190, 120, 0.5)';
  // млин: кам'яна основа, дерев'яний верх, дах
  const MX0 = 52;
  const MX1 = 80;
  for (let y = 36; y < R0; y++)
    for (let x = MX0; x <= MX1; x++) set(x, y, y > 44 ? ((x + (y % 2) * 2) % 4 === 0 ? '#5a4a44' : '#7a6a60') : x % 3 === 0 ? '#5a2a14' : '#7a3a1a');
  for (let t = 0; t < 8; t++) for (let x = MX0 - 2 + t; x <= MX1 + 2 - t; x++) set(x, 35 - t, t === 0 ? '#2a120c' : '#3a1a10');
  // вікна з теплим світлом
  const win = emptyGrid();
  for (const wx of [MX0 + 4, MX0 + 18]) for (let y = 39; y < 42; y++) for (let x = wx; x < wx + 3; x++) win[y][x] = x === wx + 1 ? '#c98a3a' : WARM;
  // жолоб і вода, що падає на колесо
  for (let x = MX1; x < MX1 + 14; x++) set(x, 33, '#4a2414');
  const fall = emptyGrid();
  for (let y = 34; y < R0; y++) for (let x = MX1 + 12; x < MX1 + 15; x++) fall[y][x] = (y + x) % 4 === 0 ? '#ffd8a8' : '#c8784a';
  // дерева довкола
  tree(set, 14, 52, 10, LEAVES, 1);
  tree(set, 140, 52, 10);
  tree(set, 116, 49, 6);
  // колесо: векторні спиці й лопаті, плавно обертаються (.scene-rotate)
  const CX = MX1 + 6.5;
  const CY = 47.5;
  const R = 8;
  const spokes = [0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
    <g key={deg} transform={`rotate(${deg} ${CX} ${CY})`}>
      <rect x={CX - 0.35} y={CY - R} width={0.7} height={R} fill="#3a1d10" />
      <rect x={CX - 1.4} y={CY - R - 0.6} width={2.8} height={1.4} fill="#6a3a20" />
    </g>
  ));
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('win', 'lamp-glow', win),
    <g key="wheel" className="scene-rotate" shapeRendering="geometricPrecision" style={{ transformBox: 'view-box', transformOrigin: `${CX}px ${CY}px` }}>
      <circle cx={CX} cy={CY} r={R - 0.5} fill="none" stroke="#4a2414" strokeWidth={0.9} />
      <circle cx={CX} cy={CY} r={R * 0.45} fill="none" stroke="#4a2414" strokeWidth={0.6} />
      {spokes}
      <circle cx={CX} cy={CY} r={1.2} fill="#2a120c" />
    </g>,
    layer('fall', 'scene-flowdown', fall),
    layer('rip', 'scene-shimmer', rip),
  ];
}

// ───────────────────────── 5. Пагорби з ключем гусей ─────────────────────────
function hills(): ReactElement[] {
  const HZ = 44;
  const g = canvas('#2a0f2e');
  const set = setter(g);
  autumnSky(g, HZ);
  const halo = sun(set, 116, 38, 6);
  // три плани пагорбів з плямами кольорових гаїв
  const planes: [number, number, number, string][] = [
    [HZ, 4, 1, '#6a2416'],
    [HZ + 5, 4, 3, '#4a1c10'],
    [HZ + 10, 3, 5, '#2a140c'],
  ];
  for (const [base, amp, seed, col] of planes)
    for (let x = 0; x < W; x++) {
      const top = ridge(x, base, amp, seed);
      for (let y = top; y < H; y++) set(x, y, col);
    }
  for (let x = 0; x < W; x += 3) {
    const top = ridge(x, HZ + 5, 4, 3);
    if (hash(x, 9) > 0.45) for (let dx = 0; dx < 3; dx++) for (let dy = 0; dy < 2; dy++) set(x + dx, top - 1 + dy, LEAVES[Math.floor(hash(x, 4) * 4)]);
  }
  // хутір: будинок із димарем і теплим вікном
  const HX = 58;
  const HY = ridge(HX, HZ + 5, 4, 3);
  for (let y = HY - 6; y < HY; y++) for (let x = HX; x < HX + 10; x++) set(x, y, '#d9b89a');
  for (let t = 0; t < 5; t++) for (let x = HX - 1 + t; x <= HX + 10 - t; x++) set(x, HY - 7 - t, '#7a2416');
  for (let y = HY - 13; y < HY - 8; y++) set(HX + 7, y, '#4a2414');
  const win = emptyGrid();
  win[HY - 4][HX + 3] = WARM;
  win[HY - 4][HX + 4] = WARM;
  win[HY - 3][HX + 3] = WARM;
  win[HY - 3][HX + 4] = WARM;
  const puffs = [0, 1, 2].map((k) => {
    const p = emptyGrid();
    const ps = setter(p);
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) ps(HX + 7 + dx + k, HY - 15 - k * 3 + dy, 'rgba(220, 190, 170, 0.5)');
    return layer(`puff${k}`, k === 0 ? 'scene-steam' : `scene-steam scene-steam--${k}`, p);
  });
  // дерева на ближньому пагорбі
  tree(set, 22, ridge(22, HZ + 10, 3, 5) + 1, 9, LEAVES, 1);
  tree(set, 138, ridge(138, HZ + 10, 3, 5) + 1, 10);
  // ключ гусей
  const vee = emptyGrid();
  const vs = setter(vee);
  for (let i = 0; i < 6; i++) {
    bird(vs, 100 + i * 4, 30 + Math.round(i * 1.4));
    if (i) bird(vs, 100 + i * 4, 30 - Math.round(i * 1.4));
  }
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('win', 'lamp-glow', win),
    ...puffs,
    layer('geese', 'scene-birds', vee),
  ];
}

const PAINTERS: Record<AutumnScene, () => ReactElement[]> = { forest, pumpkins, lake, mill, hills };
const cache: Partial<Record<AutumnScene, ReactElement[]>> = {};
export function autumnScene(kind: AutumnScene): ReactElement[] {
  return (cache[kind] ??= PAINTERS[kind]());
}
