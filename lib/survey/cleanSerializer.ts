// lib/survey/cleanSerializer.ts
import {
  SurveySchema,
  SurveyPage,
  SurveyElement,
  ChoiceOption,
  MatrixRow,
  MatrixColumn,
  MatrixDropdownColumn,
  MultipleTextItem,
  ImagePickerChoice,
  PanelElement,
  PanelDynamicElement,
  SurveyTrigger,
  SurveyCalculatedValue,
} from '@/types/survey';

/**
 * Removes null, undefined, empty strings, and empty arrays from an object.
 */
function pruneObject<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const result: Record<string, unknown> = {};

  for (const [key, val] of Object.entries(obj)) {
    if (val === undefined || val === null) continue;
    if (typeof val === 'string' && val.trim() === '') continue;
    if (Array.isArray(val) && val.length === 0) continue;
    if (typeof val === 'object' && !Array.isArray(val) && Object.keys(val as object).length === 0) continue;
    result[key] = val;
  }

  return result as Partial<T>;
}

/**
 * Cleans a choice option into SurveyJS standard format:
 * - Omits internal 'id'
 * - Uses 'text' instead of 'label' for standard SurveyJS, or string shorthand if text === value
 */
function cleanChoice(c: ChoiceOption): unknown {
  const isSimple = (!c.visibleIf || !c.visibleIf.trim()) && (!c.enableIf || !c.enableIf.trim());
  if (isSimple && c.label === c.value) {
    return c.value;
  }

  const cleaned: Record<string, unknown> = {
    value: c.value,
  };
  if (c.label && c.label !== c.value) {
    cleaned.text = c.label;
  }
  if (c.visibleIf && c.visibleIf.trim()) {
    cleaned.visibleIf = c.visibleIf.trim();
  }
  if (c.enableIf && c.enableIf.trim()) {
    cleaned.enableIf = c.enableIf.trim();
  }
  return cleaned;
}

function cleanImagePickerChoice(c: ImagePickerChoice): unknown {
  const cleaned: Record<string, unknown> = {
    value: c.value,
    imageLink: c.imageLink,
  };
  if (c.text && c.text !== c.value) {
    cleaned.text = c.text;
  }
  if (c.visibleIf && c.visibleIf.trim()) cleaned.visibleIf = c.visibleIf.trim();
  if (c.enableIf && c.enableIf.trim()) cleaned.enableIf = c.enableIf.trim();
  return cleaned;
}

function cleanMatrixRow(r: MatrixRow): unknown {
  if (r.text === r.value) return r.value;
  return { value: r.value, text: r.text };
}

function cleanMatrixColumn(c: MatrixColumn): unknown {
  if (c.text === c.value) return c.value;
  return { value: c.value, text: c.text };
}

function cleanMatrixDropdownColumn(c: MatrixDropdownColumn): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {
    name: c.name,
    title: c.title,
    cellType: c.cellType || 'text',
  };
  if (c.placeholder?.trim()) cleaned.placeholder = c.placeholder.trim();
  if (Array.isArray(c.choices) && c.choices.length > 0) {
    cleaned.choices = c.choices.map(cleanChoice);
  }
  return cleaned;
}

function cleanMultipleTextItem(item: MultipleTextItem): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {
    name: item.name,
    title: item.title,
  };
  if (item.inputType && item.inputType !== 'text') cleaned.inputType = item.inputType;
  if (item.placeholder?.trim()) cleaned.placeholder = item.placeholder.trim();
  if (item.isRequired) cleaned.isRequired = true;
  return cleaned;
}

/**
 * Cleans a single SurveyElement removing default values and internal IDs.
 */
