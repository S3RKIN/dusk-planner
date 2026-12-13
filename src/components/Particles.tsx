import { useEffect, useRef } from 'react';

/**
 * Частинки поверх інтерфейсу: сніг, осіннє листя, пелюстки сакури.
 * Один <canvas> на весь екран, що не перехоплює кліків (pointer-events: none).
 * Чому canvas, а не сотні <div>: одна поверхня, яку браузер перемальовує дешево.
 * Щоб не їсти батарею: ~25 кадрів/с, пауза у фоновій вкладці, а якщо в системі
 * увімкнено "зменшити рух" — частинок немає зовсім.
 */
export type ParticleKind = 'snow' | 'leaves' | 'petals' | 'rain' | 'fireflies' | 'embers' | 'spores' | 'bubbles' | 'sageLeaves' | 'stardust';

interface Look {
  colors: string[];
  /** скільки частинок на 16 000 px² екрана */
  density: number;
  max: number;
  speed: [number, number]; // падіння: від найдальших до найближчих
  sway: number; // наскільки гойдає вбік, px
  drift: number; // постійний знос вбік (вітер), px за кадр
  flutter: boolean; // листок/пелюстка обертається — малюємо то широким, то вузьким
  streak?: boolean; // крапля дощу: тонкий косий штрих, довжина залежить від швидкості
  glow?: boolean; // світлячок: не падає, а блукає й повільно блимає
  rise?: boolean; // іскра: летить угору, мерехтить і згасає з висотою
  size: [number, number]; // розмір "пікселя": далекі / близькі
}

const LOOKS: Record<ParticleKind, Look> = {
  snow: { colors: ['#eef6ff'], density: 1, max: 90, speed: [0.25, 0.95], sway: 6, drift: 0, flutter: false, size: [2, 3] },
  leaves: { colors: ['#ffb600', '#ffaa00', '#ff9100', '#ff7900', '#ff6000', '#ffd24d'], density: 0.5, max: 45, speed: [0.45, 1.1], sway: 18, drift: 0.25, flutter: true, size: [3, 4] },
  rain: { colors: ['#a9d6e5', '#89c2d9', '#c8e7f2'], density: 3, max: 200, speed: [9, 16], sway: 0, drift: -2.2, flutter: false, streak: true, size: [1, 1] },
  fireflies: { colors: ['#f5c400', '#c6e03a', '#ffb800'], density: 0.35, max: 34, speed: [0, 0], sway: 0, drift: 0, flutter: false, glow: true, size: [3, 4] },
  embers: { colors: ['#fca311', '#ffb703', '#ff7b00', '#ffd166'], density: 0.45, max: 40, speed: [0.35, 0.9], sway: 10, drift: 0.1, flutter: false, rise: true, size: [2, 3] },
  spores: { colors: ['#7ff5e6', '#17c3b2', '#c18ef0', '#9b4dca'], density: 0.5, max: 45, speed: [0.12, 0.4], sway: 16, drift: 0.05, flutter: false, rise: true, size: [2, 3] },
  bubbles: { colors: ['#bff7f2', '#8fe3e8', '#d9f6ff'], density: 0.4, max: 36, speed: [0.5, 1.3], sway: 4, drift: 0, flutter: false, rise: true, size: [2, 3] },
  sageLeaves: { colors: ['#84a98c', '#52796f', '#a7c4a0', '#cad2c5'], density: 0.35, max: 30, speed: [0.35, 0.8], sway: 18, drift: 0.2, flutter: true, size: [3, 4] },
  stardust: { colors: ['#ffcbf2', '#c0fdff', '#deaaff', '#fff3a8'], density: 0.35, max: 30, speed: [0.2, 0.5], sway: 10, drift: 0.05, flutter: false, glow: true, size: [2, 3] },
  petals: { colors: ['#ff8fab', '#fb6f92', '#ffb3c6', '#ff9fb8'], density: 0.6, max: 55, speed: [0.3, 0.8], sway: 22, drift: 0.35, flutter: true, size: [3, 4] },
};

interface P {
  x: number;
  y: number;
  r: number; // розмір "пікселя"
  vy: number;
  phase: number; // для погойдування
  spin: number; // швидкість "обертання" листка
  a: number; // прозорість (дальні блідіші)
  color: string;
}

