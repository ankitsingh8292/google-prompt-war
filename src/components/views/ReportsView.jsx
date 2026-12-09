import { Download, FileSpreadsheet } from 'lucide-react';
import { getAtRiskStudents, TERM_REPORTS } from '../../data/mockData';
import { buildStudentReportCsv, downloadCsvFile } from '../../utils/csvExport';
import { SectionCard } from '../common/SectionCard';

export function ReportsView({ students, selectedTerm }) {
  const atRiskStudents = getAtRiskStudents(students);

  const handleDownload = (report) => {
    const subset = report.category === 'Risk Analysis' ? atRiskStudents : students;
    const slug = report.id.toLowerCase();
    downloadCsvFile(
      `${slug}-${selectedTerm.replace(/\s+/g, '-').toLowerCase()}.csv`,
      buildStudentReportCsv(subset)
    );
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
                  <p className="criteria-desc report-desc">{report.description}</p>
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
