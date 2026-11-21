// lib/expression-engine/textPiping.ts
import { SurveySchema, SurveyElement, ChoiceQuestionElement, TagboxQuestionElement } from '@/types/survey';
import { getNestedValue } from './evaluator';

/**
 * Searches the entire survey schema recursively to find a question element by its name.
 */
export function findQuestionByName(survey: SurveySchema | undefined, name: string): SurveyElement | undefined {
  if (!survey || !Array.isArray(survey.pages)) return undefined;

  const searchElements = (elements: SurveyElement[]): SurveyElement | undefined => {
    for (const el of elements) {
      if (el.name === name) return el;
      if (el.type === 'panel' && Array.isArray(el.elements)) {
        const found = searchElements(el.elements);
        if (found) return found;
      }
      if (el.type === 'paneldynamic' && Array.isArray(el.templateElements)) {
        const found = searchElements(el.templateElements);
        if (found) return found;
      }
    }
    return undefined;
  };

  for (const page of survey.pages) {
    if (Array.isArray(page.elements)) {
      const found = searchElements(page.elements);
      if (found) return found;
    }
  }

  return undefined;
}

/**
 * Extracts all list of available questions from survey to populate piping autocomplete dropdowns.
 */
export function getAvailablePipingQuestions(
  survey: SurveySchema | undefined,
  currentElementId?: string
): { name: string; title: string; type: string; pageTitle?: string }[] {
  if (!survey || !Array.isArray(survey.pages)) return [];

  const results: { name: string; title: string; type: string; pageTitle?: string }[] = [];

  const collectElements = (elements: SurveyElement[], pageTitle?: string) => {
    for (const el of elements) {
      if (el.id !== currentElementId && el.name) {
        // Exclude non-input presentation elements
        if (el.type !== 'html' && el.type !== 'image') {
          results.push({
            name: el.name,
            title: el.title || el.name,
            type: el.type,
            pageTitle,
          });
        }
      }
      if (el.type === 'panel' && Array.isArray(el.elements)) {
        collectElements(el.elements, pageTitle);
      }
      if (el.type === 'paneldynamic' && Array.isArray(el.templateElements)) {
        collectElements(el.templateElements, pageTitle);
      }
    }
  };

  for (const page of survey.pages) {
    if (Array.isArray(page.elements)) {
      collectElements(page.elements, page.title);
    }
  }

  return results;
}

/**
 * Extracts all variable tokens used in a string template, e.g. ["nama", "usia"]
 */
export function extractPipedVariables(template: string | undefined): string[] {
  if (!template) return [];
  const regex = /\{([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)*(?::[a-zA-Z]+)?)(?:\s*\|\|\s*['"]?([^'"}]+)['"]?)?\}/g;
  const variables: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(template)) !== null) {
    const rawPath = match[1].split(':')[0]; // remove :text or :value modifier if present
    if (!variables.includes(rawPath)) {
      variables.push(rawPath);
    }
  }
  return variables;
}

/**
 * Resolves a single variable value to human-readable string.
 */
