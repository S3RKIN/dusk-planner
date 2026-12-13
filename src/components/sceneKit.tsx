/**
 * Спільні "пензлі" для намальованих пейзажів (варіанти "Шавлії", "Туману"):
 * шар з CSS-анімацією, заливка, градієнт, хребет гір, ялина й смуга туману.
 */
import { type Grid, W, H, ramp, toRects } from './pixelRaster';

/** Окрема група пікселів з класом — CSS (.scene-* у global.css) її анімує. */
export const layer = (key: string, className: string, g: Grid) => (
  <g key={key} className={className}>
    {toRects(g)}
  </g>
);
export const canvas = (fill: string): Grid => Array.from({ length: H }, () => Array<string>(W).fill(fill));
/** Малює піксель, якщо він у межах сітки (координати округлюються). */
export const setter = (g: Grid) => (x: number, y: number, c: string) => {
  x = Math.round(x);
  y = Math.round(y);
  if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c;
};
export type Set = ReturnType<typeof setter>;
export const gradient = (g: Grid, from: number, to: number, stops: [number, string][]) => {
  for (let y = from; y < to; y++) for (let x = 0; x < W; x++) g[y][x] = ramp(stops, y);
};

/** Хвиляста лінія хребта: висота залежить від x через кілька синусоїд. */
export const ridge = (x: number, base: number, amp: number, seed: number) =>
  Math.round(base - amp * (0.55 * Math.sin(x / 17 + seed) + 0.3 * Math.sin(x / 7.3 + seed * 2) + 0.15 * Math.sin(x / 3.1 + seed * 3)));

/** Піксельна ялина: ярусами, що ширшають донизу, зі світлим краєм з одного боку. */
export const pine = (set: Set, cx: number, base: number, h: number, col: string, edge?: string) => {
  for (let t = 0; t < h; t++) {
    const half = Math.round((t % 5) * 0.45 + t * 0.24);
    for (let dx = -half; dx <= half; dx++) set(cx + dx, base - h + t, edge && dx === -half ? edge : col);
  }
  set(cx, base, col);
  set(cx, base + 1, col);
};

/** Смуга туману: напівпрозора, з м'якими "клаптями" по x. rgb — колір туману як "r, g, b". */
export const fogBand = (g: Grid, y0: number, y1: number, alpha: number, seed: number, rgb: string) => {
  const mid = (y0 + y1) / 2;
  const half = (y1 - y0) / 2;
  for (let y = y0; y <= y1; y++)
    for (let x = 0; x < W; x++) {
      const v = 0.55 + 0.45 * Math.sin(x / 11 + seed) * Math.sin(x / 5.7 + seed * 1.7);
      const a = alpha * v * (1 - Math.abs(y - mid) / (half + 1));
      if (a > 0.02 && y >= 0 && y < H) g[y][x] = `rgba(${rgb}, ${a.toFixed(3)})`;
    }
};
