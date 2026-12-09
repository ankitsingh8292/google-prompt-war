import { lazy, Suspense } from 'react';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { ChartLoadingFallback } from '../common/LoadingFallback';

const SubjectPerformanceChartImpl = lazy(() =>
  import('./SubjectPerformanceChart').then((m) => ({
    default: m.SubjectPerformanceChart,
  }))
);

const PerformanceTrendChartImpl = lazy(() =>
  import('./PerformanceTrendChart').then((m) => ({
    default: m.PerformanceTrendChart,
  }))
);

const RiskDistributionChartImpl = lazy(() =>
  import('./RiskDistributionChart').then((m) => ({
    default: m.RiskDistributionChart,
  }))
);

export function LazySubjectPerformanceChart({
  data,
  title = 'Subject-Wise Performance',
  subtitle = 'Average marks and pass rate across core subjects',
}) {
  return (
    <ErrorBoundary title={`Unable to load "${title}"`}>
      <Suspense fallback={<ChartLoadingFallback title={title} subtitle={subtitle} />}>
        <SubjectPerformanceChartImpl data={data} title={title} subtitle={subtitle} />
      </Suspense>
    </ErrorBoundary>
  );
}

export function LazyPerformanceTrendChart({
  data,
  title = 'Student Performance Trend',
  subtitle = 'Monthly cohort marks and attendance progression',
}) {
  return (
    <ErrorBoundary title={`Unable to load "${title}"`}>
      <Suspense fallback={<ChartLoadingFallback title={title} subtitle={subtitle} />}>
        <PerformanceTrendChartImpl data={data} title={title} subtitle={subtitle} />
      </Suspense>
    </ErrorBoundary>
  );
}

export function LazyRiskDistributionChart({ data }) {
  return (
    <ErrorBoundary title="Unable to load Risk Distribution chart">
      <Suspense
        fallback={
          <ChartLoadingFallback
            title="Risk Distribution"
            subtitle="Cohort breakdown by academic and attendance risk tier"
            height={260}
          />
        }
      >
        <RiskDistributionChartImpl data={data} />
      </Suspense>
    </ErrorBoundary>
  );
}
