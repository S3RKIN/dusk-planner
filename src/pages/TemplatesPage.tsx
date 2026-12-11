import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Page } from '../components/AppShell';
import { Expander } from '../components/Expander';
import { IconPencil, IconPlus, IconTrash } from '../components/icons';
import { InlineText } from '../components/InlineText';
import { DragHandle, reorder, SortableGroup, SortableSideItem, useSortableItem } from '../components/Sortable';
import { DayChips, RecurrenceEditor } from '../components/Recurrence';
import { newId } from '../data';
import type { DayTemplate, TemplateTask, Weekday } from '../data/types';
import { useDeleteTemplate, useSaveTemplate, useSaveTemplateTask, useTemplates, useTemplateTasks } from '../hooks/usePlanner';
import { describeDays, WEEKDAYS } from '../lib/dates';
import './TemplatesPage.css';

const COLORS = ['#5b4ef0', '#8b5cf6', '#c0577f', '#f38a5a', '#ffc06e', '#4ade80', '#38bdf8'];

export function TemplatesPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const templates = useTemplates();
  const tasks = useTemplateTasks();
  const saveTemplate = useSaveTemplate();

  const list = [...(templates.data ?? [])].sort((a, b) => a.sort - b.sort);
  // Якщо id в URL немає — показуємо перший шаблон.
  const selected = list.find((t) => t.id === id) ?? list[0];

  const create = () => {
    const t: DayTemplate = { id: newId(), name: 'Новий шаблон', weekdays: [], color: COLORS[list.length % COLORS.length], sort: list.length };
    saveTemplate.mutate(t);
    navigate(`/templates/${t.id}`);
  };

  const sidebar = (
    <>
      <div className="row" style={{ justifyContent: 'space-between', padding: '0 0 0 12px' }}>
        <span className="label">Шаблони дня</span>
        <button className="btn btn-icon" onClick={create} aria-label="Новий шаблон" title="Новий шаблон"><IconPlus size={14} /></button>
      </div>
      {/* Порядок шаблонів важливий: якщо два шаблони претендують на один день тижня, діє вищий */}
      <div className="side-list">
        <SortableGroup ids={list.map((t) => t.id)} onMove={(from, to) => reorder(list, from, to).forEach((t) => saveTemplate.mutate(t))}>
          {list.map((t) => (
            <SortableSideItem key={t.id} id={t.id}>
              <button className={`side-item${t.id === selected?.id ? ' active' : ''}`} onClick={() => navigate(`/templates/${t.id}`)}>
                <span className="side-item__swatch" style={{ background: t.color }} />
                <span>
                  <div className="side-item__title">{t.name}</div>
                  <div className="side-item__sub">
                    {t.weekdays.length ? describeDays(t.weekdays) : 'лише вручну'} · {(tasks.data ?? []).filter((x) => x.templateId === t.id && !x.archivedAt).length} задач
                  </div>
                </span>
              </button>
            </SortableSideItem>
          ))}
        </SortableGroup>
      </div>
    </>
  );

  if (templates.isLoading || tasks.isLoading) return <Page><p className="muted">Завантаження…</p></Page>;

  return (
    <Page sidebar={sidebar}>
      {selected ? (
        // key: при переході на інший шаблон редактор створюється заново (скидаються поля вводу)
        <TemplateEditor key={selected.id} template={selected} all={list} tasks={(tasks.data ?? []).filter((t) => t.templateId === selected.id)} />
      ) : (
        <div className="empty">
          Ще немає шаблонів. <button className="btn btn-primary" onClick={create}>Створити перший</button>
        </div>
      )}
    </Page>
  );
}

