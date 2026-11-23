// lib/survey/layoutGrouping.ts

export interface ElementRow<T> {
  id: string;
  elements: T[];
}

/**
 * Groups a flat array of survey elements into rows based on `startWithNewLine`.
 * An element with `startWithNewLine: false` joins the current row (up to max 4 items).
 * An element with `startWithNewLine !== false` (or index 0) begins a new row.
 */
export function groupElementsByRows<T extends { id?: string; name?: string; startWithNewLine?: boolean }>(
  elements: T[]
): ElementRow<T>[] {
  const rows: ElementRow<T>[] = [];
  let currentRow: T[] = [];

  elements.forEach((el, index) => {
    // If index === 0, it ALWAYS starts row 1
    // If startWithNewLine is false and currentRow has items, it joins currentRow
    const isNewLine = index === 0 || el.startWithNewLine !== false || currentRow.length >= 4;

    if (isNewLine && currentRow.length > 0) {
      rows.push({
        id: `row-${rows.length}-${currentRow[0].id || currentRow[0].name || index}`,
        elements: currentRow,
      });
      currentRow = [];
    }

    currentRow.push(el);
  });

  if (currentRow.length > 0) {
    rows.push({
      id: `row-${rows.length}-${currentRow[0].id || currentRow[0].name || 'last'}`,
      elements: currentRow,
    });
  }

  return rows;
}
