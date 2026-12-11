/**
 * Дашборд: сітка віджетів, які ти сам обираєш.
 *
 * Ключові рішення:
 *  - Віджет — це лише налаштування (WidgetConfig у jsonb). Усі числа обчислюються
 *    з наявних даних чистими функціями (lib/metrics.ts, lib/goals.ts) — нічого не дублюється.
 *  - Поки ти нічого не змінював, показується стандартний набір (DEFAULTS) — він не зберігається.
 *    Перша ж зміна зберігає весь набір, і далі він твій.
 *  - Звичайний режим — лише перегляд; кнопка "Налаштувати" показує дії над віджетами.
 */
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Page } from '../components/AppShell';
import { PERIOD_WORDS, periodHref } from '../components/Goals';
import { IconLeft, IconPencil, IconPlus, IconRight, IconTrash } from '../components/icons';
import { ProgressBar } from '../components/ProgressBar';
import { DragHandle, SortableGroup, useSortableItem } from '../components/Sortable';
import { arrayMove } from '@dnd-kit/sortable';
import { newId } from '../data';
import type { DashboardWidget, Goal, ISODate, MetricWindow, TemplateTask, WidgetConfig } from '../data/types';
import {
  useDayView,
  useDeleteWidget,
  useGoals,
  useProjects,
  useRangeCompletions,
  useRangeEntries,
  useSaveWidgets,
  useStepCompletions,
  useSteps,
  useTemplates,
  useTemplateTasks,
  useWidgets,
} from '../hooks/usePlanner';
import { formatLong, fromISODate, shiftDate, todayISO } from '../lib/dates';
import { goalProgress, goalsSummary, periodDates, periodElapsed, periodStartOf } from '../lib/goals';
import { dayRateSeries, streak, taskCount, windowRange, yearDays, yearStartOf, type PlanData } from '../lib/metrics';
import { taskGroups } from '../lib/taskGroups';
import { projectProgress } from '../lib/projectTree';
import './DashboardPage.css';

const pct = (r: number) => `${Math.round(r * 100)}%`;

const DEFAULTS: WidgetConfig[] = [
  { kind: 'period', period: 'year', showTime: true, showGoals: true },
  { kind: 'period', period: 'quarter', showTime: true, showGoals: true },
  { kind: 'period', period: 'month', showTime: true, showGoals: true },
  { kind: 'period', period: 'week', showTime: true, showGoals: true },
  { kind: 'period', period: 'day', showTime: true, showGoals: true },
  { kind: 'dayRate', window: 'last30' },
];

const WINDOW_LABEL: Record<MetricWindow, string> = {
  week: 'цього тижня',
  month: 'цього місяця',
  quarter: 'цього кварталу',
  year: 'цього року',
  last7: 'за 7 днів',
  last30: 'за 30 днів',
  last90: 'за 90 днів',
};

const KIND_LABEL: Record<WidgetConfig['kind'], string> = {
  period: 'Прогрес періоду',
  taskCount: 'Скільки разів виконано задачу',
  streak: 'Серія днів поспіль',
  dayRate: 'Виконання днів (графік)',
  project: 'Прогрес проєкту',
};

/** Усі дані, потрібні віджетам. Виконання — з запасом: рік і останні 90 днів (+ тиждень на межах). */
function useDashboardData(today: ISODate) {
  const yearStart = yearStartOf(today);
  const from = shiftDate([yearStart, shiftDate(today, -95)].sort()[0], -7);
  const to = shiftDate(yearStart, yearDays(yearStart) + 6);
  const templates = useTemplates();
  const templateTasks = useTemplateTasks();
  const completions = useRangeCompletions(from, to);
  const entries = useRangeEntries(from, to);
  const goals = useGoals();
  const projects = useProjects();
  const steps = useSteps();
  const stepCompletions = useStepCompletions();
  const day = useDayView(today);
  const qs = [templates, templateTasks, completions, entries, goals, projects, steps, stepCompletions];
  return {
    isLoading: qs.some((q) => q.isLoading) || day.isLoading,
    plan: { templates: templates.data ?? [], templateTasks: templateTasks.data ?? [], completions: completions.data ?? [], entries: entries.data ?? [] } as PlanData,
    goals: goals.data ?? [],
    projects: projects.data ?? [],
    steps: steps.data ?? [],
    stepCompletions: stepCompletions.data ?? [],
    dayView: day.view,
  };
}
type Data = ReturnType<typeof useDashboardData>;

