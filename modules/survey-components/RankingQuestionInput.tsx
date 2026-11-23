// modules/survey-components/RankingQuestionInput.tsx
'use client';

import React, { useEffect, useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, ChevronUp, ChevronDown } from 'lucide-react';
import { RankingQuestionElement, ChoiceOption } from '@/types/survey';

interface RankingQuestionInputProps {
  element: RankingQuestionElement;
  value: string[] | undefined;
  onChange: (value: string[]) => void;
  disabled?: boolean;
  primaryColor?: string;
}

export const RankingQuestionInput: React.FC<RankingQuestionInputProps> = ({
  element,
  value,
  onChange,
  disabled = false,
  primaryColor = '#e86f32',
}) => {
  const { choices, randomizeChoices } = element;

  // Initialize ordered choice objects based on value array or default order
  const [orderedItems, setOrderedItems] = useState<ChoiceOption[]>(() => {
    if (value && Array.isArray(value) && value.length > 0) {
      const mapped = value
        .map((v) => choices.find((c) => c.value === v))
        .filter(Boolean) as ChoiceOption[];
      // Append any new choices added later
      choices.forEach((c) => {
        if (!mapped.some((m) => m.id === c.id)) {
          mapped.push(c);
        }
      });
      return mapped;
    }

    if (randomizeChoices) {
      return [...choices].sort(() => Math.random() - 0.5);
    }
    return choices;
  });

  // Sync state if choices change
  useEffect(() => {
    if (!value || value.length === 0) {
      const initialValues = choices.map((c) => c.value);
      onChange(initialValues);
    }
  }, [choices, value, onChange]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 4,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    if (disabled) return;
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = orderedItems.findIndex((item) => item.id === active.id);
      const newIndex = orderedItems.findIndex((item) => item.id === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        const next = [...orderedItems];
        const [moved] = next.splice(oldIndex, 1);
        next.splice(newIndex, 0, moved);

        setOrderedItems(next);
        onChange(next.map((item) => item.value));
      }
    }
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    if (disabled) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= orderedItems.length) return;

    const next = [...orderedItems];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);

    setOrderedItems(next);
    onChange(next.map((item) => item.value));
  };

  return (
    <div className="space-y-2 select-none">
      <DndContext
        id={`ranking-dnd-${element.id || element.name}`}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={orderedItems.map((item, idx) => item.id || item.value || `rank-${idx}`)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-2">
            {orderedItems.map((item, index) => (
              <RankedSortableCard
                key={item.id || item.value || `rank-${index}`}
                item={item}
                rank={index + 1}
                total={orderedItems.length}
                disabled={disabled}
                primaryColor={primaryColor}
                onMoveUp={() => handleMove(index, 'up')}
                onMoveDown={() => handleMove(index, 'down')}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
};

interface RankedSortableCardProps {
  item: ChoiceOption;
  rank: number;
  total: number;
  disabled: boolean;
  primaryColor?: string;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

const RankedSortableCard: React.FC<RankedSortableCardProps> = ({
  item,
  rank,
  total,
  disabled,
  primaryColor = '#e86f32',
  onMoveUp,
  onMoveDown,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  // Rank badge styling
  const getBadgeStyle = (r: number) => {
    if (r === 1) {
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800';
    }
    if (r === 2) {
      return '';
    }
    if (r === 3) {
      return 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border-teal-300 dark:border-teal-800';
    }
    return 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700';
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        borderColor: isDragging ? primaryColor : undefined,
      }}
      className={`flex items-center justify-between p-3 rounded-xl border bg-white dark:bg-zinc-900 transition-all ${
        isDragging
          ? 'opacity-40 border-dashed z-50 shadow-xl'
          : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 shadow-xs'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Drag Grip Handle */}
        <button
          type="button"
          {...attributes}
          {...listeners}
          disabled={disabled}
          className="p-1 rounded text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-grab active:cursor-grabbing hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          title="Seret untuk mengubah urutan prioritas"
        >
          <GripVertical className="w-4 h-4" />
        </button>

        {/* Rank Number Badge */}
        <span
          style={rank === 2 ? { backgroundColor: `${primaryColor}18`, color: primaryColor, borderColor: `${primaryColor}40` } : undefined}
          className={`text-xs font-bold font-mono px-2 py-0.5 rounded-md border flex items-center justify-center shrink-0 min-w-8 ${getBadgeStyle(
            rank
          )}`}
        >
          #{rank}
        </span>

        {/* Item Label */}
        <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate">
          {item.label}
        </span>
      </div>

      {/* Accessible Mobile/Keyboard Quick Step Arrows */}
      {!disabled && (
        <div className="flex items-center gap-0.5 shrink-0 pl-2">
          <button
            type="button"
            disabled={rank === 1}
            onClick={onMoveUp}
            className="p-1 rounded text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-20 transition-colors"
            title="Pindah ke atas"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={rank === total}
            onClick={onMoveDown}
            className="p-1 rounded text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-20 transition-colors"
            title="Pindah ke bawah"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
