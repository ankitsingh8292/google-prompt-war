export const ACADEMIC_TERMS = ['Fall 2026', 'Spring 2026', 'Fall 2025'];

/**
 * Compute deterministic student risk score:
 * riskScore = 0.6 * (100 - averageMarks) + 0.4 * (100 - attendance)
 */
export function calculateRiskScore(averageMarks, attendance) {
  const safeMarks = Math.min(100, Math.max(0, Number(averageMarks) || 0));
  const safeAttendance = Math.min(100, Math.max(0, Number(attendance) || 0));
  const rawScore = 0.6 * (100 - safeMarks) + 0.4 * (100 - safeAttendance);
  const rounded = Number(rawScore.toFixed(1));
  return rounded === 0 ? 0 : rounded;
}

/**
 * Map numeric risk score (0-100) to Low (0-34), Medium (35-59), or High (60-100).
 */
export function getRiskCategory(riskScore) {
  if (riskScore < 35) return 'Low';
  if (riskScore < 60) return 'Medium';
  return 'High';
}

export function calculateStudentRisk(averageMarks, attendance) {
  const riskScore = calculateRiskScore(averageMarks, attendance);
  const riskLevel = getRiskCategory(riskScore);
  return { riskScore, riskLevel };
}

export function calculateRiskLevel(marks, attendance) {
  return getRiskCategory(calculateRiskScore(marks, attendance));
}

const RAW_STUDENTS = [
  {
    id: 'EP-2026-001',
    name: 'Aarav Sharma',
    department: 'Computer Science',
    semester: 'Sem 5',
    attendance: 94,
    marks: 88,
    assignmentsCompleted: '12 / 12',
    trend: '+4.2%',
  },
  {
    id: 'EP-2026-002',
    name: 'Maya Patel',
    department: 'Data Science',
    semester: 'Sem 5',
    attendance: 91,
    marks: 84,
    assignmentsCompleted: '11 / 12',
    trend: '+2.8%',
  },
  {
    id: 'EP-2026-003',
    name: 'Liam O’Connor',
    department: 'Computer Science',
    semester: 'Sem 3',
    attendance: 68,
    marks: 56,
    assignmentsCompleted: '9 / 12',
    trend: '-1.5%',
  },
  {
    id: 'EP-2026-004',
    name: 'Sofia Rodriguez',
    department: 'Electrical Eng.',
    semester: 'Sem 5',
    attendance: 48,
    marks: 34,
    assignmentsCompleted: '6 / 12',
    trend: '-6.4%',
  },
  {
    id: 'EP-2026-005',
    name: 'Noah Kim',
    department: 'Data Science',
    semester: 'Sem 3',
    attendance: 89,
    marks: 81,
    assignmentsCompleted: '11 / 12',
    trend: '+3.1%',
  },
  {
    id: 'EP-2026-006',
    name: 'Zara Al-Mansoor',
    department: 'Biotechnology',
    semester: 'Sem 5',
    attendance: 71,
    marks: 59,
    assignmentsCompleted: '10 / 12',
    trend: '+0.9%',
  },
  {
    id: 'EP-2026-007',
    name: 'Ethan Brooks',
    department: 'Business Analytics',
    semester: 'Sem 3',
    attendance: 42,
    marks: 31,
    assignmentsCompleted: '5 / 12',
    trend: '-8.1%',
  },
  {
    id: 'EP-2026-008',
    name: 'Priya Nair',
    department: 'Computer Science',
    semester: 'Sem 7',
    attendance: 96,
    marks: 92,
    assignmentsCompleted: '12 / 12',
    trend: '+5.0%',
  },
  {
    id: 'EP-2026-009',
    name: 'Lucas Meyer',
    department: 'Electrical Eng.',
    semester: 'Sem 5',
    attendance: 64,
    marks: 52,
    assignmentsCompleted: '8 / 12',
    trend: '-2.3%',
  },
  {
    id: 'EP-2026-010',
    name: 'Chloe Chen',
    department: 'Data Science',
    semester: 'Sem 7',
    attendance: 93,
    marks: 86,
    assignmentsCompleted: '12 / 12',
    trend: '+3.7%',
  },
  {
    id: 'EP-2026-011',
    name: 'Daniel Mensah',
    department: 'Business Analytics',
    semester: 'Sem 3',
    attendance: 46,
    marks: 35,
    assignmentsCompleted: '7 / 12',
    trend: '-4.9%',
  },
  {
    id: 'EP-2026-012',
    name: 'Ananya Verma',
    department: 'Biotechnology',
    semester: 'Sem 5',
    attendance: 88,
    marks: 79,
    assignmentsCompleted: '11 / 12',
    trend: '+2.1%',
  },
  {
    id: 'EP-2026-013',
    name: 'Oliver Grant',
    department: 'Computer Science',
    semester: 'Sem 5',
    attendance: 72,
    marks: 55,
    assignmentsCompleted: '9 / 12',
    trend: '+1.2%',
  },
  {
    id: 'EP-2026-014',
    name: 'Hannah Becker',
    department: 'Electrical Eng.',
    semester: 'Sem 7',
    attendance: 90,
    marks: 83,
    assignmentsCompleted: '11 / 12',
    trend: '+2.6%',
  },
];

