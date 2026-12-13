/**
 * Чотири варіанти пейзажу для "Сакури" (світла тема: ніжні рожеві відтінки):
 * пагода в саду, річка з місточком, поїзд серед квітучих пагорбів і вечірня ханамі з ліхтариками.
 * Як і решта живих сцен: растр 160×60 (pixelRaster.tsx) + шари, які анімує CSS.
 * Рух — плавними зсувами. Пелюстки падають частинками (тема має particles: 'petals').
 * На широкому екрані верхні ~19 рядків обрізаються, тож головне — нижче 21-го.
 */
import type { ReactElement } from 'react';
import { W, H, emptyGrid, hash, mix, ramp, toRects } from './pixelRaster';
import { canvas, gradient, layer, ridge, setter, type Set } from './sceneKit';

export type SakuraScene = 'pagoda' | 'river' | 'train' | 'lanterns';

const WHITE = '#ffffff';
const BLUSH = '#ffe5ec';
const PINK1 = '#ffd3de';
const PINK2 = '#ffb3c6';
const PINK3 = '#ff8fab';
const PINK4 = '#fb6f92';
const BARK = '#6b3d4a';
const BARK_DARK = '#4f2a36';
const PLUM = '#5a2d3f';
const INK = '#3d1f2b';
const GRASS = '#cfe8c9';

/** Квітуча сакура: вигнутий стовбур із двома гілками й крона з кількох "хмаринок" цвіту. */
function sakuraTree(set: Set, cx: number, base: number, r: number, tones = [BLUSH, PINK1, PINK2, PINK3]) {
  const top = base - Math.round(r * 1.1);
  for (let y = top; y <= base; y++) {
    const x = cx + Math.round(Math.sin((base - y) / 4) * 0.8);
    set(x, y, BARK);
    if (y > base - 3 || r > 6) set(x + 1, y, BARK_DARK);
  }
  for (let i = 0; i < Math.round(r * 0.7); i++) {
    set(cx - 1 - i, top + 2 - Math.round(i * 0.5), BARK);
    set(cx + 2 + i, top + 3 - Math.round(i * 0.6), BARK);
  }
  const blobs: [number, number, number][] = [
    [cx - r * 0.55, top, r * 0.62],
    [cx + r * 0.6, top + 1, r * 0.6],
    [cx, top - r * 0.45, r * 0.7],
    [cx - r * 0.2, top + r * 0.25, r * 0.55],
  ];
  for (let y = Math.floor(top - r * 1.2); y <= top + r; y++)
    for (let x = Math.floor(cx - r * 1.3); x <= cx + r * 1.3; x++) {
      const d = Math.min(...blobs.map(([bx, by, br]) => Math.hypot(x - bx, y - by) / br));
      if (d > 1 - hash(x, y) * 0.12) continue;
      const lit = x - cx + (y - top) * 1.2 < -r * 0.2;
      const n = hash(x * 5, y * 3);
      set(x, y, n > 0.92 ? WHITE : n > 0.84 ? tones[3] : lit ? (d < 0.6 ? tones[0] : tones[1]) : d < 0.7 ? tones[2] : tones[3]);
    }
}

/** Шар, що їде вбік на period і починає знову — безшовний рух (течія, вода). */
function loopX(key: string, draw: (dx: number) => ReactElement[], className: string): ReactElement {
  return (
    <g key={key} className={className}>
      {draw(0)}
      {draw(W)}
    </g>
  );
}

/** Паперовий ліхтарик: тіло, смужки, ниточка; світло — окремо. */
function lantern(s: Set, x: number, y: number, body = '#ff6f91') {
  s(x, y - 2, INK);
  for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) s(x + dx, y + dy, dy === 0 || dy === 1 ? body : mix(body, INK, 0.25));
  s(x - 2, y, body);
  s(x + 2, y, body);
  s(x - 2, y + 1, body);
  s(x + 2, y + 1, body);
  s(x, y + 3, '#ffd36e'); // китичка
}

