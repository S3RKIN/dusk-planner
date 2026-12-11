/**
 * Текст, що редагується "на місці".
 * У звичайному стані — просто текст (без рамок полів вводу).
 * Клік або Enter → поле вводу; Enter / клік поза полем — зберегти, Esc — скасувати.
 * Для multiline: Enter — новий рядок, Ctrl/Cmd+Enter — зберегти.
 */
import { useState, type KeyboardEvent } from 'react';
import { IconPencil } from './icons';

interface Props {
  value: string;
  onSave: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  /** Порожнє значення не зберігається (для назв). */
  required?: boolean;
  /** Клас для тексту в режимі перегляду (розмір, шрифт). */
  className?: string;
  ariaLabel: string;
  /** Показувати олівець-підказку (у довгих списках краще вимкнути). */
  pencil?: boolean;
}

export function InlineText({ value, onSave, placeholder = '', multiline, required, className = '', ariaLabel, pencil = true }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const start = () => {
    setDraft(value);
    setEditing(true);
  };
  const commit = () => {
    const v = multiline ? draft.trimEnd() : draft.trim();
    if (v !== value && !(required && !v)) onSave(v);
    setEditing(false);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') setEditing(false);
    else if (e.key === 'Enter' && (!multiline || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      commit();
    }
  };

  if (editing) {
    const common = {
      className: `input inline-text__input ${className}`,
      autoFocus: true,
      value: draft,
      'aria-label': ariaLabel,
      onChange: (e: { target: { value: string } }) => setDraft(e.target.value),
      onBlur: commit,
      onKeyDown: onKey,
    };
    return multiline ? <textarea rows={Math.max(3, draft.split('\n').length)} {...common} /> : <input {...common} />;
  }

  return (
    <div
      role="button"
      tabIndex={0}
      className={`inline-text ${className}${value ? '' : ' inline-text--empty'}`}
      aria-label={`${ariaLabel}: змінити`}
      onClick={start}
      onKeyDown={(e) => e.key === 'Enter' && start()}
    >
      <span className="inline-text__value">{value || placeholder}</span>
      {pencil && (
        <span className="inline-text__pencil" aria-hidden>
          <IconPencil size={12} />
        </span>
      )}
    </div>
  );
}
