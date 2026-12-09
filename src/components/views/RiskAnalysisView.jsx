import { lazy, Suspense } from 'react';
import { AlertCircle, Calculator, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import {
  calculateRiskScore,
  getDashboardKpis,
  getRiskCategory,
  getRiskDistribution,
} from '../../data/mockData';
import { KpiCard } from '../common/KpiCard';
import { ChartLoadingFallback } from '../common/LoadingFallback';
import { RiskBadge } from '../common/RiskBadge';
import { SectionCard } from '../common/SectionCard';
import { StudentTable } from '../students/StudentTable';

const RiskDistributionChart = lazy(() =>
  import('../charts/RiskDistributionChart').then((m) => ({
    default: m.RiskDistributionChart,
  }))
);

export function RiskAnalysisView({ students, passThreshold }) {
  const kpis = getDashboardKpis(students, passThreshold);
  const riskData = getRiskDistribution(students);

  const lowCount = riskData.find((d) => d.level === 'Low')?.value ?? 0;
  const mediumCount = riskData.find((d) => d.level === 'Medium')?.value ?? 0;
  const highCount = riskData.find((d) => d.level === 'High')?.value ?? 0;

  const flaggedStudents = students
    .map((student) => {
      const riskScore = calculateRiskScore(student.marks, student.attendance);
      return {
        ...student,
        riskScore,
        riskLevel: getRiskCategory(riskScore),
      };
    })
    .filter((s) => s.riskLevel !== 'Low')
    .sort((a, b) => b.riskScore - a.riskScore);

  return (
    <>
      <section className="kpi-grid" aria-label="Risk analysis summary metrics">
        <KpiCard
          label="Cohort Avg Risk Score"
          value={kpis.avgRiskScore}
          icon={Calculator}
          caption="Scale: 0 (lowest) – 100 (highest)"
          accent="navy"
        />
        <KpiCard
          label="Need Attention"
          value={kpis.atRiskCount}
          icon={ShieldAlert}
          caption="Medium + High risk students"
          accent="purple"
        />
        <KpiCard
          label="High Risk (60–100)"
          value={highCount}
          icon={AlertCircle}
          caption="Priority intervention"
          accent="navy"
        />
        <KpiCard
          label="On Track (0–34)"
          value={lowCount}
          icon={CheckCircle2}
          caption="Low risk standing"
          accent="purple"
        />
      </section>

      <SectionCard
        title="How Risk Scores Are Calculated"
        subtitle="Transparent weighted heuristic using current marks and attendance"
      >
        <div className="methodology-layout">
          <div className="formula-box">
            <div className="formula-label">Deterministic Formula</div>
            <code className="formula-code">
              riskScore = 0.6 × (100 − averageMarks) + 0.4 × (100 − attendance)
            </code>
            <p className="criteria-desc" style={{ marginTop: 8 }}>
              Academic performance deficit contributes <strong>60%</strong> and attendance deficit
              contributes <strong>40%</strong>, producing a score from <strong>0</strong> (100%
              marks &amp; 100% attendance) to <strong>100</strong> (0% marks &amp; 0% attendance).
            </p>
          </div>

          <div className="heuristic-note" role="note">
            <Info size={18} className="heuristic-note-icon" aria-hidden="true" />
            <div>
              <strong>Rule-Based Heuristic Notice:</strong> This risk score is a transparent,
              rule-based weighted calculation over current student metrics. It is{' '}
              <strong>not</strong> a trained machine learning model and does not represent a
              guaranteed prediction of future grades or dropout outcomes.
            </div>
          </div>
        </div>
      </SectionCard>

      <section className="three-col-grid" aria-label="Risk category bands">
        <div className="criteria-card">
          <div className="criteria-header">
            <RiskBadge level="Low" />
            <span className="criteria-count">{lowCount} students</span>
          </div>
          <div className="criteria-title">Score 0–34 • Low Risk</div>
          <p className="criteria-desc">
            Strong academic marks and consistent attendance. Students remain on standard academic
            progression.
          </p>
        </div>

        <div className="criteria-card">
          <div className="criteria-header">
            <RiskBadge level="Medium" />
            <span className="criteria-count">{mediumCount} students</span>
          </div>
          <div className="criteria-title">Score 35–59 • Medium Risk</div>
          <p className="criteria-desc">
            Moderate gap in marks or attendance. Recommended for advisor check-in and early
            academic support.
          </p>
        </div>

        <div className="criteria-card">
          <div className="criteria-header">
            <RiskBadge level="High" />
            <span className="criteria-count">{highCount} students</span>
          </div>
          <div className="criteria-title">Score 60–100 • High Risk</div>
          <p className="criteria-desc">
            Substantial deficit in marks and/or attendance. Flagged for immediate faculty outreach
            and recovery planning.
          </p>
        </div>
      </section>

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

      <StudentTable
        students={flaggedStudents}
        title="Students Needing Attention (Medium & High Risk)"
        subtitle="Sorted from highest risk score to lowest (score >= 35)"
      />
    </>
  );
}
