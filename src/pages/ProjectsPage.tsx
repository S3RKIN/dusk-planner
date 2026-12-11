import { useEffect, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Page } from '../components/AppShell';
import { Expander } from '../components/Expander';
import { IconArchive, IconCalendar, IconChevron, IconClose, IconLeft, IconPlus, IconRepeat, IconRight, IconTrash } from '../components/icons';
import { InlineText } from '../components/InlineText';
import { ProgressBar } from '../components/ProgressBar';
import { ScheduleForm } from '../components/ScheduleForm';
import { DragHandle, reorder, SortableGroup, SortableSideItem, useSortableItem } from '../components/Sortable';
import { Check } from '../components/TaskRow';
import { newId } from '../data';
import type { ISODate, Project, ProjectStep, StepCompletion, StepSchedule } from '../data/types';
import {
  useDeleteProject,
  useDeleteStep,
  useProjects,
  useSaveProject,
  useSaveSteps,
  useStepCompletions,
  useSteps,
  useToggleStep,
} from '../hooks/usePlanner';
import { describeDays, formatLong, isPlanDate, shiftDate, todayISO } from '../lib/dates';
import { scheduleStats } from '../lib/schedule';
import { buildTree, indentStep, isStepDone, outdentStep, projectProgress, stepProgress, type StepNode } from '../lib/projectTree';
import './ProjectsPage.css';

const COLORS = ['#5b4ef0', '#8b5cf6', '#c0577f', '#f38a5a', '#ffc06e', '#4ade80', '#38bdf8'];
const pct = (r: number) => `${Math.round(r * 100)}%`;

export function ProjectsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const projects = useProjects();
  const steps = useSteps();
  const stepCompletions = useStepCompletions();
  const completions = stepCompletions.data ?? [];
  const saveProject = useSaveProject();
  const [showArchive, setShowArchive] = useState(false);

  const all = [...(projects.data ?? [])].sort((a, b) => a.sort - b.sort);
  const active = all.filter((p) => !p.archivedAt);
  const archived = all.filter((p) => p.archivedAt);
  const selected = all.find((p) => p.id === id) ?? active[0];
  const stepsOf = (pid: string) => (steps.data ?? []).filter((s) => s.projectId === pid);

  const create = () => {
    const p: Project = { id: newId(), title: 'Новий проєкт', description: '', color: COLORS[all.length % COLORS.length], sort: all.length, archivedAt: null };
    saveProject.mutate(p);
    navigate(`/projects/${p.id}`);
  };

  const item = (p: Project) => {
    const prog = projectProgress(stepsOf(p.id), completions);
    return (
      <button className={`side-item${p.id === selected?.id ? ' active' : ''}${p.archivedAt ? ' archived' : ''}`} onClick={() => navigate(`/projects/${p.id}`)}>
        <span className="side-item__swatch" style={{ background: p.color }} />
        <span className="side-item__body">
          <div className="side-item__title">{p.title}</div>
          <div className="side-item__sub">
            {prog.total ? `${pct(prog.ratio)} · ${prog.done}/${prog.total}` : 'немає кроків'}
          </div>
          <ProgressBar value={prog.ratio} label={`Прогрес «${p.title}»`} />
        </span>
      </button>
    );
  };

  const sidebar = (
    <>
      <div className="row" style={{ justifyContent: 'space-between', paddingLeft: 12 }}>
        <span className="label">Проєкти</span>
        <button className="btn btn-icon" onClick={create} aria-label="Новий проєкт" title="Новий проєкт"><IconPlus size={14} /></button>
      </div>
      <div className="side-list">
        <SortableGroup ids={active.map((p) => p.id)} onMove={(from, to) => reorder(active, from, to).forEach((p) => saveProject.mutate(p))}>
          {active.map((p) => (
            <SortableSideItem key={p.id} id={p.id}>
              {item(p)}
            </SortableSideItem>
          ))}
        </SortableGroup>
      </div>
      {archived.length > 0 && (
        <>
          <button className="btn btn-ghost" style={{ marginTop: 12 }} onClick={() => setShowArchive(!showArchive)}>
            <IconArchive /> Архів ({archived.length})
          </button>
          {showArchive && <div className="side-list">{archived.map((p) => <div key={p.id}>{item(p)}</div>)}</div>}
        </>
      )}
    </>
  );

  if (projects.isLoading || steps.isLoading || stepCompletions.isLoading) return <Page><p className="muted">Завантаження…</p></Page>;

  return (
    // На телефоні: без id — список проєктів; з id — лише проєкт і кнопка "назад".
    <Page sidebar={sidebar} hideSidebarOnMobile={Boolean(id)}>
      {selected ? (
        <>
          <Link to="/projects" className="btn btn-ghost back-link"><IconLeft /> Усі проєкти</Link>
          <ProjectView key={selected.id} project={selected} steps={stepsOf(selected.id)} completions={completions} />
        </>
      ) : (
        <div className="empty">
          Довгий проєкт — це задача з кроками й підкроками, які можна додавати будь-коли. Прогрес рахується за виконаними діями.
          <div style={{ marginTop: 12 }}><button className="btn btn-primary" onClick={create}>Створити проєкт</button></div>
        </div>
      )}
    </Page>
  );
}

