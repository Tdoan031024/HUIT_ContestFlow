export type ColumnChoice = { source: number; original: string; label: string; enabled: boolean };

export function defaultColumns(headers: string[]): ColumnChoice[] {
  return headers.map((label, source) => ({ source, original: label, label, enabled: true }));
}

export function selectColumns<T>(table: { headers: string[]; rows: T[][] }, choices: ColumnChoice[]) {
  const selected = choices.filter(c => c.enabled);
  return {
    headers: selected.map(c => c.label.trim() || table.headers[c.source]),
    rows: table.rows.map(row => selected.map(c => row[c.source])),
    sources: selected.map(c => c.source),
  };
}
