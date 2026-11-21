// modules/survey-builder/hooks/useKeyboardShortcuts.ts
'use client';

import { useEffect } from 'react';
import { useBuilderStore } from '../store/useBuilderStore';

/**
 * Global keyboard shortcuts hook for the Survey Studio canvas:
 * - Ctrl+Z / Cmd+Z: Undo
 * - Ctrl+Y / Cmd+Y or Ctrl+Shift+Z / Cmd+Shift+Z: Redo
 * - Ctrl+D / Cmd+D: Duplicate selected element
 * - Delete / Backspace: Remove selected element (when not focusing an input)
 * - Escape: Deselect current element
 */
export function useKeyboardShortcuts() {
  const {
    undo,
    redo,
    canUndo,
    canRedo,
    selectedElementId,
    removeElement,
    duplicateElement,
    selectElement,
  } = useBuilderStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      const isMac =
        typeof window !== 'undefined' &&
        /Mac|iPod|iPhone|iPad/.test(navigator.platform);
      const modifier = isMac ? e.metaKey : e.ctrlKey;

      // 1. Undo: Ctrl+Z / Cmd+Z (without Shift)
      if (modifier && !e.shiftKey && e.key.toLowerCase() === 'z') {
        if (!isInput) {
          e.preventDefault();
          if (canUndo()) {
            undo();
          }
        }
        return;
      }

      // 2. Redo: Ctrl+Y / Cmd+Y or Ctrl+Shift+Z / Cmd+Shift+Z
      if (
        (modifier && e.key.toLowerCase() === 'y') ||
        (modifier && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        if (!isInput) {
          e.preventDefault();
          if (canRedo()) {
            redo();
          }
        }
        return;
      }

      // If typing inside an input/textarea, do not intercept regular keys like Delete/Backspace/Esc
      if (isInput) return;

      // 3. Duplicate element: Ctrl+D / Cmd+D
      if (modifier && e.key.toLowerCase() === 'd' && selectedElementId) {
        e.preventDefault();
        duplicateElement(selectedElementId);
        return;
      }

      // 4. Delete element: Delete or Backspace
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedElementId) {
        e.preventDefault();
        removeElement(selectedElementId);
        return;
      }

      // 5. Escape: Deselect
      if (e.key === 'Escape' && selectedElementId) {
        e.preventDefault();
        selectElement(null);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    undo,
    redo,
    canUndo,
    canRedo,
    selectedElementId,
    removeElement,
    duplicateElement,
    selectElement,
  ]);
}
