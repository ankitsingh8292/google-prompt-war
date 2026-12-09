import { TrendingDown, TrendingUp } from 'lucide-react';

export function KpiCard({
  label,
  value,
  icon: Icon,
  trend,
  trendDirection = 'positive',
  caption,
  accent = 'navy',
}) {
  const TrendIcon = trendDirection === 'positive' ? TrendingUp : TrendingDown;

  return (
    <article className="kpi-card">
      <div className="kpi-card-top">
        <span className="kpi-label">{label}</span>
        <div className={`kpi-icon-box kpi-icon-${accent}`}>
          <Icon size={20} strokeWidth={2} aria-hidden="true" />
        </div>
      </div>

      <div className="kpi-value">{value}</div>

      <div className="kpi-footer">
        {trend && (
          <span className={`kpi-trend ${trendDirection}`}>
            <TrendIcon size={13} strokeWidth={2.2} aria-hidden="true" />
            <span>{trend}</span>
          </span>
        )}
        {caption && <span className="kpi-caption">{caption}</span>}
      </div>
    </article>
  );
}
