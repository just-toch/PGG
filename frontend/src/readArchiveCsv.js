// Archive exports quote every field, including text with line breaks.
export default function readArchiveCsv(csv) {
  const rows = [[]];
  for (const [, value, separator] of csv.matchAll(/"((?:[^"]|"")*)"(,|\r?\n|$)/g)) {
    rows.at(-1).push(value.replaceAll('""', '"'));
    if (separator !== ",") rows.push([]);
  }
  return rows.slice(1).filter(row => row.length > 0);
}
