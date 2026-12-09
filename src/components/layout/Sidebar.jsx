import {
  AlertTriangle,
  BarChart3,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Users,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'risk-analysis', label: 'Risk Analysis', icon: AlertTriangle, hasBadge: true },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  isOpen,
  onClose,
  selectedTerm,
  highRiskCount,
  departmentCount = 5,
}) {
  const handleNavigation = (id) => {
    onSelectTab(id);
    onClose();
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Primary Navigation">
        <div className="sidebar-brand">
          <div className="brand-identity">
            <div className="brand-logo">
              <GraduationCap size={22} strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div className="brand-text">
              <span className="brand-title">EduPulse AI</span>
              <span className="brand-subtitle">Performance Intelligence</span>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-section-label">Workspace</div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleNavigation(item.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={18} className="nav-icon" strokeWidth={2} aria-hidden="true" />
                <span>{item.label}</span>
                {item.hasBadge && highRiskCount > 0 && (
                  <span className="nav-badge" title={`${highRiskCount} high risk students`}>
                    {highRiskCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="term-card">
            <div className="term-card-label">Active Academic Term</div>
            <div className="term-card-value">{selectedTerm}</div>
            <div className="term-card-meta">
              {departmentCount} Department{departmentCount === 1 ? '' : 's'} • Cohort Analytics
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
