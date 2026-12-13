/**
 * П'ять варіантів пейзажу для "Бурштину" (нічний синій, чорний, помаранчевий):
 * місто, багаття, маяк, синтвейв і метеори. Кожен малюється растром 160×60
 * (див. pixelRaster.tsx), а живі частини — окремими шарами, якими блимає CSS
 * (класи .scene-* у global.css). Сцени рахуються один раз і кешуються.
 * Верхні ~18 рядків на широкому екрані обрізаються, тож головне — нижче.
 */
import type { ReactElement } from 'react';
import { type Grid, W, H, emptyGrid, hash, mix, ramp, toRects } from './pixelRaster';

export type AmberScene = 'city' | 'fire' | 'lighthouse' | 'synth' | 'meteor';

const ORANGE = '#fca311';
const CREAM = '#ffe8b8';

/** Шар із CSS-класом: порожні пікселі ('') не малюються. */
const layer = (key: string, className: string, g: Grid) => (
  <g key={key} className={className}>
    {toRects(g)}
  </g>
);

function canvas(fill = '#05070d'): Grid {
  return Array.from({ length: H }, () => Array<string>(W).fill(fill));
}
const setter = (g: Grid) => (x: number, y: number, c: string) => {
  x = Math.round(x);
  y = Math.round(y);
  if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c;
};

/** Нічне небо: майже чорне вгорі → нічний синій біля обрію, з зорями. */
function nightSky(g: Grid, horizon: number, glow = '#2a3b66', stars = true) {
  const set = setter(g);
  const SKY: [number, string][] = [
    [0, '#020309'],
    [horizon * 0.55, '#0a1124'],
    [horizon, glow],
  ];
  for (let y = 0; y <= horizon; y++) for (let x = 0; x < W; x++) set(x, y, ramp(SKY, y));
  if (stars)
    for (let y = 0; y < horizon - 4; y++)
      for (let x = 0; x < W; x++) if (hash(x * 5, y * 11) > 0.988) set(x, y, hash(x, y) > 0.5 ? '#ffffff' : '#9fb0d8');
}
/** Мерехтливі зорі окремим шаром. */
function twinkles(horizon: number): Grid {
  const t = emptyGrid();
  for (let y = 0; y < horizon - 4; y++) for (let x = 0; x < W; x++) if (hash(x * 17, y * 3) > 0.993) t[y][x] = '#ffffff';
  return t;
}

