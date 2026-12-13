/**
 * Чотири варіанти пейзажу для "Пастелі" (світла тема: рожевий, лаванда, блакить):
 * хмарні острови, містечко біля каналу, зоряна ніч і кит у хмарах.
 * Як і решта живих сцен: растр 160×60 (pixelRaster.tsx) + шари, які анімує CSS.
 * Рух — плавними зсувами (translate), а не кадрами.
 * На широкому екрані верхні ~19 рядків обрізаються, тож головне — нижче 21-го.
 */
import type { ReactElement } from 'react';
import { type Grid, W, H, emptyGrid, hash, mix, toRects } from './pixelRaster';
import { canvas, gradient, layer, ridge, setter, type Set } from './sceneKit';

export type PastelScene = 'islands' | 'town' | 'night' | 'whale' | 'unicorn';

const WHITE = '#ffffff';
const SKY = '#c0fdff';
const PERI = '#d0d1ff';
const PINK = '#ffcbf2';
const MINT = '#b8f2d8';
const PURPLE = '#8b5ce6';
const PLUM = '#67578a';
const INK = '#2c2142';

/** Пухка хмара з кількох кругів: світлий верх, лілова тінь знизу. */
function puff(set: Set, cx: number, cy: number, w: number, top = WHITE, under = '#efe4ff') {
  for (const [dx, r] of [[-w * 0.35, w * 0.27], [0, w * 0.36], [w * 0.35, w * 0.25]] as const)
    for (let y = Math.floor(cy - r); y <= cy + 1; y++)
      for (let x = Math.floor(cx + dx - r); x <= cx + dx + r; x++)
        if (Math.hypot(x - cx - dx, (y - cy) * 1.25) <= r) set(x, y, y > cy - 1 ? under : top);
}

/** Шар, що рухається вниз рівно на period пікселів і починає знову — безшовна течія. */
function flowing(key: string, clip: [number, number, number, number], rects: (shift: number) => ReactElement[], period: number, className: string) {
  const [x, y, w, h] = clip;
  const id = `pastel-clip-${key}`;
  return (
    <g key={key} clipPath={`url(#${id})`}>
      <defs>
        <clipPath id={id}>
          <rect x={x} y={y} width={w} height={h} />
        </clipPath>
      </defs>
      <g className={className}>
        {rects(-period)}
        {rects(0)}
      </g>
    </g>
  );
}

