export function formatArchiveNumber(value) {
  return value.replace(/^(-?\d+)[.,]0+$/, "$1");
}

export function ArchiveCounts({statuses}) {
  const count = status => statuses.filter(value => value === status).length;
  return (
    <span className="archive-stats-count" title="Пройдено · Дроп · Реролл">
      ✓ {count("Пройдено")} · ✗ {count("Дроп")} · ↺ {count("Реролл")}
    </span>
  );
}

const statusIcons = {
  "Пройдено": "✓",
  "Дроп": "✗",
  "Дропнуто": "✗",
  "Реролл": "↺",
  "Отложено": "⏸",
};

export function ArchiveStatus({status}) {
  if (!status) return null;
  return (
    <span className="archive-stats-status" data-status={status} role="img" aria-label={status} title={status}>
      {statusIcons[status] ?? "?"}
    </span>
  );
}
