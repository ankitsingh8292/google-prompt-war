import { Calendar, FileSpreadsheet, Menu } from 'lucide-react';
import { ACADEMIC_TERMS } from '../../data/mockData';

const VIEW_HEADERS = {
  overview: {
    title: 'Academic Performance Overview',
    subtitle: 'Real-time cohort metrics, subject benchmarks, and student risk status',
  },
  students: {
    title: 'Student Directory',
    subtitle: 'Individual attendance, marks, coursework completion, and risk standing',
  },
  analytics: {
    title: 'Subject & Trend Analytics',
    subtitle: 'Departmental subject scores, pass percentages, and monthly progression',
  },
  'risk-analysis': {
    title: 'Risk Analysis',
    subtitle: 'Deterministic threshold monitoring for attendance and academic standing',
  },
  reports: {
    title: 'Academic Reports',
    subtitle: 'Exportable cohort summaries and attendance audit sheets',
  },
  settings: {
    title: 'Dashboard Settings',
    subtitle: 'Configure evaluation thresholds, term preferences, and alert rules',
  },
};

export function Header({
  activeTab,
  onOpenSidebar,
  selectedTerm,
  onTermChange,
  isCustomUpload,
  uploadedFileName,
}) {
  const meta = VIEW_HEADERS[activeTab] || VIEW_HEADERS.overview;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>

        <div>
          <h1 className="topbar-title">{meta.title}</h1>
          <p className="topbar-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="topbar-right">
        {isCustomUpload && uploadedFileName && (
          <div className="header-dataset-pill" title={`Active CSV: ${uploadedFileName}`}>
            <FileSpreadsheet size={13} aria-hidden="true" />
            <span>{uploadedFileName}</span>
          </div>
        )}

        <label className="term-select-wrapper">
          <Calendar size={15} strokeWidth={2} aria-hidden="true" />
          <select
            className="term-select"
            aria-label="Select academic term"
            value={selectedTerm}
            onChange={(e) => onTermChange(e.target.value)}
          >
            {ACADEMIC_TERMS.map((term) => (
              <option key={term} value={term}>
                {term}
              </option>
            ))}
          </select>
        </label>

        <div className="user-chip">
          <div className="user-avatar">AD</div>
          <div className="user-meta">
            <div className="user-name">Academic Dean</div>
            <div className="user-role">Admin Portal</div>
          </div>
        </div>
      </div>
    </header>
  );
}