// ───────────────────────── 1. Нічне місто ─────────────────────────
function city(): ReactElement[] {
  const g = canvas();
  const set = setter(g);
  const BASE = 46; // земля / набережна
  nightSky(g, BASE, '#2b2a4a');
  // великий бурштиновий місяць низько, за будинками
  const MX = 100;
  const MY = 31;
  for (let y = MY - 12; y < MY + 12; y++)
    for (let x = MX - 12; x < MX + 12; x++) {
      const d = Math.hypot(x - MX, y - MY);
      if (d < 7) set(x, y, d < 5.5 ? (hash(x, y) > 0.85 ? '#f5a623' : ORANGE) : '#e08a0e');
      else if (d < 11) set(x, y, mix(g[y][x], ORANGE, 0.18 * (1 - (d - 7) / 4)));
    }
  const windowsA = emptyGrid(); // вікна, що вмикаються/гаснуть
  const windowsB = emptyGrid();
  const blink = emptyGrid(); // вогник на антені
  const shimmerA = emptyGrid();
  const shimmerB = emptyGrid();
  // будинки: ширина, висота, колір фасаду
  let x = 0;
  let i = 0;
  const lit: [number, number][] = [];
  while (x < W) {
    const w = 6 + Math.floor(hash(i, 1) * 9);
    let top = BASE - (10 + Math.floor(hash(i, 2) * 20) + (i % 4 === 1 ? 6 : 0));
    if (x + w > MX - 14 && x < MX + 14) top = Math.max(top, BASE - 7); // низькі будинки під місяцем
    const face = hash(i, 3) > 0.5 ? '#0b1428' : '#0f1a33';
    for (let yy = top; yy < BASE; yy++) for (let xx = x; xx < x + w; xx++) set(xx, yy, face);
    // край даху підсвічений містом
    for (let xx = x; xx < x + w; xx++) set(xx, top, '#1d2b4f');
    // вікна: сітка 1×1 через піксель
    for (let yy = top + 2; yy < BASE - 2; yy += 2)
      for (let xx = x + 1; xx < x + w - 1; xx += 2) {
        const h = hash(xx * 3, yy * 7);
        if (h > 0.62) {
          const c = h > 0.9 ? CREAM : h > 0.75 ? '#ffc46b' : ORANGE;
          set(xx, yy, c);
          lit.push([xx, yy]);
        } else if (h > 0.56) (h > 0.59 ? windowsA : windowsB)[yy][xx] = '#ffc46b'; // "живі" вікна
      }
    // антена на найвищому з кількох будинків
    if (top < BASE - 30) {
      const ax = x + Math.floor(w / 2);
      for (let yy = top - 5; yy < top; yy++) set(ax, yy, '#2a3658');
      blink[top - 6][ax] = '#ff4f3a';
    }
    x += w + (hash(i, 4) > 0.7 ? 1 : 0);
    i++;
  }
  // набережна
  for (let xx = 0; xx < W; xx++) {
    set(xx, BASE, '#1d2b4f');
    set(xx, BASE + 1, '#0b1428');
  }
  // вода: темна, з відблисками світних вікон — короткі горизонтальні риски, що мерехтять
  for (let y = BASE + 2; y < H; y++)
    for (let xx = 0; xx < W; xx++) set(xx, y, mix('#0a1226', '#04070f', (y - BASE) / (H - BASE)));
  for (const [wx, wy] of lit) {
    const ry = BASE + 2 + Math.round((BASE - wy) * 0.45);
    if (ry >= H || hash(wx, wy) < 0.7) continue;
    (hash(wx * 7, wy) > 0.5 ? shimmerA : shimmerB)[ry][wx] = mix(ORANGE, '#0a1226', 0.35);
    if (wx + 1 < W) (hash(wx, wy * 7) > 0.5 ? shimmerA : shimmerB)[ry][wx + 1] = mix(ORANGE, '#0a1226', 0.5);
  }
  // місячна доріжка
  for (let y = BASE + 2; y < H; y++)
    for (let xx = MX - 3; xx <= MX + 3; xx++) if (hash(xx, y * 3) > 0.55) (y % 2 ? shimmerA : shimmerB)[y][xx] = '#c97f12';
  return [
    ...toRects(g),
    layer('wa', 'scene-windows', windowsA),
    layer('wb', 'scene-windows scene-windows--late', windowsB),
    layer('bl', 'scene-blink', blink),
    layer('sa', 'scene-shimmer', shimmerA),
    layer('sb', 'scene-shimmer scene-shimmer--late', shimmerB),
  ];
}

