import { useQueryClient } from '@tanstack/react-query';
import { addDays, startOfISOWeek } from 'date-fns';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Page } from '../components/AppShell';
import { Expander } from '../components/Expander';
import { IconArrowToday, IconClose, IconLeft, IconRight, IconSun, IconTrash } from '../components/icons';
import { InlineText } from '../components/InlineText';
import { PixelSunset } from '../components/PixelSunset';
import { ProgressBar } from '../components/ProgressBar';
import { TaskRow } from '../components/TaskRow';
import { newId } from '../data';
import type { DayTemplate, ISODate } from '../data/types';
import {
  useDayView,
  useDeleteTask,
  useSaveDayEntry,
  useSaveSteps,
  useSaveTask,
  useToggleItem,
} from '../hooks/usePlanner';
import { itemDate, resolveTemplate, type DayItem } from '../lib/dayList';
import { describeDays, formatLong, fromISODate, shiftDate, toISODate, todayISO, WEEKDAYS, weekdayOf } from '../lib/dates';
import { seedExample } from '../lib/seed';
import './TodayPage.css';

/** "Сьогодні" / "Вчора" / "Завтра" або назва дня тижня. */
function dayTitle(date: ISODate, today: ISODate): string {
  if (date === today) return 'Сьогодні';
  if (date === shiftDate(today, -1)) return 'Вчора';
  if (date === shiftDate(today, 1)) return 'Завтра';
  return formatLong(date).split(',')[0];
}

