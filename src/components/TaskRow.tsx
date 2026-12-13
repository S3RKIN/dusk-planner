import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import './TaskRow.css';

interface Props {
  title: string;
  done: boolean;
  onToggle: () => void;
  /** 'HH:MM' або null — показується перед назвою. */
  time?: string | null;
  meta?: string;
  /** Кольорова мітка перед підписом (напр. колір проєкту). */
  metaColor?: string;
  /** Якщо задано — підпис стає посиланням (напр. на проєкт кроку). */
  metaHref?: string;
  actions?: ReactNode;
  /** Колір проєкту: рядок отримує кольорову смужку зліва й легкий фон цього кольору. */
  accent?: string;
  /** Дрібний рядок над назвою (напр. "Проєкт › батьківський крок"). */
  context?: string;
}

/** Піксельна галочка. Окремий компонент, щоб використовувати і в дереві кроків. */
export function Check({ title, done, onToggle }: { title: string; done: boolean; onToggle: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={done} aria-label={title} className="task-row__check" onClick={onToggle}>
      {done && (
        <svg width="12" height="12" viewBox="0 0 6 6" shapeRendering="crispEdges" aria-hidden>
          <path d="M0 3h1v1H0zM1 4h1v1H1zM2 3h1v1H2zM3 2h1v1H3zM4 1h1v1H4zM5 0h1v1H5z" style={{ fill: 'var(--on-accent)' }} />
        </svg>
      )}
    </button>
  );
}

/** Один рядок списку: галочка + назва + підпис + дії (з'являються при наведенні). */
export function TaskRow({ title, done, onToggle, time, meta, metaColor, metaHref, actions, accent, context }: Props) {
  return (
    <div
      className={`task-row${done ? ' task-row--done' : ''}${accent ? ' task-row--accent' : ''}`}
      style={accent ? ({ '--accent-row': accent } as CSSProperties) : undefined}
    >
      <Check title={title} done={done} onToggle={onToggle} />
      {time && <span className="task-row__time">{time}</span>}
      <span className="task-row__title">
        {context && <span className="task-row__context">{context}</span>}
        {title}
      </span>
      {meta &&
        (metaHref ? (
          <Link to={metaHref} className="task-row__meta task-row__meta--link" title="Відкрити проєкт">
            {metaColor && <i className="task-row__dot" style={{ background: metaColor }} />}
            {meta} →
          </Link>
        ) : (
          <span className="task-row__meta">
            {metaColor && <i className="task-row__dot" style={{ background: metaColor }} />}
            {meta}
          </span>
        ))}
      {actions && <span className="task-row__actions">{actions}</span>}
    </div>
  );
}