// ───────────────────────── 1. Хмарні острови ─────────────────────────
function islands(): ReactElement[] {
  const g = canvas(PERI);
  const set = setter(g);
  gradient(g, 0, H, [
    [0, SKY],
    [26, PERI],
    [48, PINK],
  ]);
  // ледь помітна веселка позаду
  const rainbow = emptyGrid();
  const RB = ['#ffc6d9', '#ffe1b8', '#fff6b8', '#c8f5d4', '#c6e4ff', '#dccbff'];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d = Math.hypot(x - 64, (y - 66) * 1.15);
      const band = Math.floor(d - 40);
      if (band >= 0 && band < RB.length) rainbow[y][x] = RB[band];
    }
  // море хмар унизу: дальній ряд на картинці, ближній — окремим шаром, що дрейфує
  for (let x = 0; x < W; x += 9) puff(set, x, 50 + Math.round(hash(x, 2) * 2), 16, '#fbf4ff', '#eadcff');
  for (let y = 51; y < H; y++) for (let x = 0; x < W; x++) set(x, y, '#eadcff');
  const sea = emptyGrid();
  const ss = setter(sea);
  for (let x = -6; x < W + 6; x += 12) puff(ss, x, 55 + Math.round(hash(x, 7) * 2), 20);
  // острів: трав'яна шапка, скеля-конус знизу
  const island = (cx: number, top: number, w: number, depth: number): Grid => {
    const g2 = emptyGrid();
    const s = setter(g2);
    for (let y = top; y <= top + depth; y++) {
      const k = (y - top) / depth;
      const half = w * (1 - k ** 1.4) + (hash(y, cx) - 0.5) * 1.5;
      for (let x = Math.round(cx - half); x <= cx + half; x++) {
        const shade = x > cx + half * 0.3 ? '#a98fc9' : x < cx - half * 0.4 ? '#d6c2ec' : '#c2a9e0';
        s(x, y, y === top ? '#9be3b5' : y === top + 1 ? '#7fcf9c' : hash(x * 3, y) > 0.9 ? '#e7d8f7' : shade);
      }
    }
    return g2;
  };
  // головний острів із замком і водоспадом
  const MX = 104;
  const MT = 37;
  const main = island(MX, MT, 20, 11);
  const ms = setter(main);
  const tower = (x: number, base: number, h: number, w: number) => {
    for (let y = base - h; y < base; y++) for (let dx = 0; dx < w; dx++) ms(x + dx, y, dx === w - 1 ? '#e9dcf7' : WHITE);
    for (let t = 0; t <= Math.ceil(w / 2) + 1; t++) for (let dx = t; dx < w - t + 0; dx++) ms(x + dx, base - h - 1 - t, t === 0 ? '#f59ac8' : '#ff9fd2');
    ms(x + Math.floor(w / 2), base - h - Math.ceil(w / 2) - 3, '#f59ac8');
    ms(x + Math.floor(w / 2) + 1, base - h - Math.ceil(w / 2) - 3, PURPLE); // прапорець
    for (let y = base - h + 2; y < base - 1; y += 3) ms(x + Math.floor((w - 1) / 2), y, PLUM); // віконця
  };
  for (let x = MX - 7; x <= MX + 7; x++) for (let y = MT - 4; y < MT; y++) ms(x, y, y === MT - 4 && x % 2 ? '#e9dcf7' : WHITE); // мур
  tower(MX - 9, MT, 7, 4);
  tower(MX - 2, MT, 10, 5);
  tower(MX + 6, MT, 6, 4);
  for (let y = MT - 3; y < MT; y++) ms(MX, y, PLUM); // брама
  // деревце на краю
  for (let y = MT - 3; y < MT; y++) ms(MX + 15, y, '#a77b8c');
  for (let y = MT - 8; y < MT - 2; y++) for (let x = MX + 12; x <= MX + 18; x++) if (Math.hypot(x - MX - 15, y - MT + 5) < 3.4) ms(x, y, x < MX + 15 ? '#9be3b5' : '#7fcf9c');
  // водоспад з правого краю: смуги плавно течуть униз (clipPath + зсув на період)
  const FX = MX + 17;
  const FTOP = MT + 1;
  const FLEN = 14;
  const fall = flowing(
    'fall',
    [FX - 1, FTOP, 4, FLEN],
    (shift) => {
      const out: ReactElement[] = [];
      for (let y = 0; y < FLEN; y++)
        for (let dx = -1; dx <= 2; dx++)
          out.push(<rect key={`${shift}-${y}-${dx}`} x={FX + dx} y={FTOP + y + shift} width={1} height={1} fill={(y + dx * 2) % 4 === 0 ? WHITE : dx === -1 || dx === 2 ? '#bfe9ff' : '#d9f6ff'} />);
      return out;
    },
    4,
    'scene-flowdown',
  );
  const small = island(42, 41, 9, 7);
  const sm = setter(small);
  for (let y = 36; y < 41; y++) sm(43, y, '#a77b8c');
  for (let y = 30; y < 38; y++) for (let x = 38; x <= 48; x++) if (Math.hypot((x - 43) / 5, (y - 34) / 4) < 1 - hash(x, y) * 0.1) sm(x, y, x < 43 && y < 34 ? '#ffd6ec' : '#ffb8de');
  const far = island(146, 33, 5, 5);
  return [
    ...toRects(g),
    layer('rb', 'scene-breathe', rainbow),
    layer('far', 'scene-float scene-float--2', far),
    layer('small', 'scene-float scene-float--1', small),
    <g key="main" className="scene-float">
      {toRects(main)}
      {fall}
    </g>,
    layer('sea', 'scene-drift', sea),
  ];
}