export function TodayPage() {
  // Дата береться з URL (/day/2026-12-11), тож будь-який день можна відкрити посиланням.
  const params = useParams();
  const today = todayISO();
  const date: ISODate = params.date ?? today;
  const navigate = useNavigate();
  const go = (d: ISODate) => navigate(d === today ? '/' : `/day/${d}`);

  const { view, isLoading, error, templates } = useDayView(date);
  const toggle = useToggleItem(date);
  const saveTask = useSaveTask();
  const deleteTask = useDeleteTask();
  const saveEntry = useSaveDayEntry();
  const saveSteps = useSaveSteps();

  /** Перенести разову задачу або крок проєкту на іншу дату (null — зняти крок з плану). */
  const moveTo = (item: DayItem, to: ISODate | null) => {
    if (item.kind === 'oneoff' && to) saveTask.mutate({ ...item.task, date: to });
    if (item.kind === 'step') saveSteps.mutate([{ ...item.task, plannedDate: to }]);
  };

  if (error) return <Page><p className="error">Помилка завантаження: {String(error.message)}</p></Page>;
  if (isLoading || !view) return <Page><p className="muted">Завантаження…</p></Page>;

  const pct = view.total ? view.done / view.total : 0;
  // Поточний стан DayEntry; при зміні шаблону чи нотатки перезаписуємо одне з полів.
  const entry = { date, templateId: view.templateOverridden ? (view.template?.id ?? null) : null, note: view.note };

  return (
    <Page hideSidebarOnMobile sidebar={<WeekSidebar date={date} today={today} templates={templates} current={view.template} onPick={go} />}>
      {/* ── Банер дня ── */}
      <section className="hero">
        <PixelSunset className="hero__bg" />
        <div>
          <div className="hero__chips">
            <span className="status-chip">
              <i style={{ background: view.template?.color ?? 'var(--text-faint)' }} />
              {WEEKDAYS[weekdayOf(date) - 1].short} · {view.template?.name ?? 'без шаблону'}
              {view.templateOverridden && ' · вручну'}
            </span>
            <span className="label">{view.total ? `виконано ${view.done}/${view.total}` : 'немає задач'}</span>
          </div>
          <h1 className="hero__title">{dayTitle(date, today)}</h1>
          <div className="hero__subtitle">{formatLong(date)}</div>
        </div>

        <div className="hero__bottom">
          <div className="hero__progress">
            <div className="row">
              <span className="label">Прогрес дня</span>
              <b className="big-num">{Math.round(pct * 100)}<small>%</small></b>
            </div>
            <ProgressBar value={pct} label="Прогрес дня" />
          </div>
          <div className="hero__controls">
            <label className="picker">
              <span className="label">Шаблон</span>
              <select
                value={view.templateOverridden && view.template ? view.template.id : ''}
                onChange={(e) =>
                  saveEntry.mutate({ ...entry, templateId: e.target.value || null })
                }
              >
                <option value="">Авто · {resolveTemplate(date, templates, undefined).template?.name ?? 'немає'}</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </label>
            <div className="datenav">
              <button className="btn btn-icon" onClick={() => go(shiftDate(date, -1))} aria-label="Попередній день"><IconLeft /></button>
              <button className="btn" onClick={() => go(today)} disabled={date === today} title="До сьогодні"><IconArrowToday /></button>
              <button className="btn btn-icon" onClick={() => go(shiftDate(date, 1))} aria-label="Наступний день"><IconRight /></button>
            </div>
          </div>
        </div>
      </section>

      {templates.length === 0 && <FirstRun />}

      {/* ── Прострочені (лише на сьогодні) ── */}
      {view.overdue.length > 0 && (
        <>
          <div className="section-title">Прострочені</div>
          <div className="card overdue-card">
            {view.overdue.map((item) => (
              <TaskRow
                key={item.id}
                title={item.title}
                done={false}
                time={item.time}
                meta={`${item.kind === 'step' ? item.project.title + ' · ' : ''}${formatLong(itemDate(item)!).split(', ')[1]}`}
                metaColor={item.kind === 'step' ? item.project.color : undefined}
                metaHref={item.kind === 'step' ? `/projects/${item.project.id}#step-${item.id}` : undefined}
                onToggle={() => toggle.mutate({ item, done: true })}
                actions={
                  // дати з розкладу фіксовані — їх можна лише відмітити (виконання запишеться на ту дату)
                  !isOccurrence(item) && (
                    <>
                      <button className="btn btn-ghost" onClick={() => moveTo(item, today)}>на сьогодні</button>
                      <ItemSecondaryAction item={item} onDelete={() => deleteTask.mutate(item.id)} onUnplan={() => moveTo(item, null)} />
                    </>
                  )
                }
              />
            ))}
          </div>
        </>
      )}

      {/* ── Список дня ── */}
      <div className="section-title"><IconSun /> Задачі дня</div>
      <div className="card">
        {view.items.length === 0 && (
          <div className="empty">
            {view.template ? 'На цей день у шаблоні немає задач.' : 'Для цього дня немає шаблону.'}{' '}
            <Link to={view.template ? `/templates/${view.template.id}` : '/templates'}>Налаштувати</Link>
          </div>
        )}
        {view.items.map((item) => (
          <TaskRow
            key={item.id}
            title={item.title}
            done={item.done}
            time={item.time}
            onToggle={() => toggle.mutate({ item, done: !item.done })}
            meta={item.kind === 'recurring' ? describeDays(item.task.days) : item.kind === 'step' ? item.project.title : 'разова'}
            metaColor={item.kind === 'step' ? item.project.color : undefined}
                metaHref={item.kind === 'step' ? `/projects/${item.project.id}#step-${item.id}` : undefined}
            actions={
              item.kind !== 'recurring' && !isOccurrence(item) && (
                <ItemSecondaryAction item={item} onDelete={() => deleteTask.mutate(item.id)} onUnplan={() => moveTo(item, null)} />
              )
            }
          />
        ))}
        <Expander label="Разова задача на цей день">
          {(close) => (
            <AddTaskForm
              onClose={close}
              onAdd={(title, time) => saveTask.mutate({ id: newId(), date, title, time, doneAt: null, sort: view.items.length })}
            />
          )}
        </Expander>
      </div>

      {/* ── Нотатка дня ── */}
      <div className="section-title">Нотатка</div>
      <div className="card">
        <InlineText
          key={date /* новий день — новий стан редактора */}
          ariaLabel="Нотатка дня"
          multiline
          placeholder="Додати нотатку: думки, підсумок дня…"
          value={view.note}
          onSave={(note) => saveEntry.mutate({ ...entry, note })}
        />
      </div>
    </Page>
  );
}

