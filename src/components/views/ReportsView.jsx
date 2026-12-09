import { Download, FileSpreadsheet } from 'lucide-react';
import { calculateRiskScore, getRiskCategory, TERM_REPORTS } from '../../data/mockData';
import { buildStudentReportCsv } from '../../utils/csvExport';
import { SectionCard } from '../common/SectionCard';

function downloadCsv(filename, students) {
  const csvContent = buildStudentReportCsv(students);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ReportsView({ students, selectedTerm }) {
  const atRiskStudents = students.filter(
    (s) => getRiskCategory(calculateRiskScore(s.marks, s.attendance)) !== 'Low'
  );

  const handleDownload = (report) => {
    const subset = report.category === 'Risk Analysis' ? atRiskStudents : students;
    const slug = report.id.toLowerCase();
    downloadCsv(`${slug}-${selectedTerm.replace(/\s+/g, '-').toLowerCase()}.csv`, subset);
  };

  return (
    <SectionCard
      title={`Academic Reports — ${selectedTerm}`}
      subtitle="Export structured CSV summaries from the current cohort dataset"
    >
      <div className="report-list">
        {TERM_REPORTS.map((report) => {
          const count =
            report.category === 'Risk Analysis' ? atRiskStudents.length : students.length;

          return (
            <div key={report.id} className="report-item">
              <div className="report-info">
                <div className="report-icon">
                  <FileSpreadsheet size={20} strokeWidth={2} aria-hidden="true" />
                </div>
                <div>
                  <div className="student-name">{report.title}</div>
                  <div className="student-id">
                    {report.category} • Generated {report.generatedOn} • {count} records
                  </div>
                  <p className="criteria-desc" style={{ marginTop: 4 }}>
                    {report.description}
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="btn-primary"
                onClick={() => handleDownload(report)}
              >
                <Download size={15} />
                <span>Export CSV</span>
              </button>
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}
