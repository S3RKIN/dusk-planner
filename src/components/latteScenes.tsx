/**
 * Чотири варіанти пейзажу для "Латте" (світла тема: вершки, карамель, кориця):
 * вулична кав'ярня, дюни з караваном, пшеничне поле і затишна кімната.
 * Як і решта живих сцен: растр 160×60 (pixelRaster.tsx) + шари, які анімує CSS.
 * На широкому екрані верхні ~18 рядків обрізаються, тож головне — нижче.
 */
import type { ReactElement } from 'react';
import { type Grid, W, H, emptyGrid, hash, mix, ramp, toRects } from './pixelRaster';
import { canvas, fogBand, gradient, layer, ridge, setter, type Set } from './sceneKit';

export type LatteScene = 'cafe' | 'dunes' | 'wheat' | 'room';

// палітра "Латте": від найсвітлішого до найтемнішого
const L0 = '#fbf5ef';
const L1 = '#ede0d4';
const L2 = '#e6ccb2';
const L3 = '#ddb892';
const L4 = '#b08968';
const L5 = '#9c6644';
const L6 = '#7f5539';
const L7 = '#5a3b26';
const L8 = '#3b2a1e';
const WARM = '#ffd58a';

/** Теплий ореол навколо точки: напівпрозорий шар для світла ламп і сонця. */
function glowAround(g: Grid, cx: number, cy: number, r: number, rgb: string, alpha: number) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++)
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d < 1 && y >= 0 && y < H && x >= 0 && x < W && !g[y][x]) g[y][x] = `rgba(${rgb}, ${(alpha * (1 - d)).toFixed(3)})`;
    }
}

/** Пара над чашкою: три кільця пари, що по черзі піднімаються й тануть (.scene-steam). */
function steam(points: [number, number][]): ReactElement[] {
  return [0, 1, 2].map((k) => {
    const s = emptyGrid();
    for (const [x, y] of points)
      for (let i = 0; i < 3; i++) {
        const sx = x + Math.round(Math.sin(i * 1.7 + k * 2.1));
        if (y - i >= 0) s[y - i][sx] = 'rgba(255, 255, 255, 0.75)';
      }
    return layer(`steam${points[0][0]}-${k}`, `scene-steam${k ? ` scene-steam--${k}` : ''}`, s);
  });
}

/** Чашка з блюдцем: верх на рядку y, по центру x. */
function cup(set: Set, x: number, y: number, col: string) {
  for (let dx = -2; dx <= 1; dx++) for (let dy = 0; dy < 3; dy++) set(x + dx, y + dy, col);
  set(x + 2, y + 1, col); // вушко
  for (let dx = -3; dx <= 2; dx++) set(x + dx, y + 3, L6);
}