export const STUDENTS = RAW_STUDENTS.map((student) => ({
  ...student,
  ...calculateStudentRisk(student.marks, student.attendance),
}));

export const SUBJECT_PERFORMANCE = [
  {
    subject: 'Mathematics',
    shortName: 'Math',
    avgMarks: 74,
    passRate: 86,
    highestMarks: 96,
  },
  {
    subject: 'Data Structures',
    shortName: 'DSA',
    avgMarks: 79,
    passRate: 90,
    highestMarks: 98,
  },
  {
    subject: 'Database Systems',
    shortName: 'DBMS',
    avgMarks: 82,
    passRate: 93,
    highestMarks: 97,
  },
  {
    subject: 'Operating Systems',
    shortName: 'OS',
    avgMarks: 68,
    passRate: 78,
    highestMarks: 91,
  },
  {
    subject: 'Applied Statistics',
    shortName: 'Stats',
    avgMarks: 76,
    passRate: 85,
    highestMarks: 95,
  },
  {
    subject: 'Software Eng.',
    shortName: 'SWE',
    avgMarks: 84,
    passRate: 95,
    highestMarks: 99,
  },
];

export const PERFORMANCE_TREND = [
  { period: 'Aug', avgMarks: 69.5, attendance: 85.2, passRate: 81 },
  { period: 'Sep', avgMarks: 71.8, attendance: 84.0, passRate: 83 },
  { period: 'Oct', avgMarks: 70.4, attendance: 81.5, passRate: 80 },
  { period: 'Nov', avgMarks: 74.2, attendance: 83.4, passRate: 85 },
  { period: 'Dec', avgMarks: 76.1, attendance: 84.8, passRate: 87 },
  { period: 'Jan', avgMarks: 78.3, attendance: 86.1, passRate: 89 },
];

export const TERM_REPORTS = [
  {
    id: 'RPT-2026-01',
    title: 'Mid-Term Cohort Performance Summary',
    category: 'Academic Overview',
    generatedOn: 'Dec 04, 2026',
    description:
      'Consolidated marks, attendance averages, and subject-level pass rates across all active departments.',
  },
  {
    id: 'RPT-2026-02',
    title: 'At-Risk Student Intervention Roster',
    category: 'Risk Analysis',
    generatedOn: 'Dec 06, 2026',
    description:
      'Filtered list of Medium and High risk students below attendance or assessment thresholds.',
  },
  {
    id: 'RPT-2026-03',
    title: 'Department Attendance & Engagement Audit',
    category: 'Attendance',
    generatedOn: 'Dec 08, 2026',
    description:
      'Monthly attendance trends and coursework completion ratios grouped by department.',
  },
];

