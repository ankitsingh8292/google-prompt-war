import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SectionCard } from '../common/SectionCard';

function TrendTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="custom-tooltip">
      <div className="custom-tooltip-label">{label} Assessment</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="custom-tooltip-row">
          <span>{entry.name}</span>
          <span className="custom-tooltip-val">{entry.value}%</span>
        </div>
      ))}
    </div>
  );
}

export function PerformanceTrendChart({
  data,
  title = 'Student Performance Trend',
  subtitle = 'Monthly cohort marks and attendance progression',
}) {
  return (
    <SectionCard
      title={title}
      subtitle={subtitle}
      action={
        <div className="chart-legend-row">
          <span className="legend-pill">
            <span className="legend-dot" style={{ background: '#6d28d9' }} />
            Avg Marks
          </span>
          <span className="legend-pill">
            <span className="legend-dot" style={{ background: '#1a335d' }} />
            Attendance
          </span>
        </div>
      }
    >
      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis
              dataKey="period"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }}
            />
            <YAxis
              domain={[50, 100]}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12 }}
              tickFormatter={(value) => `${value}%`}
            />
            <Tooltip content={<TrendTooltip />} />
            <Line
              type="monotone"
              dataKey="avgMarks"
              name="Average Marks"
              stroke="#6d28d9"
              strokeWidth={3}
              dot={{ r: 4, fill: '#6d28d9', strokeWidth: 2, stroke: '#ffffff' }}
              activeDot={{ r: 6 }}
            />
            <Line
              type="monotone"
              dataKey="attendance"
              name="Attendance"
              stroke="#1a335d"
              strokeWidth={2.5}
              strokeDasharray="5 4"
              dot={{ r: 3.5, fill: '#1a335d', strokeWidth: 2, stroke: '#ffffff' }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </SectionCard>
  );
}
