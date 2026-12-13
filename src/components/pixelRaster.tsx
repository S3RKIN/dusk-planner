/**
 * Спільні інструменти для растрових сцен ("Літо", "Японія"): сітка 160×60 кольорів,
 * детермінований шум, змішування кольорів і склеювання пікселів у <rect>.
 */
import type { ReactElement } from 'react';

export const W = 160;
export const H = 60;

export type Grid = string[][];

/** Детермінований "випадковий" шум: однаковий при кожному запуску. */
export const hash = (x: number, y: number) => Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const toHex = (v: number[]) => '#' + v.map((n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('');
/** Змішати два кольори: t = 0 → a, t = 1 → b. */
export function mix(a: string, b: string, t: number): string {
  const A = hex(a);
  const B = hex(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
}
/** Колір градієнта за набором зупинок [позиція, колір]. */
export function ramp(stops: [number, string][], p: number): string {
  for (let i = 1; i < stops.length; i++) {
    if (p <= stops[i][0]) {
      const [p0, c0] = stops[i - 1];
      const [p1, c1] = stops[i];
      return mix(c0, c1, (p - p0) / (p1 - p0));
    }
  }
  return stops[stops.length - 1][1];
}

/** Склеює однакові пікселі в рядку в один <rect>. */
export function toRects(g: Grid): ReactElement[] {
  const rects: ReactElement[] = [];
  for (let y = 0; y < H; y++) {
    let start = 0;
    for (let x = 1; x <= W; x++) {
      if (x < W && g[y][x] === g[y][start]) continue;
      if (g[y][start]) rects.push(<rect key={`${y}-${start}`} x={start} y={y} width={x - start} height={1} fill={g[y][start]} />);
      start = x;
    }
  }
  return rects;
}


/** Порожня сітка для анімованого шару: '' — прозорий піксель. */
export const emptyGrid = (): Grid => Array.from({ length: H }, () => Array<string>(W).fill(''));
