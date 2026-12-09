import {
  calculateRiskScore,
  getDashboardKpis,
  getRiskCategory,
  getRiskDistribution,
  getSubjectAnalytics,
  getTrendAnalytics,
} from '../data/mockData.js';

/**
 * Build a strictly anonymized aggregate summary for /api/insights.
 * Never includes student names, IDs, or individual student records.
 */
export function buildAnonymizedCohortSummary(
  students,
  { academicTerm = 'Fall 2026', passThreshold = 50, isCustomUpload = false } = {}
) {
  const kpis = getDashboardKpis(students, passThreshold);
  const riskDist = getRiskDistribution(students);
  const riskCounts = Object.fromEntries(
    riskDist.map((item) => [item.level.toLowerCase(), item.value])
  );

  const deptGroups = new Map();
  students.forEach((student) => {
    const dept = student.department || 'General';
    if (!deptGroups.has(dept)) {
      deptGroups.set(dept, {
        studentCount: 0,
        totalMarks: 0,
        totalAttendance: 0,
        totalRiskScore: 0,
        highRiskCount: 0,
      });
    }
    const entry = deptGroups.get(dept);
    const riskScore = calculateRiskScore(student.marks, student.attendance);
    const category = getRiskCategory(riskScore);

    entry.studentCount += 1;
    entry.totalMarks += student.marks;
    entry.totalAttendance += student.attendance;
    entry.totalRiskScore += riskScore;
    if (category === 'High') {
      entry.highRiskCount += 1;
    }
  });

  const departmentSummaries = Array.from(deptGroups.entries())
    .map(([department, stats]) => ({
      department,
      studentCount: stats.studentCount,
      averageMarks: Number((stats.totalMarks / stats.studentCount).toFixed(1)),
      averageAttendance: Number((stats.totalAttendance / stats.studentCount).toFixed(1)),
      averageRiskScore: Number((stats.totalRiskScore / stats.studentCount).toFixed(1)),
      highRiskCount: stats.highRiskCount,
    }))
    .sort((a, b) => b.averageRiskScore - a.averageRiskScore);

  const subjectAnalytics = getSubjectAnalytics(students, isCustomUpload, passThreshold);
  const trendAnalytics = getTrendAnalytics(students, isCustomUpload, passThreshold);

  return {
    academicTerm,
    datasetSource: isCustomUpload ? 'uploaded-csv' : 'sample',
    totalStudents: kpis.totalStudents,
    averageMarks: kpis.avgMarks,
    averageAttendance: kpis.avgAttendance,
    passPercentage: kpis.passPercentage,
    passThreshold,
    averageRiskScore: kpis.avgRiskScore,
    riskDistribution: {
      low: riskCounts.low ?? 0,
      medium: riskCounts.medium ?? 0,
      high: riskCounts.high ?? 0,
    },
    departmentSummaries,
    subjectSummaries: subjectAnalytics.data.map((item) => ({
      subject: item.subject,
      averageMarks: item.avgMarks,
      passRate: item.passRate,
      highestMarks: item.highestMarks,
    })),
    trendSummaries: trendAnalytics.data.map((item) => ({
      period: item.period,
      averageMarks: item.avgMarks,
      averageAttendance: item.attendance,
      passRate: item.passRate,
    })),
  };
}
