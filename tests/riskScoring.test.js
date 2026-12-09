import assert from 'node:assert/strict';
import test from 'node:test';
import Papa from 'papaparse';
import {
  calculateRiskScore,
  calculateStudentRisk,
  getDashboardKpis,
  getRiskCategory,
  getRiskDistribution,
  STUDENTS,
} from '../src/data/mockData.js';
import { parseStudentCsv, SAMPLE_CSV_ROWS } from '../src/utils/csvParser.js';

if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsText(blob) {
      blob.text().then((text) => {
        this.result = text;
        if (this.onload) this.onload({ target: { result: text } });
      });
    }
  };
}

test('calculateRiskScore applies exact 0.6 / 0.4 weighted formula', () => {
  assert.equal(calculateRiskScore(100, 100), 0);
  assert.equal(calculateRiskScore(0, 0), 100);
  assert.equal(calculateRiskScore(70, 80), 26); // 0.6*30 + 0.4*20 = 18 + 8
  assert.equal(calculateRiskScore(50, 75), 40); // 0.6*50 + 0.4*25 = 30 + 10
  assert.equal(calculateRiskScore(30, 50), 62); // 0.6*70 + 0.4*50 = 42 + 20
  assert.equal(calculateRiskScore(20, 100), 48); // 60% weight on marks
  assert.equal(calculateRiskScore(100, 20), 32); // 40% weight on attendance
});

test('getRiskCategory classifies boundary values accurately (0-34 Low, 35-59 Medium, 60-100 High)', () => {
  assert.equal(getRiskCategory(0), 'Low');
  assert.equal(getRiskCategory(34), 'Low');
  assert.equal(getRiskCategory(34.9), 'Low');

  assert.equal(getRiskCategory(35), 'Medium');
  assert.equal(getRiskCategory(59), 'Medium');
  assert.equal(getRiskCategory(59.9), 'Medium');

  assert.equal(getRiskCategory(60), 'High');
  assert.equal(getRiskCategory(100), 'High');

  // Boundary score checks via marks and attendance inputs
  assert.deepEqual(calculateStudentRisk(66, 66), { riskScore: 34, riskLevel: 'Low' });
  assert.deepEqual(calculateStudentRisk(65, 65), { riskScore: 35, riskLevel: 'Medium' });
  assert.deepEqual(calculateStudentRisk(41, 41), { riskScore: 59, riskLevel: 'Medium' });
  assert.deepEqual(calculateStudentRisk(40, 40), { riskScore: 60, riskLevel: 'High' });
});

test('sample STUDENTS dataset has consistent formula-derived risk scores and categories', () => {
  assert.ok(STUDENTS.length > 0);

  STUDENTS.forEach((student) => {
    const expectedScore = Number(
      (0.6 * (100 - student.marks) + 0.4 * (100 - student.attendance)).toFixed(1)
    );
    assert.equal(student.riskScore, expectedScore);
    assert.equal(student.riskLevel, getRiskCategory(expectedScore));
  });

  const distribution = getRiskDistribution(STUDENTS);
  const byLevel = Object.fromEntries(distribution.map((item) => [item.level, item.value]));

  assert.ok(byLevel.Low > 0, 'Sample dataset should include Low risk students');
  assert.ok(byLevel.Medium > 0, 'Sample dataset should include Medium risk students');
  assert.ok(byLevel.High > 0, 'Sample dataset should include High risk students');
  assert.equal(byLevel.Low + byLevel.Medium + byLevel.High, STUDENTS.length);

  const kpis = getDashboardKpis(STUDENTS);
  assert.equal(kpis.atRiskCount, byLevel.Medium + byLevel.High);
});

test('parseStudentCsv calculates riskScore and riskLevel for uploaded CSV records', async () => {
  const csvText = Papa.unparse(SAMPLE_CSV_ROWS);
  const sampleFile = new File([csvText], 'sample.csv', { type: 'text/csv' });
  const result = await parseStudentCsv(sampleFile);

  assert.equal(result.ok, true);
  assert.equal(result.students.length, SAMPLE_CSV_ROWS.length - 1);

  result.students.forEach((student) => {
    const expected = calculateStudentRisk(student.marks, student.attendance);
    assert.equal(student.riskScore, expected.riskScore);
    assert.equal(student.riskLevel, expected.riskLevel);
  });

  const boundaryCsv = [
    'id,name,department,semester,attendance,marks',
    'B-01,Low Edge,CS,Sem 1,66,66',
    'B-02,Med Start,CS,Sem 1,65,65',
    'B-03,Med End,CS,Sem 1,41,41',
    'B-04,High Edge,CS,Sem 1,40,40',
  ].join('\n');

  const boundaryResult = await parseStudentCsv(
    new File([boundaryCsv], 'boundaries.csv', { type: 'text/csv' })
  );

  assert.equal(boundaryResult.ok, true);
  assert.deepEqual(
    boundaryResult.students.map((s) => ({
      id: s.id,
      riskScore: s.riskScore,
      riskLevel: s.riskLevel,
    })),
    [
      { id: 'B-01', riskScore: 34, riskLevel: 'Low' },
      { id: 'B-02', riskScore: 35, riskLevel: 'Medium' },
      { id: 'B-03', riskScore: 59, riskLevel: 'Medium' },
      { id: 'B-04', riskScore: 60, riskLevel: 'High' },
    ]
  );

  const dist = getRiskDistribution(boundaryResult.students);
  assert.deepEqual(
    dist.map((d) => d.value),
    [1, 2, 1]
  );
  assert.equal(getDashboardKpis(boundaryResult.students).atRiskCount, 3);
});
