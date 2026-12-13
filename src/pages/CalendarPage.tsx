/**
 * Календар: сітка місяця. У кожному дні — колір шаблону, виконання "3/5" і кілька
 * пунктів (разові задачі й кроки проєктів — першими). Клік по дню відкриває його
 * список праворуч (на телефоні — під сіткою), де можна ставити галочки.
 */
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Page } from '../components/AppShell';
import { IconArrowToday, IconLeft, IconRight } from '../components/icons';
import { ProgressBar } from '../components/ProgressBar';
import { TaskRow } from '../components/TaskRow';
import type { ISODate } from '../data/types';
import {
  useAllTasks,
  useProjects,
  useRangeCompletions,
  useRangeEntries,
  useStepCompletions,
  useSteps,
  useTemplateTasks,
  useTemplates,
  useToggleItem,
} from '../hooks/usePlanner';
import { buildMonth, monthGrid, monthStartOf, shiftMonth, type CalendarDay } from '../lib/calendar';
import { describeDays, formatLong, fromISODate, isPlanDate, todayISO, WEEKDAYS } from '../lib/dates';
import { weekNumber } from '../lib/goals';
import './CalendarPage.css';

const MONTHS = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
const MAX_IN_CELL = 3;

export function CalendarPage() {
  const today = todayISO();
  const params = useParams();
  const navigate = useNavigate();
  const month = params.month && isPlanDate(`${params.month}-01`) ? `${params.month}-01` : monthStartOf(today);
  const go = (m: ISODate) => navigate(m === monthStartOf(today) ? '/calendar' : `/calendar/${m.slice(0, 7)}`);
  const [picked, setPicked] = useState<ISODate | null>(null);

  const grid = monthGrid(month);
  const from = grid[0];
  const to = grid[grid.length - 1];
  const templates = useTemplates();
  const templateTasks = useTemplateTasks();
  const completions = useRangeCompletions(from, to);
  const entries = useRangeEntries(from, to);
  const tasks = useAllTasks();
  const projects = useProjects();
  const steps = useSteps();
  const stepCompletions = useStepCompletions();
  const all = [templates, templateTasks, completions, entries, tasks, projects, steps, stepCompletions];

  if (all.some((q) => q.isLoading)) return <Page><p className="muted">Завантаження…</p></Page>;

  const days = buildMonth(month, {
    today,
    templates: templates.data ?? [],
    templateTasks: templateTasks.data ?? [],
    completions: completions.data ?? [],
    tasks: tasks.data ?? [],
    entries: entries.data ?? [],
    projects: projects.data ?? [],
    steps: steps.data ?? [],
    stepCompletions: stepCompletions.data ?? [],
  });
  // обраний день: якщо не обрано або він з іншого місяця — сьогодні або 1-ше число
  const inGrid = (d: ISODate | null) => d !== null && days.some((x) => x.date === d && x.inMonth);
  const selected = inGrid(picked) ? picked! : inGrid(today) ? today : month;
  const sel = days.find((d) => d.date === selected)!;

  const d = fromISODate(month);
  const weeks = Array.from({ length: 6 }, (_, w) => days.slice(w * 7, w * 7 + 7));
  const isCurrent = month === monthStartOf(today);

  return (
    <Page>
      <section className="card cal-head">
        <div>
          <span className="label">Календар</span>
          <h1>
            {MONTHS[d.getMonth()]} {d.getFullYear()}
          </h1>
        </div>
        <Link className="btn btn-ghost" to={`/plans/month/${month}`}>
          Цілі місяця →
        </Link>
        <div className="datenav">
          <button className="btn btn-icon" onClick={() => go(shiftMonth(month, -1))} aria-label="Попередній місяць"><IconLeft /></button>
          <button className="btn" onClick={() => go(monthStartOf(today))} disabled={isCurrent} title="До поточного місяця"><IconArrowToday /></button>
          <button className="btn btn-icon" onClick={() => go(shiftMonth(month, 1))} aria-label="Наступний місяць"><IconRight /></button>
        </div>
      </section>

      <div className="cal-layout">
        <section className="card cal">
          <div className="cal__row cal__row--head">
            <span className="cal__wk label">тиж</span>
            {WEEKDAYS.map((w) => (
              <span key={w.value} className="label cal__dow">{w.short}</span>
            ))}
          </div>
          {weeks.map((week) => (
            <div className="cal__row" key={week[0].date}>
              <Link className="cal__wk label" to={`/plans/week/${week[0].date}`} title="Цілі тижня">
                {weekNumber(week[0].date)}
              </Link>
              {week.map((day) => (
                <DayCell key={day.date} day={day} today={today} selected={day.date === selected} onPick={() => setPicked(day.date)} />
              ))}
            </div>
          ))}
        </section>

        <DayPanel day={sel} today={today} />
      </div>
    </Page>
  );
}

