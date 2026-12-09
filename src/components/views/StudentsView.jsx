import { CheckCircle2, GraduationCap, UserCheck, Users } from 'lucide-react';
import {
  calculateRiskScore,
  getDashboardKpis,
  getRiskCategory,
} from '../../data/mockData';
import { CsvUploadControls } from '../common/CsvUploadControls';
import { KpiCard } from '../common/KpiCard';
import { StudentTable } from '../students/StudentTable';

export function StudentsView({ students, passThreshold, csvControlsProps }) {
  const kpis = getDashboardKpis(students, passThreshold);
  const lowRiskCount = students.filter(
    (s) => getRiskCategory(calculateRiskScore(s.marks, s.attendance)) === 'Low'
  ).length;
  const highAttendanceCount = students.filter((s) => s.attendance >= 85).length;

  return (
    <>
      <CsvUploadControls {...csvControlsProps} />

      <section className="kpi-grid">
        <KpiCard
          label="Enrolled Students"
          value={kpis.totalStudents}
          icon={Users}
          caption="All active semesters"
          accent="navy"
        />
        <KpiCard
          label="Good Standing"
          value={lowRiskCount}
          icon={CheckCircle2}
          caption="Low risk tier"
          accent="purple"
        />
        <KpiCard
          label="High Attendance (>=85%)"
          value={highAttendanceCount}
          icon={UserCheck}
          caption="Consistent presence"
          accent="navy"
        />
        <KpiCard
          label="Cohort Mean Score"
          value={`${kpis.avgMarks}%`}
          icon={GraduationCap}
          caption="Weighted term average"
          accent="purple"
        />
      </section>

      <StudentTable
        students={students}
        title="All Enrolled Students"
        subtitle="Filter by risk badge or search by name, ID, and department"
      />
    </>
  );
}
