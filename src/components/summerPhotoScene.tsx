/**
 * "Літо": піксельний пейзаж за мотивами фото — рожевий захід над озером,
 * верба, дерева, плед для пікніка з тюльпанами.
 *
 * Як це зроблено: замість сотень ручних <rect> малюємо в маленький "растр"
 * 160×60 (масив кольорів, піксель = 1 одиниця viewBox — удвічі дрібніше, ніж
 * у інших сценах), шар за шаром: небо → хмари → сонце → дерева → вода → трава →
 * плед → предмети. Потім сусідні пікселі одного кольору в рядку склеюються в один
 * прямокутник (run-length), щоб SVG не мав тисяч елементів.
 * Рахується один раз при першому показі й кешується.
 */
import type { ReactElement } from 'react';
import { type Grid, W, H, emptyGrid, hash, mix, ramp, toRects } from './pixelRaster';

// Верхні ~18 рядків на широкому екрані обрізаються (сцена масштабується по ширині),
// тому горизонт нижче, а хмари — у видимій смузі.
const SHORE = 36; // лінія дальнього берега
const SUN_X = 48;
const SUN_Y = 34;
// "Літо: ніч" — сонце вже сіло (лишилось сяйво над обрієм), місяць вище й лівіше
const MOON_X = 30;
const MOON_Y = 22;

/** Анімовані шари нічної версії: місячна доріжка мерехтить, ліхтарик на пледі тремтить. */
interface Layers {
  shimmerA: Grid;
  shimmerB: Grid;
  lantern: Grid;
}

