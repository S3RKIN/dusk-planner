/**
 * Цілі будь-якого періоду (тиждень, місяць, квартал): хук з даними й прогресом, рядок цілі та форма.
 * Використовується і на вкладці "Плани", і в компактному блоці на "Сьогодні".
 */
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { newId } from '../data';
import type { Goal, GoalKind, GoalPeriod, ISODate, TemplateTask } from '../data/types';
import { useDeleteGoal, useGoals, useRangeCompletions, useSaveGoal, useTemplateTasks } from '../hooks/usePlanner';
import { shiftDate, todayISO } from '../lib/dates';
import {
  carryGoal,
  childPeriod,
  goalProgress,
  goalsSummary,
  parentPeriod,
  parentPeriodStart,
  periodDates,
  shiftPeriod,
  type GoalProgress,
} from '../lib/goals';
import { IconClose, IconPencil, IconPlan, IconRepeat, IconRight, IconTrash } from './icons';
import { InlineText } from './InlineText';
import { ProgressBar } from './ProgressBar';
import { Check } from './TaskRow';
import './Goals.css';

/** Слова для кожного періоду — щоб підписи звучали природно. */
export const PERIOD_WORDS: Record<GoalPeriod, { nom: string; gen: string; next: string; cap: string }> = {
  week: { nom: 'тиждень', gen: 'тижня', next: 'наступний тиждень', cap: 'Тиждень' },
  month: { nom: 'місяць', gen: 'місяця', next: 'наступний місяць', cap: 'Місяць' },
  quarter: { nom: 'квартал', gen: 'кварталу', next: 'наступний квартал', cap: 'Квартал' },
};

/** Посилання на сторінку періоду в "Планах". */
export const periodHref = (period: GoalPeriod, start: ISODate) => `/plans/${period}/${start}`;

/** Усе, що потрібно для показу цілей одного періоду. */
export function usePeriodGoals(period: GoalPeriod, start: ISODate) {
  const dates = periodDates(period, start);
  // Тижні на межах місяця виходять за його дати, тож для прив'язаних цілей беремо запас у тиждень.
  const completionsQ = useRangeCompletions(shiftDate(dates[0], -7), shiftDate(dates[dates.length - 1], 7));
  const goalsQ = useGoals();
  const templateTasks = useTemplateTasks();
  const all = goalsQ.data ?? [];
  const goals = all.filter((g) => g.period === period && g.periodStart === start).sort((a, b) => a.sort - b.sort);
  const completions = completionsQ.data ?? [];
  const progress = new Map(goals.map((g) => [g.id, goalProgress(g, completions, all)]));

  // Цілі вищого рівня, до яких можна прив'язати цілі цього періоду (напр. цілі місяця для тижня).
  const up = parentPeriod(period);
  const upStart = parentPeriodStart(period, start);
  const parentGoals = up ? all.filter((g) => g.period === up && g.periodStart === upStart).sort((a, b) => a.sort - b.sort) : [];
  const next = shiftPeriod(period, start, 1);

  return {
    period,
    start,
    isLoading: goalsQ.isLoading || completionsQ.isLoading || templateTasks.isLoading,
    all,
    goals,
    progress,
    summary: goalsSummary([...progress.values()]),
    /** id цілей, які вже перенесли далі (щоб показати "перенесено" і не переносити двічі). */
    carried: new Set(all.map((g) => g.carriedFrom).filter((x): x is string => x !== null)),
    templateTasks: templateTasks.data ?? [],
    completions,
    dates,
    parentGoals,
    upStart,
    /** Порядковий номер для цілі, перенесеної на наступний період (у кінець його списку). */
    nextSort: all.filter((g) => g.period === period && g.periodStart === next).length,
  };
}

export type PeriodGoals = ReturnType<typeof usePeriodGoals>;
/** Сумісна назва для тижня (блок на "Сьогодні"). */
export const useWeekGoals = (start: ISODate) => usePeriodGoals('week', start);

