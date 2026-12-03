export type XlsxModule = typeof import('xlsx');

let cachedXlsxPromise: Promise<XlsxModule> | null = null;

/**
 * Loads SheetJS (`xlsx`) strictly on-demand so dashboards, gradebooks,
 * and mobile views never download the spreadsheet engine until a user
 * explicitly triggers an Excel import or export action.
 */
export async function loadXlsx(): Promise<XlsxModule> {
  if (!cachedXlsxPromise) {
    cachedXlsxPromise = import('xlsx');
  }
  return cachedXlsxPromise;
}
