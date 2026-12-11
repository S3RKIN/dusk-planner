/**
 * Цілі тижня: хук з даними й прогресом, рядок цілі та форма.
 * Використовується і на вкладці "Плани", і в компактному блоці на "Сьогодні".
 */
import { useState, type FormEvent } from 'react';
import { newId } from '../data';
import type { Goal, GoalKind, ISODate, TemplateTask } from '../data/types';
import { useDeleteGoal, useGoals, useRangeCompletions, useSaveGoal, useTemplateTasks } from '../hooks/usePlanner';
import { shiftDate, todayISO } from '../lib/dates';

const shiftWeek = (start: ISODate) => shiftDate(start, 7);
import { carryGoal, goalProgress, goalsSummary, weekDates, weekStartOf, type GoalProgress } from '../lib/goals';
import { IconClose, IconPencil, IconRepeat, IconRight, IconTrash } from './icons';
import { InlineText } from './InlineText';
import { ProgressBar } from './ProgressBar';
import { Check } from './TaskRow';
import './Goals.css';

/** Усе, що потрібно для показу цілей одного тижня. */
export function useWeekGoals(start: ISODate) {
  const dates = weekDates(start);
  const goalsQ = useGoals();
  const completionsQ = useRangeCompletions(dates[0], dates[6]);
  const templateTasks = useTemplateTasks();
  const all = goalsQ.data ?? [];
  const goals = all.filter((g) => g.period === 'week' && g.periodStart === start).sort((a, b) => a.sort - b.sort);
  const progress = new Map(goals.map((g) => [g.id, goalProgress(g, completionsQ.data ?? [], dates)]));
  return {
    isLoading: goalsQ.isLoading || completionsQ.isLoading || templateTasks.isLoading,
    goals,
    progress,
    summary: goalsSummary([...progress.values()]),
    /** id цілей, які вже перенесли далі (щоб показати "перенесено" і не переносити двічі). */
    carried: new Set(all.map((g) => g.carriedFrom).filter((x): x is string => x !== null)),
    templateTasks: templateTasks.data ?? [],
    dates,
    /** Порядковий номер для цілі, перенесеної на наступний тиждень (у кінець його списку). */
    nextWeekSort: all.filter((g) => g.period === 'week' && g.periodStart === shiftWeek(start)).length,
  };
}

type WeekGoals = ReturnType<typeof useWeekGoals>;

const KIND_LABEL: Record<GoalKind, string> = { check: 'Галочка', counter: 'Лічильник', recurring: 'З повторюваної задачі' };

/** Рядок цілі. compact — без дій редагування (для блоку на "Сьогодні"). */
export function GoalRow({ goal, week, compact }: { goal: Goal; week: WeekGoals; compact?: boolean }) {
  const save = useSaveGoal();
  const del = useDeleteGoal();
  const [editing, setEditing] = useState(false);
  const p: GoalProgress = week.progress.get(goal.id)!;
  const past = weekDates(goal.periodStart)[6] < todayISO();
  const carried = week.carried.has(goal.id);

  if (editing)
    return (
      <GoalForm
        initial={goal}
        templateTasks={week.templateTasks}
        onSave={(g) => {
          save.mutate(g);
          setEditing(false);
        }}
        onClose={() => setEditing(false)}
      />
    );

  const taskTitle = goal.kind === 'recurring' ? week.templateTasks.find((t) => goal.templateTaskIds.includes(t.id))?.title : undefined;
  const status = p.achieved ? 'досягнуто' : carried ? 'перенесено на наступний тиждень' : past ? 'не досягнута' : null;

  return (
    <div className={`goal${p.achieved ? ' goal--done' : ''}${past && !p.achieved ? ' goal--missed' : ''}`}>
      <div className="goal__lead">
        {goal.kind === 'check' ? (
          <Check title={goal.title} done={p.achieved} onToggle={() => save.mutate({ ...goal, doneAt: goal.doneAt ? null : new Date().toISOString() })} />
        ) : goal.kind === 'recurring' ? (
          <span className="goal__auto" title="Рахується автоматично з галочок у днях">
            <IconRepeat size={14} />
          </span>
        ) : (
          <span className="goal__auto goal__auto--counter">{p.done}</span>
        )}
      </div>

      <div className="goal__body">
        {compact ? (
          <span className="goal__title">{goal.title}</span>
        ) : (
          <InlineText className="goal__title" ariaLabel="Назва цілі" required pencil={false} value={goal.title} onSave={(title) => save.mutate({ ...goal, title })} />
        )}
        <div className="goal__sub">
          {goal.kind === 'recurring' && <span>авто: {taskTitle ?? 'задачу видалено'}</span>}
          {goal.kind === 'counter' && <span>лічильник</span>}
          {goal.carriedFrom && <span>з минулого тижня</span>}
          {status && <span className={`goal__status goal__status--${p.achieved ? 'ok' : 'miss'}`}>{status}</span>}
        </div>
        {goal.kind !== 'check' && <ProgressBar value={p.ratio} label={`Прогрес «${goal.title}»`} />}
      </div>

      {goal.kind !== 'check' && (
        <div className="goal__count">
          {goal.kind === 'counter' && (
            <button className="btn btn-icon goal__step" aria-label="Мінус один" disabled={goal.count <= 0} onClick={() => save.mutate({ ...goal, count: goal.count - 1 })}>−</button>
          )}
          <span className="goal__num">
            {p.done}/{p.target}
          </span>
          {goal.kind === 'counter' && (
            <button className="btn btn-icon goal__step" aria-label="Плюс один" onClick={() => save.mutate({ ...goal, count: goal.count + 1 })}>+</button>
          )}
        </div>
      )}

      {!compact && (
        <span className="task-row__actions goal__actions">
          {!p.achieved && !carried && (
            <button
              className="btn btn-ghost btn-icon"
              aria-label="Перенести на наступний тиждень"
              title="Перенести на наступний тиждень"
              onClick={() => save.mutate(carryGoal(goal, newId(), week.nextWeekSort))}
            >
              <IconRight />
            </button>
          )}
          <button className="btn btn-ghost btn-icon" aria-label="Змінити ціль" title="Змінити" onClick={() => setEditing(true)}>
            <IconPencil />
          </button>
          <button className="btn btn-ghost btn-icon" aria-label="Видалити ціль" onClick={() => confirm(`Видалити ціль «${goal.title}»?`) && del.mutate(goal.id)}>
            <IconTrash />
          </button>
        </span>
      )}
    </div>
  );
}