function formatPipedValue(
  rawVal: unknown,
  modifier: string | undefined,
  element: SurveyElement | undefined
): string {
  if (rawVal === undefined || rawVal === null || rawVal === '') {
    return '';
  }

  // If boolean
  if (typeof rawVal === 'boolean') {
    return rawVal ? 'Ya' : 'Tidak';
  }

  // If primitive string or number
  if (typeof rawVal === 'string' || typeof rawVal === 'number') {
    // If modifier is ':value', always return raw value
    if (modifier === 'value') {
      return String(rawVal);
    }

    // Try to resolve choice label for radio, dropdown, etc.
    if (element && (element.type === 'radio' || element.type === 'dropdown' || element.type === 'imagepicker')) {
      const choiceEl = element as ChoiceQuestionElement;
      if (Array.isArray(choiceEl.choices)) {
        const foundChoice = choiceEl.choices.find((c) => String(c.value) === String(rawVal));
        if (foundChoice && foundChoice.label) {
          return foundChoice.label;
        }
      }
    }

    return String(rawVal);
  }

  // If array (e.g. checkbox, tagbox, multi-select)
  if (Array.isArray(rawVal)) {
    if (rawVal.length === 0) return '';

    if (element && (element.type === 'checkbox' || element.type === 'tagbox')) {
      const choiceEl = element as (ChoiceQuestionElement | TagboxQuestionElement);
      if (Array.isArray(choiceEl.choices) && modifier !== 'value') {
        const labels = rawVal.map((item) => {
          const found = choiceEl.choices.find((c) => String(c.value) === String(item));
          return found?.label || String(item);
        });
        return labels.join(', ');
      }
    }

    return rawVal.map((item) => String(item)).join(', ');
  }

  // If object (e.g. EMSIFA region, custom nested object)
  if (typeof rawVal === 'object') {
    const obj = rawVal as Record<string, unknown>;

    // Special handling for EMSIFA Region object: { province, regency, district, village }
    if ('province' in obj || 'regency' in obj) {
      const parts: string[] = [];
      const extractName = (sub: unknown) => {
        if (!sub) return null;
        if (typeof sub === 'string') return sub;
        if (typeof sub === 'object' && 'name' in (sub as Record<string, unknown>)) {
          return String((sub as Record<string, unknown>).name);
        }
        return null;
      };

      const prov = extractName(obj.province);
      const reg = extractName(obj.regency);
      const dist = extractName(obj.district);
      const vil = extractName(obj.village);

      if (vil) parts.push(vil);
      if (dist) parts.push(dist);
      if (reg) parts.push(reg);
      if (prov) parts.push(prov);

      if (parts.length > 0) return parts.join(', ');
    }

    // Special handling for multipletext object: { field1: "val1", field2: "val2" }
    const stringValues = Object.values(obj)
      .filter((v) => v !== undefined && v !== null && v !== '')
      .map((v) => (typeof v === 'object' ? JSON.stringify(v) : String(v)));

    if (stringValues.length > 0) {
      return stringValues.join(' ');
    }
  }

  return String(rawVal);
}

/**
 * Interpolates dynamic variables in a string template.
 *
 * Supports SurveyJS syntax:
 * - `{nama_lengkap}` -> replaces with answer value or choice label
 * - `{pekerjaan:value}` -> replaces with raw value instead of label
 * - `{domisili.province.name}` -> resolves nested object paths
 * - `{nama_lengkap || 'Sahabat'}` -> supports custom fallback if value is empty
 *
 * @param template String with variable placeholders (e.g. "Halo {nama}, terima kasih!")
 * @param answers Map of question names to respondent answers
 * @param survey Optional survey schema to look up question choice labels
 * @param defaultFallback Default fallback if variable is unanswered (default: "")
 */
export function interpolateText(
  template: string | undefined,
  answers: Record<string, unknown> = {},
  survey?: SurveySchema,
  defaultFallback: string = ''
): string {
  if (!template) return '';
  if (!template.includes('{')) return template;

  // Regex pattern matching {variableName.subPath:modifier || 'fallback'}
  const regex = /\{([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)*)(?::([a-zA-Z]+))?(?:\s*\|\|\s*['"]?([^'"}]+)['"]?)?\}/g;

  return template.replace(regex, (fullMatch, varPath, modifier, fallbackVal) => {
    const fallback = fallbackVal !== undefined ? fallbackVal : defaultFallback;

    // Check if path has dot notation (e.g. "domisili.province.name")
    let rawVal: unknown;
    const rootName = varPath.split('.')[0];
    const targetElement = findQuestionByName(survey, rootName);

    if (varPath.includes('.')) {
      rawVal = getNestedValue(answers, varPath);
    } else {
      rawVal = answers[varPath];
    }

    // If answer is missing or empty, use fallback
    if (rawVal === undefined || rawVal === null || rawVal === '') {
      return fallback;
    }

    const formatted = formatPipedValue(rawVal, modifier, targetElement);
    return formatted || fallback;
  });
}
