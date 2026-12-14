export type CsvColumn<TItem> = {
  header: string;
  value: (item: TItem) => string | number | boolean | null | undefined;
};

const escapeCsvValue = (value: string | number | boolean | null | undefined) => {
  const stringValue = value === null || value === undefined ? "" : String(value);

  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }

  return stringValue;
};

export function toCsv<TItem>(items: readonly TItem[], columns: readonly CsvColumn<TItem>[]) {
  const header = columns.map((column) => escapeCsvValue(column.header)).join(",");
  const rows = items.map((item) =>
    columns.map((column) => escapeCsvValue(column.value(item))).join(","),
  );

  return [header, ...rows].join("\n");
}