// ───────────────────────── 2. Багаття в горах ─────────────────────────
function fire(): ReactElement[] {
  const g = canvas();
  const set = setter(g);
  const GROUND = 48;
  nightSky(g, GROUND, '#1a2547');
  const tw = twinkles(36);
  // гори: дальні сині й ближчі темніші
  const ridge = (base: number, amp: number, f: number, seed: number, c: string) => {
    for (let x = 0; x < W; x++) {
      const top = base - Math.abs(Math.sin(x * f + seed)) * amp - Math.sin(x * f * 2.7 + seed) * amp * 0.25;
      for (let y = Math.round(top); y < GROUND; y++) set(x, y, c);
    }
  };
  ridge(38, 14, 0.035, 1.2, '#16223f');
  ridge(43, 9, 0.06, 4, '#0d1529');
  // сніжні верхівки дальніх гір
  for (let x = 0; x < W; x++)
    for (let y = 18; y < 30; y++) if (g[y][x] === '#16223f' && g[y - 1]?.[x] !== '#16223f' && hash(x, y) > 0.2) set(x, y, '#3a4d7a');
  // земля
  for (let y = GROUND; y < H; y++) for (let x = 0; x < W; x++) set(x, y, hash(x, y) > 0.9 ? '#0b0f1c' : '#06080f');
  // ялинки-силуети по краях
  const pine = (cx: number, top: number) => {
    for (let y = top; y < GROUND + 1; y++) {
      const half = Math.floor((y - top) / 2.2);
      for (let x = cx - half; x <= cx + half; x++) set(x, y, '#03050b');
    }
  };
  [8, 15, 24, 140, 149, 156].forEach((x, i) => pine(x, 30 + (i % 3) * 3));
  // намет: трикутник, бік до вогню підсвічений
  const FX = 88; // вогнище
  for (let y = 38; y < GROUND + 1; y++) {
    const half = (y - 38) * 0.9;
    for (let x = Math.round(68 - half); x <= Math.round(68 + half); x++) set(x, y, x > 68 ? '#7a4a14' : '#2a2216');
  }
  for (let y = 43; y < GROUND + 1; y++) set(68, y, '#120c06'); // вхід
  // світло вогню на землі — окремим шаром, мерехтить як ліхтар
  const glow = emptyGrid();
  for (let y = 34; y < H; y++)
    for (let x = FX - 30; x <= FX + 30; x++) {
      const d = Math.hypot(x - FX, (y - (GROUND + 1)) * 2.2);
      if (d < 30) glow[y][x] = d < 10 ? 'rgba(252, 163, 17, 0.32)' : d < 19 ? 'rgba(252, 140, 17, 0.17)' : 'rgba(252, 120, 17, 0.07)';
    }
  // поліна
  for (let x = FX - 5; x <= FX + 5; x++) set(x, GROUND + 1, '#3a2210');
  for (let x = FX - 3; x <= FX + 3; x++) set(x, GROUND, '#55301a');
  // полум'я: три кадри, що змінюють один одного
  const flames = [emptyGrid(), emptyGrid(), emptyGrid()];
  flames.forEach((f, k) => {
    for (let y = GROUND - 9; y < GROUND; y++) {
      const t = (GROUND - y) / 9; // 0 — низ, 1 — верх
      const half = (1 - t) * 4 + Math.sin(y * 1.7 + k * 2.1) * 0.8;
      const cx = FX + Math.sin(y * 0.9 + k * 1.3) * t * 1.6;
      for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
        const edge = Math.abs(x - cx) / Math.max(1, half);
        if (hash(x + k * 31, y) < t * 0.5 + edge * 0.3 - 0.1) continue;
        f[y][x] = edge < 0.35 && t < 0.55 ? '#fff1c1' : edge < 0.7 && t < 0.8 ? '#ffb703' : '#ff7b00';
      }
    }
  });
  return [
    ...toRects(g),
    layer('tw', 'scene-sparkle', tw),
    layer('gl', 'lamp-glow', glow),
    ...flames.map((f, k) => layer(`f${k}`, `scene-cycle3 scene-cycle3--${k}`, f)),
  ];
}