export function cleanSurveyElement(el: SurveyElement): Record<string, unknown> {
  // Map internal type to SurveyJS canonical type
  let canonicalType: string = el.type;
  if (el.type === 'textarea') canonicalType = 'comment';
  else if (el.type === 'radio') canonicalType = 'radiogroup';

  const base: Record<string, unknown> = {
    name: el.name,
    type: canonicalType,
    title: el.title,
  };

  if (el.description?.trim()) base.description = el.description.trim();
  if (el.placeholder?.trim()) base.placeholder = el.placeholder.trim();
  if (el.isRequired === true) base.isRequired = true;

  // Conditional Logic Expressions
  if (el.visibleIf?.trim()) base.visibleIf = el.visibleIf.trim();
  if (el.enableIf?.trim()) base.enableIf = el.enableIf.trim();
  if (el.requiredIf?.trim()) base.requiredIf = el.requiredIf.trim();
  if (el.resetValueIf?.trim()) base.resetValueIf = el.resetValueIf.trim();
  if (el.setValueIf?.trim()) base.setValueIf = el.setValueIf.trim();
  if (el.setValueExpression?.trim()) base.setValueExpression = el.setValueExpression.trim();

  // Type-specific cleaning
  switch (el.type) {
    case 'text':
    case 'textarea':
      if ('inputType' in el && el.inputType && el.inputType !== 'text') {
        base.inputType = el.inputType;
      }
      if ('maxLength' in el && typeof el.maxLength === 'number' && el.maxLength > 0) {
        base.maxLength = el.maxLength;
      }
      break;

    case 'number':
      if ('min' in el && typeof el.min === 'number') base.min = el.min;
      if ('max' in el && typeof el.max === 'number') base.max = el.max;
      if ('step' in el && typeof el.step === 'number' && el.step !== 1) base.step = el.step;
      break;

    case 'radio':
    case 'checkbox':
    case 'dropdown':
    case 'tagbox':
    case 'ranking':
      if ('choices' in el && Array.isArray(el.choices)) {
        base.choices = el.choices.map(cleanChoice);
      }
      if ('choicesVisibleIf' in el && el.choicesVisibleIf?.trim()) {
        base.choicesVisibleIf = el.choicesVisibleIf.trim();
      }
      if ('choicesEnableIf' in el && el.choicesEnableIf?.trim()) {
        base.choicesEnableIf = el.choicesEnableIf.trim();
      }
      if ('hasOther' in el && el.hasOther) base.hasOther = true;
      if ('maxSelectedChoices' in el && typeof el.maxSelectedChoices === 'number') {
        base.maxSelectedChoices = el.maxSelectedChoices;
      }
      if ('randomizeChoices' in el && el.randomizeChoices) base.randomizeChoices = true;
      break;

    case 'boolean':
      if ('labelTrue' in el && el.labelTrue && el.labelTrue !== 'Ya') base.labelTrue = el.labelTrue;
      if ('labelFalse' in el && el.labelFalse && el.labelFalse !== 'Tidak') base.labelFalse = el.labelFalse;
      if ('renderAs' in el && el.renderAs && el.renderAs !== 'switch') base.renderAs = el.renderAs;
      break;

    case 'rating':
      if ('ratingConfig' in el && el.ratingConfig) {
        if (el.ratingConfig.maxRate && el.ratingConfig.maxRate !== 5) {
          base.rateMax = el.ratingConfig.maxRate;
        }
        if (el.ratingConfig.minRateDescription?.trim()) {
          base.minRateDescription = el.ratingConfig.minRateDescription.trim();
        }
        if (el.ratingConfig.maxRateDescription?.trim()) {
          base.maxRateDescription = el.ratingConfig.maxRateDescription.trim();
        }
      }
      break;

    case 'slider':
      if ('min' in el && el.min !== undefined) base.min = el.min;
      if ('max' in el && el.max !== undefined) base.max = el.max;
      if ('step' in el && el.step !== undefined && el.step !== 1) base.step = el.step;
      if ('prefix' in el && el.prefix) base.prefix = el.prefix;
      if ('suffix' in el && el.suffix) base.suffix = el.suffix;
      if ('minLabel' in el && el.minLabel) base.minLabel = el.minLabel;
      if ('maxLabel' in el && el.maxLabel) base.maxLabel = el.maxLabel;
      break;

    case 'imagepicker':
      if ('multiSelect' in el && el.multiSelect) base.multiSelect = true;
      if ('colCount' in el && el.colCount && el.colCount !== 3) base.colCount = el.colCount;
      if ('choices' in el && Array.isArray(el.choices)) {
        base.choices = el.choices.map(cleanImagePickerChoice);
      }
      break;

    case 'matrix':
      if ('matrixType' in el && el.matrixType === 'multiple') base.matrixType = 'multiple';
      if ('isAllRowsRequired' in el && el.isAllRowsRequired) base.isAllRowsRequired = true;
      if ('rows' in el && Array.isArray(el.rows)) base.rows = el.rows.map(cleanMatrixRow);
      if ('columns' in el && Array.isArray(el.columns)) base.columns = el.columns.map(cleanMatrixColumn);
      break;

    case 'matrixdropdown':
      if ('rows' in el && Array.isArray(el.rows)) base.rows = el.rows.map(cleanMatrixRow);
      if ('columns' in el && Array.isArray(el.columns)) base.columns = el.columns.map(cleanMatrixDropdownColumn);
      break;

    case 'matrixdynamic':
      if ('addRowText' in el && el.addRowText?.trim()) base.addRowText = el.addRowText.trim();
      if ('minRowCount' in el && typeof el.minRowCount === 'number') base.minRowCount = el.minRowCount;
      if ('maxRowCount' in el && typeof el.maxRowCount === 'number') base.maxRowCount = el.maxRowCount;
      if ('columns' in el && Array.isArray(el.columns)) base.columns = el.columns.map(cleanMatrixDropdownColumn);
      break;

    case 'multipletext':
      if ('colCount' in el && el.colCount && el.colCount !== 2) base.colCount = el.colCount;
      if ('items' in el && Array.isArray(el.items)) base.items = el.items.map(cleanMultipleTextItem);
      break;

    case 'file':
      if ('maxFileSizeMB' in el && el.maxFileSizeMB) base.maxFileSizeMB = el.maxFileSizeMB;
      if ('maxFiles' in el && el.maxFiles && el.maxFiles !== 1) base.maxFiles = el.maxFiles;
      if ('allowedExtensions' in el && Array.isArray(el.allowedExtensions)) base.allowedExtensions = el.allowedExtensions;
      break;

    case 'signaturepad':
      if ('penColor' in el && el.penColor && el.penColor !== '#1e293b') base.penColor = el.penColor;
      if ('backgroundColor' in el && el.backgroundColor) base.backgroundColor = el.backgroundColor;
      if ('canvasHeight' in el && el.canvasHeight && el.canvasHeight !== 150) base.canvasHeight = el.canvasHeight;
      break;

    case 'expression':
      if ('expression' in el && el.expression) base.expression = el.expression;
      if ('displayStyle' in el && el.displayStyle && el.displayStyle !== 'text') base.displayStyle = el.displayStyle;
      if ('currencyPrefix' in el && el.currencyPrefix && el.currencyPrefix !== 'Rp ') base.currencyPrefix = el.currencyPrefix;
      if ('decimalPlaces' in el && typeof el.decimalPlaces === 'number' && el.decimalPlaces > 0) base.decimalPlaces = el.decimalPlaces;
      break;

    case 'html':
      if ('htmlContent' in el && el.htmlContent?.trim()) base.html = el.htmlContent.trim();
      break;

    case 'image':
      if ('imageLink' in el && el.imageLink?.trim()) base.imageLink = el.imageLink.trim();
      if ('altText' in el && el.altText?.trim()) base.altText = el.altText.trim();
      if ('imageFit' in el && el.imageFit && el.imageFit !== 'contain') base.imageFit = el.imageFit;
      if ('imageWidth' in el && el.imageWidth && el.imageWidth !== '100%') base.imageWidth = el.imageWidth;
      if ('imageHeight' in el && el.imageHeight && el.imageHeight !== 'auto') base.imageHeight = el.imageHeight;
      break;

    case 'region_hierarchy':
      if ('regionConfig' in el && el.regionConfig) {
        base.regionConfig = el.regionConfig;
      }
      break;

    case 'panel': {
      const panel = el as PanelElement;
      if (panel.allowCollapse) base.allowCollapse = true;
      if (panel.isCollapsed) base.isCollapsed = true;
      if (Array.isArray(panel.elements) && panel.elements.length > 0) {
        base.elements = panel.elements.map(cleanSurveyElement);
      }
      break;
    }

    case 'paneldynamic': {
      const dyn = el as PanelDynamicElement;
      if (dyn.panelAddText?.trim()) base.panelAddText = dyn.panelAddText.trim();
      if (dyn.panelRemoveText?.trim()) base.panelRemoveText = dyn.panelRemoveText.trim();
      if (typeof dyn.minPanelCount === 'number' && dyn.minPanelCount !== 1) base.minPanelCount = dyn.minPanelCount;
      if (typeof dyn.maxPanelCount === 'number' && dyn.maxPanelCount !== 5) base.maxPanelCount = dyn.maxPanelCount;
      if (Array.isArray(dyn.templateElements) && dyn.templateElements.length > 0) {
        base.templateElements = dyn.templateElements.map(cleanSurveyElement);
      }
      break;
    }
  }

  return pruneObject(base);
}

