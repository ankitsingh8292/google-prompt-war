import { Loader2 } from 'lucide-react';

export function ViewLoadingFallback({ label = 'Loading view...' }) {
  return (
    <div
      className="view-fallback"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="fallback-header">
        <Loader2 size={18} className="spin-icon fallback-spinner" aria-hidden="true" />
        <span className="fallback-label">{label}</span>
      </div>

      <div className="kpi-grid" aria-hidden="true">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="skeleton-card">
            <div className="skeleton-line skeleton-sm" />
            <div className="skeleton-line skeleton-lg" />
            <div className="skeleton-line skeleton-md" />
          </div>
        ))}
      </div>

      <div className="section-card skeleton-panel" aria-hidden="true">
        <div className="skeleton-line skeleton-md" />
        <div className="skeleton-block" />
      </div>
    </div>
  );
}

export function ChartLoadingFallback({
  title = 'Loading chart',
  subtitle = 'Preparing visualization...',
  height = 300,
}) {
  return (
    <section
      className="section-card"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="section-card-header">
        <div>
          <h2 className="section-card-title">{title}</h2>
          <p className="section-card-subtitle">{subtitle}</p>
        </div>
      </div>
      <div className="section-card-body">
        <div className="chart-fallback-box" style={{ height }}>
          <Loader2 size={22} className="spin-icon fallback-spinner" aria-hidden="true" />
          <span className="fallback-label">Loading visualization...</span>
        </div>
      </div>
    </section>
  );
}
