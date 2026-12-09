export function SectionCard({ title, subtitle, action, children }) {
  return (
    <section className="section-card">
      <div className="section-card-header">
        <div>
          <h2 className="section-card-title">{title}</h2>
          {subtitle && <p className="section-card-subtitle">{subtitle}</p>}
        </div>
        {action && <div>{action}</div>}
      </div>
      <div className="section-card-body">{children}</div>
    </section>
  );
}
