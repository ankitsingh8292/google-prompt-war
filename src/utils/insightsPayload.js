import {
  getDashboardKpis,
  getDepartmentStanding,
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

  const departmentSummaries = getDepartmentStanding(students)
    .map((item) => ({
      department: item.dept,
      studentCount: item.students,
      averageMarks: item.averageMarks,
      averageAttendance: item.averageAttendance,
      averageRiskScore: item.averageRiskScore,
      highRiskCount: item.highRiskCount,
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
