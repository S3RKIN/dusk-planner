/**
 * Чотири варіанти пейзажу для "Туману" (світла тема: сіро-зелений і ліловий попіл):
 * вересова пустка, старий міст, гавань і вітряк у лаванді.
 * Як і решта живих сцен: растр 160×60 (pixelRaster.tsx) + шари, які анімує CSS.
 * Тема світла, тож силуети — темний ліловий попіл, а туман — світлий, майже білий.
 */
import type { ReactElement } from 'react';
import { type Grid, W, H, emptyGrid, hash, mix, ramp, toRects } from './pixelRaster';
import { canvas, fogBand as kitFog, gradient, layer, ridge, setter } from './sceneKit';

export type MistScene = 'moor' | 'bridge' | 'harbor' | 'windmill';

// палітра "Туману": від найтемнішого до найсвітлішого
const M0 = '#2e2729';
const M1 = '#56494c';
const M2 = '#847e89';
const M3 = '#9fa4a9';
const M4 = '#afbfc0';
const M5 = '#c2d3cd';
const M6 = '#e7eeeb';
const FOG = '240, 245, 243';
const fogBand = (g: Grid, y0: number, y1: number, alpha: number, seed: number) => kitFog(g, y0, y1, alpha, seed, FOG);

/** Світле туманне небо — однакове для всіх чотирьох сцен, з блідим сонцем. */
function sky(g: Grid, to: number, sunX: number, sunY: number): Grid {
  gradient(g, 0, to, [
    [0, M4],
    [20, M5],
    [to, M6],
  ]);
  const halo = emptyGrid();
  for (let y = 0; y < to; y++)
    for (let x = 0; x < W; x++) {
      const d = Math.hypot(x - sunX, y - sunY);
      if (d < 5) g[y][x] = '#fbfcfb';
      else if (d < 15) halo[y][x] = `rgba(255, 255, 255, ${(0.4 * (1 - (d - 5) / 10)).toFixed(3)})`;
    }
  return halo;
}

/** Зграйка птахів — для класу .scene-birds (пролітає й зникає). */
function birdsAt(points: [number, number][], col: string): Grid {
  const b = emptyGrid();
  for (const [x, y] of points) {
    b[y][x] = col;
    b[y - 1][x - 1] = col;
    b[y - 1][x + 1] = col;
  }
  return b;
}

// ───────────────────────── 1. Вересова пустка ─────────────────────────
function moor(): ReactElement[] {
  const g = canvas(M5);
  const set = setter(g);
  const halo = sky(g, H, 118, 22);
  // далекі пагорби в два плани
  for (let x = 0; x < W; x++) for (let y = ridge(x, 36, 4, 2); y < H; y++) set(x, y, '#b7c2c1');
  for (let x = 0; x < W; x++) for (let y = ridge(x, 41, 3, 5); y < H; y++) set(x, y, M3);
  // вересова земля: ліловий з плямами квітів, темніше ближче до глядача
  for (let y = 44; y < H; y++)
    for (let x = 0; x < W; x++) {
      const base = ramp([[44, '#988fa0'], [H, '#6f6677']], y);
      const n = hash(x * 3, y * 5);
      set(x, y, n > 0.82 ? mix(base, '#c9b3d6', 0.6) : n < 0.12 ? mix(base, M1, 0.4) : base);
    }
  for (let x = 0; x < W; x++) set(x, 44 + Math.round(Math.sin(x / 9) * 0.8), '#a59cb0');
  // коло стоячих каменів (менгіри) праворуч від центру
  const stones: [number, number, number][] = [
    [92, 9, 3],
    [101, 12, 3],
    [111, 12, 4],
    [121, 12, 3],
    [131, 8, 3],
  ];
  for (const [sx, h, w] of stones)
    for (let t = 0; t < h; t++) {
      const narrow = t > h - 3 ? 1 : 0;
      for (let dx = narrow; dx < w - narrow; dx++) set(sx + dx, 47 - t, dx === narrow ? M2 : dx === w - 1 - narrow ? M0 : M1);
    }
  // перекладина між двома каменями (як дольмен)
  for (let x = 110; x <= 124; x++) {
    set(x, 35, M1);
    set(x, 34, x < 112 ? M2 : M1);
  }
  // самотнє покручене дерево ліворуч
  const TX = 40;
  for (let y = 30; y < 46; y++) set(TX + Math.round(Math.sin(y / 3) * 0.8), y, M0);
  for (let i = 0; i < 9; i++) {
    set(TX + i, 30 - Math.round(i * 0.5), M0);
    set(TX - i, 31 - Math.round(i * 0.35), M0);
  }
  // крона, яку вітер зігнав праворуч: кілька пухнастих клаптів
  for (const [cx, cy, rx, ry] of [[TX - 5, 28, 6, 3], [TX + 3, 26, 8, 4], [TX + 11, 28, 5, 3]] as const)
    for (let y = cy - ry; y <= cy + ry; y++)
      for (let x = cx - rx; x <= cx + rx; x++) {
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        if (d < 1 - hash(x, y) * 0.25) set(x, y, y < cy - ry / 2 && hash(x * 2, y) > 0.4 ? M2 : M1);
      }
  const fogA = emptyGrid();
  const fogB = emptyGrid();
  fogBand(fogA, 38, 46, 0.55, 1);
  fogBand(fogB, 46, 54, 0.35, 4);
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('fb', 'scene-drift scene-drift--1', fogB),
    layer('fa', 'scene-drift', fogA),
    layer('birds', 'scene-birds', birdsAt([[70, 20], [74, 18], [77, 21], [81, 19]], M1)),
  ];
}

