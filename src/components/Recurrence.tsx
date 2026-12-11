/** Вибір днів тижня і правила "щодня / обрані дні" — спільне для шаблонів і розкладу кроків. */
import type { Weekday } from '../data/types';
import { WEEKDAYS } from '../lib/dates';

export function DayChips({ value, onToggle }: { value: Weekday[]; onToggle: (d: Weekday) => void }) {
  return (
    <div className="chips">
      {WEEKDAYS.map((w) => (
        <button key={w.value} type="button" className="chip" aria-pressed={value.includes(w.value)} onClick={() => onToggle(w.value)}>
          {w.short}
        </button>
      ))}
    </div>
  );
}

/** Правило повторення: "щодня" (days = null) або "обрані дні". */
export function RecurrenceEditor({ days, onChange }: { days: Weekday[] | null; onChange: (d: Weekday[] | null) => void }) {
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="segmented">
        <button type="button" aria-pressed={days === null} onClick={() => onChange(null)}>Щодня</button>
        <button type="button" aria-pressed={days !== null} onClick={() => onChange(days ?? [])}>Обрані дні</button>
      </div>
      {days !== null && (
        <DayChips
          value={days}
          onToggle={(d) => onChange(days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort())}
        />
      )}
    </div>
  );
}

