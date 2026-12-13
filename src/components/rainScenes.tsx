/**
 * П'ять живих варіантів "Дощу" (темна синя тема з теплими вогниками):
 * нічна вулиця з парасольками, ліс у тумані, трамвай, ставок з колами на воді й сад із равликом.
 * Як і решта живих сцен: растр 160×60 + шари, які анімує CSS (класи .scene-* у global.css).
 * Сам дощ падає частинками (тема має particles: 'rain').
 * На широкому екрані верхні ~19 рядків обрізаються, тож головне — нижче 21-го.
 */
import type { ReactElement } from 'react';
import { type Grid, W, H, emptyGrid, hash, mix, toRects } from './pixelRaster';
import { canvas, fogBand, gradient, layer, pine, ridge, setter, type Set } from './sceneKit';

export type RainScene = 'street' | 'forest' | 'tram' | 'pond' | 'garden';

const WARM = '#ffd27a';
const WARM_DEEP = '#ffb84d';
const NIGHT = '#011f38';

/** Затягнуте небо: темні хмари згори, світліша смуга біля обрію. */
function rainSky(g: Grid, horizon: number) {
  gradient(g, 0, horizon, [
    [0, '#0a1a2c'],
    [16, '#12283f'],
    [horizon - 6, '#1f3e5c'],
    [horizon, '#2a5070'],
  ]);
  // важкі хмари: пласкі нерівні смуги
  for (let y = 0; y < horizon - 8; y++)
    for (let x = 0; x < W; x++) {
      const v = Math.sin(x / 13 + y / 3) + Math.sin(x / 7 - y / 2) * 0.6;
      if (v > 1.1) g[y][x] = mix(g[y][x], '#2a4a66', 0.45);
    }
}

/** Тепле сяйво у шар glow. */
function warmGlow(glow: Grid, x: number, y: number, r: number, a = 0.32) {
  for (let yy = y - r; yy <= y + r; yy++)
    for (let xx = x - r; xx <= x + r; xx++) {
      const d = Math.hypot(xx - x, yy - y) / r;
      if (d < 1 && yy >= 0 && yy < H && xx >= 0 && xx < W) glow[yy][xx] = `rgba(255, 210, 122, ${(a * (1 - d)).toFixed(3)})`;
    }
}

/** Вуличний ліхтар: стовп, плафон і сяйво. */
function streetLamp(set: Set, glow: Grid, x: number, base: number, h = 18) {
  for (let y = base - h; y < base; y++) set(x, y, '#0a1622');
  set(x - 1, base - h, '#0a1622');
  set(x + 1, base - h, '#0a1622');
  set(x, base - h - 1, '#0a1622');
  set(x - 1, base - h + 1, WARM);
  set(x, base - h + 1, '#fff0b0');
  set(x + 1, base - h + 1, WARM);
  warmGlow(glow, x, base - h + 2, 9);
}

/** Мокра бруківка з відображеннями: вертикальні мазки світла під вогниками. */
function reflections(sources: [number, string][], y0: number, y1: number): Grid {
  const r = emptyGrid();
  for (const [x, col] of sources)
    for (let y = y0; y < y1; y++) {
      if ((y + x) % 2) continue;
      const w = 1 + Math.round(hash(x, y) * 1.5);
      for (let dx = -w; dx <= w; dx++) if (x + dx >= 0 && x + dx < W && hash(x + dx, y * 3) > 0.35) r[y][x + dx] = col;
    }
  return r;
}

/** Перехожий з парасолькою; малюється в (x, base). */
function walker(s: Set, x: number, base: number, umbrella: string, coat: string) {
  for (let dx = -3; dx <= 3; dx++) s(x + dx, base - 9 + Math.round(Math.abs(dx) * 0.4), umbrella);
  for (let dx = -2; dx <= 2; dx++) s(x + dx, base - 10, umbrella);
  s(x, base - 11, '#0a1622');
  for (let y = base - 8; y < base - 7; y++) s(x, y, '#0a1622');
  s(x, base - 7, '#e8c8a8');
  for (let y = base - 6; y < base - 2; y++) {
    s(x, y, coat);
    s(x + 1, y, coat);
  }
  s(x, base - 2, '#0a1622');
  s(x + 1, base - 1, '#0a1622');
}

