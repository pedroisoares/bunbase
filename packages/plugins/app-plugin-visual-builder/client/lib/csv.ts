import { isValueField, type DataTableView } from '../../shared/data.js';

/** A file's text: UTF-8, or the Windows encoding spreadsheets in Portuguese and other Western languages save CSV in. */
export function decodeCsv(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** A CSV file with the table's field titles as its header, separated by `;` as spreadsheets in Portuguese expect. */
export function templateOf(table: DataTableView): string {
  const quote = (text: string) =>
    /[;"\n]/u.test(text) ? `"${text.replace(/"/gu, '""')}"` : text;
  return `\uFEFF${table.fields
    .filter((field) => field.kind !== 'system' && isValueField(field))
    .map((field) => quote(field.title))
    .join(';')}\r\n`;
}

export function saveTemplate(table: DataTableView): void {
  const url = URL.createObjectURL(
    new Blob([templateOf(table)], { type: 'text/csv;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = `${table.name}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