// ───────────────────────── 1. Вулична кав'ярня ─────────────────────────
function cafe(): ReactElement[] {
  const g = canvas(L2);
  const set = setter(g);
  gradient(g, 0, H, [
    [0, '#e8c9a6'],
    [30, '#f1dcc4'],
  ]);
  // фасад: цегла кольору кориці, карниз згори
  const FX0 = 20;
  const FX1 = 140;
  for (let y = 17; y < 51; y++)
    for (let x = FX0; x <= FX1; x++) {
      const brick = y % 3 === 0 || (x + (Math.floor(y / 3) % 2) * 3) % 6 === 0;
      set(x, y, brick ? '#a4714f' : hash(x, y) > 0.9 ? '#c08a65' : '#b57d58');
    }
  for (let x = FX0 - 2; x <= FX1 + 2; x++) {
    set(x, 17, L7);
    set(x, 18, L6);
  }
  // вітрина: тепле світло зсередини, силуети прилавка й ламп
  const WX0 = 34;
  const WX1 = 104;
  const WY0 = 31;
  const WY1 = 46;
  for (let y = WY0; y <= WY1; y++)
    for (let x = WX0; x <= WX1; x++) set(x, y, ramp([[WY0, '#ffe3b0'], [WY1, '#f6c27c']], y));
  for (let y = 40; y <= WY1; y++) for (let x = WX0 + 4; x <= WX1 - 18; x++) set(x, y, y === 40 ? L6 : L5); // прилавок
  for (const lx of [48, 66, 84]) {
    for (let y = WY0; y < WY0 + 4; y++) set(lx, y, L7);
    for (let dx = -2; dx <= 2; dx++) set(lx + dx, WY0 + 4, L7);
  }
  for (let y = 35; y < 40; y++) for (let x = WX1 - 14; x <= WX1 - 6; x++) set(x, y, y === 35 ? L7 : '#e9a95c'); // полиця з банками
  for (let x = WX1 - 13; x <= WX1 - 7; x += 2) set(x, 37, L7);
  // рама вітрини
  for (let x = WX0 - 1; x <= WX1 + 1; x++) {
    set(x, WY0 - 1, L8);
    set(x, WY1 + 1, L8);
  }
  for (let y = WY0; y <= WY1; y++) {
    set(WX0 - 1, y, L8);
    set(WX1 + 1, y, L8);
    set((WX0 + WX1) >> 1, y, L8);
  }
  // двері праворуч
  for (let y = 32; y < 51; y++) for (let x = 114; x <= 126; x++) set(x, y, x === 114 || x === 126 || y === 32 ? L8 : y > 34 && y < 44 && x > 116 && x < 124 ? '#f6c27c' : L6);
  // смугаста маркіза над вітриною
  for (let y = 23; y <= 29; y++) {
    const inset = 29 - y;
    for (let x = WX0 - 4 - inset; x <= WX1 + 4 + inset; x++) set(x, y, Math.floor((x - WX0) / 4) % 2 ? L0 : L5);
  }
  for (let x = WX0 - 4; x <= WX1 + 4; x++) if (x % 4 < 2) set(x, 30, Math.floor((x - WX0) / 4) % 2 ? L0 : L5); // фестони
  // тротуар
  for (let y = 51; y < H; y++) for (let x = 0; x < W; x++) set(x, y, (x + (y % 2) * 4) % 8 === 0 || y === 51 ? L4 : '#c7a383');
  // столики з чашками
  const tables: [number, number][] = [
    [52, 52],
    [86, 52],
  ];
  for (const [tx, ty] of tables) {
    for (let dx = -5; dx <= 5; dx++) set(tx + dx, ty - 7, L8);
    for (let y = ty - 6; y < ty; y++) set(tx, y, L8);
    for (let dx = -2; dx <= 2; dx++) set(tx + dx, ty - 1, L8);
    // стільці
    for (const side of [-1, 1]) {
      const cx = tx + side * 9;
      for (let y = ty - 11; y < ty; y++) set(cx + side * 2, y, L7);
      for (let dx = -2; dx <= 2; dx++) set(cx + dx, ty - 5, L7);
      set(cx - side * 2, ty - 4, L7);
      for (let y = ty - 4; y < ty; y++) set(cx - side * 2, y, L7);
    }
    cup(set, tx - 1, ty - 11, L0);
  }
  // вазон з рослиною біля дверей
  for (let y = 46; y < 51; y++) for (let x = 106; x <= 110; x++) set(x, y, L6);
  for (let y = 37; y < 46; y++) for (let x = 104; x <= 112; x++) if (Math.hypot((x - 108) / 4.5, (y - 41.5) / 4.5) < 1 && hash(x, y) > 0.2) set(x, y, hash(x * 3, y) > 0.5 ? '#6b8a4e' : '#56723f');
  // світло з вітрини на тротуар і гірлянда під маркізою
  const glow = emptyGrid();
  for (let y = 47; y < H; y++)
    for (let x = WX0; x <= WX1; x++) {
      const a = 0.28 * (1 - (y - 47) / (H - 47));
      if (a > 0.02) glow[y][x] = `rgba(255, 213, 138, ${a.toFixed(3)})`;
    }
  glowAround(glow, (WX0 + WX1) / 2, 38, 48, '255, 213, 138', 0.12);
  const bulbsA = emptyGrid();
  const bulbsB = emptyGrid();
  for (let x = WX0 - 6; x <= WX1 + 6; x += 3) {
    const y = 32 + Math.round(1.5 * Math.sin(((x - WX0 + 6) / (WX1 - WX0 + 12)) * Math.PI * 3) ** 2);
    (x % 2 ? bulbsA : bulbsB)[y][x] = WARM;
  }
  return [
    ...toRects(g),
    layer('glow', 'lamp-glow', glow),
    layer('ba', 'scene-windows', bulbsA),
    layer('bb', 'scene-windows scene-windows--late', bulbsB),
    ...tables.flatMap(([tx, ty]) => steam([[tx - 1, ty - 12]])),
  ];
}

