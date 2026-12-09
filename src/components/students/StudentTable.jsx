import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { calculateRiskScore, getRiskCategory } from '../../data/mockData';
import { RiskBadge } from '../common/RiskBadge';
import { SectionCard } from '../common/SectionCard';

const RISK_FILTERS = ['All', 'Low', 'Medium', 'High'];

function getInitials(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) {
    return 'ST';
  }
  return parts
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function StudentTable({
  students,
  attendanceThreshold = 75,
  title = 'Student Performance Roster',
  subtitle = 'Individual academic marks, attendance rate, risk score, and risk category',
  defaultRiskFilter = 'All',
  showFilters = true,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState(defaultRiskFilter);

  const enrichedStudents = useMemo(
    () =>
      students.map((student) => {
        const riskScore =
          typeof student.riskScore === 'number'
            ? student.riskScore
            : calculateRiskScore(student.marks, student.attendance);
        const riskLevel = getRiskCategory(riskScore);
        return { ...student, riskScore, riskLevel };
      }),
    [students]
  );

  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return enrichedStudents.filter((student) => {
      const matchesRisk = riskFilter === 'All' || student.riskLevel === riskFilter;
      const matchesQuery =
        !query ||
        String(student.name ?? '').toLowerCase().includes(query) ||
        String(student.id ?? '').toLowerCase().includes(query) ||
        String(student.department ?? '').toLowerCase().includes(query);

      return matchesRisk && matchesQuery;
    });
  }, [enrichedStudents, searchQuery, riskFilter]);

  return (
    <SectionCard
      title={title}
      subtitle={subtitle}
      action={
        showFilters && (
          <div className="table-controls">
            <div className="search-input-box">
              <Search size={15} className="search-input-icon" aria-hidden="true" />
              <input
                type="text"
                className="search-input"
                placeholder="Search name, ID, or department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search students"
              />
            </div>

            <div className="filter-pills" role="group" aria-label="Filter by risk category">
              {RISK_FILTERS.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  className={`filter-pill ${riskFilter === filter ? 'active' : ''}`}
                  onClick={() => setRiskFilter(filter)}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>
        )
      }
    >
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Department</th>
              <th>Semester</th>
              <th>Attendance</th>
              <th>Avg Marks</th>
              <th>Assignments</th>
              <th>Term Change</th>
              <th>Risk Score</th>
              <th>Risk Category</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.length === 0 ? (
              <tr>
                <td colSpan={9} className="table-empty">
                  No students match the selected search or risk filter.
                </td>
              </tr>
            ) : (
              filteredStudents.map((student) => {
                const attendanceVal = Math.min(100, Math.max(0, Number(student.attendance) || 0));
                const isLowAttendance = attendanceVal < attendanceThreshold;
                const trendText = String(student.trend ?? '0.0%');
                const isNegativeTrend = trendText.startsWith('-');
                const tierClass = student.riskLevel.toLowerCase();
                const displayName = String(student.name || 'Unnamed Student');

                return (
                  <tr key={student.id}>
                    <td>
                      <div className="student-cell">
                        <div className="student-avatar">{getInitials(displayName)}</div>
                        <div>
                          <div className="student-name">{displayName}</div>
                          <div className="student-id">{student.id}</div>
                        </div>
                      </div>
                    </td>
                    <td>{student.department || '—'}</td>
                    <td>{student.semester || '—'}</td>
                    <td>
                      <div
                        className="progress-cell"
                        title={
                          isLowAttendance
                            ? `Below ${attendanceThreshold}% attendance benchmark`
                            : undefined
                        }
                      >
                        <div className="progress-track">
                          <div
                            className={`progress-fill ${isLowAttendance ? 'low-attendance' : ''}`}
                            style={{ width: `${attendanceVal}%` }}
                          />
                        </div>
                        <span className="progress-value">{attendanceVal}%</span>
                      </div>
                    </td>
                    <td>
                      <strong>{student.marks}%</strong>
                    </td>
                    <td>{student.assignmentsCompleted || '—'}</td>
                    <td className={isNegativeTrend ? 'trend-negative' : 'trend-positive'}>
                      {trendText}
                    </td>
                    <td>
                      <span className={`risk-score-pill ${tierClass}`}>
                        {student.riskScore.toFixed(1)}
                        <span className="risk-score-max"> / 100</span>
                      </span>
                    </td>
                    <td>
                      <RiskBadge level={student.riskLevel} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}
