// modules/survey-builder/utils/themeStyles.ts
import { SurveyBorderRadius } from '@/types/survey';

/**
 * Maps survey border-radius theme configuration to Tailwind border-radius classes for cards and panels.
 */
export function getBorderRadiusClass(radius?: SurveyBorderRadius): string {
  switch (radius) {
    case 'none':
      return 'rounded-none';
    case 'sm':
      return 'rounded-sm';
    case 'md':
      return 'rounded-lg';
    case 'xl':
      return 'rounded-2xl';
    case 'full':
      return 'rounded-3xl';
    default:
      return 'rounded-xl';
  }
}

/**
 * Maps survey border-radius theme configuration to Tailwind classes for buttons & inputs.
 */
export function getButtonRadiusClass(radius?: SurveyBorderRadius): string {
  switch (radius) {
    case 'none':
      return 'rounded-none';
    case 'sm':
      return 'rounded-sm';
    case 'md':
      return 'rounded-md';
    case 'xl':
      return 'rounded-xl';
    case 'full':
      return 'rounded-full';
    default:
      return 'rounded-lg';
  }
}

/**
 * Maps survey font-family theme configuration to CSS font-family string.
 */
export function getFontFamilyStyle(fontFamily?: string): string {
  switch (fontFamily) {
    case 'Plus Jakarta Sans':
      return '"Plus Jakarta Sans", sans-serif';
    case 'Roboto':
      return '"Roboto", sans-serif';
    case 'Poppins':
      return '"Poppins", sans-serif';
    case 'Merriweather':
      return '"Merriweather", Georgia, serif';
    case 'Inter':
      return '"Inter", sans-serif';
    default:
      return 'inherit';
  }
}

/**
 * Adapts inline colors in completedHtml or thank you HTML snippets to match the survey's primary theme color.
 */
export function applyThemeToHtml(html?: string, primaryColor: string = '#e86f32'): string {
  if (!html) return '';

  const primary = primaryColor || '#e86f32';
  const primaryLightBg = `${primary}18`;
  const primaryLightBorder = `${primary}38`;

  let updated = html;

  // Replace any slanted / raw unicode checkmark with a clean, straight, modern SVG checkmark
  const cleanCheckmarkSvg = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" style="display: block; margin: auto;"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  updated = updated.replace(/✓/g, cleanCheckmarkSvg);

  // List of primary accent hexes to adapt to the new theme color
  const accentHexList = [
    '#e86f32',
    '#2563eb',
    '#3b82f6',
    '#1d4ed8',
    '#f97316',
    '#ea580c',
    '#d35e23',
    '#f2854b',
    '#059669',
    '#10b981',
    '#047857',
    '#4f46e5',
    '#7c3aed',
    '#e11d48',
    '#d97706',
    '#0891b2',
  ];

  for (const hex of accentHexList) {
    if (hex.toLowerCase() !== primary.toLowerCase()) {
      updated = updated.replace(new RegExp(hex, 'gi'), primary);
    }
  }

  // Replace light background tints
  const lightBgHexList = ['#fcf4f2', '#eff6ff', '#dbeafe', '#fff7ed', '#ffedd5', '#ecfdf5', '#f0fdf4'];
  for (const bg of lightBgHexList) {
    updated = updated.replace(new RegExp(bg, 'gi'), primaryLightBg);
  }

  // Replace light border tints
  const lightBorderHexList = ['#f7d3c2', '#bfdbfe', '#93c5fd', '#fed7aa', '#fbd5c4', '#d1fae5', '#a7f3d0'];
  for (const border of lightBorderHexList) {
    updated = updated.replace(new RegExp(border, 'gi'), primaryLightBorder);
  }

  return updated;
}