// ───────────────────────── 2. Містечко біля каналу ─────────────────────────
function town(): ReactElement[] {
  const g = canvas(PERI);
  const set = setter(g);
  const WATER = 46;
  gradient(g, 0, WATER, [
    [0, SKY],
    [30, '#e3e6ff'],
    [WATER, '#fde3f6'],
  ]);
  const clouds = emptyGrid();
  const cs = setter(clouds);
  puff(cs, 30, 24, 14);
  puff(cs, 128, 21, 18);
  // ряд будиночків із фронтонами різних кольорів
  const HOUSES = ['#ffcbf2', '#d0d1ff', MINT, '#ffe1b8', '#c6e4ff', '#ecbcfd', '#fff3b8'];
  const ROOFS = ['#c97fb8', '#8f86d8', '#5fb38c', '#d99a5e', '#6fa8dc', '#a774cf', '#c9b25e'];
  let x = 2;
  let i = 0;
  const houseTops: [number, number, number][] = [];
  while (x < W) {
    const w = 11 + Math.round(hash(x, 1) * 5);
    const top = 27 + Math.round(hash(x, 2) * 6);
    const col = HOUSES[i % HOUSES.length];
    const roof = ROOFS[i % ROOFS.length];
    for (let y = top; y < WATER; y++) for (let dx = 0; dx < w; dx++) set(x + dx, y, dx === w - 1 ? mix(col, INK, 0.12) : col);
    // фронтон-сходинки або трикутний дах
    const half = Math.floor(w / 2);
    for (let t = 1; t <= half; t++) for (let dx = t; dx < w - t; dx++) set(x + dx, top - t, t === 1 || dx === t || dx === w - t - 1 ? roof : col);
    // вікна у два-три ряди
    for (let wy = top + 2; wy < WATER - 5; wy += 5)
      for (let wx = x + 2; wx < x + w - 2; wx += 4) {
        set(wx, wy, '#ffffff');
        set(wx + 1, wy, '#ffffff');
        set(wx, wy + 1, '#a6c8ef');
        set(wx + 1, wy + 1, '#a6c8ef');
        set(wx, wy + 2, roof);
        set(wx + 1, wy + 2, roof);
      }
    // двері до води
    set(x + half, WATER - 1, PLUM);
    set(x + half, WATER - 2, PLUM);
    set(x + half, WATER - 3, roof);
    houseTops.push([x + half, top - half, w]);
    x += w;
    i++;
  }
  for (let x2 = 0; x2 < W; x2++) set(x2, WATER - 1, '#b7a7d8'); // набережна
  // канал: відображення будинків
  for (let y = WATER; y < H; y++) {
    const k = (y - WATER) / (H - WATER);
    for (let x2 = 0; x2 < W; x2++) {
      const my = WATER - 1 - (y - WATER);
      const wob = Math.round(Math.sin(y * 1.3) * 0.8);
      const src = my >= 0 ? g[my][Math.max(0, Math.min(W - 1, x2 + wob))] : PERI;
      g[y][x2] = mix(mix(src, '#bfe3ff', 0.45), '#a9c8ff', k * 0.4);
    }
  }
  const ripples = emptyGrid();
  for (let y = WATER + 2; y < H; y += 2) for (let x2 = 0; x2 < W; x2++) if (hash(x2 * 3, y * 7) > 0.95) ripples[y][x2] = 'rgba(255, 255, 255, 0.75)';
  // прапорці між дахами, що ледь гойдаються
  const bunting = emptyGrid();
  const bs = setter(bunting);
  const FLAGS = ['#ff9fd2', '#8f86d8', '#5fb38c', '#ffb86b'];
  for (let k = 0; k + 1 < houseTops.length; k++) {
    const [ax, ay] = houseTops[k];
    const [bx, by] = houseTops[k + 1];
    for (let t = 0; t <= 1; t += 0.05) {
      const fx = ax + (bx - ax) * t;
      const fy = ay + 3 + (by - ay) * t + Math.sin(t * Math.PI) * 3;
      bs(fx, fy, PLUM);
      if (Math.round(t * 20) % 3 === 1) {
        bs(fx, fy + 1, FLAGS[Math.round(t * 20) % FLAGS.length]);
        bs(fx, fy + 2, FLAGS[Math.round(t * 20) % FLAGS.length]);
      }
    }
  }
  // човники на воді
  const boat = (bx: number, by: number, col: string): Grid => {
    const b = emptyGrid();
    const s = setter(b);
    for (let dx = -6; dx <= 6; dx++) s(bx + dx, by, col);
    for (let dx = -5; dx <= 5; dx++) s(bx + dx, by + 1, mix(col, INK, 0.25));
    s(bx - 7, by - 1, col);
    s(bx + 7, by - 1, col);
    for (let dx = -2; dx <= 2; dx++) s(bx + dx, by - 1, WHITE); // лавочка / подушки
    for (let dx = -5; dx <= 5; dx++) s(bx + dx, by + 2, 'rgba(44, 33, 66, 0.15)');
    return b;
  };
  return [
    ...toRects(g),
    layer('clouds', 'scene-drift scene-drift--1', clouds),
    layer('rp', 'scene-shimmer', ripples),
    layer('bunting', 'scene-sway', bunting),
    layer('b1', 'scene-bob', boat(58, 52, '#ff9fd2')),
    layer('b2', 'scene-float scene-float--1', boat(104, 55, '#8f86d8')),
  ];
}