export function DashboardPage() {
  const today = todayISO();
  const data = useDashboardData(today);
  const stored = useWidgets();
  const save = useSaveWidgets();
  const del = useDeleteWidget();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<{ id: string | null } | null>(null); // null id — новий віджет

  const saved = [...(stored.data ?? [])].sort((a, b) => a.sort - b.sort);
  const isDefault = saved.length === 0;
  const widgets: DashboardWidget[] = isDefault ? DEFAULTS.map((config, i) => ({ id: `default-${i}`, sort: i, config })) : saved;

  /** Зберегти новий список. Стандартний набір при першій зміні отримує справжні id. */
  const commit = (next: DashboardWidget[], removed?: string) => {
    const list = next.map((w, i) => ({ ...w, id: w.id.startsWith('default-') ? newId() : w.id, sort: i }));
    if (removed && !removed.startsWith('default-')) del.mutate(removed);
    save.mutate(list);
  };
  const move = (i: number, dir: -1 | 1) => {
    const next = [...widgets];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    commit(next);
  };

  if (data.isLoading || stored.isLoading) return <Page><p className="muted">Завантаження…</p></Page>;

  return (
    <Page>
      <div className="dash-head">
        <div>
          <h1 className="dash-title">Дашборд</h1>
          <div className="muted">{formatLong(today)}</div>
        </div>
        <div className="row">
          {editing && (
            <button className="btn" onClick={() => setForm({ id: null })}>
              <IconPlus size={12} /> Додати показник
            </button>
          )}
          <button className={`btn${editing ? ' btn-primary' : ''}`} onClick={() => { setEditing(!editing); setForm(null); }}>
            {editing ? 'Готово' : 'Налаштувати'}
          </button>
        </div>
      </div>

      {editing && isDefault && <div className="hint" style={{ marginBottom: 12 }}>Це стандартний набір. Після першої зміни він збережеться як твій.</div>}

      {form && (
        <WidgetForm
          initial={form.id ? widgets.find((w) => w.id === form.id)?.config : undefined}
          data={data}
          onSave={(config) => {
            const next = form.id
              ? widgets.map((w) => (w.id === form.id ? { ...w, config } : w))
              : [...widgets, { id: newId(), sort: widgets.length, config }];
            commit(next);
            setForm(null);
          }}
          onClose={() => setForm(null)}
        />
      )}

      <div className="dash-grid">
        <SortableGroup layout="grid" ids={widgets.map((w) => w.id)} onMove={(from, to) => commit(arrayMove(widgets, from, to))}>
          {widgets.map((w, i) => (
            <WidgetCard key={w.id} widget={w} editing={editing}>
              <Widget config={w.config} data={data} today={today} />
              {editing && (
                <div className="dash-widget__tools">
                  <button className="btn btn-ghost btn-icon" aria-label="Перемістити раніше" disabled={i === 0} onClick={() => move(i, -1)}><IconLeft /></button>
                  <button className="btn btn-ghost btn-icon" aria-label="Перемістити далі" disabled={i === widgets.length - 1} onClick={() => move(i, 1)}><IconRight /></button>
                  <button className="btn btn-ghost btn-icon" aria-label="Змінити показник" onClick={() => setForm({ id: w.id })}><IconPencil /></button>
                  <button className="btn btn-ghost btn-icon" aria-label="Прибрати показник" onClick={() => commit(widgets.filter((x) => x.id !== w.id), w.id)}><IconTrash /></button>
                </div>
              )}
            </WidgetCard>
          ))}
        </SortableGroup>
      </div>
      {widgets.length === 0 && <div className="empty">Немає показників. Натисни «Налаштувати» → «Додати показник».</div>}
    </Page>
  );
}

/** Картка віджета. У режимі налаштування її можна перетягнути за ручку. */
function WidgetCard({ widget, editing, children }: { widget: DashboardWidget; editing: boolean; children: ReactNode }) {
  const s = useSortableItem(widget.id);
  return (
    <div ref={s.setNodeRef} style={s.style} className={`dash-widget dash-widget--${widget.config.kind}${editing ? ' dash-widget--edit' : ''}`}>
      {editing && (
        <span className="dash-widget__drag">
          <DragHandle handle={s.handle} label="Перетягнути показник" />
        </span>
      )}
      {children}
    </div>
  );
}