/**
 * Повторювані задачі, згруповані за назвою: "Зарядка" з шаблонів "Будні" і "Вихідні" — один пункт,
 * і ціль рахує виконання обох.
 */
function taskGroups(tasks: TemplateTask[]): { title: string; ids: string[] }[] {
  const map = new Map<string, { title: string; ids: string[] }>();
  for (const t of tasks.filter((x) => !x.archivedAt)) {
    const key = t.title.trim().toLowerCase();
    const g = map.get(key) ?? { title: t.title.trim(), ids: [] };
    g.ids.push(t.id);
    map.set(key, g);
  }
  return [...map.values()].sort((a, b) => a.title.localeCompare(b.title, 'uk'));
}

/** Форма цілі (нова або чернетка існуючої). Зміни застосовуються лише кнопкою. */
export function GoalForm(props: {
  initial?: Goal;
  /** Для нової цілі: тиждень і порядковий номер. */
  periodStart?: ISODate;
  sort?: number;
  templateTasks: TemplateTask[];
  onSave: (g: Goal) => void;
  onClose: () => void;
}) {
  const init = props.initial;
  const groups = taskGroups(props.templateTasks);
  const initGroup = init ? groups.find((g) => g.ids.some((id) => init.templateTaskIds.includes(id))) : undefined;
  const [title, setTitle] = useState(init?.title ?? '');
  const [kind, setKind] = useState<GoalKind>(init?.kind ?? 'check');
  const [target, setTarget] = useState(String(init?.target ?? (kind === 'recurring' ? 5 : 3)));
  const [task, setTask] = useState(initGroup?.title ?? '');

  const group = groups.find((g) => g.title === task);
  const n = Number(target);
  const error =
    !title.trim() ? 'Назва цілі' :
    kind !== 'check' && !(Number.isInteger(n) && n >= 1 && n <= 999) ? 'Скільки разів: ціле число від 1 до 999' :
    kind === 'recurring' && !group ? 'Обери повторювану задачу' : null;

  const pickTask = (t: string) => {
    setTask(t);
    if (!title.trim() && t) setTitle(`${t} ${target}× за тиждень`);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (error) return;
    const base: Goal = init ?? {
      id: newId(),
      period: 'week',
      periodStart: props.periodStart ?? weekStartOf(todayISO()),
      title: '',
      kind: 'check',
      target: null,
      count: 0,
      templateTaskIds: [],
      doneAt: null,
      parentId: null,
      carriedFrom: null,
      sort: props.sort ?? 0,
    };
    props.onSave({
      ...base,
      title: title.trim(),
      kind,
      target: kind === 'check' ? null : n,
      templateTaskIds: kind === 'recurring' && group ? group.ids : [],
    });
    if (!init) {
      setTitle('');
      setTask('');
    }
  };

  return (
    <form className="tt-edit goal-form" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && props.onClose()}>
      <div className="add-row" style={{ marginTop: 0 }}>
        <input className="input" autoFocus placeholder="Ціль тижня…" aria-label="Назва цілі" value={title} onChange={(e) => setTitle(e.target.value)} />
        {!init && (
          <button type="button" className="btn btn-ghost btn-icon" aria-label="Закрити" onClick={props.onClose}>
            <IconClose />
          </button>
        )}
      </div>
      <div className="goal-form__grid">
        <div className="field">
          <span className="label">Як рахувати</span>
          <div className="segmented">
            {(Object.keys(KIND_LABEL) as GoalKind[]).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>
        </div>
        {kind === 'recurring' && (
          <label className="field">
            <span className="label">Задача</span>
            <select className="input" value={task} onChange={(e) => pickTask(e.target.value)}>
              <option value="">— обери —</option>
              {groups.map((g) => (
                <option key={g.title} value={g.title}>
                  {g.title}
                </option>
              ))}
            </select>
          </label>
        )}
        {kind !== 'check' && (
          <label className="field">
            <span className="label">Скільки разів</span>
            <input className="input goal-form__num" type="number" min={1} max={999} value={target} onChange={(e) => setTarget(e.target.value)} />
          </label>
        )}
      </div>
      <div className="hint">
        {kind === 'check' && 'Відмічаєш вручну, коли ціль досягнута.'}
        {kind === 'counter' && 'Рахуєш сам кнопками − / +, наприклад «прочитати 5 розділів».'}
        {kind === 'recurring' &&
          (groups.length ? 'Рахується сама: кожна галочка цієї задачі в днях тижня додає один раз.' : 'Спершу додай повторювані задачі в «Шаблонах».')}
      </div>
      <div className="row" style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        {error && title.trim() && <span className="hint warn" style={{ marginRight: 'auto' }}>{error}</span>}
        {init && (
          <button type="button" className="btn btn-ghost" onClick={props.onClose}>
            Скасувати
          </button>
        )}
        <button className="btn btn-primary" disabled={Boolean(error)}>
          {init ? 'Зберегти' : 'Додати ціль'}
        </button>
      </div>
    </form>
  );
}
