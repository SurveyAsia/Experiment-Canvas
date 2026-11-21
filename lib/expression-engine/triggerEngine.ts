// lib/expression-engine/triggerEngine.ts
import { SurveyTrigger } from '@/types/survey';
import { evaluateExpression, evaluateCalculation } from './evaluator';

export interface TriggerExecutionResult {
  updatedAnswers: Record<string, unknown>;
  hasChanged: boolean;
  shouldComplete: boolean;
  skipToQuestion?: string; // Target question name to jump to (skiptrigger)
  firedTriggers: SurveyTrigger[];
}

/**
 * Evaluates survey-level triggers against current respondent answers.
 *
 * Supports SurveyJS Trigger Types:
 * 1. 'setvalue': sets a question value when expression condition is true
 * 2. 'copyvalue': copies an answer from one question to another
 * 3. 'runexpression': calculates expression and stores result into a question
 * 4. 'complete': automatically finishes survey immediately if condition is met
 * 5. 'resetvalue': clears/deletes a question answer when condition is met
 * 6. 'skiptrigger': skips directly to target question if condition is met
 */
export function evaluateSurveyTriggers(
  triggers: SurveyTrigger[] | undefined,
  currentAnswers: Record<string, unknown>
): TriggerExecutionResult {
  if (!triggers || !Array.isArray(triggers) || triggers.length === 0) {
    return {
      updatedAnswers: currentAnswers,
      hasChanged: false,
      shouldComplete: false,
      firedTriggers: [],
    };
  }

  const workingAnswers = { ...currentAnswers };
  let hasChanged = false;
  let shouldComplete = false;
  let skipToQuestion: string | undefined = undefined;
  const firedTriggers: SurveyTrigger[] = [];

  // Up to 5 passes to allow cascading triggers (e.g. trigger A updates value, which fires trigger B)
  let passes = 0;
  let passChanged = true;

  while (passChanged && passes < 5) {
    passChanged = false;
    passes++;

    for (const trigger of triggers) {
      if (!trigger.expression || !trigger.expression.trim()) continue;

      let isConditionMet = false;
      try {
        isConditionMet = evaluateExpression(trigger.expression, workingAnswers);
      } catch {
        isConditionMet = false;
      }

      if (isConditionMet) {
        if (!firedTriggers.some((t) => t.id === trigger.id)) {
          firedTriggers.push(trigger);
        }

        switch (trigger.type) {
          case 'setvalue': {
            const targetField = trigger.setToName;
            if (targetField && !Object.is(workingAnswers[targetField], trigger.setValue)) {
              workingAnswers[targetField] = trigger.setValue;
              hasChanged = true;
              passChanged = true;
            }
            break;
          }

          case 'copyvalue': {
            const targetField = trigger.setToName;
            const sourceField = trigger.fromName;
            if (targetField && sourceField) {
              const sourceVal = workingAnswers[sourceField];
              if (!Object.is(workingAnswers[targetField], sourceVal)) {
                workingAnswers[targetField] = sourceVal;
                hasChanged = true;
                passChanged = true;
              }
            }
            break;
          }

          case 'runexpression': {
            const targetField = trigger.setToName;
            if (targetField && trigger.runExpression) {
              try {
                const calculated = evaluateCalculation(trigger.runExpression, workingAnswers);
                if (calculated !== undefined && !Object.is(workingAnswers[targetField], calculated)) {
                  workingAnswers[targetField] = calculated;
                  hasChanged = true;
                  passChanged = true;
                }
              } catch {
                // Ignore calculation errors
              }
            }
            break;
          }

          case 'complete': {
            shouldComplete = true;
            break;
          }

          case 'resetvalue': {
            const targetField = trigger.setToName;
            if (targetField && workingAnswers[targetField] !== undefined) {
              delete workingAnswers[targetField];
              hasChanged = true;
              passChanged = true;
            }
            break;
          }

          case 'skiptrigger':
          case 'skip': {
            if (trigger.gotoName) {
              skipToQuestion = trigger.gotoName;
            }
            break;
          }
        }
      }
    }
  }

  return {
    updatedAnswers: hasChanged ? workingAnswers : currentAnswers,
    hasChanged,
    shouldComplete,
    skipToQuestion,
    firedTriggers,
  };
}
