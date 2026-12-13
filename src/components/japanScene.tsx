/**
 * "Японія": піксельний пейзаж за мотивами фото — засніжена гора на рожевому
 * заході, бліде сонце, озеро з червоною сонячною доріжкою і гілки сакури
 * згори та квітуче дерево справа над водою.
 *
 * Малюється так само, як "Літо": шарами в растр 160×60 (див. pixelRaster.tsx),
 * потім пікселі склеюються в прямокутники. Рахується один раз і кешується.
 * Верхні ~18 рядків на широкому екрані обрізаються, тому важливе — нижче.
 */
import type { ReactElement } from 'react';
import { type Grid, W, H, emptyGrid, hash, mix, ramp, toRects } from './pixelRaster';

const SHORE = 41; // лінія дальнього берега, далі — вода
const SUN_X = 50;
const SUN_Y = 29;
const PEAK_X = 90;
const PEAK_Y = 19;

// Квіти сакури: від світлих до насичених, і темна тінь усередині крони
const BLOSSOM = ['#fbd3d3', '#f6b2b6', '#ef9aa4', '#e57f8e', '#d56478'];
const BLOSSOM_SHADE = '#b14e66';
const BARK = '#3b2a2f';

/**
 * Анімовані шари: малюються поверх основної картинки окремими групами, і CSS
 * (global.css, .scene-*) блимає ними з різним ритмом — так сонце "мерехтить" на воді.
 */
const shimmerA = emptyGrid(); // половина сонячної доріжки
const shimmerB = emptyGrid(); // друга половина — у протифазі
const sparkle = emptyGrid(); // поодинокі відблиски на брижах
const halo = emptyGrid(); // ореол сонця, що повільно "дихає"

