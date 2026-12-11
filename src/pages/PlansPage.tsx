/**
 * Вкладка "Плани": цілі на квартал, місяць і тиждень.
 * URL: /plans (цей тиждень), /plans/week/2026-12-07, /plans/month/2026-12-01, /plans/quarter/2026-10-01.
 *
 * На кожному рівні: два незалежні показники (досягнуті цілі й скільки часу минуло),
 * цілі періоду і плитки рівня нижче (місяці кварталу → тижні місяця → дні тижня).
 */
import { format } from 'date-fns';
import { uk } from 'date-fns/locale';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Page } from '../components/AppShell';
import { Expander } from '../components/Expander';
import { reorder, SortableGroup } from '../components/Sortable';
import { GoalForm, GoalRow, PERIOD_WORDS, periodHref, usePeriodGoals, type PeriodGoals } from '../components/Goals';
import { IconArrowToday, IconLeft, IconRight } from '../components/icons';
import { ProgressBar } from '../components/ProgressBar';
import type { GoalPeriod, ISODate } from '../data/types';
import { useRangeCompletions, useRangeEntries, useSaveGoal, useTemplates, useTemplateTasks } from '../hooks/usePlanner';
import { resolveTemplate } from '../lib/dayList';
import { scheduledTasks } from '../lib/metrics';
import { formatLong, fromISODate, isPlanDate, todayISO, WEEKDAYS, weekdayOf } from '../lib/dates';
import { goalProgress, goalsSummary, parentPeriodStart, periodDates, periodElapsed, periodStartOf, shiftPeriod, subPeriods, weekNumber } from '../lib/goals';
import './PlansPage.css';

const PERIODS: GoalPeriod[] = ['quarter', 'month', 'week'];
const pct = (r: number) => `${Math.round(r * 100)}%`;

/** "7 – 13 грудня" або "28 грудня – 3 січня". */
function rangeLabel(start: ISODate, end: ISODate): string {
  const [d1, m1] = formatLong(start).split(', ')[1].split(' ');
  const [d2, m2] = formatLong(end).split(', ')[1].split(' ');
  return m1 === m2 ? `${d1} – ${d2} ${m2}` : `${d1} ${m1} – ${d2} ${m2}`;
}
const monthName = (start: ISODate) => format(fromISODate(start), 'LLLL', { locale: uk }); // "грудень"
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const quarterNo = (start: ISODate) => Math.floor(fromISODate(start).getMonth() / 3) + 1;

/** Назва періоду: "Цей тиждень", "Грудень 2026", "Q4 2026". */
function periodTitle(period: GoalPeriod, start: ISODate, today: ISODate): string {
  const cur = periodStartOf(period, today);
  const rel = start === cur ? 0 : start === shiftPeriod(period, cur, -1) ? -1 : start === shiftPeriod(period, cur, 1) ? 1 : null;
  if (period === 'week') {
    if (rel === 0) return 'Цей тиждень';
    if (rel === -1) return 'Минулий тиждень';
    if (rel === 1) return 'Наступний тиждень';
    return `Тиждень ${weekNumber(start)}`;
  }
  const year = fromISODate(start).getFullYear();
  return period === 'month' ? `${cap(monthName(start))} ${year}` : `Q${quarterNo(start)} ${year}`;
}