// ───────────────────────── 2. Дюни з караваном ─────────────────────────
function dunes(): ReactElement[] {
  const g = canvas(L2);
  const set = setter(g);
  gradient(g, 0, H, [
    [0, '#dcb48c'],
    [24, '#f0cfa5'],
    [36, '#fbe6c8'],
  ]);
  // велике низьке сонце
  const halo = emptyGrid();
  for (let y = 16; y < 40; y++)
    for (let x = 96; x < 140; x++) {
      const d = Math.hypot(x - 118, y - 33);
      if (d < 8) set(x, y, d < 6 ? '#fff3dc' : '#ffe6bf');
      else if (d < 18) halo[y][x] = `rgba(255, 236, 200, ${(0.45 * (1 - (d - 8) / 10)).toFixed(3)})`;
    }
  // дюни: три плани, у кожної світлий схил (до сонця) і тіньовий
  const planes: [number, number, number, string, string][] = [
    [38, 4, 1, '#e9c497', '#d6a878'],
    [44, 6, 4, '#ddb085', '#b88a5f'],
    [52, 6, 8, '#c99a6c', '#9c6e48'],
  ];
  // гладкий гребінь дюни (без дрібних зубців, як у гір)
  const dune = (x: number, base: number, amp: number, seed: number) => base - amp * (0.6 * Math.sin(x / 19 + seed) + 0.4 * Math.sin(x / 9.5 + seed * 2));
  for (const [base, amp, seed, light, shade] of planes)
    for (let x = 0; x < W; x++) {
      const top = Math.round(dune(x, base, amp, seed));
      const slope = dune(x + 0.5, base, amp, seed) - dune(x - 0.5, base, amp, seed); // > 0 — схил донизу праворуч, у тіні
      for (let y = top; y < H; y++) set(x, y, slope > 0 ? shade : light);
      set(x, top, mix(light, L0, 0.4));
    }
  // брижі вітру на ближній дюні
  for (let y = 50; y < H; y += 3) for (let x = 0; x < W; x++) if (Math.sin(x / 3 + y) > 0.85) set(x, y, mix(g[y][x], L7, 0.18));
  // марево над обрієм
  const haze = emptyGrid();
  fogBand(haze, 35, 40, 0.45, 2, '255, 240, 220');
  // караван: верблюди й погонич, що повільно йдуть по гребеню (CSS: .scene-walk)
  const walk = emptyGrid();
  const ws = setter(walk);
  const camel = (x: number, y: number) => {
    // тулуб і горб
    for (let dx = 0; dx < 7; dx++) ws(x + dx, y, L8);
    for (let dx = 1; dx < 6; dx++) ws(x + dx, y - 1, L8);
    for (let dx = 2; dx < 5; dx++) ws(x + dx, y - 2, L8);
    // шия й голова
    ws(x + 7, y - 1, L8);
    ws(x + 8, y - 2, L8);
    ws(x + 8, y - 3, L8);
    ws(x + 9, y - 3, L8);
    // ноги
    for (let dy = 1; dy <= 3; dy++) {
      ws(x + 1, y + dy, L8);
      ws(x + 5, y + dy, L8);
    }
  };
  const RIDGE = 34;
  camel(10, RIDGE);
  camel(22, RIDGE);
  camel(34, RIDGE);
  for (let dy = 0; dy < 5; dy++) ws(47, RIDGE - 1 + dy, L8); // погонич
  ws(46, RIDGE + 1, L8);
  ws(48, RIDGE + 1, L8);
  ws(47, RIDGE - 2, L8);
  for (let x = 9; x < 47; x++) if (x % 12 === 8) ws(x, RIDGE - 2, L7); // повід між верблюдами
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    <g key="walk" className="scene-walk">
      {toRects(walk)}
    </g>,
    layer('haze', 'scene-drift', haze),
  ];
}