/** Рендер одного віджета за його типом. */
function Widget({ config, data, today }: { config: WidgetConfig; data: Data; today: ISODate }) {
  switch (config.kind) {
    case 'period':
      return <PeriodWidget config={config} data={data} today={today} />;
    case 'taskCount': {
      const { from, to } = windowRange(config.window, today);
      const n = taskCount(config.taskIds, from, to, data.plan.completions);
      return (
        <>
          <WidgetLabel>{taskLabel(config.taskIds, data.plan.templateTasks)} · {WINDOW_LABEL[config.window]}</WidgetLabel>
          <div className="dash-big big-num">
            {n}
            {config.target && <small> / {config.target}</small>}
          </div>
          {config.target ? <ProgressBar value={n / config.target} label="Виконання мети" /> : <div className="dash-sub">разів</div>}
        </>
      );
    }
    case 'streak': {
      const s = streak(config.taskIds, today, data.plan);
      return (
        <>
          <WidgetLabel>Серія · {taskLabel(config.taskIds, data.plan.templateTasks)}</WidgetLabel>
          <div className="dash-big big-num">
            {s.current}
            <small> {plural(s.current, 'день', 'дні', 'днів')}</small>
          </div>
          <div className="dash-sub">найкраща: {s.best}</div>
        </>
      );
    }
    case 'dayRate':
      return <DayRateWidget window={config.window} data={data} today={today} />;
    case 'project': {
      const p = data.projects.find((x) => x.id === config.projectId);
      if (!p) return <WidgetLabel>Проєкт видалено</WidgetLabel>;
      const prog = projectProgress(data.steps.filter((s) => s.projectId === p.id), data.stepCompletions);
      return (
        <>
          <WidgetLabel>
            <i className="dash-swatch" style={{ background: p.color }} /> <Link to={`/projects/${p.id}`}>{p.title}</Link>
          </WidgetLabel>
          <div className="dash-big big-num">{Math.round(prog.ratio * 100)}<small>%</small></div>
          <ProgressBar value={prog.ratio} label={`Прогрес «${p.title}»`} />
          <div className="dash-sub">{prog.done} з {prog.total} дій</div>
        </>
      );
    }
  }
}

const WidgetLabel = ({ children }: { children: ReactNode }) => <div className="label dash-label">{children}</div>;

function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

const taskLabel = (ids: string[], tasks: TemplateTask[]) => tasks.find((t) => ids.includes(t.id))?.title ?? 'задачу видалено';

/**
 * Прогрес періоду: "минуло часу" і "цілі" — окремі рядки, кожен можна вимкнути.
 * Цілі: для дня — задачі дня; для тижня/місяця/кварталу — цілі періоду; для року — цілі всіх його кварталів.
 */
function PeriodWidget({ config, data, today }: { config: Extract<WidgetConfig, { kind: 'period' }>; data: Data; today: ISODate }) {
  const now = new Date();
  let title: string;
  let time: number;
  let goals: { achieved: number; total: number; ratio: number } | null = null;
  let goalsWord = 'цілі';
  let href: string | null = null;

  if (config.period === 'day') {
    title = 'Сьогодні';
    const midnight = fromISODate(today).getTime();
    time = Math.min(1, (now.getTime() - midnight) / 86_400_000);
    const v = data.dayView;
    goals = v ? { achieved: v.done, total: v.total, ratio: v.total ? v.done / v.total : 0 } : null;
    goalsWord = 'задачі';
    href = '/';
  } else if (config.period === 'year') {
    const start = yearStartOf(today);
    title = `Рік ${fromISODate(start).getFullYear()}`;
    time = periodElapsed(start, yearDays(start), now);
    const yearEnd = shiftDate(start, yearDays(start) - 1);
    const list = data.goals.filter((g) => g.period === 'quarter' && g.periodStart >= start && g.periodStart <= yearEnd);
    goals = summarize(list, data);
    goalsWord = 'цілі кварталів';
  } else {
    const p = config.period;
    const start = periodStartOf(p, today);
    title = PERIOD_WORDS[p].cap;
    time = periodElapsed(start, periodDates(p, start).length, now);
    goals = summarize(data.goals.filter((g) => g.period === p && g.periodStart === start), data);
    href = periodHref(p, start);
  }

  return (
    <>
      <WidgetLabel>{href ? <Link to={href}>{title}</Link> : title}</WidgetLabel>
      {config.showTime && (
        <div className="dash-row">
          <div className="row">
            <span className="dash-row__name">минуло часу</span>
            <b className="big-num">{pct(time)}</b>
          </div>
          <ProgressBar value={time} label={`${title}: минуло часу`} />
        </div>
      )}
      {config.showGoals && (
        <div className="dash-row">
          <div className="row">
            <span className="dash-row__name">{goalsWord}</span>
            <b className="big-num">{goals && goals.total ? `${goals.achieved}/${goals.total}` : '—'}</b>
          </div>
          <ProgressBar value={goals?.ratio ?? 0} label={`${title}: ${goalsWord}`} />
        </div>
      )}
    </>
  );
}

