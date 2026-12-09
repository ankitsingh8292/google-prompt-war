import { lazy, Suspense } from 'react';
import { Award, CalendarCheck2, CheckCircle2, Users } from 'lucide-react';
import {
  getDashboardKpis,
  getDepartmentStanding,
  getRiskDistribution,
  getSubjectAnalytics,
  getTrendAnalytics,
} from '../../data/mockData';
import { buildAnonymizedCohortSummary } from '../../utils/insightsPayload';
import { CsvUploadControls } from '../common/CsvUploadControls';
import { KpiCard } from '../common/KpiCard';
import { ChartLoadingFallback } from '../common/LoadingFallback';
import { AiInsightsPanel } from '../insights/AiInsightsPanel';
import { StudentTable } from '../students/StudentTable';

const SubjectPerformanceChart = lazy(() =>
  import('../charts/SubjectPerformanceChart').then((m) => ({
    default: m.SubjectPerformanceChart,
  }))
);
const PerformanceTrendChart = lazy(() =>
  import('../charts/PerformanceTrendChart').then((m) => ({
    default: m.PerformanceTrendChart,
  }))
);
const RiskDistributionChart = lazy(() =>
  import('../charts/RiskDistributionChart').then((m) => ({
    default: m.RiskDistributionChart,
  }))
);

export function OverviewView({
  students,
  passThreshold,
  selectedTerm,
  isCustomUpload,
  uploadedFileName,
  csvControlsProps,
}) {
  const kpis = getDashboardKpis(students, passThreshold);
  const riskData = getRiskDistribution(students);
  const departmentStanding = getDepartmentStanding(students);
  const subjectAnalytics = getSubjectAnalytics(students, isCustomUpload, passThreshold);
  const trendAnalytics = getTrendAnalytics(students, isCustomUpload, passThreshold);
  const anonymizedSummary = buildAnonymizedCohortSummary(students, {
    academicTerm: selectedTerm,
    passThreshold,
    isCustomUpload,
  });
  const datasetVersionKey = `${selectedTerm}|${isCustomUpload}|${uploadedFileName}|${students.length}|${passThreshold}`;

  const subjectChartTitle =
    subjectAnalytics.mode === 'department-fallback'
      ? 'Department-Wise Performance'
      : 'Subject-Wise Performance';

  return (
    <>
      <CsvUploadControls {...csvControlsProps} />

      <section className="kpi-grid" aria-label="Key performance indicators">
        <KpiCard
          label="Total Students"
          value={kpis.totalStudents}
          icon={Users}
          trend={isCustomUpload ? 'CSV Loaded' : '+6.4%'}
          trendDirection="positive"
          caption={isCustomUpload ? 'Uploaded cohort' : 'Active cohort'}
          accent="navy"
        />
        <KpiCard
          label="Average Marks"
          value={`${kpis.avgMarks}%`}
          icon={Award}
          trend={isCustomUpload ? `${subjectAnalytics.data.length} groups` : '+3.1%'}
          trendDirection="positive"
          caption={
            subjectAnalytics.mode === 'department-fallback'
              ? `Across ${subjectAnalytics.data.length} departments`
              : `Across ${subjectAnalytics.data.length} subjects`
          }
          accent="purple"
        />
        <KpiCard
          label="Average Attendance"
          value={`${kpis.avgAttendance}%`}
          icon={CalendarCheck2}
          trend={isCustomUpload ? 'Recalculated' : '+1.8%'}
          trendDirection="positive"
          caption="Term-to-date"
          accent="navy"
        />
        <KpiCard
          label="Pass Percentage"
          value={`${kpis.passPercentage}%`}
          icon={CheckCircle2}
          trend={kpis.passPercentage >= 75 ? 'On Target' : 'Needs Review'}
          trendDirection={kpis.passPercentage >= 75 ? 'positive' : 'negative'}
          caption={`Threshold >= ${passThreshold}%`}
          accent="purple"
        />
      </section>

      <section className="charts-grid-top" aria-label="Subject and trend charts">
        <Suspense
          fallback={
            <ChartLoadingFallback
              title={subjectChartTitle}
              subtitle={subjectAnalytics.subtitle}
            />
          }
        >
          <SubjectPerformanceChart
            data={subjectAnalytics.data}
            title={subjectChartTitle}
            subtitle={subjectAnalytics.subtitle}
          />
        </Suspense>
        <Suspense
          fallback={
            <ChartLoadingFallback
              title="Student Performance Trend"
              subtitle={trendAnalytics.subtitle}
            />
          }
        >
          <PerformanceTrendChart
            data={trendAnalytics.data}
            subtitle={trendAnalytics.subtitle}
          />
        </Suspense>
      </section>

      <section className="charts-grid-bottom" aria-label="Risk distribution and summary">
        <Suspense
          fallback={
            <ChartLoadingFallback
              title="Risk Distribution"
              subtitle="Cohort breakdown by academic and attendance risk tier"
              height={260}
            />
          }
        >
          <RiskDistributionChart data={riskData} />
        </Suspense>
        <div className="section-card">
          <div className="section-card-header">
            <div>
              <h2 className="section-card-title">Department Standing</h2>
              <p className="section-card-subtitle">Average marks and attendance by program</p>
            </div>
          </div>
          <div className="section-card-body">
            <div className="risk-summary-list">
              {departmentStanding.map((item) => (
                <div key={item.dept} className="risk-summary-item">
                  <div>
                    <div className="risk-summary-name">{item.dept}</div>
                    <div className="risk-summary-desc">
                      {item.students} enrolled student{item.students === 1 ? '' : 's'}
                    </div>
                  </div>
                  <div className="risk-summary-count">
                    <div className="risk-summary-num">{item.avgMarks}</div>
                    <div className="risk-summary-pct">{item.attendance} att.</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <AiInsightsPanel key={datasetVersionKey} summary={anonymizedSummary} />

      <StudentTable students={students} />
    </>
  );
}
