import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getAtRiskStudents,
  getDepartmentStanding,
  getSubjectAnalytics,
  getTrendAnalytics,
  PERFORMANCE_TREND,
  STUDENTS,
  SUBJECT_PERFORMANCE,
} from '../src/data/mockData.js';

test('getDepartmentStanding computes ordered department averages and high-risk counts', () => {
  const standing = getDepartmentStanding(STUDENTS);
  assert.equal(standing.length, 5);
  assert.equal(standing[0].dept, 'Data Science');
  assert.equal(standing[0].students, 3);
  assert.equal(standing[standing.length - 1].dept, 'Business Analytics');
  assert.equal(standing[standing.length - 1].highRiskCount, 2);

  for (let i = 1; i < standing.length; i += 1) {
    assert.ok(standing[i - 1].avgMarksNum >= standing[i].avgMarksNum);
  }
});

test('getAtRiskStudents returns Medium and High risk students sorted by riskScore descending', () => {
  const flagged = getAtRiskStudents(STUDENTS);
  assert.equal(flagged.length, 7);
  assert.ok(flagged.every((s) => s.riskLevel !== 'Low'));

  for (let i = 1; i < flagged.length; i += 1) {
    assert.ok(flagged[i - 1].riskScore >= flagged[i].riskScore);
  }
});

test('getSubjectAnalytics supports sample, uploaded subject columns, subject field, and department fallback', () => {
  const sampleMode = getSubjectAnalytics(STUDENTS, false, 50);
  assert.equal(sampleMode.mode, 'sample-subjects');
  assert.deepEqual(sampleMode.data, SUBJECT_PERFORMANCE);

  const withSubjectCols = [
    { department: 'CS', marks: 80, subjectScores: { Math: 90, OS: 40 } },
    { department: 'DS', marks: 70, subjectScores: { Math: 70, OS: 60 } },
  ];
  const colsMode = getSubjectAnalytics(withSubjectCols, true, 50);
  assert.equal(colsMode.mode, 'uploaded-subject-columns');
  assert.deepEqual(colsMode.data, [
    { subject: 'Math', shortName: 'Math', avgMarks: 80, passRate: 100, highestMarks: 90 },
    { subject: 'OS', shortName: 'OS', avgMarks: 50, passRate: 50, highestMarks: 60 },
  ]);

  const withSubjectField = [
    { department: 'CS', marks: 90, subject: 'Algorithms' },
    { department: 'CS', marks: 40, subject: 'Algorithms' },
  ];
  const fieldMode = getSubjectAnalytics(withSubjectField, true, 50);
  assert.equal(fieldMode.mode, 'uploaded-subject-field');
  assert.equal(fieldMode.data[0].avgMarks, 65);
  assert.equal(fieldMode.data[0].passRate, 50);

  const fallbackStudents = [
    { department: 'Computer Science', marks: 80 },
    { department: 'Computer Science', marks: 60 },
    { department: 'Data Science', marks: 40 },
  ];
  const fallbackMode = getSubjectAnalytics(fallbackStudents, true, 50);
  assert.equal(fallbackMode.mode, 'department-fallback');
  assert.equal(fallbackMode.data.length, 2);
  assert.equal(fallbackMode.data[0].avgMarks, 70);
  assert.equal(fallbackMode.data[1].passRate, 0);
});

test('getTrendAnalytics handles sample data, period column, and multi-semester sorting', () => {
  const sampleTrend = getTrendAnalytics(STUDENTS, false, 50);
  assert.deepEqual(sampleTrend.data, PERFORMANCE_TREND);

  const periodRows = [
    { period: 'Quiz 1', semester: 'Sem 1', marks: 60, attendance: 80 },
    { period: 'Quiz 2', semester: 'Sem 1', marks: 80, attendance: 90 },
  ];
  const periodTrend = getTrendAnalytics(periodRows, true, 50);
  assert.equal(periodTrend.data.length, 2);
  assert.equal(periodTrend.data[0].period, 'Quiz 1');
  assert.equal(periodTrend.data[1].avgMarks, 80);

  const semesterRows = [
    { semester: 'Sem 5', marks: 80, attendance: 90 },
    { semester: 'Sem 3', marks: 60, attendance: 70 },
  ];
  const semesterTrend = getTrendAnalytics(semesterRows, true, 50);
  assert.deepEqual(
    semesterTrend.data.map((d) => d.period),
    ['Sem 3', 'Sem 5']
  );
});