function ProjectView({ project, steps, completions }: { project: Project; steps: ProjectStep[]; completions: StepCompletion[] }) {
  const saveProject = useSaveProject();
  const deleteProject = useDeleteProject();
  const navigate = useNavigate();
  const [hideDone, setHideDone] = useState(false);
  const { collapsed, setOpen } = useCollapsed();
  const { hash } = useLocation();

  // Перехід зі списку дня (/projects/id#step-…): розгорнути батьків, прокрутити до кроку й коротко підсвітити.
  useEffect(() => {
    if (!hash.startsWith('#step-')) return;
    const id = hash.slice('#step-'.length);
    for (let s = steps.find((x) => x.id === id); s?.parentId; s = steps.find((x) => x.id === s!.parentId)) setOpen(s.parentId, true);
    // кадр затримки: батьки мають встигнути розгорнутися
    const raf = requestAnimationFrame(() => {
      const el = document.getElementById(hash.slice(1));
      if (!el) return;
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 1800);
    });
    return () => cancelAnimationFrame(raf);
    // steps навмисно не в залежностях: реагуємо лише на новий перехід
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hash]);
  const update = (patch: Partial<Project>) => saveProject.mutate({ ...project, ...patch });

  const prog = projectProgress(steps, completions);
  const tree = buildTree(steps);

  return (
    <div className="stack">
      <section className="card proj-head" style={{ '--proj-color': project.color } as CSSProperties}>
        <div className="stack" style={{ gap: 12 }}>
          <InlineText className="proj-title" ariaLabel="Назва проєкту" required value={project.title} onSave={(title) => update({ title })} />
          <InlineText
            className="muted"
            ariaLabel="Опис проєкту"
            multiline
            placeholder="Додати опис: мета, нотатки, посилання…"
            value={project.description}
            onSave={(description) => update({ description })}
          />
          <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <div className="colors">
              {COLORS.map((c) => (
                <button key={c} className="color-dot" style={{ background: c }} aria-pressed={c === project.color} aria-label={c} onClick={() => update({ color: c })} />
              ))}
            </div>
            <div className="proj-actions">
              <button className="btn btn-ghost" onClick={() => update({ archivedAt: project.archivedAt ? null : new Date().toISOString() })}>
                <IconArchive /> {project.archivedAt ? 'Повернути з архіву' : 'В архів'}
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  if (!confirm(`Видалити проєкт «${project.title}» разом з усіма кроками?`)) return;
                  deleteProject.mutate(project.id);
                  navigate('/projects');
                }}
              >
                <IconTrash /> Видалити
              </button>
            </div>
          </div>
        </div>
        <div className="proj-stat">
          <span className="label">Прогрес</span>
          <div className="proj-stat__pct big-num">
            {Math.round(prog.ratio * 100)}<small>%</small>
          </div>
          <ProgressBar value={prog.ratio} label="Прогрес проєкту" />
          <span className="muted" style={{ fontSize: 13 }}>
            {prog.total ? `${prog.done} з ${prog.total} дій виконано` : 'Додай перший крок'}
          </span>
        </div>
      </section>

      <div className="card steps-card" style={{ '--proj-color': project.color } as CSSProperties}>
        <div className="card-head">
          <h3>Кроки</h3>
          <button className="btn btn-ghost" onClick={() => setHideDone(!hideDone)}>
            {hideDone ? 'Показати виконані' : 'Сховати виконані'}
          </button>
        </div>
        {tree.length === 0 && <div className="empty">Поки немає кроків. Розбий проєкт на дії — і дивись, як росте відсоток.</div>}
        <StepGroup nodes={tree}>
          {tree.map((node) => (
            <StepTree key={node.step.id} node={node} steps={steps} completions={completions} hideDone={hideDone} collapsed={collapsed} setOpen={setOpen} />
          ))}
        </StepGroup>
        <Expander label="Новий крок">
          {(close) => <AddStepForm projectId={project.id} parentId={null} siblings={tree.length} placeholder="Новий крок…" onClose={close} />}
        </Expander>
      </div>
    </div>
  );
}