// ───────────────────────── 2. Старий міст ─────────────────────────
function bridge(): ReactElement[] {
  const g = canvas(M5);
  const set = setter(g);
  // усе опущено вниз: на широкому екрані верхні ~18 рядків обрізаються
  const RIVER = 49;
  const halo = sky(g, RIVER, 34, 26);
  // береги з деревами, що тонуть у тумані
  for (let x = 0; x < W; x++) for (let y = ridge(x, 43, 4, 3); y < RIVER; y++) set(x, y, '#b3bfbf');
  const tree = (cx: number, base: number, r: number, col: string) => {
    for (let y = base - r * 2; y <= base; y++)
      for (let x = cx - r; x <= cx + r; x++) if (Math.hypot((x - cx) / r, (y - (base - r)) / r) < 1 && hash(x, y) > 0.12) set(x, y, col);
    for (let y = base; y < RIVER; y++) set(cx, y, col);
  };
  for (const [cx, r] of [[10, 6], [22, 5], [140, 6], [152, 7]] as const) tree(cx, 42, r, M3);
  for (const [cx, r] of [[4, 8], [156, 8]] as const) tree(cx, 44, r, M2);
  // кам'яний міст з аркою: настил на рядку 30, арка від 42 до 130
  const DECK = 37;
  const AX0 = 44;
  const AX1 = 126;
  const ACX = (AX0 + AX1) / 2;
  const AR = (AX1 - AX0) / 2;
  const archTop = (x: number) => RIVER - Math.sqrt(Math.max(0, AR * AR - (x - ACX) ** 2)) * 0.26;
  for (let x = 30; x <= 140; x++) {
    for (let y = DECK; y < RIVER; y++) {
      if (x > AX0 && x < AX1 && y > archTop(x)) continue;
      const brick = (y + (Math.floor(x / 4) % 2) * 1) % 3 === 0 || (x + (y % 2) * 2) % 6 === 0;
      set(x, y, y === DECK ? M3 : brick ? M2 : '#6f6772');
    }
    // поручень
    if (x % 4 === 0) {
      set(x, DECK - 1, M1);
      set(x, DECK - 2, M1);
    }
    set(x, DECK - 3, M1);
  }
  // ліхтар на мосту
  const LX = 98;
  for (let y = DECK - 11; y < DECK; y++) set(LX, y, M0);
  for (let x = LX - 2; x <= LX + 2; x++) {
    set(x, DECK - 15, M0);
    set(x, DECK - 11, M0);
  }
  set(LX - 2, DECK - 14, M0);
  set(LX + 2, DECK - 14, M0);
  set(LX - 2, DECK - 13, M0);
  set(LX + 2, DECK - 13, M0);
  set(LX - 2, DECK - 12, M0);
  set(LX + 2, DECK - 12, M0);
  set(LX, DECK - 16, M0);
  const glow = emptyGrid();
  for (let y = DECK - 14; y <= DECK - 12; y++) for (let x = LX - 1; x <= LX + 1; x++) glow[y][x] = '#ffd27a';
  for (let y = DECK - 26; y < DECK + 2; y++)
    for (let x = LX - 14; x <= LX + 14; x++) {
      const d = Math.hypot(x - LX, y - (DECK - 13)) / 14;
      if (d < 1 && !glow[y]?.[x] && y >= 0) glow[y][x] = `rgba(255, 210, 122, ${(0.28 * (1 - d)).toFixed(3)})`;
    }
  // річка: відображення моста й берегів
  for (let y = RIVER; y < H; y++) {
    const k = (y - RIVER) / (H - RIVER);
    for (let x = 0; x < W; x++) {
      const my = RIVER - 1 - (y - RIVER);
      const src = my >= 0 ? g[my][x] : M5;
      g[y][x] = mix(mix(src, '#c6d2cf', 0.45), M3, k * 0.5);
    }
  }
  // відображення світла ліхтаря у воді
  const glowWater = emptyGrid();
  for (let y = RIVER + 1; y < H; y++)
    if (y % 2 === 0) for (let x = LX - 2; x <= LX + 2; x++) if (hash(x, y) > 0.35) glowWater[y][x] = 'rgba(255, 210, 122, 0.6)';
  const ripples = emptyGrid();
  for (let y = RIVER + 2; y < H; y += 2)
    for (let x = 0; x < W; x++) if (hash(x * 7, y * 3) > 0.97) ripples[y][x] = ripples[y][Math.min(W - 1, x + 1)] = 'rgba(255, 255, 255, 0.7)';
  const fogA = emptyGrid();
  fogBand(fogA, RIVER - 4, RIVER + 3, 0.55, 3);
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('rp', 'scene-shimmer', ripples),
    layer('gw', 'scene-shimmer scene-shimmer--late', glowWater),
    layer('fa', 'scene-drift', fogA),
    layer('glow', 'lamp-glow', glow),
  ];
}