// ───────────────────────── 3. Зоряна ніч ─────────────────────────
function night(): ReactElement[] {
  const g = canvas('#8f86c9');
  const set = setter(g);
  gradient(g, 0, H, [
    [0, '#7e78c2'],
    [26, '#a796dc'],
    [42, '#e3b8ea'],
  ]);
  // зорі: частина мерехтить
  const twinkle = emptyGrid();
  for (let y = 0; y < 40; y++)
    for (let x = 0; x < W; x++) {
      const n = hash(x * 5, y * 11);
      if (n > 0.993) set(x, y, n > 0.997 ? WHITE : '#fff2fb');
      else if (n > 0.989) twinkle[y][x] = WHITE;
    }
  // місяць з ореолом
  const MX = 118;
  const MY = 28;
  const halo = emptyGrid();
  for (let y = MY - 16; y <= MY + 16; y++)
    for (let x = MX - 16; x <= MX + 16; x++) {
      const d = Math.hypot(x - MX, y - MY);
      if (d < 6) set(x, y, Math.hypot(x - MX - 2, y - MY + 1) < 1.5 || Math.hypot(x - MX + 2, y - MY - 2) < 1 ? '#f4e6ff' : '#fff8fd');
      else if (d < 16 && y >= 0) halo[y][x] = `rgba(255, 240, 252, ${(0.35 * (1 - (d - 6) / 10)).toFixed(3)})`;
    }
  // пагорби з лавандою
  for (let x = 0; x < W; x++) for (let y = ridge(x, 42, 4, 2); y < H; y++) set(x, y, '#b89ad9');
  for (let x = 0; x < W; x++)
    for (let y = ridge(x, 48, 4, 6); y < H; y++) set(x, y, (x + Math.floor(y / 2)) % 4 === 0 && y > 50 ? '#c7a6ee' : '#9d7fc9');
  // будиночок з вогником у вікні
  const HX = 46;
  const HY = ridge(HX, 42, 4, 2);
  for (let y = HY - 7; y < HY + 1; y++) for (let x = HX - 5; x <= HX + 5; x++) set(x, y, x === HX + 5 ? '#d9cdf2' : '#f2ecff');
  for (let t = 0; t < 6; t++) for (let x = HX - 6 + t; x <= HX + 6 - t; x++) set(x, HY - 8 - t, t === 0 ? '#6c5aa8' : '#7d6ab8');
  for (let y = HY - 12; y < HY - 9; y++) set(HX + 3, y, '#6c5aa8'); // комин
  const glow = emptyGrid();
  for (const wx of [HX - 3, HX + 2]) for (let y = HY - 5; y < HY - 2; y++) { glow[y][wx] = '#ffe08a'; glow[y][wx + 1] = '#ffe08a'; }
  for (let y = HY - 16; y < HY + 6; y++)
    for (let x = HX - 14; x <= HX + 14; x++) {
      const d = Math.hypot(x - HX, y - HY + 4) / 14;
      if (d < 1 && !glow[y][x]) glow[y][x] = `rgba(255, 224, 138, ${(0.25 * (1 - d)).toFixed(3)})`;
    }
  // падаючі зорі (CSS: .scene-meteor)
  const meteors = [0, 1, 2].map((k) => {
    const m = emptyGrid();
    const [mx, my] = [[70, 22], [150, 21], [100, 24]][k];
    for (let i = 0; i < 5; i++) {
      const y = my - Math.round(i * 0.5);
      if (y >= 0) m[y][mx + i] = i === 0 ? WHITE : `rgba(255, 255, 255, ${(0.8 - i * 0.15).toFixed(2)})`;
    }
    return layer(`m${k}`, `scene-meteor${k ? ` scene-meteor--${k}` : ''}`, m);
  });
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('tw', 'scene-sparkle', twinkle),
    ...meteors,
    layer('glow', 'lamp-glow', glow),
  ];
}

