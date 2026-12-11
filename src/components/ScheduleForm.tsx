/**
 * Форма розкладу кроку: кількість разів АБО кінцева дата, дні тижня, час, дата старту.
 * Як і інші форми — чернетка в локальному стані, застосовується кнопкою "Зберегти".
 * Внизу живий підсумок: скільки дат вийде і коли перша/остання.
 */
import { useState, type FormEvent } from 'react';
import type { StepCompletion, StepSchedule, Weekday } from '../data/types';
import { formatLong, isPlanDate, todayISO } from '../lib/dates';
import { buildSeries } from '../lib/schedule';
import { RecurrenceEditor } from './Recurrence';

const short = (d: string) => formatLong(d).split(', ')[1];

export function ScheduleForm(props: {
  initial: StepSchedule | null;
  /** Виконання цього кроку — щоб підсумок враховував уже зроблене. */
  completions: StepCompletion[];
  onSave: (s: StepSchedule) => void;
  onRemove?: () => void;
  onCancel: () => void;
}) {
  const today = todayISO();
  const init = props.initial;
  // Якщо вже є виконання, нове правило за замовчуванням діє від сьогодні:
  // зроблене до цієї дати лишиться зарахованим, перерахуються лише майбутні дати.
  const defaultStart = init ? (props.completions.length && init.startDate < today ? today : init.startDate) : today;

  const [mode, setMode] = useState<'count' | 'until'>(init?.endDate ? 'until' : 'count');
  const [count, setCount] = useState(String(init?.count ?? 10));
  const [endDate, setEndDate] = useState(init?.endDate ?? '');
  const [days, setDays] = useState<Weekday[] | null>(init?.days ?? null);
  const [time, setTime] = useState(init?.time ?? '');
  const [startDate, setStartDate] = useState(defaultStart);

  const n = Number(count);
  const draft: StepSchedule = {
    startDate,
    days,
    time: time || null,
    count: mode === 'count' ? n : null,
    endDate: mode === 'until' ? endDate : null,
  };
  const error =
    !isPlanDate(startDate) ? 'Вкажи дату старту.'
    : days !== null && days.length === 0 ? 'Обери хоча б один день тижня.'
    : mode === 'count' && !(Number.isInteger(n) && n >= 1 && n <= 999) ? 'Кількість — від 1 до 999.'
    : mode === 'until' && !(isPlanDate(endDate) && endDate >= startDate) ? 'Кінцева дата має бути не раніше старту.'
    : null;
  const series = error ? null : buildSeries(draft, props.completions);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!error && series?.dates.length) props.onSave(draft);
  };

  return (
    <form className="tt-edit schedule-form" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && props.onCancel()}>
      <div className="schedule-form__grid">
        <label className="field">
          <span className="label">Скільки</span>
          <div className="row">
            <div className="segmented">
              <button type="button" aria-pressed={mode === 'count'} onClick={() => setMode('count')}>Разів</button>
              <button type="button" aria-pressed={mode === 'until'} onClick={() => setMode('until')}>До дати</button>
            </div>
            {mode === 'count' ? (
              <input className="input schedule-form__num" type="number" min={1} max={999} aria-label="Кількість разів" value={count} onChange={(e) => setCount(e.target.value)} />
            ) : (
              <input className="input schedule-form__date" type="date" aria-label="Кінцева дата" min="2000-01-01" max="2100-12-31" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            )}
          </div>
        </label>
        <label className="field">
          <span className="label">Починаючи з</span>
          <input className="input schedule-form__date" type="date" aria-label="Дата старту" min="2000-01-01" max="2100-12-31" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </label>
        <label className="field">
          <span className="label">Час</span>
          <input className="input time-input" type="time" aria-label="Час (необов'язково)" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
      </div>
      <div className="field">
        <span className="label">Дні</span>
        <RecurrenceEditor days={days} onChange={setDays} />
      </div>

      <div className={`hint${error ? ' warn' : ''}`}>
        {error ??
          (series && series.dates.length
            ? `${series.dates.length} дат: ${short(series.dates[0])} → ${short(series.dates[series.dates.length - 1])}` +
              (series.done.size ? ` · уже виконано ${series.done.size}` : '')
            : 'За цим правилом не виходить жодної дати.')}
      </div>
      {props.completions.length > 0 && init && (
        <div className="hint">Виконання до дати старту зберігаються; перераховуються лише дати від неї.</div>
      )}

      <div className="row" style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        {props.onRemove && (
          <button type="button" className="btn btn-ghost" style={{ marginRight: 'auto' }} onClick={props.onRemove}>
            Прибрати розклад
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={props.onCancel}>Скасувати</button>
        <button className="btn btn-primary" disabled={!!error || !series?.dates.length}>Зберегти</button>
      </div>
    </form>
  );
}