// ───────────────────────── 3. Гавань ─────────────────────────
function harbor(): ReactElement[] {
  const g = canvas(M5);
  const set = setter(g);
  const SEA = 38;
  const halo = sky(g, SEA, 96, 16);
  // далекий мис з маяком праворуч
  for (let x = 118; x < W; x++) {
    const top = Math.round(SEA - 2 - (x - 118) * 0.12 - hash(x, 1));
    for (let y = top; y < SEA; y++) set(x, y, '#a8b3b4');
  }
  const LHX = 146;
  for (let y = 22; y < 33; y++) for (let x = LHX - 1; x <= LHX + 1; x++) set(x, y, (y - 22) % 4 < 2 ? '#b98a8f' : '#d9dfdc');
  for (let x = LHX - 2; x <= LHX + 2; x++) set(x, 21, M2);
  set(LHX, 19, M2);
  const beacon = emptyGrid();
  beacon[20][LHX] = '#fff4c2';
  for (let y = 16; y < 25; y++)
    for (let x = LHX - 6; x <= LHX + 6; x++) {
      const d = Math.hypot(x - LHX, y - 20) / 6;
      if (d < 1 && !(x === LHX && y === 20)) beacon[y][x] = `rgba(255, 244, 194, ${(0.5 * (1 - d)).toFixed(3)})`;
    }
  // море
  for (let y = SEA; y < H; y++)
    for (let x = 0; x < W; x++) set(x, y, ramp([[SEA, '#c9d5d2'], [H, '#8f9da0']], y));
  const ripples = emptyGrid();
  for (let y = SEA + 1; y < H; y += 2)
    for (let x = 0; x < W; x++) if (hash(x * 3, y * 11) > 0.94) ripples[y][x] = ripples[y][Math.min(W - 1, x + 1)] = 'rgba(255, 255, 255, 0.65)';
  // дерев'яний пірс зліва: настил і палі, що йдуть у воду
  const PIER = 45;
  for (let x = 0; x <= 62; x++) {
    set(x, PIER, M1);
    set(x, PIER + 1, M0);
    if (x % 8 === 2) for (let y = PIER - 3; y < H; y++) set(x, y, y > PIER + 1 ? mix(M1, '#8f9da0', Math.min(0.6, (y - PIER) / 20)) : M0);
  }
  // ліхтар-стовпчик на кінці пірсу і бухта каната
  for (let y = PIER - 9; y < PIER; y++) set(58, y, M0);
  for (let x = 56; x <= 60; x++) set(x, PIER - 10, M0);
  set(56, PIER - 9, M0);
  set(60, PIER - 9, M0);
  const glow = emptyGrid();
  glow[PIER - 9][57] = glow[PIER - 9][58] = glow[PIER - 9][59] = '#ffd27a';
  for (let y = PIER - 18; y < PIER + 2; y++)
    for (let x = 46; x <= 70; x++) {
      const d = Math.hypot(x - 58, y - (PIER - 9)) / 11;
      if (d < 1 && !glow[y][x]) glow[y][x] = `rgba(255, 210, 122, ${(0.25 * (1 - d)).toFixed(3)})`;
    }
  for (const [x, y] of [[20, 44], [21, 44], [22, 44], [21, 43]] as const) set(x, y, '#7d6c5c');
  // вітрильник, що погойдується
  const boat = emptyGrid();
  const bs = setter(boat);
  const BX = 98;
  const BY = 46;
  for (let x = BX - 10; x <= BX + 10; x++) {
    bs(x, BY, M1);
    if (Math.abs(x - BX) < 9) bs(x, BY + 1, M0);
  }
  bs(BX - 11, BY - 1, M1);
  bs(BX + 11, BY - 1, M1);
  for (let y = BY - 20; y < BY; y++) bs(BX, y, M0); // щогла
  // вітрила: головне трикутне і стаксель
  for (let t = 0; t < 17; t++) {
    const w = Math.round(t * 0.55);
    for (let dx = 1; dx <= w; dx++) bs(BX + dx, BY - 19 + t, dx === w ? '#d6dcda' : '#f3f5f4');
  }
  for (let t = 0; t < 13; t++) {
    const w = Math.round(t * 0.45);
    for (let dx = 1; dx <= w; dx++) bs(BX - dx, BY - 15 + t, '#e2e7e5');
  }
  for (let x = BX - 9; x <= BX + 9; x++) bs(x, BY + 2, 'rgba(46, 39, 41, 0.25)'); // відображення
  // чайки
  const gulls = birdsAt([[80, 22], [85, 19], [89, 23]], M1);
  const fogA = emptyGrid();
  const fogB = emptyGrid();
  fogBand(fogA, SEA - 4, SEA + 2, 0.6, 2);
  fogBand(fogB, SEA + 6, SEA + 12, 0.3, 6);
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('beacon', 'scene-beam', beacon),
    layer('rp', 'scene-shimmer', ripples),
    layer('fa', 'scene-drift', fogA),
    layer('boat', 'scene-bob', boat),
    layer('fb', 'scene-drift scene-drift--2', fogB),
    layer('glow', 'lamp-glow', glow),
    layer('gulls', 'scene-birds', gulls),
  ];
}