// ───────────────────────── 3. Маяк ─────────────────────────
function lighthouse(): ReactElement[] {
  const g = canvas();
  const set = setter(g);
  const SEA = 42;
  nightSky(g, SEA, '#24365e');
  const tw = twinkles(SEA);
  // скеля праворуч
  const cliffTop = (x: number) => 39 + Math.max(0, (116 - x) * 0.6) + Math.sin(x * 0.4) * 0.8;
  for (let x = 96; x < W; x++) for (let y = Math.round(cliffTop(x)); y < H; y++) set(x, y, hash(x, y) > 0.85 ? '#111a30' : '#0a1020');
  // море
  const isCliff = (x: number, y: number) => x >= 96 && y >= Math.round(cliffTop(x));
  for (let y = SEA; y < H; y++)
    for (let x = 0; x < W; x++) if (!isCliff(x, y)) set(x, y, mix('#0e1c3a', '#050a17', (y - SEA) / (H - SEA)));
  // маяк: смугаста вежа (білий/помаранчевий), кімната з лампою, дах
  const LX = 128;
  const TOP = 24;
  for (let y = TOP + 4; y < 40; y++) {
    const half = 2 + (y - TOP) * 0.08;
    for (let x = Math.round(LX - half); x <= Math.round(LX + half); x++) set(x, y, Math.floor((y - TOP) / 3) % 2 ? '#e5e5e5' : '#d97f0f');
    set(Math.round(LX + half), y, Math.floor((y - TOP) / 3) % 2 ? '#a9a9a9' : '#9c5a08'); // тінь
  }
  for (let x = LX - 3; x <= LX + 3; x++) set(x, TOP + 3, '#1d1d1d');
  for (let x = LX - 2; x <= LX + 2; x++) for (let y = TOP + 1; y <= TOP + 2; y++) set(x, y, CREAM);
  for (let x = LX - 2; x <= LX + 2; x++) set(x, TOP, '#1d1d1d');
  set(LX, TOP - 1, '#1d1d1d');
  // промені: два клини (вліво і вправо), що з'являються по черзі — ніби промінь обертається
  const beamL = emptyGrid();
  const beamR = emptyGrid();
  const lampY = TOP + 1.5;
  for (let x = 0; x < W; x++)
    for (let y = 0; y < SEA + 6; y++) {
      const dx = x - LX;
      const spread = Math.abs(dx) * 0.085 + 0.8;
      if (Math.abs(y - lampY - Math.abs(dx) * 0.05) > spread || Math.abs(dx) < 3) continue; // промінь трохи донизу, до моря
      const fade = Math.max(0, 1 - Math.abs(dx) / 130);
      const c = `rgba(255, 214, 140, ${(0.06 + fade * 0.2).toFixed(2)})`;
      (dx < 0 ? beamL : beamR)[y][x] = c;
    }
  // хвилі з відблисками: мерехтливі світлі риски
  const shimmerA = emptyGrid();
  const shimmerB = emptyGrid();
  for (let y = SEA + 1; y < H; y++)
    for (let x = 0; x < 100; x++)
      if (Math.sin(x * 0.3 + y * 2.1) + (hash(x, y) - 0.5) > 1.2) {
        const near = x > 60 && y < SEA + 8;
        (hash(x * 3, y) > 0.5 ? shimmerA : shimmerB)[y][x] = near ? '#f5b041' : '#2c4a7c';
      }
  // піна біля скелі
  for (let y = SEA; y < H; y++) {
    let edge = 96;
    while (edge < W && !isCliff(edge, y)) edge++;
    if (hash(edge, y) > 0.4) (y % 2 ? shimmerA : shimmerB)[y][edge - 1 - Math.round(hash(y, 3) * 2)] = '#9fb0d8';
  }
  return [
    ...toRects(g),
    layer('tw', 'scene-sparkle', tw),
    layer('bl', 'scene-beam', beamL),
    layer('br', 'scene-beam scene-beam--late', beamR),
    layer('sa', 'scene-shimmer', shimmerA),
    layer('sb', 'scene-shimmer scene-shimmer--late', shimmerB),
  ];
}

// ───────────────────────── 4. Синтвейв ─────────────────────────
function synth(): ReactElement[] {
  const g = canvas();
  const set = setter(g);
  const HZ = 38; // обрій
  const VX = 80; // точка сходу
  const SKY: [number, string][] = [
    [0, '#020309'],
    [16, '#0a1124'],
    [30, '#2a1f45'],
    [HZ, '#7a3b2e'],
  ];
  for (let y = 0; y <= HZ; y++) for (let x = 0; x < W; x++) set(x, y, ramp(SKY, y));
  for (let y = 0; y < 30; y++) for (let x = 0; x < W; x++) if (hash(x * 5, y * 11) > 0.99) set(x, y, '#ffffff');
  // сонце зі смугами: смуги товщають донизу
  const SR = 15;
  for (let y = HZ - SR; y <= HZ; y++)
    for (let x = VX - SR; x <= VX + SR; x++) {
      if (Math.hypot(x - VX, (y - HZ) * 1.05) > SR) continue;
      const t = (y - (HZ - SR)) / SR;
      const gap = t > 0.45 && (y % 4 === 0 || (t > 0.75 && y % 4 === 1));
      if (!gap) set(x, y, mix('#ffd166', '#f2600c', t));
    }
  // гори-силуети по боках з помаранчевим контуром
  for (let x = 0; x < W; x++) {
    const side = Math.min(x, W - 1 - x);
    const top = HZ - Math.max(0, 14 - side * 0.28 + Math.sin(x * 0.5) * 1.5 + Math.sin(x * 0.17) * 2.5);
    if (top >= HZ) continue;
    for (let y = Math.round(top); y <= HZ; y++) set(x, y, '#05070d');
    set(x, Math.round(top), '#c2570c');
  }
  // земля і вертикальні лінії сітки, що сходяться в точці сходу
  for (let y = HZ + 1; y < H; y++) for (let x = 0; x < W; x++) set(x, y, mix('#120a1e', '#05070d', (y - HZ) / (H - HZ)));
  for (let k = -14; k <= 14; k++)
    for (let y = HZ + 1; y < H; y++) {
      const t = (y - HZ) / (H - HZ);
      set(VX + k * 2 + k * 13 * t, y, mix('#5c2a10', ORANGE, t));
    }
  // горизонтальні лінії в 4 фазах: кожна фаза зсунута, шари вмикаються по черзі —
  // сітка ніби "їде" до глядача
  const phases = [emptyGrid(), emptyGrid(), emptyGrid(), emptyGrid()];
  phases.forEach((ph, k) => {
    for (let n = 0; n < 8; n++) {
      const d = n + k / 4; // "відстань" лінії
      const y = Math.round(HZ + 1 + (d * d) * 0.33);
      if (y >= H) continue;
      for (let x = 0; x < W; x++) ph[y][x] = mix('#5c2a10', ORANGE, (y - HZ) / (H - HZ));
    }
  });
  return [...toRects(g), ...phases.map((ph, k) => layer(`p${k}`, `scene-cycle4 scene-cycle4--${k}`, ph))];
}