function paint(): Grid {
  const g: Grid = Array.from({ length: H }, () => Array<string>(W).fill('#5d6878'));
  const set = (x: number, y: number, c: string) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c;
  };
  const get = (x: number, y: number) => g[Math.max(0, Math.min(H - 1, y))][Math.max(0, Math.min(W - 1, x))];
  const sunDist = (x: number, y: number) => Math.hypot((x - SUN_X) * 0.7, (y - SUN_Y) * 1.3);

  // ── 1. небо: тілесно-рожеве вгорі → лососеве сяйво навколо сонця → бузково-сіре біля гір
  const SKY: [number, string][] = [
    [0, '#e9c6b8'],
    [14, '#eeb3a8'],
    [26, '#f09b98'],
    [34, '#e2a3a3'],
    [41, '#b8a3ac'],
  ];
  for (let y = 0; y <= SHORE; y++)
    for (let x = 0; x < W; x++) {
      const glow = Math.max(0, 1 - sunDist(x, y) / 30);
      set(x, y, mix(ramp(SKY, y), '#ff7f7f', glow * 0.55));
    }
  // ледь помітні горизонтальні смуги серпанку
  for (let y = 12; y < 38; y++)
    for (let x = 0; x < W; x++)
      if (Math.sin(x * 0.045 + y * 1.7) + (hash(x, y) - 0.5) * 0.6 > 1.25) set(x, y, mix(get(x, y), '#f7c9bd', 0.35));

  // ── 2. сонце: бліде кремове коло з м'яким ореолом
  for (let y = SUN_Y - 4; y <= SUN_Y + 4; y++)
    for (let x = SUN_X - 4; x <= SUN_X + 4; x++) {
      const d = Math.hypot(x - SUN_X, (y - SUN_Y) * 1.05);
      if (d <= 2.6) set(x, y, d < 1.4 ? '#fff8de' : '#fbeec2');
      else if (d <= 3.6) set(x, y, mix(get(x, y), '#ffd7b0', 0.5));
    }
  for (let y = SUN_Y - 6; y <= SUN_Y + 6; y++)
    for (let x = SUN_X - 8; x <= SUN_X + 8; x++) {
      const d = Math.hypot(x - SUN_X, (y - SUN_Y) * 1.05);
      if (d > 3.6 && d <= 5.6 && hash(x, y) > 0.35) halo[y][x] = d < 4.6 ? '#ffd9b5' : '#ffc0a8';
    }

  // ── 3. гора: увігнуті схили, сніг зверху з "язиками" вниз, тінь на правому боці
  const halfWidth = (d: number) => d * 1.45 + d * d * 0.11; // d — рядків нижче вершини
  const snowLine = (x: number) => 31.5 + Math.max(0, Math.sin((x - PEAK_X) * 0.7)) * 2.2 + Math.sin(x * 0.55) * 1.4 + Math.sin(x * 1.7 + 1) * 1.1 + (hash(x, 3) - 0.5) * 2;
  for (let y = PEAK_Y; y <= SHORE; y++) {
    const d = y - PEAK_Y + 0.6;
    const hw = halfWidth(d);
    for (let x = Math.floor(PEAK_X - hw); x <= Math.ceil(PEAK_X + hw); x++) {
      const rel = (x - PEAK_X) / hw; // -1 ліво … 1 право
      if (Math.abs(rel) > 1) continue;
      const rightSide = rel > 0.05;
      // яри: вузькі смуги, що сходяться до вершини
      const gully = Math.sin(rel * 9 + d * 0.15) > 0.82;
      if (y < snowLine(x)) {
        let c = rightSide ? '#d9cfd7' : '#f5ece8';
        if (rel < -0.55) c = '#efd9d3'; // лівий край підсвічений заходом
        if (gully) c = rightSide ? '#b9b1bd' : '#d8ccd0';
        set(x, y, c);
      } else {
        // нижче снігу — сизо-блакитний схил, що тоне в серпанку
        const haze = (y - 30) / (SHORE - 30);
        let c = mix(rightSide ? '#7d8797' : '#929bab', '#aab0bd', haze * 0.6);
        if (gully && y < snowLine(x) + 3) c = mix(c, '#e8dfe0', 0.5); // сніг у ярах сповзає нижче
        set(x, y, c);
      }
    }
  }

  // ── 4. ближні пагорби: темні сині силуети зліва з рядом дерев
  const hill = (x: number) => 36 + Math.abs(x - 26) * 0.09 + Math.sin(x * 0.11) * 1.3 - (x < 45 ? 1.2 : 0);
  for (let x = 0; x < 112; x++) {
    const top = x < 66 ? hill(x) : 39.5 + Math.sin(x * 0.2) * 0.5;
    for (let y = Math.round(top); y <= SHORE; y++) set(x, y, mix('#4d5867', '#626c7b', (x / 112) * 0.7));
    // зубчастий край лісу
    if (hash(x, 7) > 0.45) set(x, Math.round(top) - 1, mix('#4d5867', '#626c7b', (x / 112) * 0.7));
  }
  for (let x = 0; x < 160; x++) set(x, SHORE, x % 9 === 0 ? '#3f4856' : '#46505e'); // темна смуга берега

  // ── 5. озеро: сизе, темніше донизу, з відображенням гори і горизонтальними брижами
  for (let y = SHORE + 1; y < H; y++) {
    const t = (y - SHORE) / (H - SHORE);
    for (let x = 0; x < W; x++) {
      let c = mix('#7a8494', '#3f4a59', t);
      // дзеркальне відображення: беремо колір з рядка над берегом, тьмяніше
      const my = SHORE - (y - SHORE) * 1.2;
      if (my > PEAK_Y && t < 0.75) {
        const src = get(x + Math.round(Math.sin(y * 1.3) * 0.8), Math.round(my));
        c = mix(c, src, 0.32 * (1 - t));
      }
      if (Math.sin(x * 0.09 + y * 2.3) + (hash(x, y) - 0.5) * 0.9 > 1.3) c = mix(c, '#aab3c2', 0.35); // брижі
      if (y === SHORE + 1 && hash(x, 41) > 0.5) c = '#d98b8f'; // рожевий відблиск уздовж берега
      set(x, y, c);
    }
  }

  // ── 6. сонячна доріжка: червоні "мазки", що розширюються до глядача
  for (let y = SHORE + 1; y < H; y++) {
    const t = (y - SHORE) / (H - SHORE);
    const half = 1.2 + t * 3.4;
    const cx = SUN_X + Math.sin(y * 0.9) * 0.5;
    for (let x = Math.floor(cx - half - 1); x <= Math.ceil(cx + half + 1); x++) {
      const dx = Math.abs(x - cx);
      if (dx > half || (y % 2 === 0 && dx > half * 0.5) || hash(x, y * 3) < 0.12 + (dx / half) * 0.4) continue;
      const c = hash(x + 5, y) > 0.55 ? '#ff6b73' : dx < half * 0.4 ? '#ffa1a1' : '#e2525f';
      // ядро доріжки — завжди видне (тьмяніше), а яскраві мазки по черзі спалахують у двох шарах
      if (dx < half * 0.35) set(x, y, '#d9575f');
      (hash(x * 7, y) > 0.5 ? shimmerA : shimmerB)[y][x] = c;
    }
  }

  // відблиски на брижах: світлі риски по всьому озеру, ближче до доріжки — густіше
  for (let y = SHORE + 2; y < H; y++)
    for (let x = 0; x < 112; x++) {
      const near = Math.max(0, 1 - Math.abs(x - SUN_X) / 40);
      if (hash(x * 13, y * 5) > 0.985 - near * 0.03) {
        sparkle[y][x] = near > 0.6 ? '#ffb3a8' : '#c3cad6';
        if (x + 1 < W) sparkle[y][x + 1] = near > 0.6 ? '#ff8f8f' : '#a4adbd';
      }
    }

  // ── інструменти для сакури
  const blossomBlob = (cx: number, cy: number, r: number, seed: number) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r * 1.3); x <= Math.ceil(cx + r * 1.3); x++) {
        const d = Math.hypot((x - cx) / 1.3, y - cy) / r;
        const n = hash(x + seed, y - seed);
        if (d > 1 || n < 0.04 + d * d * 0.55) continue; // рихлий край — окремі квіточки
        const light = (cx - x) * 0.08 + (cy - y) * 0.12 + (n - 0.5) * 2.2; // світло зліва-згори
        const i = Math.max(0, Math.min(4, Math.round(2 - light)));
        set(x, y, n > 0.93 && d < 0.7 ? BLOSSOM_SHADE : BLOSSOM[i]);
      }
  };
  const branch = (pts: [number, number][], thick: number) => {
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
      for (let k = 0; k <= n; k++) {
        const x = x0 + ((x1 - x0) * k) / n;
        const y = y0 + ((y1 - y0) * k) / n;
        const w = Math.max(1, thick * (1 - (i - 1 + k / n) / pts.length * 0.6));
        for (let o = 0; o < w; o++) set(x, y + o - Math.floor(w / 2), BARK);
      }
    }
  };

  // ── 7. квітуче дерево справа: стовбур нахилений над водою, крона до самої води
  branch([[160, 52], [151, 49], [143, 44], [138, 38]], 3);
  branch([[150, 49], [142, 53], [131, 55]], 2);
  branch([[143, 44], [133, 43], [124, 46]], 1.5);
  branch([[138, 38], [134, 31], [137, 24]], 1.5);
  // відображення рожевої крони у воді — тьмяне
  for (let y = SHORE + 6; y < H; y++)
    for (let x = 118; x < W; x++)
      if (hash(x, y * 7) > 0.55 && Math.abs(Math.sin(y * 1.9)) > 0.3) set(x, y, mix(get(x, y), '#e07c8c', 0.4));
  const crown: [number, number, number][] = [
    [153, 29, 7], [144, 34, 6], [157, 39, 7], [148, 42, 7], [138, 41, 6], [130, 45, 5],
    [123, 48, 4], [143, 50, 6], [155, 50, 7], [134, 53, 5], [121, 54, 3], [137, 27, 5], [158, 21, 6], [127, 51, 3],
  ];
  crown.forEach(([x, y, r], i) => blossomBlob(x, y, r, i * 17));
  // тонкі гілочки крізь крону
  branch([[148, 42], [141, 36], [139, 32]], 1);
  branch([[154, 49], [158, 44]], 1);

  // ── 8. гілки згори: з лівого й правого кутів звисають у видиму смугу неба
  branch([[0, 12], [10, 16], [19, 20], [26, 25], [29, 29]], 2);
  branch([[10, 16], [13, 22], [10, 27]], 1);
  branch([[19, 20], [29, 19], [38, 22]], 1);
  [[3, 14, 5], [13, 18, 4], [22, 22, 4], [29, 28, 3], [10, 26, 3], [37, 22, 3], [2, 22, 4]].forEach(([x, y, r], i) =>
    blossomBlob(x, y, r, 100 + i * 13),
  );
  branch([[160, 9], [148, 13], [134, 15], [121, 18], [112, 22]], 2);
  branch([[134, 15], [129, 21], [127, 25]], 1);
  branch([[148, 13], [150, 19]], 1);
  [[156, 11, 5], [144, 15, 4], [131, 17, 4], [119, 20, 3], [111, 23, 3], [127, 24, 3], [150, 19, 3], [160, 17, 4]].forEach(
    ([x, y, r], i) => blossomBlob(x, y, r, 300 + i * 11),
  );

  // ── 9. кілька пелюсток, що вже кружляють у повітрі й лежать на воді
  for (let i = 0; i < 26; i++) {
    const x = hash(i, 91) * W;
    const y = 18 + hash(i, 37) * 40;
    set(x, y, BLOSSOM[1 + (i % 3)]);
  }
  return g;
}

let cache: ReactElement[] | null = null;
export function japanScene(): ReactElement[] {
  if (!cache) {
    const base = toRects(paint()); // paint() заповнює й анімовані шари
    // гілки й крона сакури лежать на сітці поверх доріжки — їх не перекриваємо
    cache = [
      ...base,
      <g key="halo" className="scene-breathe">{toRects(halo)}</g>,
      <g key="sa" className="scene-shimmer">{toRects(shimmerA)}</g>,
      <g key="sb" className="scene-shimmer scene-shimmer--late">{toRects(shimmerB)}</g>,
      <g key="sp" className="scene-sparkle">{toRects(sparkle)}</g>,
    ];
  }
  return cache;
}