// ───────────────────────── 1. Пагода в саду ─────────────────────────
function pagoda(): ReactElement[] {
  const g = canvas(BLUSH);
  const set = setter(g);
  gradient(g, 0, H, [
    [0, '#ffd9e4'],
    [30, '#fff0f4'],
  ]);
  // далека гора зі сніжною вершиною
  for (let x = 0; x < W; x++) {
    const top = Math.round(42 - Math.max(0, 16 - Math.abs(x - 44) * 0.45));
    for (let y = top; y < 46; y++) set(x, y, y < top + 3 && Math.abs(x - 44) < 8 ? '#fffafc' : '#e9c6d6');
  }
  for (let x = 0; x < W; x++) for (let y = ridge(x, 46, 2, 3); y < H; y++) set(x, y, '#e3d0de');
  // сад: трава й доріжка до пагоди
  for (let y = 48; y < H; y++) for (let x = 0; x < W; x++) set(x, y, hash(x * 3, y * 5) > 0.92 ? '#bfe0b8' : GRASS);
  const PX = 104;
  for (let y = 50; y < H; y++) {
    const half = 2 + (y - 50) * 0.7;
    for (let x = Math.round(PX - half); x <= PX + half; x++) set(x, y, (x + y) % 5 === 0 ? '#d9c2b8' : '#ead8cf');
  }
  // пагода: три яруси, вигнуті дахи з піднятими краями
  const BASE = 50;
  const tiers = [
    [BASE, 9, 7],
    [BASE - 9, 7, 6],
    [BASE - 17, 5, 5],
  ];
  for (const [b, half, h] of tiers) {
    for (let y = b - h + 2; y < b; y++)
      for (let x = PX - half + 2; x <= PX + half - 2; x++) set(x, y, x === PX - half + 2 || x === PX + half - 2 ? '#c84a5e' : (x - PX) % 3 === 0 ? '#e9c8b8' : '#f6e7dc');
    for (let x = PX - half - 3; x <= PX + half + 3; x++) {
      set(x, b - h + 1, PLUM);
      if (Math.abs(x - PX) <= half + 1) set(x, b - h, PLUM);
      if (Math.abs(x - PX) <= half - 1) set(x, b - h - 1, '#7a3c55');
    }
    set(PX - half - 4, b - h, PLUM);
    set(PX + half + 4, b - h, PLUM);
  }
  for (let y = BASE - 28; y < BASE - 19; y++) set(PX, y, y % 2 ? '#d9a44e' : '#f2c46b'); // шпиль
  set(PX, BASE - 2, INK);
  set(PX, BASE - 3, INK);
  // кам'яні ліхтарі обабіч доріжки
  const glow = emptyGrid();
  for (const lx of [92, 116]) {
    for (let y = 48; y < 53; y++) set(lx, y, '#b9a8b0');
    for (let x = lx - 2; x <= lx + 2; x++) set(x, 47, '#9c8a93');
    set(lx - 1, 46, '#b9a8b0');
    set(lx + 1, 46, '#b9a8b0');
    set(lx, 46, '#ffd98a');
    for (let x = lx - 3; x <= lx + 3; x++) set(x, 45, '#8a7680');
    for (let y = 40; y < 52; y++)
      for (let x = lx - 6; x <= lx + 6; x++) {
        const d = Math.hypot(x - lx, y - 46) / 6;
        if (d < 1) glow[y][x] = `rgba(255, 217, 138, ${(0.3 * (1 - d)).toFixed(3)})`;
      }
  }
  // сакури довкола
  sakuraTree(set, 14, 56, 9);
  sakuraTree(set, 66, 52, 7);
  sakuraTree(set, 144, 55, 10);
  return [...toRects(g), layer('glow', 'lamp-glow', glow)];
}

