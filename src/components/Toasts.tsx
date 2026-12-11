import { useEffect, useState } from 'react';
import { dismiss, subscribe, type Toast } from '../lib/notify';
import { IconClose } from './icons';

/** Стос повідомлень унизу екрана. */
export function Toasts() {
  const [list, setList] = useState<Toast[]>([]);
  useEffect(() => subscribe(setList), []);
  if (!list.length) return null;
  return (
    <div className="toasts" role="status" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className="toast">
          <span>{t.text}</span>
          <button className="btn btn-ghost btn-icon" aria-label="Закрити" onClick={() => dismiss(t.id)}>
            <IconClose />
          </button>
        </div>
      ))}
    </div>
  );
}