// ───────────────────────── 1. Нічна вулиця з парасольками ─────────────────────────
function street(): ReactElement[] {
  const g = canvas(NIGHT);
  const set = setter(g);
  rainSky(g, 40);
  const glow = emptyGrid();
  const winA = emptyGrid();
  const winB = emptyGrid();
  // будинки вздовж вулиці
  const blocks: [number, number, number, string][] = [
    [0, 24, 28, '#0f2236'],
    [24, 20, 32, '#13293f'],
    [44, 26, 26, '#0f2236'],
    [70, 18, 31, '#162e46'],
    [88, 28, 27, '#0f2236'],
    [116, 22, 30, '#13293f'],
    [138, 22, 25, '#0f2236'],
  ];
  blocks.forEach(([x0, w, top, col], i) => {
    for (let y = top; y < 50; y++) for (let x = x0; x < x0 + w; x++) set(x, y, col);
    for (let y = top + 3; y < 46; y += 4)
      for (let x = x0 + 3; x < x0 + w - 3; x += 5) {
        if (hash(x * 3, y + i) < 0.4) continue;
        const t = hash(x, y * 7) > 0.5 ? winA : winB;
        for (let dx = 0; dx < 2; dx++) {
          set(x + dx, y, '#0a1828');
          set(x + dx, y + 1, '#0a1828');
          t[y][x + dx] = WARM;
          t[y + 1][x + dx] = WARM_DEEP;
        }
      }
  });
  // неонова вивіска "КАВА", блимає
  const neon = emptyGrid();
  const ns = setter(neon);
  const NX = 94;
  const NY = 36;
  for (let x = NX - 1; x <= NX + 17; x++) {
    set(x, NY - 2, '#0a1622');
    set(x, NY + 6, '#0a1622');
  }
  for (let y = NY - 2; y <= NY + 6; y++) {
    set(NX - 1, y, '#0a1622');
    set(NX + 17, y, '#0a1622');
  }
  // спрощені піксельні літери (3×5)
  const glyphs: Record<string, string[]> = {
    К: ['101', '110', '100', '110', '101'],
    А: ['010', '101', '111', '101', '101'],
    В: ['110', '101', '110', '101', '110'],
  };
  [...'КАВА'].forEach((ch, k) =>
    glyphs[ch].forEach((row, dy) => [...row].forEach((c, dx) => c === '1' && ns(NX + 1 + k * 4 + dx, NY + dy, '#ff6fa8'))),
  );
  for (let y = NY - 1; y <= NY + 5; y++)
    for (let x = NX - 2; x <= NX + 18; x++) if (!neon[y][x]) neon[y][x] = 'rgba(255, 111, 168, 0.12)';
  // тротуар і мокра бруківка
  for (let y = 50; y < H; y++) for (let x = 0; x < W; x++) set(x, y, y < 52 ? '#1f3a52' : (x + y * 3) % 7 === 0 ? '#0f2236' : '#13283c');
  for (const lx of [18, 64, 134]) streetLamp(set, glow, lx, 51);
  const refl = reflections(
    [
      [18, 'rgba(255, 210, 122, 0.5)'],
      [64, 'rgba(255, 210, 122, 0.5)'],
      [134, 'rgba(255, 210, 122, 0.5)'],
      [101, 'rgba(255, 111, 168, 0.45)'],
    ],
    53,
    H,
  );
  // перехожі з парасольками йдуть у різні боки
  const w1 = emptyGrid();
  walker(setter(w1), 8, 52, '#e2556b', '#2a3a4a');
  const w2 = emptyGrid();
  walker(setter(w2), 150, 53, '#ffd27a', '#3a2a4a');
  return [
    ...toRects(g),
    layer('glow', 'lamp-glow', glow),
    layer('wa', 'scene-windows', winA),
    layer('wb', 'scene-windows scene-windows--late', winB),
    layer('neon', 'scene-neon', neon),
    layer('refl', 'scene-shimmer', refl),
    layer('w1', 'scene-swim scene-swim--slow', w1),
    layer('w2', 'scene-swim scene-swim--rev', w2),
  ];
}

