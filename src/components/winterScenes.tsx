/**
 * П'ять живих варіантів "Зими" (темна тема: морозна ніч, місяць, сніг):
 * хатинка в лісі, ковзанка, містечко з ялинкою, підйомник у горах і лисиця на галявині.
 * Шостий варіант, "парк" з деревом, лавочкою й ліхтарем, малюється в PixelSunset.tsx,
 * тим самим кодом, що "Осінь" і "Сакура".
 * Як і решта живих сцен: растр 160×60 + шари, які анімує CSS (класи .scene-* у global.css).
 * Сніг падає частинками (тема має particles: 'snow').
 */
import type { ReactElement } from 'react';
import { type Grid, W, H, emptyGrid, hash, mix, toRects } from './pixelRaster';
import { canvas, gradient, layer, ridge, setter, type Set } from './sceneKit';

export type WinterScene = 'cabin' | 'rink' | 'village' | 'lift' | 'fox';

const SNOW = '#e6f0ff';
const SNOW_SHADE = '#b9cdea';
const SNOW_DEEP = '#8fa9d0';
const PINE = '#16303f';
const PINE_LIT = '#24485a';
const WARM = '#ffd27a';
const WARM_DEEP = '#f0a85a';
const WOOD = '#5a3a2e';
const WOOD_DARK = '#3e271f';

/** Нічне небо з місяцем, ореолом і рідкими зорями. Повертає шар ореолу (він "дихає"). */
function nightSky(g: Grid, set: Set, moonX: number, moonY: number): Grid {
  gradient(g, 0, H, [
    [0, '#070d1a'],
    [22, '#0f1f3a'],
    [40, '#1c3a66'],
    [50, '#2f5a8e'],
  ]);
  for (let y = 0; y < 42; y++) for (let x = 0; x < W; x++) if (hash(x * 9, y * 13) > 0.9965) set(x, y, hash(x, y) > 0.5 ? '#ffffff' : '#c9dcff');
  const halo = emptyGrid();
  for (let y = moonY - 12; y <= moonY + 12; y++)
    for (let x = moonX - 12; x <= moonX + 12; x++) {
      const d = Math.hypot(x - moonX, y - moonY);
      if (d < 4.5) set(x, y, d < 3 && x < moonX ? '#ffffff' : '#eef5ff');
      else if (d < 12 && y >= 0 && y < H && x >= 0 && x < W) halo[y][x] = `rgba(220, 235, 255, ${(0.22 * (1 - (d - 4.5) / 7.5)).toFixed(3)})`;
    }
  return halo;
}

/** Засніжена ялина: темна хвоя, на кожному ярусі зверху — сніг. */
function snowPine(set: Set, cx: number, base: number, h: number) {
  for (let t = 0; t < h; t++) {
    const half = Math.round((t % 4) * 0.55 + t * 0.26);
    for (let dx = -half; dx <= half; dx++) {
      const snowy = t % 4 === 0 || (t % 4 === 1 && Math.abs(dx) < half - 1 && hash(cx + dx, t) > 0.5);
      set(cx + dx, base - h + t, snowy ? (dx < 0 ? SNOW : SNOW_SHADE) : dx < 0 ? PINE_LIT : PINE);
    }
  }
  set(cx, base, WOOD_DARK);
  set(cx, base + 1, WOOD_DARK);
}

/** Засніжена земля від рядка base донизу: хвиляста межа, тіні й іскринки. */
function snowGround(set: Set, base: number, seed: number) {
  const far = SNOW_SHADE;
  const near = mix(SNOW_SHADE, SNOW, 0.5);
  for (let x = 0; x < W; x++)
    for (let y = ridge(x, base, 1.5, seed); y < H; y++) set(x, y, hash(x * 7, y * 3) > 0.96 ? '#ffffff' : y < base + 2 ? SNOW : y < base + 6 ? far : near);
}

/** Вогник з теплим ореолом у шар glow. */
function warmGlow(glow: Grid, x: number, y: number, r: number, a = 0.35) {
  for (let yy = y - r; yy <= y + r; yy++)
    for (let xx = x - r; xx <= x + r; xx++) {
      const d = Math.hypot(xx - x, yy - y) / r;
      if (d < 1 && yy >= 0 && yy < H && xx >= 0 && xx < W) glow[yy][xx] = `rgba(255, 210, 122, ${(a * (1 - d)).toFixed(3)})`;
    }
}