const summarize = (list: Goal[], data: Data) => goalsSummary(list.map((g) => goalProgress(g, data.plan.completions, data.goals)));

/** Середнє виконання повторюваних задач + стовпчики по днях (одна серія, без легенди; підказка при наведенні). */
function DayRateWidget({ window: w, data, today }: { window: 'last7' | 'last30' | 'last90'; data: Data; today: ISODate }) {
  const { from, to } = windowRange(w, today);
  const { points, average } = dayRateSeries(from, to, data.plan);
  const [hover, setHover] = useState<number | null>(null);
  const h = hover !== null ? points[hover] : null;
  return (
    <>
      <WidgetLabel>Виконання днів · {WINDOW_LABEL[w]}</WidgetLabel>
      <div className="dash-rate-head">
        <div className="dash-big big-num">{average === null ? '—' : Math.round(average * 100)}<small>{average === null ? '' : '%'}</small></div>
        <div className="dash-sub dash-rate-hover">
          {h
            ? `${formatLong(h.date).split(', ')[1]}: ${h.total ? `${h.done}/${h.total} · ${pct(h.ratio!)}` : 'немає задач'}`
            : 'у середньому за дні з повторюваними задачами'}
        </div>
      </div>
      <div className="dash-bars" role="img" aria-label={`Виконання по днях ${WINDOW_LABEL[w]}, середнє ${average === null ? 'немає' : pct(average)}`} onMouseLeave={() => setHover(null)}>
        {points.map((p, i) => (
          <span
            key={p.date}
            className={`dash-bar${p.ratio === null ? ' dash-bar--empty' : ''}${hover === i ? ' is-hover' : ''}${p.date === today ? ' is-today' : ''}`}
            onMouseEnter={() => setHover(i)}
            onClick={() => setHover(i)}
          >
            <i style={{ height: p.ratio === null ? undefined : `${Math.max(4, p.ratio * 100)}%` }} />
          </span>
        ))}
      </div>
      <div className="dash-axis">
        <span>{formatLong(from).split(', ')[1]}</span>
        <span>сьогодні</span>
      </div>
    </>
  );
}