// ───────────────────────── 2. Ліс у тумані ─────────────────────────
function forest(): ReactElement[] {
  const HZ = 44;
  const g = canvas(NIGHT);
  const set = setter(g);
  rainSky(g, HZ);
  // три ряди ялин: що далі, то блідіші
  const rows: [number, number, string][] = [
    [40, 8, '#3e6688'],
    [46, 11, '#264c6e'],
    [52, 15, '#12304a'],
  ];
  const fogs: Grid[] = [];
  rows.forEach(([base, h, col], k) => {
    for (let x = 0; x < W; x += 4 + k) pine(set, x + Math.round(hash(x, k) * 3), ridge(x, base, 2, k + 1), h + Math.round(hash(x, k + 5) * 5), col);
    for (let y = ridge(0, base, 2, k + 1) + 1; y < H; y++) for (let x = 0; x < W; x++) if (y > ridge(x, base, 2, k + 1) + 1) set(x, y, col);
    const f = emptyGrid();
    fogBand(f, base - 5, base, 0.22, k * 2 + 1, '170, 200, 225');
    fogs.push(f);
  });
  // струмок, що в'ється до глядача
  const S0 = 50;
  const stream = emptyGrid();
  for (let y = S0; y < H; y++) {
    const c = 92 + Math.sin(y / 3) * 4 - (y - S0) * 1.2;
    const half = 1 + (y - S0) * 0.5;
    for (let x = Math.round(c - half); x <= c + half; x++) {
      set(x, y, mix('#2a5070', '#13304a', (y - S0) / 10));
      if (hash(x * 3, y * 7) > 0.8) stream[y][x] = 'rgba(169, 214, 229, 0.7)';
    }
  }
  // папороть і каміння на передньому плані
  for (const [x0, x1] of [[0, 30], [128, 160]] as const)
    for (let x = x0; x < x1; x += 3) {
      const h = 3 + Math.round(hash(x, 9) * 4);
      for (let i = 0; i < h; i++) {
        set(x, H - 1 - i, '#1f4a3a');
        if (i % 2) {
          set(x - 1, H - 1 - i, '#2a5a46');
          set(x + 1, H - 2 - i, '#2a5a46');
        }
      }
    }
  return [
    ...toRects(g),
    layer('f0', 'scene-drift', fogs[0]),
    layer('f1', 'scene-drift scene-drift--1', fogs[1]),
    layer('st', 'scene-shimmer', stream),
    layer('f2', 'scene-drift scene-drift--2', fogs[2]),
  ];
}

// ───────────────────────── 3. Трамвай ─────────────────────────
function tram(): ReactElement[] {
  const g = canvas(NIGHT);
  const set = setter(g);
  rainSky(g, 40);
  const glow = emptyGrid();
  // будинки позаду
  for (let x = 0; x < W; x++) {
    const top = 26 + Math.round(hash(Math.floor(x / 14), 3) * 8);
    for (let y = top; y < 48; y++) set(x, y, x % 14 === 0 ? '#0a1828' : '#102438');
    if (x % 14 > 2 && x % 14 < 12)
      for (let y = top + 3; y < 44; y += 5) if (hash(Math.floor(x / 3), y) > 0.55) set(x, y, mix(WARM, '#102438', 0.35));
  }
  // контактний дріт і стовпи
  for (let x = 0; x < W; x++) set(x, 33, '#0a1622');
  for (const px of [10, 90]) for (let y = 31; y < 52; y++) set(px, y, '#0a1622');
  for (const lx of [50, 130]) streetLamp(set, glow, lx, 51, 16);
  // дорога з рейками
  for (let y = 48; y < H; y++) for (let x = 0; x < W; x++) set(x, y, y < 50 ? '#1f3a52' : '#13283c');
  for (let x = 0; x < W; x++) {
    set(x, 52, '#4a6a86');
    set(x, 55, '#4a6a86');
  }
  const refl = reflections(
    [
      [50, 'rgba(255, 210, 122, 0.45)'],
      [130, 'rgba(255, 210, 122, 0.45)'],
    ],
    56,
    H,
  );
  // трамвай: жовто-червоний вагон з освітленими вікнами й струмоприймачем
  const t = emptyGrid();
  const ts = setter(t);
  const X0 = 2;
  const L = 34;
  for (let y = 38; y < 52; y++)
    for (let x = X0; x < X0 + L; x++) {
      const edge = (y < 40 && (x === X0 || x === X0 + L - 1)) || (y === 38 && (x === X0 + 1 || x === X0 + L - 2));
      if (edge) continue;
      ts(x, y, y < 46 ? '#f2c14e' : y === 46 ? '#ffffff' : '#c8324a');
    }
  for (let x = X0 + 3; x < X0 + L - 3; x += 5) for (let y = 40; y < 45; y++) for (let dx = 0; dx < 3; dx++) ts(x + dx, y, y === 40 ? '#ffe9b0' : WARM);
  for (let i = 0; i < 5; i++) ts(X0 + 14 + i, 37 - i, '#0a1622'); // пантограф
  ts(X0 + L - 1, 49, '#fff0b0'); // фара
  for (const wx of [X0 + 5, X0 + L - 7]) {
    ts(wx, 52, '#0a1622');
    ts(wx + 1, 52, '#0a1622');
  }
  for (let i = 1; i < 12; i++) for (let dy = -Math.floor(i / 4); dy <= Math.floor(i / 4); dy++) ts(X0 + L - 1 + i, 49 + dy, `rgba(255, 240, 176, ${(0.3 * (1 - i / 12)).toFixed(3)})`);
  // відображення трамвая в мокрій бруківці
  for (let y = 56; y < 59; y++) for (let x = X0 + 2; x < X0 + L - 2; x += 2) ts(x + (y % 2), y, 'rgba(242, 193, 78, 0.25)');
  return [
    ...toRects(g),
    layer('glow', 'lamp-glow', glow),
    layer('refl', 'scene-shimmer', refl),
    layer('tram', 'scene-tram', t),
  ];
}