// ───────────────────────── 4. Вітряк у лаванді ─────────────────────────
function windmill(): ReactElement[] {
  const g = canvas(M5);
  const set = setter(g);
  const HZ = 45; // лінія обрію
  const halo = sky(g, HZ, 46, 29);
  for (let x = 0; x < W; x++) for (let y = ridge(x, HZ, 3, 7); y < H; y++) set(x, y, '#b2bbb9');
  // пагорб під вітряком
  const MX = 112;
  for (let x = 70; x < W; x++) {
    const top = Math.round(HZ - 2 - 6 * Math.exp(-(((x - MX) / 22) ** 2)));
    for (let y = top; y < H; y++) set(x, y, '#a3ad9f');
  }
  // лавандове поле: ряди сходяться до горизонту
  const VX = 80; // точка сходження
  for (let y = HZ + 3; y < H; y++) {
    const k = (y - HZ - 2) / (H - HZ - 2);
    for (let x = 0; x < W; x++) {
      const u = (x - VX) / (k * 8 + 0.5); // номер ряду в перспективі
      const row = ((Math.floor(u) % 2) + 2) % 2 === 0;
      const lav = mix('#a99bbf', '#7b6a96', k);
      const grass = mix('#a9b5a5', '#7d8c7d', k);
      set(x, y, row ? (hash(x, y) > 0.8 ? mix(lav, '#d8c8ec', 0.5) : lav) : grass);
    }
  }
  // вітряк: башта-конус, дах, двері й віконце
  const TOP = 28;
  const BASE = HZ - 7;
  for (let y = TOP; y <= BASE; y++) {
    const half = Math.round(3 + (y - TOP) * 0.25);
    for (let dx = -half; dx <= half; dx++) set(MX + dx, y, dx === -half ? M3 : dx > half - 2 ? '#8d8689' : '#b4adb0');
  }
  for (let t = 0; t < 4; t++) for (let dx = -(4 - t); dx <= 4 - t; dx++) set(MX + dx, TOP - t, M1);
  for (let y = BASE - 3; y <= BASE; y++) for (let dx = -1; dx <= 1; dx++) set(MX + dx, y, M1);
  set(MX, TOP + 4, M0);
  const win = emptyGrid();
  win[TOP + 4][MX] = '#ffd27a';
  // крила: чотири лопаті з ґратками, три кадри повороту (0°, 30°, 60°) — хрест симетричний на 90°
  const HUB_X = MX;
  const HUB_Y = TOP + 1;
  // крила: чотири лопаті з ґратками. Їх малюють векторні прямокутники, а не пікселі:
  // повернуті пікселі виглядали б рваними. Крутить їх CSS (.scene-rotate) навколо осі.
  const CX = HUB_X + 0.5;
  const CY = HUB_Y + 0.5;
  const blade = (deg: number) => (
    <g key={deg} transform={`rotate(${deg} ${CX} ${CY})`}>
      <rect x={CX - 0.4} y={CY - 9.5} width={0.8} height={9.5} fill={M0} />
      <rect x={CX + 0.4} y={CY - 9.5} width={2.4} height={7} fill="#e8ecea" />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={CX + 0.4} y={CY - 9.5 + i * 1.6} width={2.4} height={0.35} fill={M1} />
      ))}
      <rect x={CX + 2.5} y={CY - 9.5} width={0.4} height={7} fill={M1} />
    </g>
  );
  const fogA = emptyGrid();
  const fogB = emptyGrid();
  fogBand(fogA, HZ - 3, HZ + 3, 0.55, 3);
  fogBand(fogB, 44, 50, 0.3, 8);
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('fa', 'scene-drift', fogA),
    layer('win', 'lamp-glow', win),
    <g key="blades" className="scene-rotate" shapeRendering="geometricPrecision" style={{ transformBox: 'view-box', transformOrigin: `${CX}px ${CY}px` }}>
      {[0, 90, 180, 270].map(blade)}
      <rect x={CX - 1} y={CY - 1} width={2} height={2} fill={M0} />
    </g>,
    layer('fb', 'scene-drift scene-drift--1', fogB),
  ];
}

const PAINTERS: Record<MistScene, () => ReactElement[]> = { moor, bridge, harbor, windmill };
const cache: Partial<Record<MistScene, ReactElement[]>> = {};
export function mistScene(kind: MistScene): ReactElement[] {
  return (cache[kind] ??= PAINTERS[kind]());
}