const isOccurrence = (i: DayItem) => i.kind === 'step' && i.occurrence !== null;

/** Друга дія рядка: разову задачу — видалити, крок проєкту — зняти з плану (сам крок лишається в проєкті). */
function ItemSecondaryAction({ item, onDelete, onUnplan }: { item: DayItem; onDelete: () => void; onUnplan: () => void }) {
  if (item.kind === 'step')
    return (
      <button className="btn btn-ghost btn-icon" aria-label="Зняти з плану" title="Зняти з плану (крок лишиться в проєкті)" onClick={onUnplan}>
        <IconClose />
      </button>
    );
  return (
    <button className="btn btn-ghost btn-icon" aria-label="Видалити" onClick={onDelete}>
      <IconTrash />
    </button>
  );
}

/** Форма разової задачі. Після додавання лишається відкритою для наступної; Esc чи × — закрити. */
function AddTaskForm({ onAdd, onClose }: { onAdd: (title: string, time: string | null) => void; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [time, setTime] = useState(''); // '' = без часу
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    onAdd(t, time || null);
    setTitle('');
    setTime('');
  };
  return (
    <form className="add-row" style={{ marginTop: 0 }} onSubmit={submit}>
      <input className="input" autoFocus placeholder="Разова задача на цей день…" value={title} onChange={(e) => setTitle(e.target.value)} />
      <input className="input time-input" type="time" aria-label="Час (необов'язково)" value={time} onChange={(e) => setTime(e.target.value)} />
      <button className="btn btn-primary" disabled={!title.trim()}>Додати</button>
      <button type="button" className="btn btn-ghost btn-icon" aria-label="Закрити" onClick={onClose}><IconClose /></button>
    </form>
  );
}

function FirstRun() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="card-head"><h3>Почнімо</h3></div>
      <p className="muted" style={{ marginTop: 0 }}>
        Шаблон дня — це набір повторюваних задач, що застосовується в обрані дні тижня (наприклад, «Будні» і «Вихідні»).
      </p>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <Link to="/templates" className="btn btn-primary">Створити свій шаблон</Link>
        <button
          className="btn"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await seedExample();
            await qc.invalidateQueries();
            setBusy(false);
          }}
        >
          Додати приклад: Будні + Вихідні
        </button>
      </div>
    </div>
  );
}

/** Бічна панель: дні поточного тижня (Пн–Нд) з кольором шаблону. */
function WeekSidebar(props: {
  date: ISODate;
  today: ISODate;
  templates: DayTemplate[];
  current: DayTemplate | null;
  onPick: (d: ISODate) => void;
}) {
  const monday = startOfISOWeek(fromISODate(props.date));
  const days = Array.from({ length: 7 }, (_, i) => toISODate(addDays(monday, i)));
  return (
    <>
      <div className="label" style={{ padding: '0 12px' }}>Цей тиждень</div>
      <div className="side-list">
        {days.map((d) => {
          // Для вибраного дня беремо фактичний шаблон (з урахуванням ручного вибору),
          // для інших — автоматичний за днем тижня.
          const t = d === props.date ? props.current : resolveTemplate(d, props.templates, undefined).template;
          return (
            <button
              key={d}
              className={`side-item week-day${d === props.date ? ' active' : ''}${d === props.today ? ' is-today' : ''}`}
              onClick={() => props.onPick(d)}
            >
              <span className="week-day__num" style={{ background: t?.color ?? 'var(--surface)' }}>
                {fromISODate(d).getDate()}
              </span>
              <span>
                <div className="side-item__title">{WEEKDAYS[weekdayOf(d) - 1].short}</div>
                <div className="side-item__sub">{t?.name ?? 'без шаблону'}</div>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
