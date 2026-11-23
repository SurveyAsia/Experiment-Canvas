// modules/survey-builder/SurveyBuilder.tsx
'use client';

import React from 'react';
import { BuilderNavbar } from './components/topbar/BuilderNavbar';
import { ToolboxPanel } from './components/toolbox/ToolboxPanel';
import { CanvasArea } from './components/canvas/CanvasArea';
import { InspectorPanel } from './components/inspector/InspectorPanel';
import { SurveyLogicOverview } from './components/logic-overview/SurveyLogicOverview';
import { SurveyThemeEditor } from './components/theme-editor/SurveyThemeEditor';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useBuilderStore } from './store/useBuilderStore';

export const SurveyBuilder: React.FC = () => {
  // Activate global keyboard shortcuts: Ctrl+Z (Undo), Ctrl+Y (Redo), Ctrl+D (Duplicate), Delete, Esc
  useKeyboardShortcuts();

  const { activeStudioTab, isInspectorOpen, isToolboxOpen } = useBuilderStore();

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* Top Navigation Bar */}
      <BuilderNavbar />

      {activeStudioTab === 'designer' && (
        /* 3-Pane Studio Canvas */
        <div className="flex-1 flex overflow-hidden relative">
          {/* Left: Component Palette / Toolbox */}
          {isToolboxOpen && <ToolboxPanel />}

          {/* Center: Interactive Sortable Canvas */}
          <CanvasArea />

          {/* Right: Dynamic Property Inspector */}
          {isInspectorOpen && <InspectorPanel />}
        </div>
      )}

      {activeStudioTab === 'logic' && (
        /* Centralized Survey Logic Overview */
        <SurveyLogicOverview />
      )}

      {activeStudioTab === 'theme' && (
        /* Dedicated Theme, Branding & Completed Page Studio */
        <SurveyThemeEditor />
      )}
    </div>
  );
};