// ───────────────────────── 3. Пшеничне поле ─────────────────────────
function wheat(): ReactElement[] {
  const g = canvas(L1);
  const set = setter(g);
  gradient(g, 0, H, [
    [0, '#e8d3bc'],
    [30, '#f8ecdc'],
  ]);
  const halo = emptyGrid();
  for (let y = 18; y < 40; y++)
    for (let x = 22; x < 58; x++) {
      const d = Math.hypot(x - 40, y - 28);
      if (d < 5) set(x, y, '#fff8ea');
      else if (d < 15) halo[y][x] = `rgba(255, 248, 234, ${(0.5 * (1 - (d - 5) / 10)).toFixed(3)})`;
    }
  // хмари, що повільно пливуть
  const clouds = emptyGrid();
  for (const [cx, cy, rx] of [[78, 22, 12], [130, 26, 15], [20, 20, 9]] as const)
    for (let y = cy - 3; y <= cy + 2; y++)
      for (let x = cx - rx; x <= cx + rx; x++)
        if (Math.hypot((x - cx) / rx, (y - cy) / 3) < 1 - hash(x, y) * 0.15 && x >= 0 && x < W) clouds[y][x] = y > cy ? '#f3e3cf' : '#fffaf3';
  // далекі пагорби й посадка дерев
  for (let x = 0; x < W; x++) for (let y = ridge(x, 39, 3, 4); y < H; y++) set(x, y, '#c9b18f');
  for (let x = 4; x < W; x += 7) {
    if (hash(x, 2) < 0.35 || (x > 110 && x < 134)) continue;
    const r = 2 + Math.round(hash(x, 6) * 1.5);
    const cy = 37 - r;
    for (let y = cy - r; y <= cy + r; y++)
      for (let dx = -r; dx <= r; dx++) if (Math.hypot(dx, y - cy) <= r + 0.3) set(x + dx, y, dx < 0 ? '#b49a74' : '#a48b69');
    for (let y = cy + r; y < 40; y++) set(x, y, '#8c7457');
  }
  // комора й копиці
  const BX = 116;
  for (let y = 32; y < 42; y++) for (let x = BX; x <= BX + 14; x++) set(x, y, (x - BX) % 3 === 0 ? '#8c4a32' : '#a65a3d');
  for (let t = 0; t < 6; t++) for (let x = BX - 1 + t; x <= BX + 15 - t; x++) set(x, 31 - t, t === 0 ? L8 : L7);
  for (let y = 36; y < 42; y++) for (let x = BX + 5; x <= BX + 9; x++) set(x, y, x === BX + 7 ? '#e8d3bc' : L8);
  for (const [hx, hy, r] of [[96, 42, 4], [104, 43, 3], [140, 42, 3]] as const)
    for (let y = hy - r; y <= hy; y++)
      for (let x = hx - r; x <= hx + r; x++) if (Math.hypot(x - hx, (y - hy) * 1.3) <= r) set(x, y, x < hx ? '#e7c47a' : '#c99a4e');
  // поле: смуги стерні в перспективі
  for (let y = 42; y < H; y++)
    for (let x = 0; x < W; x++) {
      const k = (y - 42) / (H - 42);
      const band = Math.floor((x - 80) / (4 + k * 10) + 100) % 2 === 0;
      set(x, y, band ? mix('#e3bf73', '#c99744', k) : mix('#d9b064', '#b9873a', k));
    }
  // колоски на передньому плані: три кадри гойдання (.scene-slow3)
  const frames = [0, 1, 2].map((k) => {
    const f = emptyGrid();
    const fs = setter(f);
    const sway = [-1, 0, 1][k];
    for (let sx = 0; sx < W; sx += 2) {
      const h = 6 + Math.round(hash(sx, 3) * 6);
      const lean = sway * (0.6 + hash(sx, 7) * 0.6);
      for (let t = 0; t < h; t++) fs(sx + Math.round((lean * t) / h), H - 1 - t, t > h - 4 ? (t % 2 ? '#f0cf86' : '#c99a4e') : '#b68a46');
    }
    return f;
  });
  const birds = emptyGrid();
  for (const [bx, by] of [[70, 30], [74, 28], [77, 31]] as const) {
    birds[by][bx] = L7;
    birds[by - 1][bx - 1] = L7;
    birds[by - 1][bx + 1] = L7;
  }
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('clouds', 'scene-drift scene-drift--1', clouds),
    layer('birds', 'scene-birds', birds),
    ...frames.map((f, k) => layer(`w${k}`, `scene-slow3${k ? ` scene-slow3--${k}` : ''}`, f)),
  ];
}