export function PlansPage() {
  const params = useParams();
  const navigate = useNavigate();
  const today = todayISO();
  const period: GoalPeriod = params.period === 'month' || params.period === 'quarter' ? params.period : 'week';
  const start = params.start && isPlanDate(params.start) ? periodStartOf(period, params.start) : periodStartOf(period, today);
  const go = (p: GoalPeriod, s: ISODate) => navigate(p === 'week' && s === periodStartOf('week', today) ? '/plans' : periodHref(p, s));

  const data = usePeriodGoals(period, start);
  const save = useSaveGoal();
  const dates = data.dates;
  const end = dates[dates.length - 1];
  const elapsed = periodElapsed(start, dates.length);
  const cur = periodStartOf(period, today);
  const words = PERIOD_WORDS[period];

  // Перемикач рівня: відкриваємо той період, що містить поточний (або сьогодні, якщо дивимось поточний).
  const anchor = start <= today && today <= end ? today : start;

  const sub =
    period === 'week'
      ? `Тиждень ${weekNumber(start)} · ${rangeLabel(start, end)}`
      : period === 'month'
        ? rangeLabel(start, end)
        : `${cap(monthName(start))} – ${monthName(shiftPeriod('month', start, 2))}`;

  const up = parentPeriodStart(period, start);

  if (data.isLoading) return <Page><p className="muted">Завантаження…</p></Page>;

  return (
    <Page>
      <div className="segmented plans-switch" role="tablist" aria-label="Рівень плану">
        {PERIODS.map((p) => (
          <button key={p} role="tab" aria-pressed={p === period} aria-selected={p === period} onClick={() => go(p, periodStartOf(p, anchor))}>
            {PERIOD_WORDS[p].cap}
          </button>
        ))}
      </div>

      <section className="card week-head">
        <div className="week-head__title">
          <span className="label">
            {words.cap}
            {up && (
              <>
                {' · '}
                <Link to={periodHref(period === 'week' ? 'month' : 'quarter', up)}>
                  {period === 'week' ? cap(monthName(up)) : `Q${quarterNo(up)}`} {fromISODate(up).getFullYear()} ↑
                </Link>
              </>
            )}
          </span>
          <h1>{periodTitle(period, start, today)}</h1>
          <div className="muted">{sub}</div>
        </div>
        <div className="week-head__stats">
          {/* Два незалежні показники: цілі не залежать від часу, і навпаки */}
          <div className="week-stat">
            <div className="row">
              <span className="label">Цілі</span>
              <b className="big-num">{data.summary.total ? `${data.summary.achieved}/${data.summary.total}` : '—'}</b>
            </div>
            <ProgressBar value={data.summary.ratio} label={`Досягнуті цілі ${words.gen}`} />
          </div>
          <div className="week-stat">
            <div className="row">
              <span className="label">Минуло часу</span>
              <b className="big-num">{pct(elapsed)}</b>
            </div>
            <ProgressBar value={elapsed} label={`Скільки ${words.gen} минуло`} />
          </div>
        </div>
        <div className="datenav week-head__nav">
          <button className="btn btn-icon" onClick={() => go(period, shiftPeriod(period, start, -1))} aria-label={`Попередній ${words.nom}`}><IconLeft /></button>
          <button className="btn" onClick={() => go(period, cur)} disabled={start === cur} title={`До поточного: ${words.nom}`}><IconArrowToday /></button>
          <button className="btn btn-icon" onClick={() => go(period, shiftPeriod(period, start, 1))} aria-label={`Наступний ${words.nom}`}><IconRight /></button>
        </div>
      </section>

      <div className="section-title">Цілі {words.gen}</div>
      <div className="card">
        {data.goals.length === 0 && <div className="empty">{EMPTY[period]}</div>}
        <SortableGroup ids={data.goals.map((g) => g.id)} onMove={(from, to) => reorder(data.goals, from, to).forEach((g) => save.mutate(g))}>
          {data.goals.map((g) => (
            <GoalRow key={g.id} goal={g} data={data} sortable />
          ))}
        </SortableGroup>
        <Expander label="Нова ціль">
          {(close) => (
            <GoalForm
              period={period}
              periodStart={start}
              sort={data.goals.length}
              templateTasks={data.templateTasks}
              parentGoals={data.parentGoals}
              onSave={(g) => save.mutate(g)}
              onClose={close}
            />
          )}
        </Expander>
      </div>

      {period === 'week' ? (
        <>
          <div className="section-title">Дні</div>
          <WeekDays dates={dates} today={today} />
        </>
      ) : (
        <>
          <div className="section-title">{period === 'month' ? 'Тижні місяця' : 'Місяці кварталу'}</div>
          <SubPeriods data={data} today={today} />
        </>
      )}
    </Page>
  );
}

const EMPTY: Record<GoalPeriod, string> = {
  week: 'Цілі — це те, чого хочеш досягти за тиждень: «3 тренування», «прочитати 5 розділів», «закінчити дизайн сайту».',
  month: 'Цілі місяця — більші кроки: «запустити сайт», «20 тренувань». Цілі тижнів можна прив\'язати до них, і прогрес порахується сам.',
  quarter: 'Цілі кварталу — головні результати на 3 місяці. До них прив\'язуються цілі місяців.',
};

/** Плитки рівня нижче: тижні місяця або місяці кварталу — з прогресом їхніх цілей. */
function SubPeriods({ data, today }: { data: PeriodGoals; today: ISODate }) {
  const child: GoalPeriod = data.period === 'quarter' ? 'month' : 'week';
  return (
    <div className={`sub-periods sub-periods--${child}`}>
      {subPeriods(data.period, data.start).map((s) => {
        const ds = periodDates(child, s);
        const goals = data.all.filter((g) => g.period === child && g.periodStart === s);
        const sum = goalsSummary(goals.map((g) => goalProgress(g, data.completions, data.all)));
        const isCur = ds[0] <= today && today <= ds[ds.length - 1];
        return (
          <Link key={s} to={periodHref(child, s)} className={`week-day-tile${isCur ? ' is-today' : ''}${ds[ds.length - 1] < today ? ' is-past' : ''}`}>
            <span className="week-day-tile__head">
              <span className="label">{child === 'week' ? `Тиждень ${weekNumber(s)}` : cap(monthName(s))}</span>
            </span>
            <span className="week-day-tile__tpl">{child === 'week' ? rangeLabel(s, ds[6]) : `${ds.length} днів`}</span>
            <ProgressBar value={sum.ratio} label={`Цілі ${s}`} />
            <span className="week-day-tile__count">{sum.total ? `цілі ${sum.achieved}/${sum.total}` : 'без цілей'}</span>
            {goals.length > 0 && (
              <ul className="sub-periods__goals">
                {goals.slice(0, 4).map((g) => (
                  <li key={g.id}>{g.title}</li>
                ))}
                {goals.length > 4 && <li>ще {goals.length - 4}…</li>}
              </ul>
            )}
          </Link>
        );
      })}
    </div>
  );
}

/** 7 плиток днів: шаблон і скільки повторюваних задач відмічено. Клік відкриває день. */
function WeekDays({ dates, today }: { dates: string[]; today: string }) {
  const templates = useTemplates().data ?? [];
  const tasks = useTemplateTasks().data ?? [];
  const completions = useRangeCompletions(dates[0], dates[6]).data ?? [];
  const entries = useRangeEntries(dates[0], dates[6]).data ?? [];
  const plan = { templates, templateTasks: tasks, completions, entries };
  return (
    <div className="week-days">
      {dates.map((d) => {
        // Шаблон дня — з урахуванням ручного вибору на цю дату.
        const t = resolveTemplate(d, templates, entries.find((e) => e.date === d)).template;
        const dayTasks = scheduledTasks(d, plan);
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
