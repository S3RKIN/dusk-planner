import { useState } from 'react';
import { familyOf, setTheme, THEME_FAMILIES, useTheme } from '../lib/theme';
import { PixelSunset } from './PixelSunset';

/**
 * Вибір теми, згрупований у сім'ї: "Захід", "Зима", "Осінь"...
 * Згорнута сім'я — один рядок із кольорами й кількістю варіантів.
 * Розгорнута показує картки всіх її тем з маленьким прев'ю пейзажу шапки.
 * Спершу розгорнута сім'я поточної теми, щоб одразу було видно, що обрано.
 */
/** "2 варіанти", "5 варіантів" — українська множина. */
const variants = (n: number) => `${n} ${n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'варіанти' : 'варіантів'}`;

export function ThemePicker() {
  const { theme } = useTheme();
  const [open, setOpen] = useState<string | null>(() => familyOf(theme).key);

  return (
    <div className="theme-families">
      {THEME_FAMILIES.map((f) => {
        const isOpen = open === f.key;
        const chosen = f.themes.find((t) => t.id === theme);
        return (
          <div key={f.key} className="theme-family" data-open={isOpen || undefined}>
            <button type="button" className="theme-family__head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : f.key)}>
              <span className="theme-family__swatches">
                {f.themes[0].swatches.map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
              </span>
              <b>{f.name}</b>
              <span className="muted">
                {chosen ? `обрано: ${chosen.name}` : f.themes.length > 1 ? variants(f.themes.length) : f.themes[0].hint}
              </span>
              <span className="theme-family__chevron" aria-hidden>
                ›
              </span>
            </button>
            {isOpen && (
              <div className="theme-grid" role="radiogroup" aria-label={`Теми: ${f.name}`}>
                {f.themes.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={theme === t.id}
                    className="theme-card"
                    onClick={() => setTheme({ theme: t.id })}
                  >
                    {/* прев'ю: той самий пейзаж, що в шапці дня, у кольорах цієї теми */}
                    <span className="theme-card__preview" data-theme={t.id}>
                      <PixelSunset theme={t.id} />
                    </span>
                    <b>{t.name}</b>
                    <span className="muted">{t.hint}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