/**
 * Cleans a single survey page into minimal clean format.
 */
export function cleanSurveyPage(page: SurveyPage, idx: number): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {
    name: page.name || `page_${idx + 1}`,
  };

  if (page.title?.trim() && page.title !== `Halaman ${idx + 1}`) {
    cleaned.title = page.title.trim();
  } else if (page.title?.trim()) {
    cleaned.title = page.title.trim();
  }

  if (page.description?.trim()) cleaned.description = page.description.trim();
  if (page.visibleIf?.trim()) cleaned.visibleIf = page.visibleIf.trim();

  if (Array.isArray(page.branchRules) && page.branchRules.length > 0) {
    const validRules = page.branchRules
      .filter((r) => r.expression?.trim())
      .map((r) => ({
        expression: r.expression!.trim(),
        action: r.action,
        ...(r.targetPageId ? { targetPageId: r.targetPageId } : {}),
        ...(r.targetQuestionName ? { targetQuestionName: r.targetQuestionName } : {}),
      }));
    if (validRules.length > 0) cleaned.branchRules = validRules;
  }

  const rawElements = Array.isArray(page.elements) ? page.elements : [];
  cleaned.elements = rawElements.map(cleanSurveyElement);

  return pruneObject(cleaned);
}

function cleanTrigger(tr: SurveyTrigger): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {
    type: tr.type,
    expression: tr.expression,
  };
  if ('setToName' in tr && tr.setToName) cleaned.setToName = tr.setToName;
  if ('setValue' in tr && tr.setValue !== undefined) cleaned.setValue = tr.setValue;
  if ('fromName' in tr && tr.fromName) cleaned.fromName = tr.fromName;
  if ('runExpression' in tr && tr.runExpression) cleaned.runExpression = tr.runExpression;
  if ('gotoName' in tr && tr.gotoName) cleaned.gotoName = tr.gotoName;
  return pruneObject(cleaned);
}