// ───────────────────────── 4. Затишна кімната ─────────────────────────
function room(): ReactElement[] {
  const g = canvas(L1);
  const set = setter(g);
  // стіна з вертикальними смужками шпалер і підлога
  const FLOOR = 50;
  for (let y = 0; y < FLOOR; y++) for (let x = 0; x < W; x++) set(x, y, x % 6 < 3 ? '#efe2d5' : '#e9d8c6');
  for (let x = 0; x < W; x++) {
    set(x, FLOOR - 1, L4);
    set(x, FLOOR - 2, L3);
  }
  for (let y = FLOOR; y < H; y++) for (let x = 0; x < W; x++) set(x, y, (x + (y % 2) * 7) % 14 === 0 ? L6 : y % 3 === 0 ? '#a77c58' : '#b08968');
  // вікно з нічним небом
  const WX0 = 62;
  const WX1 = 98;
  const WY0 = 20;
  const WY1 = 42;
  for (let y = WY0; y <= WY1; y++) for (let x = WX0; x <= WX1; x++) set(x, y, ramp([[WY0, '#2c3350'], [WY1, '#4a4f6e']], y));
  for (let x = WX0; x <= WX1; x++) for (let y = ridge(x, 41, 2, 3); y <= WY1; y++) set(x, y, '#e9eef5'); // засніжені дахи
  set(90, 25, '#fff6d8');
  set(91, 25, '#fff6d8');
  set(90, 26, '#fff6d8');
  for (let x = WX0 - 2; x <= WX1 + 2; x++) {
    set(x, WY0 - 1, L6);
    set(x, WY1 + 1, L6);
    set(x, WY1 + 2, L5); // підвіконня
  }
  for (let y = WY0 - 1; y <= WY1 + 1; y++) {
    set(WX0 - 1, y, L6);
    set(WX1 + 1, y, L6);
    set((WX0 + WX1) >> 1, y, L6);
  }
  for (let x = WX0; x <= WX1; x++) set(x, (WY0 + WY1) >> 1, L6);
  // фіранки
  for (let y = WY0 - 2; y <= WY1 + 3; y++)
    for (const [x0, x1] of [[WX0 - 6, WX0 - 1], [WX1 + 1, WX1 + 6]] as const)
      for (let x = x0; x <= x1; x++) set(x, y, (x + y) % 4 === 0 ? '#c98f6a' : '#d9a07a');
  // сніг у вікні: сніжинки — векторні квадратики, що плавно падають (CSS: .scene-snowfall).
  // Шар сніжинок висотою T намальовано двічі, одна копія над іншою: коли шар зсувається
  // рівно на T, картинка збігається з початковою — тож падіння безшовне й безкінечне.
  // Обрізаємо його рамкою вікна (clipPath), а хрестовину рами малюємо поверх.
  const T = WY1 - WY0 + 1;
  const flakes = (seed: number, size: number, density: number) =>
    [0, -T].flatMap((off) => {
      const out: ReactElement[] = [];
      for (let y = 0; y < T; y++)
        for (let x = WX0; x <= WX1; x++)
          if (hash(x * 7 + seed, y * 5 - seed * 3) > density)
            out.push(<rect key={`${off}-${x}-${y}`} x={x + (1 - size) / 2} y={WY0 + y + off} width={size} height={size} fill="#ffffff" />);
      return out;
    });
  const mullions = emptyGrid();
  for (let y = WY0; y <= WY1; y++) mullions[y][(WX0 + WX1) >> 1] = L6;
  for (let x = WX0; x <= WX1; x++) mullions[(WY0 + WY1) >> 1][x] = L6;
  const snowfall = (
    <g key="snow" clipPath="url(#latte-room-window)">
      <defs>
        <clipPath id="latte-room-window">
          <rect x={WX0} y={WY0} width={WX1 - WX0 + 1} height={WY1 - WY0 + 1} />
        </clipPath>
      </defs>
      <g className="scene-drift" shapeRendering="geometricPrecision">
        <g className="scene-snowfall scene-snowfall--far" style={{ opacity: 0.6 }}>
          {flakes(11, 0.7, 0.975)}
        </g>
        <g className="scene-snowfall">{flakes(3, 1, 0.982)}</g>
      </g>
    </g>
  );
  // книжкова полиця ліворуч
  for (let y = 16; y < FLOOR; y++) for (let x = 14; x <= 40; x++) set(x, y, x === 14 || x === 40 ? L7 : L6);
  const BOOKS = ['#9c6644', '#c98f6a', '#6b8a4e', '#7a5c8a', '#d6b25e', '#b5503e', '#e6ccb2'];
  for (const shelf of [24, 32, 40, 48]) {
    for (let x = 14; x <= 40; x++) set(x, shelf, L8);
    for (let x = 16; x < 39; x++) {
      if (hash(x, shelf) < 0.12) continue;
      const h = 4 + Math.round(hash(x, shelf + 1) * 3);
      for (let y = shelf - h; y < shelf; y++) set(x, y, BOOKS[Math.floor(hash(x * 3, shelf) * BOOKS.length)]);
    }
  }
  // крісло праворуч
  const AX = 124;
  for (let y = 34; y < FLOOR - 2; y++) for (let x = AX - 9; x <= AX + 9; x++) set(x, y, y < 40 && Math.abs(x - AX) < 6 ? '#8e4f3a' : Math.abs(x - AX) > 6 ? '#7a4231' : '#a85d43');
  for (let y = 28; y < 40; y++) for (let x = AX - 6; x <= AX + 6; x++) set(x, y, y === 28 ? '#7a4231' : '#9a553f');
  for (let x = AX - 9; x <= AX + 9; x++) set(x, 42, '#c06c4f'); // подушка сидіння
  set(AX - 8, FLOOR - 2, L8);
  set(AX + 8, FLOOR - 2, L8);
  // кіт, що спить на сидінні (нерухомий — частина основної картинки)
  const cs = set;
  for (let dx = -4; dx <= 3; dx++) cs(AX + dx, 40, '#4a3a33');
  for (let dx = -3; dx <= 2; dx++) cs(AX + dx, 39, '#4a3a33');
  cs(AX + 3, 39, '#4a3a33');
  cs(AX + 4, 39, '#4a3a33');
  cs(AX + 3, 38, '#4a3a33');
  cs(AX + 5, 38, '#4a3a33');
  for (let dx = -6; dx <= -4; dx++) cs(AX + dx, 41, '#4a3a33'); // хвіст
  // торшер і столик з чашкою
  const LX = 144;
  for (let y = 26; y < FLOOR - 1; y++) set(LX, y, L8);
  for (let dx = -3; dx <= 3; dx++) set(LX + dx, FLOOR - 2, L8);
  for (let t = 0; t < 6; t++) for (let dx = -(3 + Math.floor(t / 2)); dx <= 3 + Math.floor(t / 2); dx++) set(LX + dx, 20 + t, t === 5 ? '#e9b56a' : '#f2cf94');
  const TX = 103;
  for (let dx = -5; dx <= 5; dx++) set(TX + dx, 41, L7);
  for (let y = 42; y < FLOOR - 1; y++) {
    set(TX - 4, y, L7);
    set(TX + 4, y, L7);
  }
  cup(set, TX, 37, L0);
  // килим
  for (let y = 52; y < 57; y++) for (let x = 58; x <= 136; x++) if (Math.abs(x - 97) / 39 + Math.abs(y - 54.5) / 3 < 1.15) set(x, y, (x + y) % 5 === 0 ? '#d9a07a' : '#b5503e');
  const glow = emptyGrid();
  glowAround(glow, LX, 29, 30, '255, 213, 138', 0.35);
  return [
    ...toRects(g),
    snowfall,
    layer('mullions', '', mullions),
    layer('glow', 'lamp-glow', glow),
    ...steam([[TX - 1, 36]]),
  ];
}

const PAINTERS: Record<LatteScene, () => ReactElement[]> = { cafe, dunes, wheat, room };
const cache: Partial<Record<LatteScene, ReactElement[]>> = {};
export function latteScene(kind: LatteScene): ReactElement[] {
  return (cache[kind] ??= PAINTERS[kind]());
}
