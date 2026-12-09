import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SectionCard } from '../common/SectionCard';

function SubjectTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const row = payload[0]?.payload;

  return (
    <div className="custom-tooltip">
      <div className="custom-tooltip-label">{row?.subject || label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="custom-tooltip-row">
          <span>{entry.name}</span>
          <span className="custom-tooltip-val">{entry.value}%</span>
        </div>
      ))}
    </div>
  );
}

export function SubjectPerformanceChart({
  data,
  title = 'Subject-Wise Performance',
  subtitle = 'Average marks and pass rate across core subjects',
}) {
  return (
    <SectionCard
      title={title}
      subtitle={subtitle}
      action={
        <div className="chart-legend-row">
          <span className="legend-pill">
            <span className="legend-dot" style={{ background: '#1e3a8a' }} />
            Avg Marks
          </span>
          <span className="legend-pill">
            <span className="legend-dot" style={{ background: '#7c3aed' }} />
            Pass Rate
          </span>
        </div>
      }
    >
      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }} barGap={6}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis
              dataKey="shortName"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }}
            />
            <YAxis
              domain={[0, 100]}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12 }}
              tickFormatter={(value) => `${value}%`}
            />
            <Tooltip content={<SubjectTooltip />} cursor={{ fill: '#f1f5f9' }} />
            <Bar
              dataKey="avgMarks"
              name="Average Marks"
              fill="#1e3a8a"
              radius={[6, 6, 0, 0]}
              maxBarSize={28}
            />
            <Bar
              dataKey="passRate"
              name="Pass Rate"
              fill="#7c3aed"
              radius={[6, 6, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </SectionCard>
  );
}