function cleanCalculatedValue(cv: SurveyCalculatedValue): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {
    name: cv.name,
    expression: cv.expression,
  };
  if (cv.includeIntoResult === false) cleaned.includeIntoResult = false;
  return cleaned;
}

/**
 * Clean Serialization:
 * Converts full SurveySchema AST into a clean, minimal, production SurveyJS-compliant JSON.
 * - Prunes default properties (isRequired: false, empty strings, internal identifiers).
 * - Leaves a clean, beautiful, concise schema.
 */
export function serializeCleanSurveySchema(survey: SurveySchema): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};

  if (survey.title?.trim()) cleaned.title = survey.title.trim();
  if (survey.description?.trim()) cleaned.description = survey.description.trim();
  if (survey.navigationMode && survey.navigationMode !== 'scroll') {
    cleaned.navigationMode = survey.navigationMode;
  }

  // Pages
  if (Array.isArray(survey.pages) && survey.pages.length > 0) {
    cleaned.pages = survey.pages.map((p, idx) => cleanSurveyPage(p, idx));
  }

  // Triggers
  if (Array.isArray(survey.triggers) && survey.triggers.length > 0) {
    const valid = survey.triggers.filter((t) => t.expression?.trim()).map(cleanTrigger);
    if (valid.length > 0) cleaned.triggers = valid;
  }

  // Calculated Values
  if (Array.isArray(survey.calculatedValues) && survey.calculatedValues.length > 0) {
    const valid = survey.calculatedValues.filter((c) => c.name?.trim() && c.expression?.trim()).map(cleanCalculatedValue);
    if (valid.length > 0) cleaned.calculatedValues = valid;
  }

  // Theme
  if (survey.theme && Object.keys(survey.theme).length > 0) {
    const t = pruneObject(survey.theme as unknown as Record<string, unknown>);
    if (Object.keys(t).length > 0) cleaned.theme = t;
  }

  // Completion
  if (survey.showCompletedPage === false) cleaned.showCompletedPage = false;
  if (survey.completedHtml?.trim()) cleaned.completedHtml = survey.completedHtml.trim();
  if (Array.isArray(survey.completedHtmlOnCondition) && survey.completedHtmlOnCondition.length > 0) {
    const valid = survey.completedHtmlOnCondition
      .filter((c) => c.expression?.trim() && c.html?.trim())
      .map((c) => ({ expression: c.expression.trim(), html: c.html.trim() }));
    if (valid.length > 0) cleaned.completedHtmlOnCondition = valid;
  }
  if (survey.navigateToUrl?.trim()) cleaned.navigateToUrl = survey.navigateToUrl.trim();

  return pruneObject(cleaned);
}

/**
 * Formats clean SurveySchema as formatted JSON string.
 */
export function serializeToCleanJson(survey: SurveySchema, space = 2): string {
  const cleanObj = serializeCleanSurveySchema(survey);
  return JSON.stringify(cleanObj, null, space);
}
