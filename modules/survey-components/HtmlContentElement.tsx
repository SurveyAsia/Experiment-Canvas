// modules/survey-components/HtmlContentElement.tsx
'use client';

import React from 'react';
import { HtmlQuestionElement, SurveySchema } from '@/types/survey';
import { interpolateText } from '@/lib/expression-engine/textPiping';

interface HtmlContentElementProps {
  element: HtmlQuestionElement;
  answers?: Record<string, unknown>;
  survey?: SurveySchema;
}

export const HtmlContentElement: React.FC<HtmlContentElementProps> = ({ element, answers, survey }) => {
  const htmlContent = element.htmlContent || (element as unknown as { html?: string }).html || '';

  if (!htmlContent || !htmlContent.trim()) {
    return (
      <div className="p-3 text-xs text-zinc-400 italic border border-dashed rounded-lg border-zinc-200 dark:border-zinc-800">
        (Konten HTML kosong)
      </div>
    );
  }

  const processedHtml = answers ? interpolateText(htmlContent, answers, survey) : htmlContent;

  return (
    <div
      className="prose prose-sm dark:prose-invert max-w-none text-zinc-800 dark:text-zinc-200 text-sm leading-relaxed"
      dangerouslySetInnerHTML={{ __html: processedHtml }}
    />
  );
};