function DayCell({ day, today, selected, onPick }: { day: CalendarDay; today: ISODate; selected: boolean; onPick: () => void }) {
  const { view } = day;
  const past = day.date < today;
  const allDone = view.total > 0 && view.done === view.total;
  // пропущене підсвічуємо, лише якщо день частково відмічено: повністю порожні минулі дні —
  // це часто дні до початку користування планером, тому вони просто тьмяні
  const missed = past && view.done > 0 && view.total > view.done;
  const cls = ['cal__day', !day.inMonth && 'is-out', day.date === today && 'is-today', selected && 'is-selected', past && 'is-past']
    .filter(Boolean)
    .join(' ');
  return (
    <button className={cls} onClick={onPick} aria-pressed={selected} aria-label={`${formatLong(day.date)}: виконано ${view.done} з ${view.total}`}>
      <span className="cal__top">
        <span className="cal__num">{fromISODate(day.date).getDate()}</span>
        {view.total > 0 && (
          <span className={`cal__count${allDone ? ' is-done' : missed ? ' is-missed' : ''}`}>
            {view.done}/{view.total}
          </span>
        )}
      </span>
      {view.template && <span className="cal__tpl" style={{ background: view.template.color }} title={view.template.name} />}
      <span className="cal__items">
        {day.highlights.slice(0, MAX_IN_CELL).map((i) => (
          <span key={i.id} className={`cal__item${i.done ? ' is-done' : ''}`} style={i.kind === 'step' ? { borderColor: i.project.color } : undefined}>
            {i.title}
          </span>
        ))}
        {day.highlights.length > MAX_IN_CELL && <span className="cal__more">+{day.highlights.length - MAX_IN_CELL}</span>}
      </span>
      {/* на телефоні замість назв — крапки */}
      <span className="cal__dots" aria-hidden>
        {day.highlights.slice(0, 4).map((i) => (
          <i key={i.id} className={i.done ? 'is-done' : ''} style={i.kind === 'step' ? { background: i.project.color } : undefined} />
        ))}
      </span>
    </button>
  );
}

function DayPanel({ day, today }: { day: CalendarDay; today: ISODate }) {
  const toggle = useToggleItem(day.date);
  const { view } = day;
  return (
    <section className="card cal-panel">
      <span className="label">{day.date === today ? 'Сьогодні' : view.template ? view.template.name : 'Без шаблону'}</span>
      <h3>{formatLong(day.date)}</h3>
      <Link className="btn cal-panel__open" to={day.date === today ? '/' : `/day/${day.date}`}>
        Відкрити день →
      </Link>
      {view.total > 0 && <ProgressBar value={view.done / view.total} label="Виконання дня" />}
      {view.items.length === 0 ? (
        <p className="muted">На цей день нічого не заплановано.</p>
      ) : (
        <div className="stack cal-panel__list">
          {view.items.map((item) => (
            <TaskRow
              key={item.id}
              title={item.title}
              done={item.done}
              time={item.time}
              onToggle={() => toggle.mutate({ item, done: !item.done })}
              meta={item.kind === 'recurring' ? describeDays(item.task.days) : item.kind === 'step' ? item.project.title : 'разова'}
              metaColor={item.kind === 'step' ? item.project.color : undefined}
              accent={item.kind === 'step' ? item.project.color : undefined}
            />
          ))}
        </div>
      )}
    </section>
  );
}
