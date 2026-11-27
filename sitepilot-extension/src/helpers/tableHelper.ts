// tableHelper.ts
import {
  type TCellMatrix,
  DEFAULT_SPAN,
  INVALID_INDEX,
} from '@/models/tableHelper';

/**
 * Find the top row span of the target row
 * @param table - The table element
 * @param targetRow - The target row element
 * @returns The top row span of the target row
 */
export const findTopRowSpan = (
  table: HTMLTableElement,
  targetRow: HTMLTableRowElement
): HTMLTableRowElement => {
  const cellsWithRowSpan = table?.querySelectorAll('td[rowspan], th[rowspan]');

  // Initialize top row to the target row
  let topRow = targetRow;
  if (cellsWithRowSpan && cellsWithRowSpan.length > 0) {
    for (let i = cellsWithRowSpan.length - 1; i >= 0; i--) {
      const cell = cellsWithRowSpan[i];
      const rowSpan = +(cell.getAttribute('rowspan') || '1');
      const rowCurrent = cell.closest('tr'); // Get target row element
      if (rowSpan <= 1 || !rowCurrent || rowCurrent === topRow) {
        continue;
      }

      // check if current row is included in the top row
      const includeCurrentRow =
        rowCurrent.rowIndex < topRow.rowIndex &&
        rowCurrent.rowIndex + rowSpan - topRow.rowIndex >= 0;
      if (includeCurrentRow) {
        topRow = rowCurrent;
      }
    }
  }

  return topRow;
};

/**
 * Build the matrix of the table
 * @param table - The table element
 * @param targetRow - The target row element
 * @returns The matrix of the table
 */
export const buildMatrix = (
  table: HTMLTableElement,
  targetRow: HTMLTableRowElement
): TCellMatrix => {
  const matrix: TCellMatrix = [];
  const rows = table.rows;

  const topRow = findTopRowSpan(table, targetRow);
  const maxRow = targetRow.rowIndex + 1;

  // Iterate through the rows of the table
  for (let rowIndex = topRow.rowIndex; rowIndex < maxRow; rowIndex++) {
    const row = rows[rowIndex];
    const cells = row.cells;
    let colIndex = 0;

    if (!matrix[rowIndex]) {
      matrix[rowIndex] = [];
    } // Initialize the row if it doesn't exist

    for (const cell of cells) {
      while (matrix[rowIndex][colIndex]) {
        colIndex++;
      }

      const rowspan = cell.rowSpan || DEFAULT_SPAN;
      const colspan = cell.colSpan || DEFAULT_SPAN;

      for (let r = 0; r < rowspan; r++) {
        for (let c = 0; c < colspan; c++) {
          const rr = rowIndex + r;
          const cc = colIndex + c;
          if (!matrix[rr]) {
            matrix[rr] = [];
          }
          matrix[rr][cc] = cell; // Assign cell to matrix
        }
      }

      colIndex += colspan;
    }
  }

  return matrix;
};

/**
 * Get the real column index of the target element
 * @param matrix - The matrix of the table
 * @param targetElement - The target element
 * @returns The real column index of the target element
 */
export const getCellRealColumnIndex = (
  matrix: TCellMatrix,
  targetElement: HTMLElement
): number => {
  // Iterate through the matrix
  for (let r = 0; r < matrix.length; r++) {
    // Skip if the row is not defined
    if (!matrix[r]) {
      continue;
    }

    // Iterate through the cells in the row
    for (let c = 0; c < matrix[r].length; c++) {
      const cell = matrix[r][c];
      // Check if the cell contains the target element
      if (cell && cell.contains(targetElement)) {
        return c;
      }
    }
  }

  // Return -1 if the target element is not found
  return INVALID_INDEX;
};

/**
 * Find the top header of the target element
 * @param targetElement - The target element
 * @returns The top header of the target element
 */
export const findTopHeader = (targetElement: HTMLElement | null) => {
  const table = targetElement?.closest('table'); // Get table element
  const targetRow = targetElement?.closest('tr'); // Get target row element
  if (!table || !targetRow || !targetElement) {
    return targetElement;
  }

  // Build the matrix of the table
  const matrix = buildMatrix(table, targetRow);
  // Get the real column index of the target element
  const realColIndex = getCellRealColumnIndex(matrix, targetElement);
  const headerRow = table.rows[0];
  let currentCol = 0;
  for (const headerCell of headerRow.cells) {
    const colspan = parseInt(headerCell.getAttribute('colspan') || '1');
    // Check if the real column index is within the colspan of the header cell
    if (currentCol <= realColIndex && realColIndex < currentCol + colspan) {
      return headerCell;
    }

    // Update the current column index
    currentCol += colspan;
  }

  // If no header cell is found, return the target element
  return targetElement;
};

/**
 * Find the index of the top header cell
 * @param targetElement - The target element
 * @returns The index of the top header cell
 */
export const findTopHeaderCellIndex = (targetElement: HTMLElement | null) => {
  const table = targetElement?.closest('table'); // Get table element
  const targetRow = targetElement?.closest('tr'); // Get target row element
  if (!table || !targetRow || !targetElement) {
    return INVALID_INDEX;
  }

  // Build the matrix of the table
  const matrix = buildMatrix(table, targetRow);
  // Get the real column index of the target element
  const realColIndex = getCellRealColumnIndex(matrix, targetElement);
  if (realColIndex === INVALID_INDEX) {
    return INVALID_INDEX;
  }

  const headerRow = table.rows[0];
  let currentCol = 0;
  for (const headerCell of headerRow.cells) {
    const colspan = parseInt(headerCell.getAttribute('colspan') || '1');
    // Check if the real column index is within the colspan of the header cell
    if (currentCol <= realColIndex && realColIndex < currentCol + colspan) {
      return currentCol;
    }

    // Update the current column index
    currentCol += colspan;
  }

  // If no header cell is found, return the target element
  return INVALID_INDEX;
};
