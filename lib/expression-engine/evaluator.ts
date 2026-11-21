// lib/expression-engine/evaluator.ts
import jsep from 'jsep';
import {
  LogicConditionGroup,
  LogicConditionRule,
  LogicOperator,
  LogicConjunction,
  SurveyCalculatedValue,
} from '@/types/survey';

// Add custom binary/unary operators for SurveyJS expressions
jsep.addBinaryOp('=', 6); // Support single '=' as equality check
jsep.addBinaryOp('contains', 6);
jsep.addBinaryOp('notcontains', 6);
jsep.addUnaryOp('empty');
jsep.addUnaryOp('notempty');

/**
 * Checks whether a given value is empty (null, undefined, empty string, empty array, or empty object).
 */
export function isValueEmpty(val: unknown): boolean {
  if (val === undefined || val === null) return true;
  if (typeof val === 'string') return val.trim().length === 0;
  if (Array.isArray(val)) return val.length === 0;
  if (typeof val === 'object') return Object.keys(val as object).length === 0;
  return false;
}

/**
 * Checks if a haystack (array, string, or object) contains a given needle.
 */
export function valueContains(haystack: unknown, needle: unknown): boolean {
  if (haystack === undefined || haystack === null) return false;
  const needleStr = String(needle).toLowerCase();

  if (Array.isArray(haystack)) {
    return haystack.some((item) => String(item).toLowerCase() === needleStr);
  }
  if (typeof haystack === 'string') {
    return haystack.toLowerCase().includes(needleStr);
  }
  if (typeof haystack === 'object') {
    return Object.values(haystack as object).some(
      (v) => String(v).toLowerCase() === needleStr
    );
  }
  return false;
}

/**
 * Safely resolves nested property paths (e.g., "domisili.province.id")
 */
export function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  if (!obj || !path) return undefined;
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current == null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

/**
 * Normalizes SurveyJS-style string expressions into valid jsep syntax:
 * - Replaces {field.subfield} with __VAR_i__
 * - Replaces {field} empty / {field} notempty with empty(__VAR_i__) / notempty(__VAR_i__)
 * - Replaces word operators: 'and' -> '&&', 'or' -> '||', 'not' -> '!'
 * - Replaces '<>' with '!='
 */
export function normalizeExpression(expr: string): {
  normalized: string;
  varMap: Map<string, string>;
} {
  const varMap = new Map<string, string>();
  let varCounter = 0;

  // 1. Replace {varName} or {var.prop} with placeholders
  let normalized = expr.replace(/\{([a-zA-Z0-9_.]+)\}/g, (_, varPath) => {
    const placeholder = `__VAR_${varCounter++}__`;
    varMap.set(placeholder, varPath);
    return placeholder;
  });

  // 2. Normalize postfix empty / notempty: e.g. "__VAR_0__ empty" -> "empty(__VAR_0__)"
  normalized = normalized
    .replace(/\b(__VAR_\d+__)\s+(?:is\s+)?empty\b/gi, 'empty($1)')
    .replace(/\b(__VAR_\d+__)\s+(?:is\s+)?notempty\b/gi, 'notempty($1)')
    .replace(/\b(__VAR_\d+__)\s+is\s+not\s+empty\b/gi, 'notempty($1)');

  // 3. Replace logical word operators case-insensitively with word boundaries
  normalized = normalized
    .replace(/\b(?:and)\b/gi, '&&')
    .replace(/\b(?:or)\b/gi, '||')
    .replace(/\b(?:not)\b/gi, '!')
    .replace(/<>/g, '!=');

  return { normalized, varMap };
}

/**
 * Executes SurveyJS standard built-in functions:
 * iif, sum, avg, min, max, count, today, currentDate, age, dateAdd, diffDays
 */