// ───────────────────────── 4. Кит у хмарах ─────────────────────────
function whale(): ReactElement[] {
  const g = canvas(PERI);
  gradient(g, 0, H, [
    [0, SKY],
    [28, PERI],
    [52, PINK],
  ]);
  // хмари в три плани: кожен дрейфує зі своєю швидкістю — виходить глибина
  const far = emptyGrid();
  const mid = emptyGrid();
  const near = emptyGrid();
  for (let x = 4; x < W; x += 26) puff(setter(far), x, 30 + Math.round(hash(x, 1) * 4), 16, '#f6f0ff', '#e6dcff');
  for (let x = 14; x < W; x += 36) puff(setter(mid), x, 46 + Math.round(hash(x, 3) * 3), 24, '#fff8fd', '#f1dbf6');
  for (let x = -4; x < W + 8; x += 13) puff(setter(near), x, 57 + Math.round(hash(x, 5) * 2), 22);
  for (let y = 57; y < H; y++) for (let x = 0; x < W; x++) near[y][x] = near[y][x] || WHITE;
  // кит: тіло-крапля, світле черево зі смугами, плавник і хвіст
  const wh = emptyGrid();
  const ws = setter(wh);
  // Кит малюється цілком усередині сітки (ніс на x = 60, хвіст ~x = 13), інакше частина,
  // що виходила за лівий край, губилася й кит виглядав обрізаним. Рух задає CSS.
  const WX = 60; // ніс (кит пливе праворуч)
  const WY = 33;
  const LEN = 40;
  for (let i = 0; i <= LEN; i++) {
    const t = i / LEN;
    // кругла голова спереду, далі тіло плавно звужується до хвоста
    const half = t < 0.3 ? 7 * Math.sqrt(1 - ((0.3 - t) / 0.3) ** 2) : 1 + 6 * (1 - ((t - 0.3) / 0.7) ** 1.6);
    const cx = WX - i;
    const cy = WY + Math.sin(t * 2.6) * 1.2;
    for (let y = Math.round(cy - half); y <= cy + half; y++) {
      const belly = y > cy + half * 0.25;
      const groove = belly && (y - Math.round(cy)) % 2 === 0;
      ws(cx, y, belly ? (groove ? '#f3d9ff' : '#fff0fb') : y < cy - half * 0.55 ? '#9f8ee6' : '#b3a6ef');
    }
  }
  // хвіст
  for (let k = 0; k < 6; k++) {
    ws(WX - LEN - 1 - k, WY - 1 - k, '#9f8ee6');
    ws(WX - LEN - 1 - k, WY - 2 - k, '#9f8ee6');
    ws(WX - LEN - 1 - k, WY + 2 + Math.round(k * 0.6), '#9f8ee6');
    ws(WX - LEN - 1 - k, WY + 1 + Math.round(k * 0.6), '#b3a6ef');
  }
  // грудний плавник, око й щічка
  for (let k = 0; k < 6; k++) ws(WX - 10 - k, WY + 4 + Math.round(k * 0.5), '#8f7fdc');
  for (let k = 0; k < 5; k++) ws(WX - 10 - k, WY + 5 + Math.round(k * 0.5), '#9f8ee6');
  ws(WX - 5, WY - 1, INK);
  ws(WX - 4, WY + 1, '#ffb8de');
  // фонтан (дрібні крапельки над головою)
  for (const [dx, dy] of [[-8, -8], [-9, -10], [-7, -10], [-10, -9], [-6, -9]] as const) ws(WX + dx, WY + dy, WHITE);
  // зграйка "рибок"-пташок, що супроводжує кита
  for (const [dx, dy] of [[6, -6], [10, -4], [8, -9]] as const) {
    ws(WX + dx, WY + dy, '#8f7fdc');
    ws(WX + dx - 1, WY + dy - 1, '#8f7fdc');
    ws(WX + dx + 1, WY + dy - 1, '#8f7fdc');
  }
  return [
    ...toRects(g),
    layer('far', 'scene-drift scene-drift--2', far),
    layer('mid', 'scene-drift scene-drift--1', mid),
    <g key="whale" className="scene-cruise">
      <g className="scene-float">{toRects(wh)}</g>
    </g>,
    layer('near', 'scene-drift', near),
  ];
}