export function getDashboardKpis(students, passThreshold = 50) {
  const totalStudents = students.length;
  if (totalStudents === 0) {
    return {
      totalStudents: 0,
      avgMarks: 0,
      avgAttendance: 0,
      passPercentage: 0,
      avgRiskScore: 0,
      atRiskCount: 0,
    };
  }

  const totalMarks = students.reduce((sum, s) => sum + s.marks, 0);
  const totalAttendance = students.reduce((sum, s) => sum + s.attendance, 0);
  const passedCount = students.filter((s) => s.marks >= passThreshold).length;
  const totalRiskScore = students.reduce(
    (sum, s) => sum + calculateRiskScore(s.marks, s.attendance),
    0
  );
  const atRiskCount = students.filter(
    (s) => getRiskCategory(calculateRiskScore(s.marks, s.attendance)) !== 'Low'
  ).length;

  return {
    totalStudents,
    avgMarks: Number((totalMarks / totalStudents).toFixed(1)),
    avgAttendance: Number((totalAttendance / totalStudents).toFixed(1)),
    passPercentage: Number(((passedCount / totalStudents) * 100).toFixed(1)),
    avgRiskScore: Number((totalRiskScore / totalStudents).toFixed(1)),
    atRiskCount,
  };
}

export function getRiskDistribution(students) {
  const counts = { Low: 0, Medium: 0, High: 0 };
  students.forEach((student) => {
    const score = calculateRiskScore(student.marks, student.attendance);
    const category = getRiskCategory(score);
    counts[category] += 1;
  });

  return [
    {
      name: 'Low Risk',
      level: 'Low',
      value: counts.Low,
      color: '#059669',
      description: 'Score 0–34 • On track',
    },
    {
      name: 'Medium Risk',
      level: 'Medium',
      value: counts.Medium,
      color: '#d97706',
      description: 'Score 35–59 • Needs monitoring',
    },
    {
      name: 'High Risk',
      level: 'High',
      value: counts.High,
      color: '#dc2626',
      description: 'Score 60–100 • Immediate attention',
    },
  ];
}

export function getDepartmentStanding(students) {
  const groups = new Map();

  students.forEach((student) => {
    const dept = student.department || 'General';
    if (!groups.has(dept)) {
      groups.set(dept, {
        count: 0,
        totalMarks: 0,
        totalAttendance: 0,
        totalRiskScore: 0,
        highRiskCount: 0,
      });
    }
    const entry = groups.get(dept);
    const riskScore = calculateRiskScore(student.marks, student.attendance);
    const category = getRiskCategory(riskScore);

    entry.count += 1;
    entry.totalMarks += student.marks;
    entry.totalAttendance += student.attendance;
    entry.totalRiskScore += riskScore;
    if (category === 'High') {
      entry.highRiskCount += 1;
    }
  });

  return Array.from(groups.entries())
    .map(([dept, stats]) => {
      const averageMarks = Number((stats.totalMarks / stats.count).toFixed(1));
      const averageAttendance = Number((stats.totalAttendance / stats.count).toFixed(1));
      const averageRiskScore = Number((stats.totalRiskScore / stats.count).toFixed(1));

      return {
        dept,
        students: stats.count,
        avgMarksNum: stats.totalMarks / stats.count,
        avgMarks: `${averageMarks.toFixed(1)}%`,
        attendance: `${averageAttendance.toFixed(1)}%`,
        averageMarks,
        averageAttendance,
        averageRiskScore,
        highRiskCount: stats.highRiskCount,
      };
    })
    .sort((a, b) => b.avgMarksNum - a.avgMarksNum);
}

export function getAtRiskStudents(students) {
  return students
    .map((student) => {
      const riskScore = calculateRiskScore(student.marks, student.attendance);
      return {
        ...student,
        riskScore,
        riskLevel: getRiskCategory(riskScore),
      };
    })
    .filter((student) => student.riskLevel !== 'Low')
    .sort((a, b) => b.riskScore - a.riskScore);
}

function makeShortName(label) {
  const trimmed = label.trim();
  if (trimmed.length <= 8) return trimmed;
  const words = trimmed.split(/\s+/);
  if (words.length >= 2) {
    return words
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 6);
  }
  return trimmed.slice(0, 8);
}