// ───────────────────────── 4. Ставок з колами на воді ─────────────────────────
function pond(): ReactElement[] {
  const HZ = 40;
  const g = canvas(NIGHT);
  const set = setter(g);
  rainSky(g, HZ);
  for (let x = 0; x < W; x++) for (let y = ridge(x, HZ, 3, 3); y < HZ + 2; y++) set(x, y, '#173450');
  for (let x = 0; x < W; x += 5) pine(set, x + 2, ridge(x, HZ + 1, 3, 3), 6 + Math.round(hash(x, 2) * 5), '#0f2a42');
  // вода
  for (let y = HZ + 2; y < H; y++) for (let x = 0; x < W; x++) set(x, y, mix('#2a5070', '#0b1f33', (y - HZ - 2) / (H - HZ - 2)));
  // латаття з квітками
  const pads: [number, number, number][] = [
    [28, 50, 4],
    [44, 55, 3],
    [104, 49, 3],
    [122, 56, 5],
    [70, 46, 2],
  ];
  for (const [cx, cy, r] of pads) {
    for (let y = cy - r; y <= cy + r; y++)
      for (let x = cx - r * 2; x <= cx + r * 2; x++) {
        const d = Math.hypot((x - cx) / (r * 2), (y - cy) / r);
        if (d <= 1 && !(x > cx && Math.abs(y - cy) < 1)) set(x, y, d > 0.7 ? '#2a6a4a' : '#3a8a5a');
      }
    if (r > 3) {
      set(cx, cy - 1, '#ffd6e6');
      set(cx - 1, cy, '#ffb3cc');
      set(cx + 1, cy, '#ffb3cc');
      set(cx, cy, '#ffe08a');
    }
  }
  // жабка на великому листку
  const FX = 120;
  const FY = 55;
  for (let x = FX - 2; x <= FX + 2; x++) set(x, FY, '#5aa84a');
  for (let x = FX - 1; x <= FX + 1; x++) set(x, FY - 1, '#6ac05a');
  set(FX - 1, FY - 2, '#e8f0a0');
  set(FX + 1, FY - 2, '#e8f0a0');
  // очерет по краях
  for (const [x0, x1] of [[0, 14], [146, 160]] as const)
    for (let x = x0; x < x1; x += 2) {
      const h = 8 + Math.round(hash(x, 5) * 8);
      for (let i = 0; i < h; i++) set(x, H - 1 - i, '#0f2a24');
      if (hash(x, 6) > 0.5) {
        set(x, H - h - 1, '#4a3020');
        set(x, H - h, '#4a3020');
      }
    }
  // кола від крапель: вектори, що розходяться і гаснуть (.scene-ripple)
  const drops: [number, number][] = [
    [20, 46], [58, 52], [86, 48], [96, 57], [138, 47], [66, 58], [12, 55], [150, 53], [112, 44], [40, 44],
  ];
  const rings = drops.map(([x, y], i) => (
    <ellipse
      key={`r${i}`}
      className="scene-ripple"
      cx={x}
      cy={y}
      rx={3}
      ry={1}
      fill="none"
      stroke="#a9d6e5"
      strokeWidth={0.35}
      style={{ transformBox: 'fill-box', transformOrigin: 'center', animationDelay: `${-((i * 0.73) % 3).toFixed(2)}s`, animationDuration: `${2.4 + (i % 4) * 0.35}s` }}
    />
  ));
  return [
    ...toRects(g),
    <g key="rings" shapeRendering="geometricPrecision">
      {rings}
    </g>,
  ];
}

