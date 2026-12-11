/**
 * Згорнута форма додавання: у спокої — тихий рядок "+ Новий крок",
 * по кліку — сама форма. Форма отримує close(), щоб згорнутися після Esc чи "Скасувати".
 */
import { useState, type ReactNode } from 'react';
import { IconPlus } from './icons';

export function Expander({ label, children }: { label: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  if (open)
    return (
      <div className="expander" onKeyDown={(e) => e.key === 'Escape' && close()}>
        {children(close)}
      </div>
    );
  return (
    <button type="button" className="expander__trigger" onClick={() => setOpen(true)}>
      <IconPlus size={12} /> {label}
    </button>
  );
}