const KIND_LABEL: Record<GoalKind, string> = {
  check: 'Галочка',
  counter: 'Лічильник',
  recurring: 'З повторюваної задачі',
  linked: 'Із цілей нижчого рівня',
};

/** Рядок цілі. compact — без дій редагування (для блоку на "Сьогодні"). */
export function GoalRow({ goal, data, compact }: { goal: Goal; data: PeriodGoals; compact?: boolean }) {
  const save = useSaveGoal();
  const del = useDeleteGoal();
  const [editing, setEditing] = useState(false);
  const p: GoalProgress = data.progress.get(goal.id) ?? goalProgress(goal, data.completions, data.all);
  const dates = periodDates(goal.period, goal.periodStart);
  const past = dates[dates.length - 1] < todayISO();
  const carried = data.carried.has(goal.id);
  const words = PERIOD_WORDS[goal.period];

  if (editing)
    return (
      <GoalForm
        period={goal.period}
        initial={goal}
        templateTasks={data.templateTasks}
        parentGoals={data.parentGoals}
        onSave={(g) => {
          save.mutate(g);
          setEditing(false);
        }}
        onClose={() => setEditing(false)}
      />
    );

  const taskTitle = goal.kind === 'recurring' ? data.templateTasks.find((t) => goal.templateTaskIds.includes(t.id))?.title : undefined;
  const parent = goal.parentId ? data.all.find((g) => g.id === goal.parentId) : undefined;
  const children = data.all.filter((g) => g.parentId === goal.id);
  const down = childPeriod(goal.period);
  const status = p.achieved ? 'досягнуто' : carried ? `перенесено на ${words.next}` : past ? 'не досягнута' : null;

  return (
    <div className={`goal${p.achieved ? ' goal--done' : ''}${past && !p.achieved ? ' goal--missed' : ''}`}>
      <div className="goal__lead">
        {goal.kind === 'check' ? (
          <Check title={goal.title} done={p.achieved} onToggle={() => save.mutate({ ...goal, doneAt: goal.doneAt ? null : new Date().toISOString() })} />
        ) : goal.kind === 'recurring' ? (
          <span className="goal__auto" title="Рахується автоматично з галочок у днях">
            <IconRepeat size={14} />
          </span>
        ) : goal.kind === 'linked' ? (
          <span className="goal__auto" title={`Рахується з прив'язаних цілей ${down ? PERIOD_WORDS[down].gen : ''}`}>
            <IconPlan size={14} />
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
          {goal.kind === 'linked' && down && (
            <span>{children.length ? `з цілей ${PERIOD_WORDS[down].gen}` : `прив'яжи до неї цілі ${PERIOD_WORDS[down].gen}`}</span>
          )}
          {goal.kind !== 'linked' && children.length > 0 && down && <span>цілей {PERIOD_WORDS[down].gen}: {children.length}</span>}
          {parent && (
            <Link className="goal__parent" to={periodHref(parent.period, parent.periodStart)} title={`Ціль ${PERIOD_WORDS[parent.period].gen}`}>
              → {parent.title}
            </Link>
          )}
          {goal.carriedFrom && <span>з попереднього {words.gen}</span>}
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
              aria-label={`Перенести на ${words.next}`}
              title={`Перенести на ${words.next}`}
              onClick={() => save.mutate(carryGoal(goal, newId(), data.nextSort))}
            >
              <IconRight />
            </button>
          )}
          <button className="btn btn-ghost btn-icon" aria-label="Змінити ціль" title="Змінити" onClick={() => setEditing(true)}>
            <IconPencil />
          </button>
          <button
            className="btn btn-ghost btn-icon"
            aria-label="Видалити ціль"
            onClick={() =>
              confirm(children.length ? `Видалити ціль «${goal.title}»? Прив'язані цілі лишаться, але без прив'язки.` : `Видалити ціль «${goal.title}»?`) &&
              del.mutate(goal.id)
            }
          >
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
  period: GoalPeriod;
  initial?: Goal;
  /** Для нової цілі: початок періоду і порядковий номер. */
  periodStart?: ISODate;
  sort?: number;
  templateTasks: TemplateTask[];
  /** Цілі вищого рівня, до яких можна прив'язати цю. */
  parentGoals: Goal[];
  onSave: (g: Goal) => void;
  onClose: () => void;
}) {
  const { period, initial: init } = props;
  const words = PERIOD_WORDS[period];
  const up = parentPeriod(period);
  const down = childPeriod(period);
  const groups = taskGroups(props.templateTasks);
  const initGroup = init ? groups.find((g) => g.ids.some((id) => init.templateTaskIds.includes(id))) : undefined;
  const [title, setTitle] = useState(init?.title ?? '');
  const [kind, setKind] = useState<GoalKind>(init?.kind ?? 'check');
  const [target, setTarget] = useState(String(init?.target ?? 5));
  const [task, setTask] = useState(initGroup?.title ?? '');
  const [parentId, setParentId] = useState(init?.parentId ?? '');

  // "Із цілей нижчого рівня" є лише в місяця й кварталу
  const kinds = (Object.keys(KIND_LABEL) as GoalKind[]).filter((k) => k !== 'linked' || down);
  const group = groups.find((g) => g.title === task);
  const n = Number(target);
  const counted = kind === 'counter' || kind === 'recurring';
  const error =
    !title.trim() ? 'Назва цілі' :
    counted && !(Number.isInteger(n) && n >= 1 && n <= 9999) ? 'Скільки разів: ціле число від 1 до 9999' :
    kind === 'recurring' && !group ? 'Обери повторювану задачу' : null;

  const pickTask = (t: string) => {
    setTask(t);
    if (!title.trim() && t) setTitle(`${t} ${target}× за ${words.nom}`);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (error) return;
    const base: Goal = init ?? {
      id: newId(),
      period,
      periodStart: props.periodStart ?? todayISO(),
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
      target: counted ? n : null,
      templateTaskIds: kind === 'recurring' && group ? group.ids : [],
      parentId: parentId || null,
    });
    if (!init) {
      setTitle('');
      setTask('');
    }
  };

  return (
    <form className="tt-edit goal-form" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && props.onClose()}>
      <div className="add-row" style={{ marginTop: 0 }}>
        <input className="input" autoFocus placeholder={`Ціль ${words.gen}…`} aria-label="Назва цілі" value={title} onChange={(e) => setTitle(e.target.value)} />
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
            {kinds.map((k) => (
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
        {counted && (
          <label className="field">
            <span className="label">Скільки разів</span>
            <input className="input goal-form__num" type="number" min={1} max={9999} value={target} onChange={(e) => setTarget(e.target.value)} />
          </label>
        )}
        {up && (
          <label className="field">
            <span className="label">Веде до цілі {PERIOD_WORDS[up].gen}</span>
            <select className="input" value={parentId} onChange={(e) => setParentId(e.target.value)} disabled={!props.parentGoals.length}>
              <option value="">{props.parentGoals.length ? '— без прив\'язки —' : `немає цілей ${PERIOD_WORDS[up].gen}`}</option>
              {props.parentGoals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="hint">
        {kind === 'check' && 'Відмічаєш вручну, коли ціль досягнута.'}
        {kind === 'counter' && 'Рахуєш сам кнопками − / +, наприклад «прочитати 5 розділів».'}
        {kind === 'recurring' &&
          (groups.length ? `Рахується сама: кожна галочка цієї задачі в днях ${words.gen} додає один раз.` : 'Спершу додай повторювані задачі в «Шаблонах».')}
        {kind === 'linked' && down &&
          `Рахується сама: скільки прив'язаних до неї цілей ${PERIOD_WORDS[down].gen} досягнуто. Прив'язка робиться у формі цілі ${PERIOD_WORDS[down].gen}.`}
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