// ───────────────────────── 5. Сад із равликом ─────────────────────────
function garden(): ReactElement[] {
  const g = canvas(NIGHT);
  const set = setter(g);
  rainSky(g, 42);
  const glow = emptyGrid();
  // будиночок зі світлим вікном і дашком над ґанком
  const HX0 = 96;
  const HX1 = 140;
  for (let y = 30; y < 52; y++) for (let x = HX0; x <= HX1; x++) set(x, y, (x - HX0) % 4 === 0 ? '#1a3550' : '#1f3e5c');
  for (let t = 0; t < 8; t++) for (let x = HX0 - 3 + t * 2; x <= HX1 + 3 - t * 2; x++) set(x, 29 - t, t === 0 ? '#0a1622' : '#3a2a3a');
  const win = emptyGrid();
  for (let y = 36; y < 43; y++) for (let x = 104; x < 114; x++) {
    set(x, y, '#0a1828');
    if (x !== 109 && y !== 39) win[y][x] = y < 39 ? '#ffe9b0' : WARM;
  }
  warmGlow(glow, 109, 40, 10, 0.28);
  for (let y = 38; y < 52; y++) for (let x = 122; x < 130; x++) set(x, y, '#3a2a20');
  set(128, 45, WARM);
  // дашок і краплі, що падають з краю
  for (let x = 118; x <= 134; x++) set(x, 35, '#3a2a3a');
  const drips = [119, 126, 133].map((x, k) => {
    const d = emptyGrid();
    d[36][x] = '#a9d6e5';
    d[37][x] = '#a9d6e5';
    return layer(`d${k}`, k ? `scene-drip scene-drip--${k}` : 'scene-drip', d);
  });
  // садова земля, кущі гортензій
  for (let y = 50; y < H; y++) for (let x = 0; x < W; x++) set(x, y, y < 52 ? '#1f4a3a' : (x + y) % 5 === 0 ? '#16362c' : '#1a3e30');
  const bush = (cx: number, cy: number, r: number, flower: string) => {
    for (let y = cy - r; y <= cy + r; y++)
      for (let x = cx - r - 2; x <= cx + r + 2; x++) {
        const d = Math.hypot((x - cx) / (r + 2), (y - cy) / r);
        if (d > 1 - hash(x, y) * 0.1) continue;
        const n = hash(x * 3, y * 5);
        set(x, y, n > 0.55 ? (n > 0.8 ? mix(flower, '#ffffff', 0.3) : flower) : n > 0.25 ? '#2a5a46' : '#1f4a3a');
      }
  };
  bush(18, 50, 7, '#7a8ae8');
  bush(44, 52, 5, '#c07ad8');
  bush(72, 51, 6, '#6ab0e8');
  bush(150, 52, 6, '#c07ad8');
  // паркан
  for (let x = 0; x < 92; x += 4) for (let y = 40; y < 50; y++) set(x, y, y === 40 ? '#3a5a76' : '#2a4a66');
  for (let x = 0; x < 92; x++) set(x, 44, '#2a4a66');
  // равлик повільно повзе по доріжці (.scene-crawl)
  const s = emptyGrid();
  const ss = setter(s);
  const SX = 20;
  const SY = 57;
  for (let x = SX; x < SX + 7; x++) ss(x, SY, '#c8b8a0');
  ss(SX + 7, SY - 1, '#c8b8a0');
  ss(SX + 7, SY - 2, '#c8b8a0');
  ss(SX + 8, SY - 3, '#1a1a1a');
  for (let y = SY - 4; y < SY; y++)
    for (let x = SX + 1; x < SX + 6; x++) {
      const d = Math.hypot(x - SX - 3.5, y - SY + 2);
      if (d < 2.6) ss(x, y, d < 1 ? '#e8b060' : Math.floor(d * 2) % 2 ? '#a86a30' : '#c8803a');
    }
  return [
    ...toRects(g),
    layer('glow', 'lamp-glow', glow),
    layer('win', 'lamp-glow', win),
    ...drips,
    layer('snail', 'scene-crawl', s),
  ];
}

const PAINTERS: Record<RainScene, () => ReactElement[]> = { street, forest, tram, pond, garden };
const cache: Partial<Record<RainScene, ReactElement[]>> = {};
export function rainScene(kind: RainScene): ReactElement[] {
  return (cache[kind] ??= PAINTERS[kind]());
}
