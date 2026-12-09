export function ChartTooltip({ title, payload, unit = '%' }) {
  if (!payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="custom-tooltip">
      <div className="custom-tooltip-label">{title}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="custom-tooltip-row">
          <span>{entry.name}</span>
          <span className="custom-tooltip-val">
            {entry.value}
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
}
