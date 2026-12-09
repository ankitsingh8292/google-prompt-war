import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { SectionCard } from '../common/SectionCard';

function RiskPieTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const item = payload[0]?.payload;
  return (
    <div className="custom-tooltip">
      <div className="custom-tooltip-label">{item.name}</div>
      <div className="custom-tooltip-row">
        <span>Students</span>
        <span className="custom-tooltip-val">{item.value}</span>
      </div>
    </div>
  );
}

export function RiskDistributionChart({ data }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <SectionCard
      title="Risk Distribution"
      subtitle="Cohort breakdown by academic and attendance risk tier"
    >
      <div className="pie-layout">
        <div className="pie-chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={86}
                paddingAngle={3}
                stroke="none"
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<RiskPieTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="risk-summary-list">
          {data.map((item) => {
            const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;

            return (
              <div key={item.name} className="risk-summary-item">
                <div className="risk-summary-left">
                  <span className="legend-dot" style={{ background: item.color }} />
                  <div>
                    <div className="risk-summary-name">{item.name}</div>
                    <div className="risk-summary-desc">{item.description}</div>
                  </div>
                </div>
                <div className="risk-summary-count">
                  <div className="risk-summary-num">{item.value}</div>
                  <div className="risk-summary-pct">{pct}%</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SectionCard>
  );
}
