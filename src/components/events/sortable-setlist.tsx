"use client";

import { useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { reorderEventSongsAction } from "@/app/eventos/actions";
import { EventSongRow } from "@/components/events/event-song-row";
import { cn } from "@/lib/utils";
import type { EventSongDto } from "@/lib/events/types";

function SortableRow({
  eventId,
  item,
  label,
}: {
  eventId: string;
  item: EventSongDto;
  label: string;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : undefined,
        opacity: isDragging ? 0.7 : 1,
      }}
      className={cn(
        "relative rounded-xl bg-card",
        isDragging && "z-10 shadow-lg ring-1 ring-border",
      )}
    >
      <EventSongRow
        eventId={eventId}
        item={item}
        label={label}
        canEdit
        dragHandle={
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Arrastar ${item.title} para reordenar`}
            className="inline-flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground active:cursor-grabbing"
          >
            <GripVertical className="size-4" aria-hidden="true" />
          </button>
        }
      />
    </div>
  );
}

interface SortableSetlistProps {
  eventId: string;
  items: EventSongDto[];
}

export function SortableSetlist({ eventId, items }: SortableSetlistProps) {
  const [optimisticIds, setOptimisticIds] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const byId = new Map(items.map((item) => [item.id, item]));
  const orderedItems =
    optimisticIds &&
    optimisticIds.length === items.length &&
    optimisticIds.every((id) => byId.has(id))
      ? optimisticIds
          .map((id) => byId.get(id))
          .filter((item): item is EventSongDto => item !== undefined)
      : items;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = orderedItems.findIndex((item) => item.id === active.id);
    const newIndex = orderedItems.findIndex((item) => item.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(orderedItems, oldIndex, newIndex);
    setOptimisticIds(reordered.map((item) => item.id));
    setError(null);
    setStatusMessage("");
    const result = await reorderEventSongsAction({
      eventId,
      orderedIds: reordered.map((item) => item.id),
    });
    if (result?.error) {
      setError(result.error);
      setOptimisticIds(null);
    } else {
      setStatusMessage("Ordem do setlist atualizada.");
    }
  }

  return (
    <div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={(event) => void handleDragEnd(event)}
      >
        <SortableContext
          items={orderedItems.map((item) => item.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="divide-y divide-border">
            {orderedItems.map((item, index) => (
              <SortableRow
                key={item.id}
                eventId={eventId}
                item={item}
                label={String(item.position ?? index + 1)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <p role="status" aria-live="polite" className="sr-only">
        {statusMessage}
      </p>
      {error ? (
        <p role="alert" className="text-xs text-destructive mt-2">
          {error}
        </p>
      ) : null}
    </div>
  );
}