// ───────────────────────── 5. Єдиноріг ─────────────────────────
function unicorn(): ReactElement[] {
  const g = canvas(PERI);
  const set = setter(g);
  const GROUND = 55;
  gradient(g, 0, GROUND, [
    [0, SKY],
    [26, PERI],
    [GROUND, PINK],
  ]);
  // веселка позаду
  const rainbow = emptyGrid();
  const RB = ['#ffc6d9', '#ffe1b8', '#fff6b8', '#c8f5d4', '#c6e4ff', '#dccbff'];
  for (let y = 0; y < GROUND; y++)
    for (let x = 0; x < W; x++) {
      const band = Math.floor(Math.hypot(x - 62, (y - 61) * 1.1) - 30);
      if (band >= 0 && band < RB.length) rainbow[y][x] = RB[band];
    }
  const clouds = emptyGrid();
  const cs = setter(clouds);
  puff(cs, 30, 27, 18);
  puff(cs, 148, 25, 14);
  // пагорби й лука з квітами
  for (let x = 0; x < W; x++) for (let y = ridge(x, 50, 3, 4); y < H; y++) set(x, y, '#c8f0dc');
  for (let x = 0; x < W; x++)
    for (let y = ridge(x, GROUND, 2, 8); y < H; y++) {
      const n = hash(x * 3, y * 7);
      set(x, y, n > 0.95 ? ['#ffb8de', '#fff3a8', '#c9b6ff'][Math.floor(hash(x, y) * 3)] : n > 0.85 ? '#a6e3c4' : '#b4ead0');
    }
  // єдиноріг: тіло, ноги, шия, голова, вушко, ріг. Малюємо в окрему сітку, щоб обвести
  // контуром — інакше білий єдиноріг губиться на світлому небі. Він стоїть спокійно.
  const u = emptyGrid();
  const us = setter(u);
  const BODY = '#fffafe';
  const SHADE = '#ecdcf7';
  const HOOF = '#b99ae0';
  const BX = 96; // центр тулуба
  const BY = 45;
  for (let y = BY - 5; y <= BY + 5; y++)
    for (let x = BX - 11; x <= BX + 11; x++) {
      const d = Math.hypot((x - BX) / 11.5, (y - BY) / 5.2);
      if (d <= 1) us(x, y, y > BY + 2 || d > 0.88 ? SHADE : BODY);
    }
  for (const lx of [BX - 8, BX - 4, BX + 5, BX + 9]) {
    const far = lx === BX - 4 || lx === BX + 9;
    for (let y = BY + 4; y < GROUND + 1; y++) {
      us(lx, y, y >= GROUND - 1 ? HOOF : far ? SHADE : BODY);
      us(lx + 1, y, y >= GROUND - 1 ? HOOF : SHADE);
    }
  }
  // шия — навскіс угору праворуч
  for (let i = 0; i < 9; i++) for (let w = -3; w <= 2; w++) us(BX + 7 + i * 0.65 + w, BY - 2 - i, w === 2 ? SHADE : BODY);
  // голова з мордочкою
  const HX = 113;
  const HY = 34;
  for (let y = HY - 3; y <= HY + 3; y++)
    for (let x = HX - 4; x <= HX + 6; x++) {
      const d = Math.min(Math.hypot((x - HX) / 4.2, (y - HY) / 3.4), Math.hypot((x - HX - 4) / 2.8, (y - HY - 1) / 2.4));
      if (d <= 1) us(x, y, y > HY + 1 ? SHADE : BODY);
    }
  us(HX + 6, HY + 1, '#ffc6e6'); // ніздря-рум'янець
  us(HX + 1, HY - 1, INK); // око
  us(HX + 1, HY, INK);
  us(HX, HY + 1, '#ffb8de'); // щічка
  us(HX + 2, HY + 1, '#ffb8de');
  for (const [dx, dy] of [[-2, -4], [-1, -5], [-1, -4]] as const) us(HX + dx, HY + dy, BODY); // вушко
  us(HX - 1, HY - 4, '#ffc6e6');
  // ріг: золотисто-перламутровий, зі смужками
  for (let i = 0; i < 6; i++) {
    const x = HX + 1 + Math.round(i * 0.55);
    const y = HY - 4 - i;
    us(x, y, i % 2 ? '#ffe9a8' : '#ffd36e');
    if (i < 3) us(x + 1, y, '#f6c45a');
  }
  // контур навколо силуету
  const OUT = '#b9a2e6';
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (!u[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => u[y + dy]?.[x + dx] && !u[y + dy][x + dx].startsWith('#ff'))) set(x, y, OUT);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (u[y][x]) set(x, y, u[y][x]);
  // грива й хвіст — окремими шарами, що гойдаються (.scene-sway); кольори веселки
  const MANE = ['#ffb8de', '#c9b6ff', '#9fd8ff', '#a6e3c4', '#fff3a8'];
  const mane = emptyGrid();
  const ms = setter(mane);
  for (let i = 0; i < 12; i++) {
    const x = HX - 3 - i * 0.7;
    const y = HY - 3 + i * 0.95;
    for (let k = 0; k < 4; k++) ms(x - k + Math.round(Math.sin(i / 2 + k) * 0.6), y + k * 0.5, MANE[(i + k) % MANE.length]);
  }
  for (let k = 0; k < 4; k++) ms(HX + 2 + k * 0.5, HY - 3 + k, MANE[k]); // чубчик
  const tail = emptyGrid();
  const ts = setter(tail);
  for (let i = 0; i < 14; i++) {
    const x = BX - 11 - Math.sin(i / 5) * 4 - i * 0.25;
    const y = BY - 3 + i;
    for (let k = 0; k < 3; k++) ts(x - k, y + Math.round(k * 0.3), MANE[(i + k) % MANE.length]);
  }
  // іскорки біля рогу
  const sparkle = emptyGrid();
  for (const [dx, dy] of [[6, -9], [9, -6], [3, -11], [10, -11], [-3, -8]] as const) {
    const x = HX + dx;
    const y = HY + dy;
    sparkle[y][x] = WHITE;
    sparkle[y - 1][x] = 'rgba(255, 255, 255, 0.6)';
    sparkle[y + 1][x] = 'rgba(255, 255, 255, 0.6)';
    sparkle[y][x - 1] = 'rgba(255, 255, 255, 0.6)';
    sparkle[y][x + 1] = 'rgba(255, 255, 255, 0.6)';
  }
  // метелики
  const bf = (x: number, y: number, c: string) => {
    const b = emptyGrid();
    b[y][x] = INK;
    b[y - 1][x - 1] = c;
    b[y - 1][x + 1] = c;
    b[y][x - 1] = c;
    b[y][x + 1] = c;
    return b;
  };
  return [
    ...toRects(g),
    layer('rb', 'scene-breathe', rainbow),
    layer('clouds', 'scene-drift scene-drift--1', clouds),
    layer('tail', 'scene-sway', tail),
    layer('mane', 'scene-sway scene-sway--late', mane),
    layer('sp', 'scene-sparkle', sparkle),
    layer('bf1', 'scene-flutter', bf(56, 43, '#ffb8de')),
    layer('bf2', 'scene-flutter scene-flutter--1', bf(138, 41, '#9fd8ff')),
  ];
}

const PAINTERS: Record<PastelScene, () => ReactElement[]> = { islands, town, night, whale, unicorn };
const cache: Partial<Record<PastelScene, ReactElement[]>> = {};
export function pastelScene(kind: PastelScene): ReactElement[] {
  return (cache[kind] ??= PAINTERS[kind]());
}

