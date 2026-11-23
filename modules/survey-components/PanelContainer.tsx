// modules/survey-components/PanelContainer.tsx
'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronRight, FolderArchive } from 'lucide-react';
import { PanelElement } from '@/types/survey';

interface PanelContainerProps {
  element: PanelElement;
  children: React.ReactNode;
  primaryColor?: string;
}

export const PanelContainer: React.FC<PanelContainerProps> = ({
  element,
  children,
  primaryColor = '#e86f32',
}) => {
  const { title, description, allowCollapse = true, isCollapsed = false } = element;
  const [collapsed, setCollapsed] = useState(isCollapsed);

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/40 p-4 sm:p-5 space-y-4">
      <div
        className={`flex items-start justify-between gap-3 ${
          allowCollapse ? 'cursor-pointer select-none' : ''
        }`}
        onClick={() => allowCollapse && setCollapsed((prev) => !prev)}
      >
        <div className="flex items-start gap-2.5">
          <div
            style={{
              backgroundColor: `${primaryColor}18`,
              color: primaryColor,
            }}
            className="p-1.5 rounded-lg mt-0.5"
          >
            <FolderArchive className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{title}</h3>
            {description && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{description}</p>
            )}
          </div>
        </div>

        {allowCollapse && (
          <button
            type="button"
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        )}
      </div>

      {!collapsed && (
        <div className="pt-2 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-4">
          {children}
        </div>
      )}
    </div>
  );
};