function buildGroupSubjectMetrics(groupMap, passThreshold) {
  return Array.from(groupMap.entries()).map(([subject, scores]) => {
    const avg = scores.reduce((sum, v) => sum + v, 0) / scores.length;
    const passed = scores.filter((v) => v >= passThreshold).length;
    const highest = Math.max(...scores);
    return {
      subject,
      shortName: makeShortName(subject),
      avgMarks: Number(avg.toFixed(1)),
      passRate: Number(((passed / scores.length) * 100).toFixed(1)),
      highestMarks: Number(highest.toFixed(1)),
    };
  });
}

function groupScoresByKey(students, getKey) {
  const grouped = new Map();
  students.forEach((student) => {
    const key = getKey(student);
    if (!key) return;
    if (!grouped.has(key)) {
      grouped.set(key, []);
    }
    grouped.get(key).push(student.marks);
  });
  return grouped;
}

export function getSubjectAnalytics(students, isCustomUpload, passThreshold = 50) {
  if (!isCustomUpload) {
    return {
      mode: 'sample-subjects',
      subtitle: 'Average marks and pass rate across core subjects',
      data: SUBJECT_PERFORMANCE,
    };
  }

  // 1. Check if uploaded students contain numeric subjectScores map
  const subjectTotals = new Map();
  students.forEach((student) => {
    if (student.subjectScores) {
      Object.entries(student.subjectScores).forEach(([subjectName, score]) => {
        if (typeof score === 'number' && Number.isFinite(score)) {
          if (!subjectTotals.has(subjectName)) {
            subjectTotals.set(subjectName, []);
          }
          subjectTotals.get(subjectName).push(score);
        }
      });
    }
  });

  if (subjectTotals.size > 0) {
    const data = buildGroupSubjectMetrics(subjectTotals, passThreshold);
    return {
      mode: 'uploaded-subject-columns',
      subtitle: `Calculated from ${data.length} subject column${data.length === 1 ? '' : 's'} in uploaded CSV`,
      data,
    };
  }

  // 2. Check if uploaded students have a categorical 'subject' field
  const bySubjectField = groupScoresByKey(students, (student) => student.subject);
  if (bySubjectField.size > 0) {
    return {
      mode: 'uploaded-subject-field',
      subtitle: 'Calculated from subject column in uploaded CSV',
      data: buildGroupSubjectMetrics(bySubjectField, passThreshold),
    };
  }

  // 3. Fallback: aggregate by department when no subject columns exist in CSV
  const byDepartment = groupScoresByKey(
    students,
    (student) => student.department || 'General'
  );
  return {
    mode: 'department-fallback',
    subtitle: 'Department-level performance (upload subject columns for subject breakdown)',
    data: buildGroupSubjectMetrics(byDepartment, passThreshold),
  };
}

export function getTrendAnalytics(students, isCustomUpload, passThreshold = 50) {
  if (!isCustomUpload) {
    return {
      subtitle: 'Monthly cohort marks and attendance progression',
      data: PERFORMANCE_TREND,
    };
  }

  // Prefer explicit 'period' column if present in uploaded rows
  const hasPeriod = students.some((s) => Boolean(s.period));
  const groupKey = hasPeriod ? 'period' : 'semester';

  const groups = new Map();
  students.forEach((student) => {
    const label = student[groupKey] || 'Cohort';
    if (!groups.has(label)) {
      groups.set(label, []);
    }
    groups.get(label).push(student);
  });

  const entries = Array.from(groups.entries());
  if (!hasPeriod && entries.length > 1) {
    entries.sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
  }

  const data = entries.map(([period, rows]) => {
    const avgMarks = rows.reduce((sum, r) => sum + r.marks, 0) / rows.length;
    const attendance = rows.reduce((sum, r) => sum + r.attendance, 0) / rows.length;
    const passed = rows.filter((r) => r.marks >= passThreshold).length;
    return {
      period,
      avgMarks: Number(avgMarks.toFixed(1)),
      attendance: Number(attendance.toFixed(1)),
      passRate: Number(((passed / rows.length) * 100).toFixed(1)),
    };
  });

  return {
    subtitle: hasPeriod
      ? 'Performance and attendance across uploaded periods'
      : entries.length > 1
        ? 'Performance and attendance across uploaded semesters'
        : 'Cohort summary from uploaded CSV (include multiple semesters or period column for trend)',
    data,
  };
}