function paint(night: boolean, layers: Layers): Grid {
  // початковий колір — трава: якщо якийсь піксель жоден шар не зафарбує, не буде чорних дірок
  const g: Grid = Array.from({ length: H }, () => Array<string>(W).fill('#7a944d'));
  const set = (x: number, y: number, c: string) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < W && y >= 0 && y < H) {
      g[y][x] = c;
      raw[y][x] = rawMode;
    }
  };
  // Вночі все, крім неба й води, наприкінці затемнюється й синіє (див. кінець функції).
  // raw позначає пікселі, які вже намальовані "нічними" кольорами і чіпати їх не треба.
  const raw: boolean[][] = Array.from({ length: H }, () => Array<boolean>(W).fill(false));
  let rawMode = night;
  const sunDist = (x: number, y: number) => Math.hypot((x - SUN_X) * 0.8, (y - SUN_Y) * 1.6);

  // ── 1. небо: лаванда згори → рожевий → лососевий → персикове сяйво біля сонця
  const SKY: [number, string][] = night
    ? [
        [0, '#14163a'],
        [12, '#232456'],
        [22, '#3d2d6a'],
        [30, '#6e4277'],
        [36, '#b4637c'], // останнє рожеве сяйво над обрієм
      ]
    : [
        [0, '#a993d2'],
        [12, '#cf9bd2'],
        [24, '#ee9fc2'],
        [30, '#f6a5ae'],
        [36, '#ffbc8e'],
      ];
  const GLOW = night ? '#d77a86' : '#ffd9a0';
  for (let y = 0; y <= SHORE; y++)
    for (let x = 0; x < W; x++) {
      const glow = Math.max(0, 1 - sunDist(x, y) / 34);
      set(x, y, mix(ramp(SKY, y), GLOW, glow * (night ? 0.45 : 0.75)));
    }

  // ── 2. хмари: "пухнастий" шум, густіші вгорі; підсвічені знизу біля сонця
  const noise = (x: number, y: number) =>
    Math.sin(x * 0.19 + y * 0.55) + Math.sin(x * 0.067 - y * 0.31 + 1.7) + Math.sin((x + y * 2.2) * 0.12 + 4) * 0.8 + (hash(x, y) - 0.5) * 0.7;
  for (let y = 0; y < 31; y++)
    for (let x = 0; x < W; x++) {
      const t = 0.45 + (Math.abs(y - 21) / 12) * 1.3; // найгустіші — у видимій смузі неба
      const n = noise(x, y);
      if (n < t) continue;
      const glow = Math.max(0, 1 - sunDist(x, y) / 40);
      // вночі хмари темно-фіолетові, з підсвіченим місяцем верхнім краєм
      const C = night ? ['#3b3366', '#55497f', '#2a2550', '#7a6aa3', '#c97a8f'] : ['#f3b8d3', '#ffdbe8', '#dc92bd', '#ffe6ee', '#ffcf9e'];
      let c = C[0];
      if (n > t + 0.9) c = C[1]; // світлі верхівки
      else if (noise(x, y + 1) < t) c = C[2]; // тінь знизу хмари
      else if (noise(x, y - 1) < t) c = C[3]; // світлий верхній край
      set(x, y, mix(c, C[4], glow * 0.6));
    }

  // ── 3. сонце низько над деревами (вдень) або місяць і зорі (вночі)
  if (!night) {
    for (let y = SUN_Y - 4; y <= SUN_Y + 2; y++)
      for (let x = SUN_X - 4; x <= SUN_X + 4; x++) {
        const d = Math.hypot(x - SUN_X, y - SUN_Y);
        if (d < 2.2) set(x, y, '#ffffff');
        else if (d < 3.4) set(x, y, '#fff3c4');
      }
  } else {
    for (let y = 0; y < 31; y++)
      for (let x = 0; x < W; x++)
        if (hash(x * 3, y * 7) > 0.985 && g[y][x] === mix(ramp(SKY, y), GLOW, Math.max(0, 1 - sunDist(x, y) / 34) * 0.45))
          set(x, y, hash(x, y) > 0.5 ? '#fff6d8' : '#cfd3ff'); // зорі лише в чистому небі
    for (let y = MOON_Y - 5; y <= MOON_Y + 5; y++)
      for (let x = MOON_X - 6; x <= MOON_X + 6; x++) {
        const d = Math.hypot(x - MOON_X, y - MOON_Y);
        if (d < 2.6) set(x, y, Math.hypot(x - MOON_X - 0.8, y - MOON_Y + 0.6) < 1 ? '#e8e2c4' : '#fbf6e0');
        else if (d < 4.2) set(x, y, mix(g[y][x], '#c9c3e6', 0.35)); // ореол
      }
  }
  rawMode = false;

  // ── 4. дерева на тому березі
  const tree = new Set<string>(); // де стоять крони — для відображення у воді
  const crown = (cx: number, cy: number, r: number, base: string, light: string, dark: string) => {
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++)
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        const d = Math.hypot(x - cx, (y - cy) * 1.1);
        if (d > r + (hash(x, y) - 0.5) * 1.8 || y > SHORE) continue;
        // світло з боку сонця (ліворуч-згори), тінь праворуч-знизу
        const side = (x - cx) / r + (y - cy) / r;
        const c = side < -0.6 && hash(x, y + 3) > 0.3 ? light : side > 0.5 ? dark : hash(x, y) > 0.85 ? light : base;
        set(x, y, c);
        tree.add(`${x},${y}`);
      }
  };
  const trunk = (x: number, top: number) => {
    for (let y = top; y <= SHORE; y++) set(x, y, '#2a2d24');
  };
  // ліворуч від сонця — темна група дерев (проти світла)
  trunk(6, 29);
  trunk(16, 28);
  crown(5, 27, 5, '#3e4a34', '#6b6a44', '#2c3527');
  crown(15, 25, 5, '#43503a', '#73714a', '#2e3829');
  crown(24, 29, 4, '#3e4a34', '#6b6a44', '#2c3527');
  crown(30, 32, 3, '#46533b', '#77744c', '#323c2c');
  // одразу за сонцем — дрібні силуети
  crown(40, 32, 2.5, '#55553f', '#8a7a55', '#3d3f30');
  crown(55, 31, 3, '#4b5239', '#837a52', '#363c2c');
  // плакуча верба: світла крона й пасма до самої трави
  const wx = 64;
  crown(wx, 27, 5, '#8f9f63', '#b4bf7f', '#6f8250');
  for (let x = wx - 6; x <= wx + 6; x++) {
    const len = 4 + Math.round(hash(x, 7) * 4);
    for (let y = 29; y < Math.min(SHORE, 29 + len); y++) if (hash(x, y) > 0.2) set(x, y, hash(x, 9) > 0.5 ? '#a3b172' : '#7f9258');
  }
  trunk(wx, 31);
  // ялини в центрі
  const pine = (cx: number, top: number) => {
    for (let y = top; y < SHORE; y++) {
      const half = Math.floor((y - top) / 2.4) + (y % 3 === 0 ? 0 : 1);
      for (let x = cx - half; x <= cx + half; x++) {
        set(x, y, x < cx && hash(x, y) > 0.6 ? '#4f5f40' : '#2f3e2c');
        tree.add(`${x},${y}`);
      }
    }
  };
  pine(76, 23);
  pine(83, 26);
  // великі крони праворуч
  for (const [x, top] of [[98, 29], [110, 28], [124, 27], [138, 27], [150, 28]] as const) trunk(x, top);
  crown(97, 28, 5, '#45573a', '#71804c', '#2f3d2b');
  crown(108, 24, 6, '#40533a', '#6b7c4a', '#2c3a29');
  crown(121, 21, 7, '#3d5037', '#687a48', '#2a3827');
  crown(135, 24, 6, '#435639', '#6f7f4b', '#2d3b2a');
  crown(148, 21, 7, '#3d5037', '#687a48', '#2a3827');
  crown(159, 25, 6, '#40533a', '#6b7c4a', '#2c3a29');
  crown(114, 30, 5, '#3a4c35', '#5f7044', '#283526');
  crown(128, 30, 5, '#3d5037', '#687a48', '#2a3827');
  crown(143, 30, 5, '#3a4c35', '#5f7044', '#283526');
  crown(156, 31, 5, '#3d5037', '#687a48', '#2a3827');
  // смужка трави на тому березі
  for (let x = 0; x < W; x++) {
    set(x, SHORE, x % 7 === 0 ? '#b0ad6a' : '#9aa062');
    set(x, SHORE + 1, '#7f8a54');
  }

  // ── 5. вода: віддзеркалене небо + темні відображення дерев, брижі, сонячна доріжка
  const WATER_TOP = SHORE + 2;
  const WATER_END = 48;
  rawMode = night;
  for (let y = WATER_TOP; y < WATER_END; y++)
    for (let x = 0; x < W; x++) {
      const depth = y - WATER_TOP;
      const my = SHORE - 1 - depth * 2.2; // дзеркальний рядок неба/дерев (стиснутий)
      const sx = x + (y % 2 === 0 ? 1 : 0); // брижі зсувають відображення
      let c = mix(ramp(SKY, Math.max(0, my)), night ? '#2e2a5a' : '#d998b6', 0.35);
      const glow = Math.max(0, 1 - Math.hypot((x - SUN_X) * 0.9, depth * 3) / 30);
      c = mix(c, night ? '#b4637c' : '#ffc89c', glow * (night ? 0.45 : 0.7));
      if (tree.has(`${sx},${Math.round(my)}`) && hash(x, y) > 0.12) c = mix(c, night ? '#0e1024' : '#3a3a42', 0.62);
      if (hash(x * 3, y) > 0.93) c = mix(c, night ? '#8f8cc4' : '#ffe4ec', 0.6); // відблиски на брижах
      set(x, y, c);
    }
  // сонячна доріжка — розширюється до глядача, переривчаста
  if (!night)
    for (let y = WATER_TOP; y < WATER_END; y++) {
      const half = 1 + (y - WATER_TOP) * 0.35;
      for (let x = Math.round(SUN_X - half); x <= SUN_X + half; x++) if (hash(x, y) > 0.3) set(x, y, y % 2 ? '#fff0c4' : '#ffd79a');
    }
  else
    // місячна доріжка: бліді мазки в двох шарах, що мерехтять у протифазі
    for (let y = WATER_TOP; y < WATER_END; y++) {
      const half = 0.6 + (y - WATER_TOP) * 0.22;
      for (let x = Math.round(MOON_X - half); x <= MOON_X + half; x++)
        if (hash(x, y) > 0.45 && (y % 2 === 1 || Math.abs(x - MOON_X) < half * 0.6))
          (hash(x * 7, y) > 0.5 ? layers.shimmerA : layers.shimmerB)[y][x] = y % 2 ? '#e6dfc2' : '#a49ed0';
    }
  rawMode = false;

  // ── 6. ближній берег: схил з травою, високими стеблинами й квітами
  const grassTop = (x: number) => 49 - Math.round(x * 0.03) - (hash(x, 1) > 0.7 ? 1 : 0);
  for (let x = 0; x < W; x++) {
    for (let y = grassTop(x); y < H; y++) set(x, y, hash(x, y) > 0.55 ? '#86a056' : hash(x, y) > 0.2 ? '#7a944d' : '#6c8544');
    // високі стеблини над краєм берега
    if (hash(x, 3) > 0.75) {
      const h = 1 + Math.round(hash(x, 4) * 2);
      for (let y = grassTop(x) - h; y < grassTop(x); y++) set(x, y, hash(x, 5) > 0.5 ? '#9db565' : '#6f8a46');
    }
  }
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(hash(i, 31) * W);
    const y = grassTop(x) + 1 + Math.floor(hash(i, 33) * 5);
    set(x, y, hash(i, 35) > 0.5 ? '#ffc8da' : '#ffffff');
  }

  // ── 7. плед: великий білий, у легкій перспективі, зі складками
  for (let y = 51; y < H; y++) {
    const left = 18 - (y - 51) * 2.2;
    const right = 160 - (y - 51) * 0.4;
    for (let x = Math.max(0, Math.round(left)); x < right; x++) {
      let c = '#fbeef4';
      const fold = Math.sin(x * 0.35 + y * 0.9) + Math.sin(x * 0.11 - y * 0.5);
      if (fold > 1.2) c = '#ffffff';
      else if (fold < -1.1) c = '#ecd3df';
      if (y === 51 && hash(x, y) > 0.5) continue; // нерівний верхній край
      set(x, y, c);
    }
  }

  // ── 8. предмети на пледі (зсунуті до центру: зліва внизу шапки — прогрес, справа — кнопки)
  // відкрита книжка
  for (let x = 56; x <= 68; x++) for (let y = 54; y <= 56; y++) set(x, y, y === 54 ? '#fffaf0' : '#f3e4c8');
  for (let y = 54; y <= 56; y++) set(62, y, '#cbb48e');
  for (let x = 57; x <= 67; x += 2) if (x !== 61 && x !== 63) set(x, 55, '#ddcfb3');
  // чашка з кавою (з рожевим візерунком) і маленька чашка позаду
  for (let x = 71; x <= 75; x++) for (let y = 55; y <= 58; y++) set(x, y, y === 55 ? '#b9805a' : hash(x, y) > 0.7 ? '#f6b6c8' : '#ffffff');
  set(76, 56, '#ffffff');
  set(76, 57, '#ffffff');
  for (let x = 74; x <= 77; x++) for (let y = 52; y <= 54; y++) set(x, y, y === 52 ? '#f2b4c4' : '#ffffff');
  // букет тюльпанів: листя, стебла і рожево-кремові бутони
  for (let i = 0; i < 9; i++) {
    const sx = 81 + i * 1.6;
    for (let y = 56; y <= 59; y++) set(sx + (y - 56) * 0.3, y, '#6f9a52');
  }
  set(80, 57, '#87b062');
  set(95, 57, '#87b062');
  const buds: [number, number, string][] = [
    [80, 53, '#f48fb1'], [83, 52, '#ffd1dc'], [86, 53, '#f7a1c0'], [89, 52, '#fff1e6'],
    [92, 53, '#f48fb1'], [82, 55, '#fbe3d0'], [85, 55, '#f48fb1'], [88, 55, '#ffd1dc'], [91, 55, '#f7a1c0'], [94, 55, '#fff1e6'],
  ];
  for (const [x, y, c] of buds) {
    set(x, y, c);
    set(x + 1, y, c);
    set(x, y + 1, mix(c, '#c95a83', 0.25));
    set(x + 1, y + 1, c);
  }
  // підставка для торта з випічкою
  for (let x = 97; x <= 107; x++) set(x, 54, '#ffffff');
  for (let x = 98; x <= 106; x++) set(x, 55, '#f1e6ea');
  for (let y = 56; y <= 58; y++) set(102, y, '#f6eef1');
  for (let x = 100; x <= 104; x++) set(x, 59, '#ffffff');
  for (let x = 98; x <= 106; x++) for (let y = 51; y <= 53; y++) if (hash(x, y) > 0.15) set(x, y, hash(x, y) > 0.75 ? '#c9574f' : y === 51 ? '#f0c38f' : '#e3a068');

  // ── 9. гілка з листям, що звисає в правому верхньому куті
  for (let x = 128; x < W; x++) {
    const y = 14 + Math.round((W - x) * 0.18);
    set(x, y, '#4a3a2a');
    if (x % 4 === 0) {
      // листок-"клен": хрестик із пікселів, кольори старої оливи
      const lx = x - 1;
      const ly = y + 2 + Math.round(hash(x, 41) * 3);
      const c = hash(x, 43) > 0.5 ? '#5a5530' : '#76683a';
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) set(lx + dx, ly + dy, c);
    }
  }

  if (night) {
    // ── 10. сутінки: усе на землі темніє й синіє; небо й вода вже "нічні"
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) if (!raw[y][x]) g[y][x] = mix(mix(g[y][x], '#1b1e3e', 0.6), '#262a52', 0.15);
    // ліхтарик на пледі праворуч від торта: тепле скло, темна кришка й ручка
    const LX = 111;
    for (let y = 53; y <= 56; y++) for (let x = LX; x <= LX + 2; x++) set(x, y, y === 54 || x === LX + 1 ? '#ffe9a8' : '#ffc95c');
    for (let x = LX - 1; x <= LX + 3; x++) {
      set(x, 52, '#2c2433');
      set(x, 57, '#2c2433');
    }
    set(LX + 1, 51, '#2c2433');
    set(LX + 1, 50, '#2c2433');
    // тепле світло навколо — окремим шаром, що мерехтить як ліхтар в "Осені"
    for (let y = 44; y < H; y++)
      for (let x = LX - 14; x <= LX + 16; x++) {
        const d = Math.hypot(x - LX - 1, (y - 54.5) * 1.4);
        if (d < 3 || d > 14) continue;
        layers.lantern[y][x] = d < 7 ? 'rgba(255, 196, 92, 0.32)' : d < 10.5 ? 'rgba(255, 186, 84, 0.18)' : 'rgba(255, 176, 80, 0.08)';
      }
  }
  return g;
}

const cache: Partial<Record<'day' | 'night', ReactElement[]>> = {};
/** Пейзаж "Літа": денний або нічний (для "Літо: ніч"). */
export function summerPhotoScene(night = false): ReactElement[] {
  const k = night ? 'night' : 'day';
  if (!cache[k]) {
    const layers: Layers = { shimmerA: emptyGrid(), shimmerB: emptyGrid(), lantern: emptyGrid() };
    const base = toRects(paint(night, layers));
    cache[k] = night
      ? [
          ...base,
          <g key="ln" className="lamp-glow">{toRects(layers.lantern)}</g>,
          <g key="sa" className="scene-shimmer">{toRects(layers.shimmerA)}</g>,
          <g key="sb" className="scene-shimmer scene-shimmer--late">{toRects(layers.shimmerB)}</g>,
        ]
      : base;
  }
  return cache[k];
}
