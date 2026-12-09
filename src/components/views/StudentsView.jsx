import { CheckCircle2, GraduationCap, UserCheck, Users } from 'lucide-react';
import {
  calculateRiskScore,
  getDashboardKpis,
  getRiskCategory,
} from '../../data/mockData';
import { CsvUploadControls } from '../common/CsvUploadControls';
import { KpiCard } from '../common/KpiCard';
import { StudentTable } from '../students/StudentTable';

export function StudentsView({
  students,
  passThreshold,
  attendanceThreshold = 75,
  csvControlsProps,
}) {
  const kpis = getDashboardKpis(students, passThreshold);
  const lowRiskCount = students.filter(
    (s) => getRiskCategory(calculateRiskScore(s.marks, s.attendance)) === 'Low'
  ).length;
  const targetAttendanceCount = students.filter(
    (s) => s.attendance >= attendanceThreshold
  ).length;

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
          label={`Attendance (>=${attendanceThreshold}%)`}
          value={targetAttendanceCount}
          icon={UserCheck}
          caption="Meeting benchmark"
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
        attendanceThreshold={attendanceThreshold}
        title="All Enrolled Students"
        subtitle="Filter by risk badge or search by name, ID, and department"
      />
    </>
  );
}
