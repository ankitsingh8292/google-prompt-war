import { lazy, Suspense } from 'react';
import { getSubjectAnalytics, getTrendAnalytics } from '../../data/mockData';
import { ChartLoadingFallback } from '../common/LoadingFallback';
import { SectionCard } from '../common/SectionCard';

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

export function AnalyticsView({ students, isCustomUpload, passThreshold }) {
  const subjectAnalytics = getSubjectAnalytics(students, isCustomUpload, passThreshold);
  const trendAnalytics = getTrendAnalytics(students, isCustomUpload, passThreshold);

  const isDepartmentFallback = subjectAnalytics.mode === 'department-fallback';
  const subjectChartTitle = isDepartmentFallback
    ? 'Department-Wise Performance'
    : 'Subject-Wise Performance';

  return (
    <>
      <section className="charts-grid-top">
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

      <SectionCard
        title={isDepartmentFallback ? 'Department Benchmark Breakdown' : 'Subject Benchmark Breakdown'}
        subtitle={
          isDepartmentFallback
            ? 'Department-level average marks, highest score, and pass rate (upload subject columns for course breakdown)'
            : 'Detailed comparison of average marks, highest score, and pass rate per course'
        }
      >
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>{isDepartmentFallback ? 'Department' : 'Subject'}</th>
                <th>Code</th>
                <th>Average Marks</th>
                <th>Highest Marks</th>
                <th>Pass Rate</th>
              </tr>
            </thead>
            <tbody>
              {subjectAnalytics.data.map((row) => (
                <tr key={row.subject}>
                  <td>
                    <strong>{row.subject}</strong>
                  </td>
                  <td>{row.shortName}</td>
                  <td>{row.avgMarks}%</td>
                  <td>{row.highestMarks}%</td>
                  <td>
                    <div className="progress-cell">
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${row.passRate}%` }} />
                      </div>
                      <span className="progress-value">{row.passRate}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </>
  );
}