function executeBuiltinFunction(
  fnName: string,
  argNodes: jsep.Expression[],
  context: Record<string, unknown>,
  varMap: Map<string, string>
): unknown {
  const name = fnName.toLowerCase();

  // Short-circuiting for iif(condition, ifTrue, ifFalse)
  if (name === 'iif') {
    if (argNodes.length === 0) return undefined;
    const condition = evaluateNode(argNodes[0], context, varMap);
    if (Boolean(condition)) {
      return argNodes.length > 1 ? evaluateNode(argNodes[1], context, varMap) : true;
    } else {
      return argNodes.length > 2 ? evaluateNode(argNodes[2], context, varMap) : false;
    }
  }

  // Evaluate arguments for standard functions
  const evaluatedArgs = argNodes.map((arg) => evaluateNode(arg, context, varMap));

  switch (name) {
    case 'sum': {
      let total = 0;
      for (const val of evaluatedArgs.flat(Infinity)) {
        if (val !== null && val !== undefined && val !== '') {
          const num = Number(val);
          if (!isNaN(num)) {
            total += num;
          }
        }
      }
      return total;
    }

    case 'avg': {
      let total = 0;
      let count = 0;
      for (const val of evaluatedArgs.flat(Infinity)) {
        if (val !== null && val !== undefined && val !== '') {
          const num = Number(val);
          if (!isNaN(num)) {
            total += num;
            count++;
          }
        }
      }
      return count > 0 ? total / count : 0;
    }

    case 'min': {
      const nums = evaluatedArgs
        .flat(Infinity)
        .filter((v) => v !== null && v !== undefined && v !== '')
        .map((v) => Number(v))
        .filter((n) => !isNaN(n));
      return nums.length > 0 ? Math.min(...nums) : 0;
    }

    case 'max': {
      const nums = evaluatedArgs
        .flat(Infinity)
        .filter((v) => v !== null && v !== undefined && v !== '')
        .map((v) => Number(v))
        .filter((n) => !isNaN(n));
      return nums.length > 0 ? Math.max(...nums) : 0;
    }

    case 'count': {
      if (evaluatedArgs.length === 1 && Array.isArray(evaluatedArgs[0])) {
        return evaluatedArgs[0].length;
      }
      return evaluatedArgs.filter((v) => !isValueEmpty(v)).length;
    }

    case 'today':
    case 'currentdate': {
      const d = new Date();
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    case 'age': {
      if (!evaluatedArgs[0]) return 0;
      const birth = new Date(String(evaluatedArgs[0]));
      if (isNaN(birth.getTime())) return 0;
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        age--;
      }
      return Math.max(0, age);
    }

    case 'dateadd': {
      if (!evaluatedArgs[0]) return '';
      const base = new Date(String(evaluatedArgs[0]));
      if (isNaN(base.getTime())) return '';
      const days = Number(evaluatedArgs[1]) || 0;
      base.setDate(base.getDate() + days);
      const year = base.getFullYear();
      const month = String(base.getMonth() + 1).padStart(2, '0');
      const day = String(base.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    case 'diffdays': {
      if (!evaluatedArgs[0] || !evaluatedArgs[1]) return 0;
      const d1 = new Date(String(evaluatedArgs[0]));
      const d2 = new Date(String(evaluatedArgs[1]));
      if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 0;
      const diffTime = d2.getTime() - d1.getTime();
      return Math.round(diffTime / (1000 * 60 * 60 * 24));
    }

    case 'round': {
      if (evaluatedArgs[0] === undefined || evaluatedArgs[0] === null || evaluatedArgs[0] === '') return 0;
      const num = Number(evaluatedArgs[0]);
      if (isNaN(num)) return 0;
      const decimals = Number(evaluatedArgs[1]) || 0;
      const factor = Math.pow(10, decimals);
      return Math.round(num * factor) / factor;
    }

    default:
      return undefined;
  }
}

/**
 * Evaluates a jsep AST node against the provided context (answers object)
 */
function evaluateNode(
  node: jsep.Expression | null,
  context: Record<string, unknown>,
  varMap: Map<string, string>
): unknown {
  if (!node) return undefined;

  switch (node.type) {
    case 'Literal':
      return (node as jsep.Literal).value;

    case 'Identifier': {
      const idNode = node as jsep.Identifier;
      // Check if this identifier is a mapped variable {fieldName}
      if (varMap.has(idNode.name)) {
        const fieldPath = varMap.get(idNode.name)!;
        return getNestedValue(context, fieldPath);
      }
      // Special identifiers
      if (idNode.name === 'true') return true;
      if (idNode.name === 'false') return false;
      if (idNode.name === 'null' || idNode.name === 'empty') return null;
      if (idNode.name === 'undefined') return undefined;

      // Fallback: check if raw name is in context
      return getNestedValue(context, idNode.name);
    }

    case 'UnaryExpression': {
      const unaryNode = node as jsep.UnaryExpression;
      const arg = evaluateNode(unaryNode.argument, context, varMap);
      switch (unaryNode.operator) {
        case '!':
          return !arg;
        case '+':
          return Number(arg);
        case '-':
          return -Number(arg);
        case 'empty':
          return isValueEmpty(arg);
        case 'notempty':
          return !isValueEmpty(arg);
        default:
          return undefined;
      }
    }

    case 'BinaryExpression': {
      const binaryNode = node as jsep.BinaryExpression;

      // Short-circuiting logical operations
      if (binaryNode.operator === '&&') {
        const left = evaluateNode(binaryNode.left, context, varMap);
        return left ? evaluateNode(binaryNode.right, context, varMap) : false;
      }
      if (binaryNode.operator === '||') {
        const left = evaluateNode(binaryNode.left, context, varMap);
        return left ? true : evaluateNode(binaryNode.right, context, varMap);
      }

      const left = evaluateNode(binaryNode.left, context, varMap);
      const right = evaluateNode(binaryNode.right, context, varMap);

      switch (binaryNode.operator) {
        case '=':
        case '==':
          if (right === null) return isValueEmpty(left);
          // Relaxed comparison (handles number vs string "18" == 18)
          return left == right;
        case '===':
          return left === right;
        case '!=':
          if (right === null) return !isValueEmpty(left);
          return left != right;
        case '!==':
          return left !== right;
        case '>':
          return Number(left) > Number(right);
        case '>=':
          return Number(left) >= Number(right);
        case '<':
          return Number(left) < Number(right);
        case '<=':
          return Number(left) <= Number(right);
        case 'contains':
          return valueContains(left, right);
        case 'notcontains':
          return !valueContains(left, right);
        case '+': {
          if (typeof left === 'number' || typeof right === 'number') {
            const sum = Number(left || 0) + Number(right || 0);
            return isNaN(sum) ? undefined : parseFloat(sum.toFixed(10));
          }
          return String(left ?? '') + String(right ?? '');
        }
        case '-': {
          if (left === undefined || left === null || right === undefined || right === null) {
            return undefined;
          }
          const diff = Number(left) - Number(right);
          return isNaN(diff) ? undefined : parseFloat(diff.toFixed(10));
        }
        case '*': {
          if (left === undefined || left === null || right === undefined || right === null) {
            return undefined;
          }
          const prod = Number(left) * Number(right);
          return isNaN(prod) ? undefined : parseFloat(prod.toFixed(10));
        }
        case '/': {
          if (left === undefined || left === null || right === undefined || right === null) {
            return undefined;
          }
          const numRight = Number(right);
          if (numRight === 0) return undefined;
          const quot = Number(left) / numRight;
          return isNaN(quot) ? undefined : parseFloat(quot.toFixed(10));
        }
        case '%': {
          if (left === undefined || left === null || right === undefined || right === null) {
            return undefined;
          }
          const mod = Number(left) % Number(right);
          return isNaN(mod) ? undefined : parseFloat(mod.toFixed(10));
        }
        default:
          return false;
      }
    }

    case 'ArrayExpression': {
      const arrNode = node as jsep.ArrayExpression;
      return arrNode.elements.map((el) => evaluateNode(el, context, varMap));
    }

    case 'CallExpression': {
      const callNode = node as jsep.CallExpression;
      let fnName = '';
      if (callNode.callee.type === 'Identifier') {
        fnName = (callNode.callee as jsep.Identifier).name;
      }
      return executeBuiltinFunction(fnName, callNode.arguments, context, varMap);
    }

    default:
      return undefined;
  }
}

/**
 * Main function: Evaluates a SurveyJS-style string expression safely.
 * Returns true if expression is empty or undefined (default visible/enabled).
 */
export function evaluateExpression(
  expression?: string,
  answers: Record<string, unknown> = {}
): boolean {
  if (!expression || expression.trim() === '') {
    return true; // No condition means always visible/enabled
  }

  try {
    const { normalized, varMap } = normalizeExpression(expression.trim());
    const ast = jsep(normalized);
    return Boolean(evaluateNode(ast, answers, varMap));
  } catch (error) {
    console.warn(`[ExpressionEngine] Failed to evaluate expression: "${expression}"`, error);
    return true; // Fallback to visible so form is not broken
  }
}

/**
 * Evaluates a calculation expression (e.g., mathematical formulas or string expressions)
 * and returns the raw computed value (number, string, etc.)
 */
export function evaluateCalculation(
  expression?: string,
  answers: Record<string, unknown> = {}
): unknown {
  if (!expression || expression.trim() === '') {
    return undefined;
  }

  try {
    const { normalized, varMap } = normalizeExpression(expression.trim());
    const ast = jsep(normalized);
    const result = evaluateNode(ast, answers, varMap);
    if (typeof result === 'number' && isNaN(result)) {
      return undefined;
    }
    return result;
  } catch (error) {
    console.warn(`[ExpressionEngine] Failed to evaluate calculation: "${expression}"`, error);
    return undefined;
  }
}

/**
 * Evaluates SurveyJS survey-level calculatedValues against current answers.
 * Supports cascading dependency calculations (up to 5 passes).
 */
export function evaluateCalculatedValues(
  calculatedValues: SurveyCalculatedValue[] | undefined,
  answers: Record<string, unknown> = {}
): Record<string, unknown> {
  if (!calculatedValues || !Array.isArray(calculatedValues) || calculatedValues.length === 0) {
    return {};
  }

  const computed: Record<string, unknown> = {};
  let passChanged = true;
  let passes = 0;

  while (passChanged && passes < 5) {
    passChanged = false;
    passes++;

    const workingContext = { ...answers, ...computed };

    for (const item of calculatedValues) {
      if (!item.name || !item.expression || !item.expression.trim()) continue;

      try {
        const val = evaluateCalculation(item.expression, workingContext);
        if (val !== undefined && !Object.is(computed[item.name], val)) {
          computed[item.name] = val;
          passChanged = true;
        }
      } catch (err) {
        console.warn(`[CalculatedValue] Error evaluating "${item.name}":`, err);
      }
    }
  }

  return computed;
}

/**
 * Evaluates whether a specific choice item is visible based on:
 * 1. The choice's own `visibleIf` expression
 * 2. The question's global `choicesVisibleIf` expression (evaluated with {item} = choice.value)
 */
export function isChoiceVisible(
  choice: { value: string; visibleIf?: string },
  questionChoicesVisibleIf: string | undefined,
  context: Record<string, unknown> = {}
): boolean {
  if (choice.visibleIf && choice.visibleIf.trim()) {
    if (!evaluateExpression(choice.visibleIf, context)) {
      return false;
    }
  }

  if (questionChoicesVisibleIf && questionChoicesVisibleIf.trim()) {
    const itemContext = { ...context, item: choice.value };
    if (!evaluateExpression(questionChoicesVisibleIf, itemContext)) {
      return false;
    }
  }

  return true;
}

/**
 * Evaluates whether a specific choice item is enabled based on:
 * 1. The choice's own `enableIf` expression
 * 2. The question's global `choicesEnableIf` expression
 */
export function isChoiceEnabled(
  choice: { value: string; enableIf?: string },
  questionChoicesEnableIf: string | undefined,
  context: Record<string, unknown> = {}
): boolean {
  if (choice.enableIf && choice.enableIf.trim()) {
    if (!evaluateExpression(choice.enableIf, context)) {
      return false;
    }
  }

  if (questionChoicesEnableIf && questionChoicesEnableIf.trim()) {
    const itemContext = { ...context, item: choice.value };
    if (!evaluateExpression(questionChoicesEnableIf, itemContext)) {
      return false;
    }
  }

  return true;
}

/**
 * Validates the syntax of a SurveyJS-style expression string.
 */
export function validateExpressionSyntax(expression?: string): {
  isValid: boolean;
  error?: string;
} {
  if (!expression || expression.trim() === '') {
    return { isValid: true };
  }

  try {
    const { normalized } = normalizeExpression(expression.trim());
    jsep(normalized);
    return { isValid: true };
  } catch (err) {
    return {
      isValid: false,
      error: err instanceof Error ? err.message : 'Sintaks ekspresi tidak valid',
    };
  }
}

/**
 * Extracts all variable names referenced in an expression
 * e.g., "{age} >= 18 and {pekerjaan} = 'PNS'" -> ["age", "pekerjaan"]
 */
export function extractExpressionVariables(expression?: string): string[] {
  if (!expression) return [];
  const matches = expression.match(/\{([a-zA-Z0-9_.]+)\}/g);
  if (!matches) return [];
  return Array.from(new Set(matches.map((m) => m.slice(1, -1))));
}

// ==========================================
// Visual Logic Condition Builder Serializer & Parser
// ==========================================

let ruleCounter = 1;
export function generateLogicId(prefix = 'rule'): string {
  return `${prefix}_${ruleCounter++}`;
}

export function createDefaultConditionRule(field = ''): LogicConditionRule {
  return {
    id: generateLogicId('rule'),
    field,
    operator: '=',
    value: '',
  };
}

export function createDefaultConditionGroup(
  conjunction: LogicConjunction = 'and'
): LogicConditionGroup {
  return {
    id: generateLogicId('grp'),
    conjunction,
    conditions: [createDefaultConditionRule()],
  };
}

/**
 * Converts a single LogicConditionRule to a SurveyJS string expression.
 */
export function buildExpressionFromRule(rule: LogicConditionRule): string {
  if (!rule.field || rule.field.trim() === '') return '';
  const fieldRef = `{${rule.field.trim()}}`;

  if (rule.operator === 'empty') {
    return `${fieldRef} empty`;
  }
  if (rule.operator === 'notempty') {
    return `${fieldRef} notempty`;
  }

  const val = rule.value;
  let formattedVal = "''";
  if (typeof val === 'number') {
    formattedVal = String(val);
  } else if (typeof val === 'boolean') {
    formattedVal = val ? 'true' : 'false';
  } else if (typeof val === 'string') {
    if (val === 'true' || val === 'false') {
      formattedVal = val;
    } else if (!isNaN(Number(val)) && val.trim() !== '') {
      formattedVal = val;
    } else {
      formattedVal = `'${val.replace(/'/g, "\\'")}'`;
    }
  }

  return `${fieldRef} ${rule.operator} ${formattedVal}`;
}

/**
 * Recursively converts a LogicConditionGroup (with nested groups) to a SurveyJS string expression.
 */
export function buildExpressionFromGroup(group: LogicConditionGroup): string {
  if (!group || !group.conditions || group.conditions.length === 0) {
    return '';
  }

  const parts: string[] = [];
  for (const item of group.conditions) {
    if ('conjunction' in item) {
      const nestedExpr = buildExpressionFromGroup(item as LogicConditionGroup);
      if (nestedExpr) {
        parts.push(`(${nestedExpr})`);
      }
    } else {
      const ruleExpr = buildExpressionFromRule(item as LogicConditionRule);
      if (ruleExpr) {
        parts.push(ruleExpr);
      }
    }
  }

  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0];

  const conj = ` ${group.conjunction} `;
  return parts.join(conj);
}

/**
 * Recursively converts a parsed jsep AST node back into LogicConditionGroup or LogicConditionRule.
 */
function parseAstToLogic(
  node: jsep.Expression | null,
  varMap: Map<string, string>
): LogicConditionGroup | LogicConditionRule | null {
  if (!node) return null;

  if (node.type === 'BinaryExpression') {
    const binNode = node as jsep.BinaryExpression;

    // Conjunction group (&& or ||)
    if (binNode.operator === '&&' || binNode.operator === '||') {
      const conjunction: LogicConjunction = binNode.operator === '&&' ? 'and' : 'or';
      const items: (LogicConditionRule | LogicConditionGroup)[] = [];

      const collect = (child: jsep.Expression) => {
        if (child.type === 'BinaryExpression') {
          const childBin = child as jsep.BinaryExpression;
          if (childBin.operator === '&&' || childBin.operator === '||') {
            const childConj: LogicConjunction = childBin.operator === '&&' ? 'and' : 'or';
            if (childConj === conjunction) {
              collect(childBin.left);
              collect(childBin.right);
              return;
            }
          }
        }
        const parsed = parseAstToLogic(child, varMap);
        if (parsed) items.push(parsed);
      };

      collect(binNode.left);
      collect(binNode.right);

      return {
        id: generateLogicId('grp'),
        conjunction,
        conditions: items,
      };
    }

    // Comparison binary expression (=, !=, >, >=, <, <=, contains, notcontains)
    const leftId = binNode.left as jsep.Identifier;
    const fieldName = leftId?.name ? (varMap.get(leftId.name) || leftId.name) : '';
    let op: LogicOperator = '=';
    if (
      binNode.operator === '=' ||
      binNode.operator === '==' ||
      binNode.operator === '==='
    ) {
      op = '=';
    } else if (
      binNode.operator === '!=' ||
      binNode.operator === '!=='
    ) {
      op = '!=';
    } else if (
      ['<', '<=', '>', '>=', 'contains', 'notcontains'].includes(binNode.operator)
    ) {
      op = binNode.operator as LogicOperator;
    }

    let val: string | number | boolean = '';
    if (binNode.right.type === 'Literal') {
      val = (binNode.right as jsep.Literal).value as string | number | boolean;
    } else if (binNode.right.type === 'Identifier') {
      const idVal = (binNode.right as jsep.Identifier).name;
      if (idVal === 'true') val = true;
      else if (idVal === 'false') val = false;
      else val = idVal;
    }

    return {
      id: generateLogicId('rule'),
      field: fieldName,
      operator: op,
      value: val,
    };
  }

  if (node.type === 'UnaryExpression') {
    const unNode = node as jsep.UnaryExpression;
    if (unNode.operator === 'empty' || unNode.operator === 'notempty') {
      const argId = unNode.argument as jsep.Identifier;
      const fieldName = argId?.name ? (varMap.get(argId.name) || argId.name) : '';
      return {
        id: generateLogicId('rule'),
        field: fieldName,
        operator: unNode.operator as LogicOperator,
        value: '',
      };
    }
  }

  return null;
}

/**
 * Attempts to parse an existing SurveyJS string expression into a structured LogicConditionGroup.
 * Returns null if the expression cannot be mapped to condition groups.
 */
export function parseExpressionToGroup(expression?: string): LogicConditionGroup | null {
  if (!expression || expression.trim() === '') {
    return null;
  }

  try {
    const { normalized, varMap } = normalizeExpression(expression.trim());
    const ast = jsep(normalized);
    const parsed = parseAstToLogic(ast, varMap);

    if (!parsed) return null;

    if ('conjunction' in parsed) {
      return parsed as LogicConditionGroup;
    }

    // Wrapped single condition into a root group
    return {
      id: generateLogicId('grp'),
      conjunction: 'and',
      conditions: [parsed as LogicConditionRule],
    };
  } catch (error) {
    console.warn(`[ExpressionEngine] Could not parse expression to group: "${expression}"`, error);
    return null;
  }
}