// ───────────────────────── 1. Хатинка в лісі ─────────────────────────
function cabin(): ReactElement[] {
  const g = canvas('#0f1f3a');
  const set = setter(g);
  const halo = nightSky(g, set, 128, 28);
  // далекий ліс на пагорбі
  for (let x = 0; x < W; x++) for (let y = ridge(x, 42, 3, 2); y < H; y++) set(x, y, '#5f7fae');
  for (let x = 2; x < W; x += 5) snowPine(set, x + Math.round(hash(x, 4) * 2), ridge(x, 43, 3, 2), 6 + Math.round(hash(x, 5) * 4));
  snowGround(set, 48, 1);
  // хатинка з колод
  const X0 = 50;
  const X1 = 76;
  const FLOOR = 52;
  for (let y = 41; y < FLOOR; y++) for (let x = X0; x <= X1; x++) set(x, y, y % 2 ? WOOD : WOOD_DARK);
  // дах: трикутник під снігом
  for (let t = 0; t < 9; t++) for (let x = X0 - 3 + t; x <= X1 + 3 - t; x++) set(x, 40 - t, t < 2 ? SNOW : x < (X0 + X1) / 2 ? SNOW : SNOW_SHADE);
  // димар
  for (let y = 30; y < 36; y++) for (let x = 70; x <= 72; x++) set(x, y, '#6b5048');
  set(70, 29, SNOW);
  set(71, 29, SNOW);
  set(72, 29, SNOW);
  // двері й два вікна з теплим світлом
  for (let y = 45; y < FLOOR; y++) for (let x = 61; x <= 64; x++) set(x, y, WOOD_DARK);
  set(63, 48, WARM);
  const glow = emptyGrid();
  const win = emptyGrid();
  const ws = setter(win);
  for (const wx of [53, 69])
    for (let y = 44; y < 48; y++)
      for (let x = wx; x < wx + 4; x++) {
        set(x, y, WARM_DEEP);
        ws(x, y, x === wx + 1 || y === 45 ? '#c98a4a' : WARM);
      }
  warmGlow(glow, 55, 46, 7);
  warmGlow(glow, 71, 46, 7);
  // світло з вікон на снігу
  for (let x = 48; x < 80; x++) if (hash(x, 9) > 0.3) glow[FLOOR + 1][x] = 'rgba(255, 210, 122, 0.25)';
  // дим з димаря: три клуби по черзі
  const puffs = [0, 1, 2].map((k) => {
    const p = emptyGrid();
    const ps = setter(p);
    const y = 27 - k * 3;
    const x = 71 + k;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 3; dx++) ps(x + dx - 1, y + dy, 'rgba(200, 214, 235, 0.55)');
    return layer(`puff${k}`, k === 0 ? 'scene-steam' : `scene-steam scene-steam--${k}`, p);
  });
  // ялини поруч і на передньому плані
  snowPine(set, 40, 52, 14);
  snowPine(set, 88, 53, 12);
  snowPine(set, 10, 58, 18);
  snowPine(set, 148, 58, 17);
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('glow', 'lamp-glow', glow),
    layer('win', 'lamp-glow', win),
    ...puffs,
  ];
}

