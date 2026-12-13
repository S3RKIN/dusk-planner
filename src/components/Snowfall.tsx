import { useEffect, useRef } from 'react';

/**
 * Сніг поверх інтерфейсу: один <canvas> на весь екран, що не перехоплює кліків.
 * Чому canvas, а не сотні <div>: одна поверхня, яку браузер перемальовує дешево.
 * Щоб не їсти батарею: ~25 кадрів/с, пауза у фоновій вкладці, а якщо в системі
 * увімкнено "зменшити рух" — сніг не показується зовсім.
 */
interface Flake {
  x: number;
  y: number;
  r: number; // розмір "пікселя" сніжинки
  vy: number; // швидкість падіння
  phase: number; // для легкого погойдування
  a: number; // прозорість (дальні сніжинки блідіші)
}

export function Snowfall() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];

    const make = (anyY: boolean): Flake => {
      const depth = Math.random(); // 0 — далеко, 1 — близько
      return {
        x: Math.random() * w,
        y: anyY ? Math.random() * h : -4,
        r: depth > 0.75 ? 3 : 2,
        vy: 0.25 + depth * 0.7,
        phase: Math.random() * Math.PI * 2,
        a: 0.25 + depth * 0.5,
      };
    };

    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      // кількість залежить від площі екрана: на телефоні менше
      const count = Math.round(Math.min(90, (w * h) / 16000));
      flakes = Array.from({ length: count }, () => make(true));
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let last = 0;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (t - last < 40) return; // ~25 кадрів/с вистачає для повільного снігу
      const dt = last ? Math.min(3, (t - last) / 16.7) : 1;
      last = t;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#eef6ff';
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.phase += 0.02 * dt;
        const x = f.x + Math.sin(f.phase) * 6;
        if (f.y > h + 4) Object.assign(f, make(false));
        ctx.globalAlpha = f.a;
        // квадратні сніжинки — у піксельному стилі застосунку
        ctx.fillRect(Math.round(x), Math.round(f.y), f.r, f.r);
      }
    };
    raf = requestAnimationFrame(frame);

    // у фоновій вкладці браузер і так гальмує requestAnimationFrame, але зупиняємо явно
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={ref} className="snowfall" aria-hidden />;
}
