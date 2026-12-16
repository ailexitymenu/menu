'use client';

import {
  DndContext, KeyboardSensor, PointerSensor, closestCenter, useDraggable, useDroppable, useSensor, useSensors,
  type DragEndEvent, type KeyboardCoordinateGetter,
} from '@dnd-kit/core';
import { GripVertical } from 'lucide-react';
import { useId, useState } from 'react';

type Entry = { id: string; name: string };
type Props<T extends Entry> = {
  items: T[];
  onReorder: (items: T[]) => void;
  className?: string;
  children: (item: T, handle: React.ReactNode) => React.ReactNode;
};

const arrowKeys: KeyboardCoordinateGetter = (event, { currentCoordinates: { x, y } }) => {
  if (event.code === 'ArrowDown') return { x, y: y + 48 };
  if (event.code === 'ArrowUp') return { x, y: y - 48 };
  return undefined;
};

export function SortableList<T extends Entry>({ items, onReorder, className, children }: Props<T>) {
  const contextId = useId();
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: arrowKeys }),
  );
  const indexOf = (id: string | number | undefined) => items.findIndex((i) => i.id === id);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDrag(null);
    const [from, to] = [indexOf(active.id), indexOf(over?.id)];
    const moved = items[from];
    if (!moved || to < 0 || from === to) return;
    const next = items.filter((_, i) => i !== from);
    next.splice(to, 0, moved);
    onReorder(next);
  };

  return (
    <DndContext
      id={contextId}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragOver={({ active, over }) => setDrag({ from: indexOf(active.id), over: indexOf(over?.id) })}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDrag(null)}
    >
      <ul className={className}>
        {items.map((item, i) => (
          <Row
            key={item.id}
            entry={item}
            edge={!drag || drag.over !== i || drag.from === i ? null : drag.from > i ? 'before' : 'after'}
          >
            {(handle) => children(item, handle)}
          </Row>
        ))}
      </ul>
    </DndContext>
  );
}

type RowProps = {
  entry: Entry;
  edge: 'before' | 'after' | null;
  children: (handle: React.ReactNode) => React.ReactNode;
};

function Row({ entry, edge, children }: RowProps) {
  const { setNodeRef: setDragRef, setActivatorNodeRef, attributes, listeners, transform, isDragging } = useDraggable({ id: entry.id });
  const { setNodeRef: setDropRef } = useDroppable({ id: entry.id });
  return (
    <li
      ref={(node) => {
        setDragRef(node);
        setDropRef(node);
      }}
      style={transform ? { transform: `translate3d(0, ${transform.y}px, 0)` } : undefined}
      className={`relative ${isDragging ? 'z-20 opacity-90 shadow-xl' : ''}`}
    >
      {edge && (
        <span aria-hidden="true" className={`absolute inset-x-0 z-10 h-0.5 bg-accent ${edge === 'before' ? '-top-1.5' : '-bottom-1.5'}`} />
      )}
      {children(
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${entry.name}`}
          className="grid h-11 w-8 shrink-0 cursor-grab touch-none place-items-center rounded-full text-ink-soft hover:bg-mist active:cursor-grabbing"
        >
          <GripVertical className="h-5 w-5" />
        </button>,
      )}
    </li>
  );
}