// ───────────────────────── 2. Ковзанка на замерзлому озері ─────────────────────────
function rink(): ReactElement[] {
  const g = canvas('#0f1f3a');
  const set = setter(g);
  const halo = nightSky(g, set, 34, 27);
  for (let x = 0; x < W; x++) for (let y = ridge(x, 41, 4, 5); y < H; y++) set(x, y, '#4d6c99');
  for (let x = 0; x < W; x += 4) snowPine(set, x + 1, ridge(x, 44, 2, 3), 7 + Math.round(hash(x, 8) * 5));
  snowGround(set, 46, 3);
  // лід: широка смуга з відблисками місяця
  const ICE0 = 49;
  const ICE1 = 57;
  const sheen = emptyGrid();
  for (let y = ICE0; y < ICE1; y++)
    for (let x = 0; x < W; x++) {
      const edge = Math.abs(Math.sin(x / 9)) * 1.2;
      if (y < ICE0 + edge) continue;
      set(x, y, mix('#9cc3ea', '#6f9fd4', (y - ICE0) / (ICE1 - ICE0)));
      if (hash(x * 3, y * 11) > 0.94) sheen[y][x] = 'rgba(255, 255, 255, 0.7)';
      if (Math.abs(x - 34) < 4 - (y - ICE0) * 0.2) set(x, y, mix('#dcebff', '#9cc3ea', (y - ICE0) / 10)); // місячна доріжка на льоду
    }
  // гірлянда над ковзанкою: дві групи лампочок блимають по черзі
  const a = emptyGrid();
  const b = emptyGrid();
  for (let x = 4; x < W - 4; x++) {
    const y = Math.round(42 + Math.sin(((x - 4) / 38) * Math.PI) ** 2 * 3);
    set(x, y, '#2a3650');
    if (x % 6 === 0) {
      const target = (x / 6) % 2 ? a : b;
      const col = ['#ff8a8a', '#ffd27a', '#8ae0ff', '#b8f28a'][(x / 6) % 4];
      target[y + 1][x] = col;
    }
  }
  // ковзанярі: проїжджають по льоду в обидва боки
  const skater = (scarf: string, coat: string, flip: boolean) => {
    const s = emptyGrid();
    const ss = setter(s);
    const x = flip ? 150 : 8;
    const y = 52;
    ss(x, y - 5, '#f3d2b8'); // голова
    ss(x, y - 6, scarf); // шапка
    ss(x, y - 4, scarf);
    ss(x + (flip ? 1 : -1), y - 4, scarf);
    for (let dy = -3; dy <= -1; dy++) ss(x, y + dy, coat);
    ss(x + (flip ? -1 : 1), y - 3, coat); // рука вперед
    ss(x - 1, y, '#1e2433');
    ss(x + 1, y, '#1e2433');
    ss(x - 1, y + 1, '#cfd8e8');
    ss(x + 1, y + 1, '#cfd8e8');
    return s;
  };
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('sheen', 'scene-shimmer', sheen),
    layer('la', 'scene-windows', a),
    layer('lb', 'scene-windows scene-windows--late', b),
    layer('s1', 'scene-swim', skater('#e2556b', '#3f7fd6', false)),
    layer('s2', 'scene-swim scene-swim--rev', skater('#ffd27a', '#7a4fb0', true)),
  ];
}

