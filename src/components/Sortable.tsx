/**
 * Сортування перетягуванням на @dnd-kit — працює мишею, пальцем і з клавіатури
 * (Tab на ручку → Пробіл → стрілки → Пробіл).
 *
 * Використання:
 *   <SortableGroup ids={items.map(i => i.id)} onMove={(from, to) => …}>
 *     {items.map(i => <Row key={i.id} item={i} />)}
 *   </SortableGroup>
 * а всередині Row: const s = useSortableItem(item.id); <div ref={s.setNodeRef} style={s.style}> <DragHandle handle={s.handle} /> …
 *
 * Групи можна вкладати (кроки й підкроки): кожна сортує лише свій рівень.
 */
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { CSSProperties, ReactNode } from 'react';

export function SortableGroup(props: {
  ids: string[];
  onMove: (from: number, to: number) => void;
  /** 'grid' — для сітки (дашборд), інакше — вертикальний список. */
  layout?: 'list' | 'grid';
  children: ReactNode;
}) {
  const sensors = useSensors(
    // drag починається після зсуву на 5px — звичайний клік/тап лишається кліком
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = props.ids.indexOf(String(e.active.id));
    const to = props.ids.indexOf(String(e.over.id));
    if (from !== -1 && to !== -1) props.onMove(from, to);
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={props.ids} strategy={props.layout === 'grid' ? rectSortingStrategy : verticalListSortingStrategy}>
        {props.children}
      </SortableContext>
    </DndContext>
  );
}

export function useSortableItem(id: string) {
  const s = useSortable({ id });
  const style: CSSProperties = {
    // Translate, а не Transform: без масштабування рядки різної висоти не розтягуються
    transform: CSS.Translate.toString(s.transform),
    transition: s.transition,
    position: 'relative',
    zIndex: s.isDragging ? 5 : undefined,
    opacity: s.isDragging ? 0.85 : undefined,
  };
  return { setNodeRef: s.setNodeRef, style, handle: { ...s.attributes, ...s.listeners }, isDragging: s.isDragging };
}

/** Ручка для перетягування (6 пікселів-крапок). */
export function DragHandle({ handle, label = 'Перетягнути' }: { handle: ReturnType<typeof useSortableItem>['handle']; label?: string }) {
  return (
    <button type="button" className="drag-handle" aria-label={label} title={label} {...handle}>
      <svg width="8" height="12" viewBox="0 0 4 6" shapeRendering="crispEdges" aria-hidden>
        <path d="M0 0h1v1H0zM3 0h1v1H3zM0 2.5h1v1H0zM3 2.5h1v1H3zM0 5h1v1H0zM3 5h1v1H3z" fill="currentColor" />
      </svg>
    </button>
  );
}

/** Новий порядок після перетягування: переставити й перенумерувати sort; повертає лише змінені елементи. */
export function reorder<T extends { id: string; sort: number }>(list: T[], from: number, to: number): T[] {
  const before = new Map(list.map((x) => [x.id, x.sort]));
  return arrayMove(list, from, to)
    .map((x, i) => ({ ...x, sort: i }))
    .filter((x) => before.get(x.id) !== x.sort);
}

/** Елемент бічного списку з ручкою перетягування ліворуч. */
export function SortableSideItem({ id, children }: { id: string; children: ReactNode }) {
  const s = useSortableItem(id);
  return (
    <div ref={s.setNodeRef} style={s.style} className="side-row">
      <DragHandle handle={s.handle} />
      {children}
    </div>
  );
}