export function Particles({ kind }: { kind: ParticleKind }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const look = LOOKS[kind];
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    let w = 0;
    let h = 0;
    let list: P[] = [];

    const make = (anyY: boolean): P => {
      const depth = Math.random(); // 0 — далеко, 1 — близько
      return {
        x: Math.random() * (w + 80), // з запасом праворуч: дощ іде навскіс ліворуч
        y: anyY ? Math.random() * h : look.rise ? h + 8 : -8,
        r: depth > 0.6 ? look.size[1] : look.size[0],
        vy: look.speed[0] + depth * (look.speed[1] - look.speed[0]),
        phase: Math.random() * Math.PI * 2,
        spin: 0.04 + Math.random() * 0.08,
        a: (kind === 'snow' ? 0.25 : kind === 'rain' ? 0.1 : 0.55) + depth * (kind === 'rain' ? 0.25 : 0.45),
        color: look.colors[Math.floor(Math.random() * look.colors.length)],
      };
    };

    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      // кількість залежить від площі екрана: на телефоні менше
      const count = Math.round(Math.min(look.max, ((w * h) / 16000) * look.density));
      list = Array.from({ length: count }, () => make(true));
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let last = 0;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      // повільному снігу й листю вистачає ~25 кадрів/с; швидкий дощ на такій частоті "стрибає" — йому ~50
      if (t - last < (look.streak ? 20 : 40)) return;
      const dt = last ? Math.min(3, (t - last) / 16.7) : 1;
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (const p of list) {
        if (look.glow) {
          // світлячок: повільно кружляє (два синуси з різними частотами дають "випадкову" траєкторію)
          p.phase += 0.015 * dt;
          p.x += Math.sin(p.phase * 1.3 + p.spin * 40) * 0.35 * dt;
          p.y += (Math.cos(p.phase * 0.9 + p.spin * 70) * 0.25 - 0.03) * dt;
          if (p.x < -10) p.x = w + 10;
          if (p.x > w + 10) p.x = -10;
          if (p.y < -10) p.y = h + 10;
          if (p.y > h + 10) p.y = -10;
          // блимання: яскраво — згасає — пауза; у кожного свій ритм
          const blink = Math.max(0, Math.sin(p.phase * 3 + p.spin * 90));
          const x = Math.round(p.x);
          const y = Math.round(p.y);
          // м'яке сяйво довкола (два квадрати: ширший і блідіший + вужчий)
          ctx.fillStyle = '#ffd84d';
          ctx.globalAlpha = blink * 0.18;
          ctx.fillRect(x - p.r * 1.5, y - p.r * 1.5, p.r * 4, p.r * 4);
          ctx.globalAlpha = blink * 0.32;
          ctx.fillRect(x - p.r * 0.5, y - p.r * 0.5, p.r * 2, p.r * 2);
          // темніша облямівка — щоб світлячка було видно й на світлому фоні
          ctx.fillStyle = '#6b5a10';
          ctx.globalAlpha = 0.15 + blink * 0.35;
          ctx.fillRect(x - 1, y - 1, p.r + 2, p.r + 2);
          // яскрава серцевинка
          ctx.fillStyle = p.color;
          ctx.globalAlpha = 0.35 + blink * 0.65;
          ctx.fillRect(x, y, p.r, p.r);
          continue;
        }
        p.y += (look.rise ? -p.vy : p.vy) * dt;
        p.x += look.drift * dt;
        p.phase += 0.02 * dt;
        if (p.y > h + 8 || p.y < -8 || p.x > w + 20 || p.x < -40) Object.assign(p, make(false));
        const x = Math.round(p.x + Math.sin(p.phase) * look.sway);
        const y = Math.round(p.y);
        // іскра тьмяніє, піднімаючись, і мерехтить
        ctx.globalAlpha = look.rise ? p.a * Math.min(1, (p.y / h) * 1.4) * (0.6 + 0.4 * Math.abs(Math.sin(p.phase * 7 + p.spin * 50))) : p.a;
        ctx.fillStyle = p.color;
        if (look.streak) {
          // штрих уздовж напрямку руху: голова краплі в (x, y), "хвіст" тягнеться назад —
          // вгору і проти вітру. Так нахил штриха збігається з напрямком падіння.
          const len = p.vy * 1.6;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - look.drift * (len / p.vy), y - len);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1;
          ctx.stroke();
          continue;
        }
        if (!look.flutter) {
          ctx.fillRect(x, y, p.r, p.r); // квадратна сніжинка — у піксельному стилі
          continue;
        }
        // листок/пелюстка: ширина "дихає" — так здається, що він крутиться в повітрі
        const turn = Math.abs(Math.sin(p.phase * 2 + p.spin * t * 0.05));
        const lw = Math.max(1, Math.round(p.r * 2 * turn));
        ctx.fillRect(x - (lw >> 1), y, lw, p.r);
        ctx.fillRect(x - (lw >> 1) + (p.spin > 0.08 ? 1 : 0), y + p.r, Math.max(1, lw - 1), 1); // кінчик
      }
    };
    raf = requestAnimationFrame(frame);

    // у фоновій вкладці зупиняємо явно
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
  }, [kind]);

  return <canvas ref={ref} className="particles" aria-hidden />;
}