// ───────────────────────── 3. Містечко з ялинкою ─────────────────────────
function village(): ReactElement[] {
  const g = canvas('#0f1f3a');
  const set = setter(g);
  const halo = nightSky(g, set, 22, 26);
  for (let x = 0; x < W; x++) for (let y = ridge(x, 40, 3, 7); y < H; y++) set(x, y, '#4d6c99');
  snowGround(set, 50, 6);
  const winA = emptyGrid();
  const winB = emptyGrid();
  const glow = emptyGrid();
  // будиночки зі сніжними дахами
  const houses: [number, number, number, string][] = [
    [6, 18, 12, '#6b4a5e'],
    [27, 14, 10, '#4a5e7a'],
    [44, 16, 13, '#7a5a48'],
    [104, 15, 12, '#4a6a62'],
    [122, 18, 14, '#6b4a5e'],
    [143, 14, 10, '#5a5a7a'],
  ];
  houses.forEach(([x0, w, h, col], i) => {
    const base = 51;
    const top = base - h;
    for (let y = top; y < base; y++) for (let x = x0; x < x0 + w; x++) set(x, y, x === x0 ? mix(col, '#ffffff', 0.12) : col);
    const peak = Math.ceil(w / 2);
    for (let t = 0; t <= peak; t++) for (let x = x0 - 1 + t; x <= x0 + w - t; x++) set(x, top - t, t < 2 || x < x0 + w / 2 ? SNOW : SNOW_SHADE);
    // вікна у два ряди; половина в одному шарі, половина в другому — вмикаються по черзі
    for (let r = 0; r < (h > 11 ? 2 : 1); r++)
      for (let x = x0 + 2; x < x0 + w - 2; x += 4) {
        const y = top + 2 + r * 5;
        const target = (i + r + x) % 3 === 0 ? winB : winA;
        for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
          set(x + dx, y + dy, '#2a3346');
          target[y + dy][x + dx] = WARM;
        }
      }
  });
  // церква зі шпилем
  for (let y = 33; y < 51; y++) for (let x = 64; x < 76; x++) set(x, y, '#8a8fa8');
  for (let t = 0; t < 7; t++) for (let x = 63 + t; x <= 76 - t; x++) set(x, 33 - t, t < 2 ? SNOW : '#5a6080');
  for (let y = 22; y < 27; y++) set(69, y, '#c9b36a');
  set(68, 24, '#c9b36a');
  set(70, 24, '#c9b36a');
  for (let y = 41; y < 51; y++) for (let x = 68; x < 72; x++) set(x, y, '#3a2c2a');
  for (let y = 36; y < 39; y++) for (let x = 68; x < 72; x++) winA[y][x] = WARM;
  // ялинка на площі з гірляндою: дві групи вогників по черзі
  const TX = 88;
  const tree = (t: number) => Math.round(t * 0.42 + (t % 4) * 0.3);
  for (let t = 0; t < 20; t++) for (let dx = -tree(t); dx <= tree(t); dx++) set(TX + dx, 31 + t, dx < 0 ? '#1f5a46' : '#164536');
  for (let y = 51; y < 53; y++) set(TX, y, WOOD_DARK);
  set(TX, 30, '#ffe08a');
  set(TX - 1, 31, '#ffe08a');
  set(TX + 1, 31, '#ffe08a');
  set(TX, 29, '#ffe08a');
  const ga = emptyGrid();
  const gb = emptyGrid();
  for (let t = 3; t < 20; t += 3)
    for (let dx = -tree(t); dx <= tree(t); dx += 2) {
      const col = ['#ff6f7a', '#ffd27a', '#8ae0ff'][(t + dx + 30) % 3];
      ((t + dx + 40) % 4 < 2 ? ga : gb)[31 + t][TX + dx] = col;
    }
  warmGlow(glow, TX, 40, 11, 0.22);
  // ліхтарі на площі
  for (const lx of [56, 98]) {
    for (let y = 40; y < 51; y++) set(lx, y, '#2a3346');
    set(lx - 1, 39, '#2a3346');
    set(lx + 1, 39, '#2a3346');
    set(lx, 39, '#fff0b0');
    warmGlow(glow, lx, 40, 8);
  }
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('glow', 'lamp-glow', glow),
    layer('wa', 'scene-windows', winA),
    layer('wb', 'scene-windows scene-windows--late', winB),
    layer('ga', 'scene-windows', ga),
    layer('gb', 'scene-windows scene-windows--late', gb),
  ];
}

// ───────────────────────── 4. Підйомник у горах ─────────────────────────
/** Канат іде від (-10, 57) до (170, 23); кабінки їдуть уздовж нього (.scene-lift: −12px → +164px по x). */
const LIFT_X0 = -10;
const LIFT_Y0 = 57;
const LIFT_X1 = 170;
const LIFT_Y1 = 23;
const liftY = (x: number) => LIFT_Y0 + ((x - LIFT_X0) / (LIFT_X1 - LIFT_X0)) * (LIFT_Y1 - LIFT_Y0);

function lift(): ReactElement[] {
  const g = canvas('#0f1f3a');
  const set = setter(g);
  const halo = nightSky(g, set, 40, 27);
  // гірські вершини зі снігом
  for (let x = 0; x < W; x++) {
    const peak = Math.min(
      ...[
        [96, 24, 0.75],
        [128, 28, 0.6],
        [62, 32, 0.7],
        [150, 33, 0.8],
      ].map(([px, py, k]) => py + Math.abs(x - px) * k + hash(x, 3) * 1.2),
    );
    for (let y = Math.round(peak); y < H; y++) {
      const depth = y - peak;
      set(x, y, depth < 5 ? (x % 7 < 3 ? SNOW : SNOW_SHADE) : depth < 9 && hash(x * 3, y) > 0.5 ? SNOW_DEEP : '#3d5a85');
    }
  }
  for (let x = 0; x < W; x++) for (let y = ridge(x, 47, 3, 4); y < H; y++) set(x, y, '#4d6c99');
  for (let x = 0; x < W; x += 6) snowPine(set, x + 2, ridge(x, 49, 3, 4), 8 + Math.round(hash(x, 2) * 5));
  snowGround(set, 53, 2);
  // опори й канат
  for (const px of [30, 90, 150]) {
    const top = Math.round(liftY(px)) - 1;
    for (let y = top; y < Math.min(H, top + 24); y++) set(px, y, '#2a3346');
    for (let dx = -2; dx <= 2; dx++) set(px + dx, top, '#2a3346');
  }
  for (let x = 0; x < W; x++) set(x, Math.round(liftY(x)), '#1a2233');
  // кабінка: підвіс і коробочка з теплим вікном; малюється на початку каната
  const cabin = (key: string, cls: string) => {
    const c = emptyGrid();
    const cs = setter(c);
    const x = 4; // малюється в межах сітки, а CSS зсуває її назад на початок каната
    const y = Math.round(liftY(x));
    cs(x, y + 1, '#1a2233');
    cs(x, y + 2, '#1a2233');
    for (let dy = 3; dy < 8; dy++) for (let dx = -3; dx <= 3; dx++) cs(x + dx, y + dy, dy === 3 ? SNOW : dy === 5 && Math.abs(dx) < 3 ? WARM : '#c8324a');
    return layer(key, cls, c);
  };
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    cabin('c0', 'scene-lift'),
    cabin('c1', 'scene-lift scene-lift--1'),
    cabin('c2', 'scene-lift scene-lift--2'),
  ];
}