function TemplateEditor({ template, all, tasks }: { template: DayTemplate; all: DayTemplate[]; tasks: TemplateTask[] }) {
  const saveTemplate = useSaveTemplate();
  const deleteTemplate = useDeleteTemplate();
  const save = useSaveTemplateTask();
  const navigate = useNavigate();
  const update = (patch: Partial<DayTemplate>) => saveTemplate.mutate({ ...template, ...patch });

  const toggleDay = (d: Weekday) =>
    update({ weekdays: template.weekdays.includes(d) ? template.weekdays.filter((x) => x !== d) : [...template.weekdays, d].sort() });

  // Підказки про конфлікти: день у кількох шаблонах → діє той, що вище в списку.
  const conflicts = template.weekdays
    .map((d) => ({ d, other: all.find((t) => t.id !== template.id && t.sort < template.sort && t.weekdays.includes(d)) }))
    .filter((c) => c.other);
  const uncovered = WEEKDAYS.filter((w) => !all.some((t) => t.weekdays.includes(w.value)));

  // Той самий порядок, що й у списку дня: спершу з часом за годиною, потім без часу.
  const active = tasks
    .filter((t) => !t.archivedAt)
    .sort((a, b) => {
      if (a.time && b.time && a.time !== b.time) return a.time.localeCompare(b.time);
      if (a.time && !b.time) return -1;
      if (!a.time && b.time) return 1;
      return a.sort - b.sort;
    });
  const untimed = active.filter((t) => !t.time);

  return (
    <div className="stack">
      <div className="card stack">
        <div className="tpl-head">
          <div className="field">
            <span className="label">Назва</span>
            <InlineText className="tpl-name" ariaLabel="Назва шаблону" required value={template.name} onSave={(name) => update({ name })} />
          </div>
          <div className="field">
            <span className="label">Колір</span>
            <div className="colors">
              {COLORS.map((c) => (
                <button key={c} className="color-dot" style={{ background: c }} aria-pressed={c === template.color} aria-label={c} onClick={() => update({ color: c })} />
              ))}
            </div>
          </div>
        </div>

        <div className="field">
          <span className="label">Застосовувати автоматично в дні</span>
          <DayChips value={template.weekdays} onToggle={toggleDay} />
          {template.weekdays.length === 0 && <span className="hint">Без днів шаблон можна обрати лише вручну на екрані дня.</span>}
          {conflicts.map((c) => (
            <span key={c.d} className="hint warn">
              {WEEKDAYS[c.d - 1].short} уже в шаблоні «{c.other!.name}» — діятиме він, бо він вище в списку.
            </span>
          ))}
          {uncovered.length > 0 && <span className="hint">Дні без шаблону: {uncovered.map((w) => w.short).join(', ')}.</span>}
        </div>

        <div>
          <button
            className="btn btn-ghost"
            onClick={() => {
              if (!confirm(`Видалити шаблон «${template.name}» разом з його задачами та історією виконань?`)) return;
              deleteTemplate.mutate(template.id);
              navigate('/templates');
            }}
          >
            <IconTrash /> Видалити шаблон
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h3>Повторювані задачі</h3>
          <span className="label">{active.length}</span>
        </div>
        {active.length === 0 && <div className="empty">Додай першу задачу нижче.</div>}
        {/* Задачі з часом стоять за годиною; перетягувати можна задачі без часу */}
        {active.filter((t) => t.time).map((t) => (
          <TemplateTaskRow key={t.id} task={t} />
        ))}
        <SortableGroup
          ids={untimed.map((t) => t.id)}
          onMove={(from, to) => reorder(untimed, from, to).forEach((t) => save.mutate(t))}
        >
          {untimed.map((t) => (
            <TemplateTaskRow key={t.id} task={t} sortable />
          ))}
        </SortableGroup>
        <Expander label="Нова повторювана задача">
          {(close) => (
            <TemplateTaskForm
              submitLabel="Додати"
              keepOpen
              onCancel={close}
              onSubmit={(v) => save.mutate({ id: newId(), templateId: template.id, sort: tasks.length, archivedAt: null, ...v })}
            />
          )}
        </Expander>
      </div>
    </div>
  );
}

function TemplateTaskRow({ task, sortable }: { task: TemplateTask; sortable?: boolean }) {
  const save = useSaveTemplateTask();
  const [open, setOpen] = useState(false);
  const s = useSortableItem(task.id);
  return (
    <div ref={sortable ? s.setNodeRef : undefined} style={sortable ? s.style : undefined}>
      <div className="task-row">
        {sortable ? <DragHandle handle={s.handle} /> : <span className="drag-handle-spacer" />}
        {task.time && <span className="task-row__time">{task.time}</span>}
        <span className="task-row__title">{task.title}</span>
        <span className="task-row__meta">{describeDays(task.days)}</span>
        <span className="task-row__actions">
          <button className="btn btn-ghost btn-icon" aria-label="Змінити" title="Змінити" onClick={() => setOpen(!open)}><IconPencil /></button>
          <button
            className="btn btn-ghost btn-icon"
            aria-label="Прибрати"
            title="Прибрати з шаблону (історія збережеться)"
            onClick={() => save.mutate({ ...task, archivedAt: new Date().toISOString() })}
          >
            <IconTrash />
          </button>
        </span>
      </div>
      {open && (
        <TemplateTaskForm
          initial={task}
          submitLabel="Зберегти"
          onCancel={() => setOpen(false)}
          onSubmit={(v) => {
            save.mutate({ ...task, ...v });
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

type TaskFields = Pick<TemplateTask, 'title' | 'time' | 'days'>;

/**
 * Форма повторюваної задачі — і для додавання, і для редагування.
 * Зміни живуть у локальному стані (чернетка) і застосовуються лише кнопкою;
 * "Скасувати" або Esc їх відкидають.
 */
function TemplateTaskForm(props: {
  initial?: TaskFields;
  submitLabel: string;
  /** Після додавання форма лишається відкритою й очищається. */
  keepOpen?: boolean;
  onSubmit: (v: TaskFields) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(props.initial?.title ?? '');
  const [time, setTime] = useState(props.initial?.time ?? ''); // '' = без часу
  const [days, setDays] = useState<Weekday[] | null>(props.initial?.days ?? null);
  const valid = title.trim() !== '' && !(days !== null && days.length === 0);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    props.onSubmit({ title: title.trim(), time: time || null, days });
    if (props.keepOpen) {
      setTitle('');
      setTime('');
    }
  };
  return (
    <form className="tt-edit" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && props.onCancel()}>
      <div className="add-row" style={{ marginTop: 0 }}>
        <input className="input" autoFocus placeholder="Назва задачі…" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input className="input time-input" type="time" aria-label="Час (необов'язково)" value={time} onChange={(e) => setTime(e.target.value)} />
      </div>
      <RecurrenceEditor days={days} onChange={setDays} />
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-ghost" onClick={props.onCancel}>Скасувати</button>
        <button className="btn btn-primary" disabled={!valid}>{props.submitLabel}</button>
      </div>
    </form>
  );
}