/** Рекурсивний рендер вузла дерева: сам крок + (якщо розгорнутий) його діти. */
function StepTree(props: {
  node: StepNode;
  steps: ProjectStep[];
  completions: StepCompletion[];
  hideDone: boolean;
  collapsed: Set<string>;
  setOpen: (id: string, open: boolean) => void;
}) {
  const { node, steps, completions, hideDone, collapsed } = props;
  const sortable = useSortableItem(node.step.id);
  const [mode, setMode] = useState<'none' | 'add' | 'plan' | 'schedule'>('none');
  const [menu, setMenu] = useState(false); // лише для телефону: показати дії кроку
  const toggle = useToggleStep();
  const save = useSaveSteps();
  const del = useDeleteStep();
  const { step, children } = node;
  const open = !collapsed.has(step.id);
  const setOpen = (v: boolean) => props.setOpen(step.id, v);
  const indent = indentStep(step.id, steps);
  const outdent = outdentStep(step.id, steps);

  const isParent = children.length > 0;
  const own = completions.filter((c) => c.stepId === step.id);
  const stats = step.schedule ? scheduleStats(step.schedule, own, todayISO()) : null;
  const done = isStepDone(step.id, steps, completions);
  if (hideDone && done) return null;
  const sub = isParent ? stepProgress(step.id, steps, completions) : null;
  const flip = (m: typeof mode) => setMode(mode === m ? 'none' : m);

  const plan = (d: ISODate | null) => {
    save.mutate([{ ...step, plannedDate: d }]);
    setMode('none');
  };
  const saveSchedule = (schedule: StepSchedule | null) => {
    // розклад замінює ручний план і "цілу" галочку кроку
    save.mutate([{ ...step, schedule, plannedDate: null, doneAt: null }]);
    setMode('none');
  };

  return (
    <div ref={sortable.setNodeRef} style={sortable.style} className={`step-node${isParent ? ' step-node--parent' : ''}`}>
      <div id={`step-${step.id}`} className={`task-row step${isParent ? ' step--parent' : ''}${done ? ' task-row--done' : ''}${menu ? ' menu-open' : ''}`}>
        <DragHandle handle={sortable.handle} label="Перетягнути крок" />
        {isParent ? (
          <button className={`step__chevron${open ? ' open' : ''}`} onClick={() => setOpen(!open)} aria-label={open ? 'Згорнути' : 'Розгорнути'}>
            <IconChevron size={12} />
          </button>
        ) : (
          <span className="step__chevron-spacer" />
        )}
        {stats ? (
          // Крок з розкладом відмічається по датах у списку дня, тож тут — значок замість галочки
          <button className="step__repeat" title="Крок з розкладом — змінити" aria-label="Розклад кроку" onClick={() => flip('schedule')}>
            <IconRepeat size={14} />
          </button>
        ) : (
          <Check title={step.title} done={done} onToggle={() => toggle.mutate({ id: step.id, done: !done })} />
        )}
        <span className="task-row__title">
          <InlineText ariaLabel="Назва кроку" required pencil={false} value={step.title} onSave={(title) => save.mutate([{ ...step, title }])} />
          {stats && step.schedule && (
            <span className="step__schedule">
              {describeDays(step.schedule.days)}
              {step.schedule.time && ` · ${step.schedule.time}`}
              {stats.next ? ` · далі ${shortDate(stats.next)}` : stats.done === stats.total ? ' · завершено' : ''}
              {stats.overdue.length > 0 && <span className="step__overdue"> · пропущено {stats.overdue.length}</span>}
            </span>
          )}
        </span>
        {step.plannedDate && (
          <button className="plan-chip" onClick={() => flip('plan')} title="Заплановано на день">
            <IconCalendar size={10} />
            <span className="plan-chip__long">{formatLong(step.plannedDate).split(', ')[1]}</span>
            <span className="plan-chip__short">{shortDate(step.plannedDate)}</span>
          </button>
        )}
        {stats && (
          <span className="step__count">
            <span className="task-row__meta">{stats.done}/{stats.total}</span>
            <ProgressBar value={stats.total ? stats.done / stats.total : 0} label={`Виконання «${step.title}»`} />
          </span>
        )}
        {sub && <span className="step__sub-count">{sub.done}/{sub.total}</span>}
        <button className="btn btn-ghost btn-icon step__more" aria-label="Дії" aria-expanded={menu} onClick={() => setMenu(!menu)}>⋯</button>
        <span className="task-row__actions">
          {!step.schedule && (
            <button className="btn btn-ghost btn-icon" aria-label="Додати підкрок" title="Додати підкрок" onClick={() => flip('add')}><IconPlus size={14} /></button>
          )}
          {!step.schedule && (
            <button className="btn btn-ghost btn-icon" aria-label="Запланувати на день" title="Запланувати на день" onClick={() => flip('plan')}><IconCalendar /></button>
          )}
          {outdent && (
            <button className="btn btn-ghost btn-icon" aria-label="На рівень вище" title="На рівень вище" onClick={() => save.mutate(outdent)}><IconLeft /></button>
          )}
          {indent && (
            <button className="btn btn-ghost btn-icon" aria-label="Зробити підкроком попереднього" title="Зробити підкроком попереднього" onClick={() => save.mutate(indent)}><IconRight /></button>
          )}
          {!isParent && (
            <button className="btn btn-ghost btn-icon" aria-label="Розклад" title="Розклад: кількість разів, дні, час" onClick={() => flip('schedule')}><IconRepeat /></button>
          )}
          <button
            className="btn btn-ghost btn-icon"
            aria-label="Видалити крок"
            onClick={() => (!isParent || confirm(`Видалити «${step.title}» разом з підкроками?`)) && del.mutate(step.id)}
          >
            <IconTrash />
          </button>
        </span>
      </div>

      {mode === 'plan' && <PlanEditor current={step.plannedDate} onPick={plan} onClose={() => setMode('none')} />}
      {mode === 'schedule' && (
        <div className="step-inline step-inline--form">
          <ScheduleForm
            initial={step.schedule}
            completions={own}
            onSave={saveSchedule}
            onRemove={step.schedule ? () => saveSchedule(null) : undefined}
            onCancel={() => setMode('none')}
          />
        </div>
      )}

      {/* Підкроки — у власному блоці з відступом і напрямною лінією кольору проєкту */}
      {((open && isParent) || mode === 'add') && (
        <div className="step-children">
          {open && (
            <StepGroup nodes={children}>
              {children.map((c) => <StepTree key={c.step.id} {...props} node={c} />)}
            </StepGroup>
          )}
          {mode === 'add' ? (
            <div className="step-inline">
              <AddStepForm
                projectId={step.projectId}
                parentId={step.id}
                siblings={children.length}
                placeholder={`Підкрок для «${step.title}»…`}
                onAdded={() => setOpen(true)}
                onClose={() => setMode('none')}
              />
            </div>
          ) : (
            <button className="step-add-sub" onClick={() => setMode('add')}>
              <IconPlus size={10} /> підкрок
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Сортування кроків одного рівня (між рівнями — кнопками "підкрок" / "на рівень вище"). */
function StepGroup({ nodes, children }: { nodes: StepNode[]; children: ReactNode }) {
  const save = useSaveSteps();
  const list = nodes.map((n) => n.step);
  return (
    <SortableGroup ids={list.map((s) => s.id)} onMove={(from, to) => save.mutate(reorder(list, from, to))}>
      {children}
    </SortableGroup>
  );
}

/** Які кроки згорнуті. Зберігається в localStorage, тож стан дерева не скидається між відкриттями. */
function useCollapsed() {
  const KEY = 'dusk-planner:collapsed';
  const [collapsed, setCollapsed] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]);
    } catch {
      return new Set();
    }
  });
  const setOpen = (id: string, open: boolean) =>
    setCollapsed((prev) => {
      if (prev.has(id) === !open) return prev; // нічого не змінилось — без зайвого рендера
      const next = new Set(prev);
      if (open) next.delete(id);
      else next.add(id);
      localStorage.setItem(KEY, JSON.stringify([...next]));
      return next;
    });
  return { collapsed, setOpen };
}

const shortDate = (d: ISODate) => `${d.slice(8, 10)}.${d.slice(5, 7)}`;

/** Вибір дати плану. Дата зберігається лише кнопкою "Ок"/Enter і лише якщо вона повна. */
function PlanEditor(props: { current: ISODate | null; onPick: (d: ISODate | null) => void; onClose: () => void }) {
  const [date, setDate] = useState(props.current ?? '');
  const valid = isPlanDate(date);
  return (
    <form
      className="step-inline"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) props.onPick(date);
      }}
      onKeyDown={(e) => e.key === 'Escape' && props.onClose()}
    >
      <span className="label">У список дня:</span>
      <button type="button" className="btn" onClick={() => props.onPick(todayISO())}>Сьогодні</button>
      <button type="button" className="btn" onClick={() => props.onPick(shiftDate(todayISO(), 1))}>Завтра</button>
      <input className="input" type="date" aria-label="Дата" min="2000-01-01" max="2100-12-31" value={date} onChange={(e) => setDate(e.target.value)} />
      <button className="btn btn-primary" disabled={!valid || date === props.current}>Ок</button>
      {props.current && <button type="button" className="btn btn-ghost" onClick={() => props.onPick(null)}>Зняти з плану</button>}
      <button type="button" className="btn btn-ghost btn-icon" aria-label="Закрити" onClick={props.onClose}><IconClose /></button>
    </form>
  );
}

/** Форма нового кроку. Після додавання лишається відкритою — зручно вводити кілька поспіль; Esc чи × закривають. */
function AddStepForm(props: {
  projectId: string;
  parentId: string | null;
  siblings: number;
  placeholder: string;
  onAdded?: () => void;
  onClose: () => void;
}) {
  const save = useSaveSteps();
  const [title, setTitle] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    save.mutate([
      { id: newId(), projectId: props.projectId, parentId: props.parentId, title: title.trim(), doneAt: null, plannedDate: null, schedule: null, sort: props.siblings },
    ]);
    setTitle('');
    props.onAdded?.();
  };
  return (
    <form className="add-row" style={{ flex: 1, marginTop: 0 }} onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && props.onClose()}>
      <input className="input" autoFocus placeholder={props.placeholder} value={title} onChange={(e) => setTitle(e.target.value)} />
      <button className="btn btn-primary" disabled={!title.trim()}>Додати</button>
      <button type="button" className="btn btn-ghost btn-icon" aria-label="Закрити" onClick={props.onClose}><IconClose /></button>
    </form>
  );
}
