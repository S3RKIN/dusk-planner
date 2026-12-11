import { notify } from '../lib/notify';
import { useQueryClient } from '@tanstack/react-query';
import { addDays, startOfISOWeek } from 'date-fns';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Page } from '../components/AppShell';
import { Expander } from '../components/Expander';
import { GoalRow, useWeekGoals } from '../components/Goals';
import { IconArrowToday, IconClose, IconLeft, IconPencil, IconRight, IconSun, IconTrash } from '../components/icons';
import { InlineText } from '../components/InlineText';
import { PixelSunset } from '../components/PixelSunset';
import { ProgressBar } from '../components/ProgressBar';
import { TaskRow } from '../components/TaskRow';
import { newId } from '../data';
import type { DayTemplate, ISODate, Task } from '../data/types';
import {
  useDayView,
  useRangeEntries,
  useDeleteTask,
  useSaveDayEntry,
  useSaveSteps,
  useSaveTask,
  useToggleItem,
} from '../hooks/usePlanner';
import { itemDate, resolveTemplate, type DayItem } from '../lib/dayList';
import { describeDays, formatLong, fromISODate, isPlanDate, shiftDate, toISODate, todayISO, WEEKDAYS, weekdayOf } from '../lib/dates';
import { weekStartOf } from '../lib/goals';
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
          <div className="section-title section-title--danger">Прострочені</div>
          <div className="card overdue-card">
            {view.overdue.map((item) => (
              <TaskRow
                key={item.id}
                title={item.title}
                done={false}
                time={item.time}
                meta={`${item.kind === 'step' ? item.project.title + ' · ' : ''}${formatLong(itemDate(item)!).split(', ')[1]}`}
                metaColor={item.kind === 'step' ? item.project.color : undefined}
                metaHref={item.kind === 'step' ? `/projects/${item.project.id}#step-${item.task.id}` : undefined}
                accent={item.kind === 'step' ? item.project.color : undefined}
                context={stepContext(item)}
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
          <DayRow
            key={item.id}
            item={item}
            onToggle={() => toggle.mutate({ item, done: !item.done })}
            onSaveTask={(task) => saveTask.mutate(task)}
            onDelete={() => deleteTask.mutate(item.id)}
            onUnplan={() => moveTo(item, null)}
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

      <WeekGoalsBlock date={date} />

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

/** Для підкроку — шлях батьківських кроків над назвою ("додати шаблони ›"). */
const stepContext = (i: DayItem) => (i.kind === 'step' && i.path.length ? `${i.path.join(' › ')} ›` : undefined);

/**
 * Рядок списку дня. Разову задачу можна змінити (олівець → чернетка: назва, час, дата);
 * повторювану — лише в шаблоні (інакше зміна зачепила б усі дні), тож олівець веде туди.
 */
function DayRow(props: { item: DayItem; onToggle: () => void; onSaveTask: (t: Task) => void; onDelete: () => void; onUnplan: () => void }) {
  const { item } = props;
  const [editing, setEditing] = useState(false);

  if (editing && item.kind === 'oneoff')
    return <TaskEditForm task={item.task} onSave={(t) => { props.onSaveTask(t); setEditing(false); }} onCancel={() => setEditing(false)} />;

  return (
    <TaskRow
      title={item.title}
      done={item.done}
      time={item.time}
      onToggle={props.onToggle}
      meta={item.kind === 'recurring' ? describeDays(item.task.days) : item.kind === 'step' ? item.project.title : 'разова'}
      metaColor={item.kind === 'step' ? item.project.color : undefined}
      metaHref={item.kind === 'step' ? `/projects/${item.project.id}#step-${item.task.id}` : undefined}
      accent={item.kind === 'step' ? item.project.color : undefined}
      context={stepContext(item)}
      actions={
        item.kind === 'recurring' ? (
          <Link className="btn btn-ghost btn-icon" to={`/templates/${item.task.templateId}`} aria-label="Змінити в шаблоні" title="Змінити в шаблоні">
            <IconPencil />
          </Link>
        ) : item.kind === 'oneoff' ? (
          <>
            <button className="btn btn-ghost btn-icon" aria-label="Змінити" title="Змінити: назва, час, дата" onClick={() => setEditing(true)}><IconPencil /></button>
            <ItemSecondaryAction item={item} onDelete={props.onDelete} onUnplan={props.onUnplan} />
          </>
        ) : (
          !isOccurrence(item) && <ItemSecondaryAction item={item} onDelete={props.onDelete} onUnplan={props.onUnplan} />
        )
      }
    />
  );
}

/** Чернетка разової задачі: зміни застосовуються лише кнопкою "Зберегти" (або Enter). */
function TaskEditForm({ task, onSave, onCancel }: { task: Task; onSave: (t: Task) => void; onCancel: () => void }) {
  const [title, setTitle] = useState(task.title);
  const [time, setTime] = useState(task.time ?? '');
  const [date, setDate] = useState(task.date);
  const valid = title.trim() !== '' && isPlanDate(date);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (valid) onSave({ ...task, title: title.trim(), time: time || null, date });
  };
  return (
    <form className="task-edit" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
      <div className="add-row" style={{ marginTop: 0 }}>
        <input className="input" autoFocus aria-label="Назва" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input className="input time-input" type="time" aria-label="Час (необов'язково)" value={time} onChange={(e) => setTime(e.target.value)} />
      </div>
      <div className="task-edit__row">
        <span className="label">Дата</span>
        <input className="input date-input" type="date" aria-label="Дата" min="2000-01-01" max="2100-12-31" value={date} onChange={(e) => setDate(e.target.value)} />
        <button type="button" className="btn btn-ghost" onClick={() => setDate(todayISO())}>Сьогодні</button>
        <button type="button" className="btn btn-ghost" onClick={() => setDate(shiftDate(todayISO(), 1))}>Завтра</button>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Скасувати</button>
        <button className="btn btn-primary" disabled={!valid}>Зберегти</button>
      </div>
    </form>
  );
}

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
            try {
              await seedExample();
            } catch (e) {
              notify(`Не вдалося додати приклад: ${e instanceof Error ? e.message : e}`);
            }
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
  const entries = useRangeEntries(days[0], days[6]).data ?? [];
  return (
    <>
      <div className="label" style={{ padding: '0 12px' }}>Цей тиждень</div>
      <div className="side-list">
        {days.map((d) => {
          // Для вибраного дня — фактичний шаблон зі списку дня; для інших — з урахуванням ручного вибору на ту дату.
          const t = d === props.date ? props.current : resolveTemplate(d, props.templates, entries.find((e) => e.date === d)).template;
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

/** Компактні цілі тижня, до якого належить відкритий день. Галочки й лічильники працюють і тут. */
function WeekGoalsBlock({ date }: { date: ISODate }) {
  const start = weekStartOf(date);
  const week = useWeekGoals(start);
  const href = start === weekStartOf(todayISO()) ? '/plans' : `/plans/week/${start}`; // /plans/:period/:start
  if (week.isLoading) return null;
  return (
    <>
      <div className="section-title section-title--split">
        <span>Цілі тижня</span>
        {week.goals.length > 0 && (
          <span className="label">
            досягнуто {week.summary.achieved}/{week.summary.total}
          </span>
        )}
      </div>
      <div className="card">
        {week.goals.length === 0 ? (
          <div className="empty" style={{ padding: '8px 0' }}>
            На цей тиждень цілей немає. <Link to={href}>Додати цілі →</Link>
          </div>
        ) : (
          <>
            {week.goals.map((g) => (
              <GoalRow key={g.id} goal={g} data={week} compact />
            ))}
            <Link to={href} className="btn btn-ghost goals-more">Усі цілі тижня →</Link>
          </>
        )}
      </div>
    </>
  );
}
