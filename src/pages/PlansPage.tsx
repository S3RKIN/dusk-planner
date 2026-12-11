/**
 * Вкладка "Плани" — поки що перегляд тижня: цілі, два незалежні показники
 * (досягнуті цілі й скільки часу тижня минуло) і дні тижня.
 * URL /plans/week/2026-12-07 — будь-який тиждень відкривається посиланням.
 */
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Page } from '../components/AppShell';
import { Expander } from '../components/Expander';
import { GoalForm, GoalRow, useWeekGoals } from '../components/Goals';
import { IconArrowToday, IconLeft, IconRight } from '../components/icons';
import { ProgressBar } from '../components/ProgressBar';
import { useRangeCompletions, useSaveGoal, useTemplates, useTemplateTasks } from '../hooks/usePlanner';
import { resolveTemplate, taskOccursOn } from '../lib/dayList';
import { formatLong, fromISODate, isPlanDate, shiftDate, todayISO, WEEKDAYS, weekdayOf } from '../lib/dates';
import { periodElapsed, weekNumber, weekStartOf } from '../lib/goals';
import './PlansPage.css';

const pct = (r: number) => `${Math.round(r * 100)}%`;

/** "7 – 13 грудня" або "28 грудня – 3 січня". */
function weekRangeLabel(start: string, end: string): string {
  const [d1, m1] = formatLong(start).split(', ')[1].split(' ');
  const [d2, m2] = formatLong(end).split(', ')[1].split(' ');
  return m1 === m2 ? `${d1} – ${d2} ${m2}` : `${d1} ${m1} – ${d2} ${m2}`;
}

export function PlansPage() {
  const params = useParams();
  const navigate = useNavigate();
  const today = todayISO();
  const thisWeek = weekStartOf(today);
  const start = params.start && isPlanDate(params.start) ? weekStartOf(params.start) : thisWeek;
  const go = (s: string) => navigate(s === thisWeek ? '/plans' : `/plans/week/${s}`);

  const week = useWeekGoals(start);
  const save = useSaveGoal();
  const end = week.dates[6];
  const elapsed = periodElapsed(start, 7);
  const label = start === thisWeek ? 'Цей тиждень' : start === shiftDate(thisWeek, -7) ? 'Минулий тиждень' : start === shiftDate(thisWeek, 7) ? 'Наступний тиждень' : `Тиждень ${weekNumber(start)}`;

  if (week.isLoading) return <Page><p className="muted">Завантаження…</p></Page>;

  return (
    <Page>
      <section className="card week-head">
        <div className="week-head__title">
          <span className="label">Тиждень {weekNumber(start)} · {fromISODate(start).getFullYear()}</span>
          <h1>{label}</h1>
          <div className="muted">{weekRangeLabel(start, end)}</div>
        </div>
        <div className="week-head__stats">
          {/* Два незалежні показники: цілі не залежать від часу, і навпаки */}
          <div className="week-stat">
            <div className="row">
              <span className="label">Цілі</span>
              <b className="big-num">{week.summary.total ? `${week.summary.achieved}/${week.summary.total}` : '—'}</b>
            </div>
            <ProgressBar value={week.summary.ratio} label="Досягнуті цілі тижня" />
          </div>
          <div className="week-stat">
            <div className="row">
              <span className="label">Минуло часу</span>
              <b className="big-num">{pct(elapsed)}</b>
            </div>
            <ProgressBar value={elapsed} label="Скільки тижня минуло" />
          </div>
        </div>
        <div className="datenav week-head__nav">
          <button className="btn btn-icon" onClick={() => go(shiftDate(start, -7))} aria-label="Попередній тиждень"><IconLeft /></button>
          <button className="btn" onClick={() => go(thisWeek)} disabled={start === thisWeek} title="До цього тижня"><IconArrowToday /></button>
          <button className="btn btn-icon" onClick={() => go(shiftDate(start, 7))} aria-label="Наступний тиждень"><IconRight /></button>
        </div>
      </section>

      <div className="section-title">Цілі тижня</div>
      <div className="card">
        {week.goals.length === 0 && (
          <div className="empty">
            Цілі — це те, чого хочеш досягти за тиждень: «3 тренування», «прочитати 5 розділів», «закінчити дизайн сайту».
          </div>
        )}
        {week.goals.map((g) => (
          <GoalRow key={g.id} goal={g} week={week} />
        ))}
        <Expander label="Нова ціль">
          {(close) => (
            <GoalForm
              periodStart={start}
              sort={week.goals.length}
              templateTasks={week.templateTasks}
              onSave={(g) => save.mutate(g)}
              onClose={close}
            />
          )}
        </Expander>
      </div>

      <div className="section-title">Дні</div>
      <WeekDays dates={week.dates} today={today} />
    </Page>
  );
}

/** 7 плиток днів: шаблон і скільки повторюваних задач відмічено. Клік відкриває день. */
function WeekDays({ dates, today }: { dates: string[]; today: string }) {
  const templates = useTemplates().data ?? [];
  const tasks = useTemplateTasks().data ?? [];
  const completions = useRangeCompletions(dates[0], dates[6]).data ?? [];
  return (
    <div className="week-days">
      {dates.map((d) => {
        // Ручний вибір шаблону на день тут не враховується — показуємо шаблон за днем тижня.
        const t = resolveTemplate(d, templates, undefined).template;
        const dayTasks = t ? tasks.filter((x) => x.templateId === t.id && taskOccursOn(x, d)) : [];
        const ids = new Set(dayTasks.map((x) => x.id));
        const done = completions.filter((c) => c.date === d && ids.has(c.templateTaskId)).length;
        const ratio = dayTasks.length ? done / dayTasks.length : 0;
        return (
          <Link key={d} to={d === today ? '/' : `/day/${d}`} className={`week-day-tile${d === today ? ' is-today' : ''}${d < today ? ' is-past' : ''}`}>
            <span className="week-day-tile__head">
              <span className="label">{WEEKDAYS[weekdayOf(d) - 1].short}</span>
              <b>{fromISODate(d).getDate()}</b>
            </span>
            <span className="week-day-tile__tpl">
              <i style={{ background: t?.color ?? 'var(--text-faint)' }} />
              {t?.name ?? 'без шаблону'}
            </span>
            <ProgressBar value={ratio} label={`Повторювані задачі ${d}`} />
            <span className="week-day-tile__count">{dayTasks.length ? `${done}/${dayTasks.length}` : '—'}</span>
          </Link>
        );
      })}
    </div>
  );
}