/** Форма віджета: тип і його параметри. */
function WidgetForm({ initial, data, onSave, onClose }: { initial?: WidgetConfig; data: Data; onSave: (c: WidgetConfig) => void; onClose: () => void }) {
  const [kind, setKind] = useState<WidgetConfig['kind']>(initial?.kind ?? 'taskCount');
  const [period, setPeriod] = useState(initial?.kind === 'period' ? initial.period : 'month');
  const [showTime, setShowTime] = useState(initial?.kind === 'period' ? initial.showTime : true);
  const [showGoals, setShowGoals] = useState(initial?.kind === 'period' ? initial.showGoals : true);
  const groups = taskGroups(data.plan.templateTasks);
  const initIds = initial && (initial.kind === 'taskCount' || initial.kind === 'streak') ? initial.taskIds : [];
  const [task, setTask] = useState(groups.find((g) => g.ids.some((id) => initIds.includes(id)))?.title ?? '');
  const [win, setWin] = useState<MetricWindow>(initial?.kind === 'taskCount' ? initial.window : initial?.kind === 'dayRate' ? initial.window : 'month');
  const [target, setTarget] = useState(initial?.kind === 'taskCount' && initial.target ? String(initial.target) : '');
  const [projectId, setProjectId] = useState(initial?.kind === 'project' ? initial.projectId : (data.projects.find((p) => !p.archivedAt)?.id ?? ''));

  const group = groups.find((g) => g.title === task);
  const t = target ? Number(target) : null;
  const dayRateWin = win === 'last7' || win === 'last30' || win === 'last90' ? win : 'last30';
  const error =
    (kind === 'taskCount' || kind === 'streak') && !group ? 'Обери повторювану задачу' :
    kind === 'taskCount' && t !== null && !(Number.isInteger(t) && t > 0) ? 'Мета — ціле число більше 0' :
    kind === 'project' && !projectId ? 'Немає проєктів' :
    kind === 'period' && !showTime && !showGoals ? 'Увімкни хоча б один показник' : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (error) return;
    const c: WidgetConfig =
      kind === 'period' ? { kind, period, showTime, showGoals } :
      kind === 'taskCount' ? { kind, taskIds: group!.ids, window: win, target: t } :
      kind === 'streak' ? { kind, taskIds: group!.ids } :
      kind === 'dayRate' ? { kind, window: dayRateWin } :
      { kind, projectId };
    onSave(c);
  };

  return (
    <form className="card tt-edit dash-form" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="dash-form__grid">
        <label className="field">
          <span className="label">Показник</span>
          <select className="input" value={kind} onChange={(e) => setKind(e.target.value as WidgetConfig['kind'])}>
            {(Object.keys(KIND_LABEL) as WidgetConfig['kind'][]).map((k) => (
              <option key={k} value={k}>{KIND_LABEL[k]}</option>
            ))}
          </select>
        </label>

        {kind === 'period' && (
          <>
            <label className="field">
              <span className="label">Період</span>
              <select className="input" value={period} onChange={(e) => setPeriod(e.target.value as typeof period)}>
                <option value="year">Рік</option>
                <option value="quarter">Квартал</option>
                <option value="month">Місяць</option>
                <option value="week">Тиждень</option>
                <option value="day">День</option>
              </select>
            </label>
            <div className="field">
              <span className="label">Показувати</span>
              <div className="segmented">
                <button type="button" aria-pressed={showTime} onClick={() => setShowTime(!showTime)}>Минуло часу</button>
                <button type="button" aria-pressed={showGoals} onClick={() => setShowGoals(!showGoals)}>Цілі</button>
              </div>
            </div>
          </>
        )}

        {(kind === 'taskCount' || kind === 'streak') && (
          <label className="field">
            <span className="label">Задача</span>
            <select className="input" value={task} onChange={(e) => setTask(e.target.value)}>
              <option value="">— обери —</option>
              {groups.map((g) => <option key={g.title} value={g.title}>{g.title}</option>)}
            </select>
          </label>
        )}

        {(kind === 'taskCount' || kind === 'dayRate') && (
          <label className="field">
            <span className="label">За який час</span>
            <select className="input" value={kind === 'dayRate' ? dayRateWin : win} onChange={(e) => setWin(e.target.value as MetricWindow)}>
              {(Object.keys(WINDOW_LABEL) as MetricWindow[])
                .filter((x) => kind === 'taskCount' || x.startsWith('last'))
                .map((x) => <option key={x} value={x}>{WINDOW_LABEL[x]}</option>)}
            </select>
          </label>
        )}

        {kind === 'taskCount' && (
          <label className="field">
            <span className="label">Мета (необов'язково)</span>
            <input className="input dash-form__num" type="number" min={1} placeholder="—" value={target} onChange={(e) => setTarget(e.target.value)} />
          </label>
        )}

        {kind === 'project' && (
          <label className="field">
            <span className="label">Проєкт</span>
            <select className="input" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              {data.projects.filter((p) => !p.archivedAt).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </label>
        )}
      </div>
      <div className="hint">
        {kind === 'period' && 'Минулий час і цілі — незалежні: кожен можна вимкнути.'}
        {kind === 'taskCount' && 'Рахує галочки повторюваної задачі (з усіх шаблонів, де вона є під цією назвою).'}
        {kind === 'streak' && 'Скільки запланованих днів поспіль задачу виконано. Дні, коли вона не запланована, серію не переривають.'}
        {kind === 'dayRate' && 'Середня частка виконаних повторюваних задач по днях і графік.'}
        {kind === 'project' && 'Відсоток виконаних дій проєкту.'}
      </div>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        {error && <span className="hint warn" style={{ marginRight: 'auto' }}>{error}</span>}
        <button type="button" className="btn btn-ghost" onClick={onClose}>Скасувати</button>
        <button className="btn btn-primary" disabled={Boolean(error)}>{initial ? 'Зберегти' : 'Додати'}</button>
      </div>
    </form>
  );
}