// ───────────────────────── 2. Річка з місточком ─────────────────────────
function river(): ReactElement[] {
  const g = canvas(BLUSH);
  const set = setter(g);
  gradient(g, 0, H, [
    [0, '#ffd3e0'],
    [34, '#fff3f6'],
  ]);
  for (let x = 0; x < W; x++) for (let y = ridge(x, 40, 3, 2); y < H; y++) set(x, y, '#ecd2df');
  // береги з травою
  for (let x = 0; x < W; x++) for (let y = 42; y < H; y++) set(x, y, GRASS);
  // річка: вигинається від обрію до глядача
  const WATER0 = 44;
  const bank = (y: number) => {
    const k = (y - WATER0) / (H - WATER0);
    const c = 80 + Math.sin(k * 2.4) * 8;
    const half = 6 + k * 26;
    return [c - half, c + half] as const;
  };
  for (let y = WATER0; y < H; y++) {
    const [l, r] = bank(y);
    for (let x = Math.round(l); x <= r; x++) set(x, y, ramp([[WATER0, '#d7e9ff'], [H, '#b6d3f5']], y));
    set(Math.round(l) - 1, y, '#a9cfa2');
    set(Math.round(r) + 1, y, '#a9cfa2');
  }
  // брижі
  const ripples = emptyGrid();
  for (let y = WATER0 + 2; y < H; y += 2) {
    const [l, r] = bank(y);
    for (let x = Math.ceil(l) + 1; x < r - 1; x++) if (hash(x * 3, y * 7) > 0.93) ripples[y][x] = 'rgba(255, 255, 255, 0.8)';
  }
  // червоний арковий місток через річку
  const BY = 47;
  const [bl, br] = bank(BY);
  const x0 = Math.round(bl) - 6;
  const x1 = Math.round(br) + 6;
  const mid = (x0 + x1) / 2;
  const span = (x1 - x0) / 2;
  const deck = (x: number) => BY - Math.round(5 * (1 - ((x - mid) / span) ** 2));
  for (let x = x0; x <= x1; x++) {
    const d = deck(x);
    set(x, d, '#c8324a');
    set(x, d + 1, '#a92a40');
    if ((x - x0) % 4 === 0) for (let y = d - 3; y < d; y++) set(x, y, '#c8324a'); // стовпчики поруччя
    set(x, d - 3, '#e2556b');
  }
  for (const px of [x0 + 2, x1 - 2]) for (let y = deck(px) + 1; y < BY + 4; y++) set(px, y, '#a92a40');
  // сакури на берегах
  sakuraTree(set, 22, 52, 10);
  sakuraTree(set, 48, 44, 6);
  sakuraTree(set, 120, 46, 7);
  sakuraTree(set, 146, 54, 10);
  // пелюстки пливуть за течією: смуга, що безшовно зсувається праворуч (.scene-current)
  const petals = (dx: number) => {
    const out: ReactElement[] = [];
    for (let y = WATER0 + 3; y < H; y += 2) {
      const [l, r] = bank(y);
      for (let x = Math.ceil(l) + 1; x < r - 1; x++)
        if (hash(x * 7, y * 13) > 0.94)
          out.push(<rect key={`${dx}-${x}-${y}`} x={x - dx} y={y} width={1} height={1} fill={hash(x, y) > 0.5 ? PINK2 : PINK3} />);
    }
    return out;
  };
  const clip = (
    <defs key="defs">
      <clipPath id="sakura-river-water">
        {Array.from({ length: H - WATER0 }, (_, i) => {
          const y = WATER0 + i;
          const [l, r] = bank(y);
          return <rect key={y} x={Math.ceil(l)} y={y} width={Math.max(0, Math.floor(r) - Math.ceil(l))} height={1} />;
        })}
      </clipPath>
    </defs>
  );
  return [
    ...toRects(g),
    layer('rp', 'scene-shimmer', ripples),
    clip,
    <g key="petals" clipPath="url(#sakura-river-water)">
      {loopX('pf', petals, 'scene-current')}
    </g>,
  ];
}

// ───────────────────────── 3. Поїзд серед квітучих пагорбів ─────────────────────────
function train(): ReactElement[] {
  const g = canvas(BLUSH);
  const set = setter(g);
  gradient(g, 0, H, [
    [0, '#ffd6e2'],
    [30, '#fff5f7'],
  ]);
  // гори й пагорби з плямами цвіту
  for (let x = 0; x < W; x++) for (let y = ridge(x, 36, 6, 1); y < H; y++) set(x, y, '#e8cfe0');
  for (let x = 0; x < W; x++)
    for (let y = ridge(x, 42, 4, 5); y < H; y++) set(x, y, hash(Math.floor(x / 3), Math.floor(y / 2)) > 0.72 ? '#ffc2d6' : '#d7e8cf');
  // віадук з арками
  const RAIL = 41;
  for (let x = 0; x < W; x++) {
    set(x, RAIL, '#8a6070');
    set(x, RAIL + 1, '#c9a9b7');
    for (let y = RAIL + 2; y < 52; y++) {
      const ax = x % 16;
      const inArch = ax >= 3 && ax <= 13 && y >= RAIL + 4 + Math.round(3 * ((ax - 8) / 5) ** 2);
      if (!inArch) set(x, y, ax === 2 || ax === 14 ? '#d9bccb' : '#e8d3dd');
    }
  }
  // сакури на передньому плані, під віадуком і перед ним
  for (let y = 52; y < H; y++) for (let x = 0; x < W; x++) set(x, y, GRASS);
  sakuraTree(set, 10, 58, 9);
  sakuraTree(set, 58, 58, 7);
  sakuraTree(set, 96, 59, 8);
  sakuraTree(set, 150, 58, 10);
  // поїзд: кремові вагони з рожевою смугою, вікна; їде праворуч і зникає, потім знову (.scene-train)
  const tr = emptyGrid();
  const ts = setter(tr);
  const CARS = 4;
  const CAR = 12;
  for (let c = 0; c < CARS; c++) {
    const cx0 = c * (CAR + 1);
    for (let y = RAIL - 6; y < RAIL; y++)
      for (let x = cx0; x < cx0 + CAR; x++) {
        const win = y === RAIL - 4 && (x - cx0) % 3 === 1 && x - cx0 < CAR - 1;
        ts(x, y, y === RAIL - 6 ? '#e9dce2' : y === RAIL - 2 ? PINK4 : win ? '#9ec5e8' : '#fffaf6');
      }
    ts(cx0 + 2, RAIL, INK);
    ts(cx0 + CAR - 3, RAIL, INK);
  }
  // кабіна попереду — заокруглена
  const front = CARS * (CAR + 1);
  for (let y = RAIL - 6; y < RAIL; y++) for (let x = front; x < front + 4 - Math.max(0, RAIL - 5 - y); x++) ts(x, y, y === RAIL - 2 ? PINK4 : y === RAIL - 4 ? '#9ec5e8' : '#fffaf6');
  ts(front + 3, RAIL - 1, '#ffd36e'); // фара
  return [
    ...toRects(g),
    <g key="train" className="scene-train">
      {toRects(tr)}
    </g>,
  ];
}