// ───────────────────────── 5. Метеори ─────────────────────────
function meteor(): ReactElement[] {
  const g = canvas();
  const set = setter(g);
  const HZ = 44;
  nightSky(g, HZ, '#263760');
  const tw = twinkles(HZ);
  // Чумацький шлях: смуга дрібних зір навскіс
  for (let y = 0; y < HZ - 4; y++)
    for (let x = 0; x < W; x++) {
      const band = Math.abs(y - (8 + x * 0.22));
      if (band < 6 && hash(x * 7, y * 5) > 0.93 - (6 - band) * 0.012) set(x, y, mix(g[y][x], '#6f7fae', 0.28));
    }
  // пагорби пустелі, кактус
  for (let x = 0; x < W; x++) {
    const top = HZ - 2 + Math.sin(x * 0.05) * 3 + Math.sin(x * 0.13 + 2) * 1.2;
    for (let y = Math.round(top); y < H; y++) set(x, y, y < top + 1 ? '#1d2b4f' : mix('#0d1529', '#05070d', (y - top) / 14));
  }
  const cac = (cx: number, base: number, h: number) => {
    for (let y = base - h; y < base; y++) {
      set(cx, y, '#03050b');
      set(cx + 1, y, '#03050b');
    }
    for (let y = base - h + 3; y < base - h + 7; y++) set(cx - 2, y, '#03050b');
    for (let x = cx - 2; x < cx; x++) set(x, base - h + 7, '#03050b');
    for (let y = base - h + 5; y < base - h + 9; y++) set(cx + 3, y, '#03050b');
    set(cx + 2, base - h + 9, '#03050b');
  };
  cac(30, 48, 13);
  cac(136, 46, 10);
  // метеори: три окремі смуги, кожна пролітає раз на кілька секунд (CSS: .scene-meteor)
  const meteors: ReactElement[] = [];
  const streaks: [number, number, number][] = [
    [62, 12, 14],
    [118, 18, 10],
    [92, 6, 12],
  ];
  streaks.forEach(([x0, y0, len], k) => {
    const m = emptyGrid();
    for (let i = 0; i < len; i++) {
      const x = x0 - i;
      const y = y0 + Math.round(i * 0.5);
      const t = i / len;
      if (y >= 0 && y < H && x >= 0) m[y][x] = i === 0 ? '#ffffff' : t < 0.3 ? CREAM : t < 0.65 ? '#ffb703' : 'rgba(252, 163, 17, 0.45)';
    }
    meteors.push(layer(`m${k}`, `scene-meteor scene-meteor--${k}`, m));
  });
  return [...toRects(g), layer('tw', 'scene-sparkle', tw), ...meteors];
}

const PAINTERS: Record<AmberScene, () => ReactElement[]> = { city, fire, lighthouse, synth, meteor };
const cache: Partial<Record<AmberScene, ReactElement[]>> = {};
export function amberScene(kind: AmberScene): ReactElement[] {
  return (cache[kind] ??= PAINTERS[kind]());
}