// ───────────────────────── 5. Лисиця на галявині ─────────────────────────
function fox(): ReactElement[] {
  const g = canvas('#0f1f3a');
  const set = setter(g);
  const halo = nightSky(g, set, 118, 27);
  for (let x = 0; x < W; x++) for (let y = ridge(x, 42, 3, 9); y < H; y++) set(x, y, '#4d6c99');
  // узлісся: ряд ялин позаду
  for (let x = 0; x < W; x += 3) snowPine(set, x + Math.round(hash(x, 1) * 2), ridge(x, 46, 2, 9), 8 + Math.round(hash(x, 6) * 7));
  snowGround(set, 48, 4);
  // берізки на передньому плані
  for (const bx of [22, 136]) {
    for (let y = 26; y < 56; y++) set(bx, y, y % 5 === 0 ? '#3a3a44' : '#e8e4dc');
    for (let i = 0; i < 6; i++) {
      set(bx - 1 - i, 34 - i, '#8a8478');
      set(bx + 1 + i, 30 - Math.round(i * 0.8), '#8a8478');
      if (i % 2) set(bx + 1 + i, 29 - Math.round(i * 0.8), SNOW);
    }
  }
  // іскринки на снігу
  const sparkle = emptyGrid();
  for (let y = 49; y < H; y++) for (let x = 0; x < W; x++) if (hash(x * 13, y * 17) > 0.985) sparkle[y][x] = '#ffffff';
  // лисиця: йде праворуч через галявину (.scene-walk)
  const f = emptyGrid();
  const fs = setter(f);
  const O = '#e9742f';
  const OD = '#b8521c';
  const Y = 54;
  const x0 = 25; // .scene-walk зсуває лисицю з-за лівого краю до правого
  for (let dx = 2; dx < 9; dx++) fs(x0 + dx, Y - 3, O); // спина
  for (let dx = 2; dx < 9; dx++) fs(x0 + dx, Y - 2, dx < 7 ? O : '#f6e6d8');
  for (const lx of [3, 4, 7, 8]) fs(x0 + lx, Y - 1, '#2a1a14');
  fs(x0 + 9, Y - 4, O); // голова
  fs(x0 + 10, Y - 4, O);
  fs(x0 + 10, Y - 3, '#f6e6d8');
  fs(x0 + 11, Y - 3, '#2a1a14'); // ніс
  fs(x0 + 9, Y - 5, OD); // вухо
  fs(x0 + 10, Y - 5, OD);
  fs(x0 + 1, Y - 3, O); // хвіст
  fs(x0, Y - 4, O);
  fs(x0 - 1, Y - 4, O);
  fs(x0 - 2, Y - 3, '#ffffff');
  // сліди позаду лисиці (у тому ж шарі, тож ідуть разом)
  for (let i = 1; i < 8; i++) fs(x0 - 3 - i * 3, Y - 1 + (i % 2), SNOW_DEEP);
  return [...toRects(g), layer('halo', 'scene-breathe', halo), layer('sp', 'scene-sparkle', sparkle), layer('fox', 'scene-walk', f)];
}

const PAINTERS: Record<WinterScene, () => ReactElement[]> = { cabin, rink, village, lift, fox };
const cache: Partial<Record<WinterScene, ReactElement[]>> = {};
export function winterScene(kind: WinterScene): ReactElement[] {
  return (cache[kind] ??= PAINTERS[kind]());
}