// ───────────────────────── 4. Вечірня ханамі з ліхтариками ─────────────────────────
function lanterns(): ReactElement[] {
  const g = canvas('#f3c6dc');
  const set = setter(g);
  gradient(g, 0, H, [
    [0, '#b9a2d9'],
    [22, '#e6b3d4'],
    [40, '#ffd6dd'],
  ]);
  // перший вечірній місяць і зорі
  const halo = emptyGrid();
  for (let y = 20; y < 40; y++)
    for (let x = 116; x < 140; x++) {
      const d = Math.hypot(x - 128, y - 28);
      if (d < 4) set(x, y, '#fffaf2');
      else if (d < 11) halo[y][x] = `rgba(255, 250, 242, ${(0.35 * (1 - (d - 4) / 7)).toFixed(3)})`;
    }
  for (let y = 0; y < 34; y++) for (let x = 0; x < W; x++) if (hash(x * 9, y * 13) > 0.997) set(x, y, '#fff6fb');
  // галявина
  for (let x = 0; x < W; x++) for (let y = ridge(x, 47, 2, 4); y < H; y++) set(x, y, y > 52 ? '#b6d1ae' : '#c5dcbd');
  // ряд сакур, підсвічених знизу теплим
  const warm = [BLUSH, '#ffd0d8', '#ffb3c0', '#ff94a8'];
  for (const [x, r] of [[10, 9], [42, 8], [78, 9], [112, 8], [150, 10]] as const) sakuraTree(set, x, 50, r, warm);
  // пледи на траві
  for (const [px, col] of [[58, '#8fb4e3'], [128, '#f2c46b']] as const)
    for (let y = 52; y < 56; y++) for (let x = px - 7; x <= px + 7; x++) set(x + (y - 52), y, (x + y) % 4 === 0 ? WHITE : col);
  // гірлянди паперових ліхтариків між деревами: гойдаються, а світло мерехтить
  const string = emptyGrid();
  const ss = setter(string);
  const glow = emptyGrid();
  const COLORS = ['#ff6f91', '#ffb347', '#ff8fab', '#f25c7a'];
  let k = 0;
  for (const [ax, bx] of [[14, 44], [46, 80], [82, 114], [116, 148]] as const) {
    for (let x = ax; x <= bx; x++) ss(x, Math.round(32 + Math.sin(((x - ax) / (bx - ax)) * Math.PI) * 4), '#7a5563');
    for (let i = 1; i < 4; i++) {
      const lx = Math.round(ax + ((bx - ax) * i) / 4);
      const ly = Math.round(32 + Math.sin((i / 4) * Math.PI) * 4) + 3;
      lantern(ss, lx, ly, COLORS[k++ % COLORS.length]);
      for (let y = ly - 6; y <= ly + 7; y++)
        for (let x = lx - 7; x <= lx + 7; x++) {
          const d = Math.hypot(x - lx, y - ly) / 7;
          if (d < 1 && !glow[y][x]) glow[y][x] = `rgba(255, 200, 120, ${(0.28 * (1 - d)).toFixed(3)})`;
        }
    }
  }
  return [
    ...toRects(g),
    layer('halo', 'scene-breathe', halo),
    layer('glow', 'lamp-glow', glow),
    layer('string', 'scene-sway', string),
  ];
}

const PAINTERS: Record<SakuraScene, () => ReactElement[]> = { pagoda, river, train, lanterns };
const cache: Partial<Record<SakuraScene, ReactElement[]>> = {};
export function sakuraScene(kind: SakuraScene): ReactElement[] {
  return (cache[kind] ??= PAINTERS[kind]());
}
