import assert from 'node:assert/strict';
import test from 'node:test';
import Papa from 'papaparse';
import {
  buildStudentReportCsv,
  REPORT_CSV_HEADERS,
  sanitizeCsvCell,
} from '../src/utils/csvExport.js';

test('sanitizeCsvCell neutralizes spreadsheet formula prefixes and preserves numbers', () => {
  assert.equal(sanitizeCsvCell(0), 0);
  assert.equal(sanitizeCsvCell(88.5), 88.5);
  assert.equal(sanitizeCsvCell(-12.5), -12.5); // numeric type preserved

  assert.equal(sanitizeCsvCell('Aarav Sharma'), 'Aarav Sharma');
  assert.equal(sanitizeCsvCell('=SUM(A1:A5)'), "'=SUM(A1:A5)");
  assert.equal(sanitizeCsvCell('+cmd|" /C calc"!A0'), "'+cmd|\" /C calc\"!A0");
  assert.equal(sanitizeCsvCell('-2+3'), "'-2+3");
  assert.equal(sanitizeCsvCell('@IMPORTXML("https://example.com")'), '\'@IMPORTXML("https://example.com")');
  assert.equal(sanitizeCsvCell('\t=1+1'), "'\t=1+1");
  assert.equal(sanitizeCsvCell('\r=1+1'), "'\r=1+1");
  assert.equal(sanitizeCsvCell('  =HYPERLINK("https://example.com")'), "'  =HYPERLINK(\"https://example.com\")");
});

test('buildStudentReportCsv safely escapes commas, quotes, newlines, and formula payloads via PapaParse', () => {
  const sampleRecords = [
    {
      id: '=ID-01',
      name: 'O\'Connor, "Liam"\nSenior',
      department: '+Computer Science',
      semester: '-Sem 5',
      attendance: 94,
      marks: 88.5,
      assignmentsCompleted: '@12/12',
    },
    {
      id: 'EP-2026-002',
      name: 'Maya Patel',
      department: 'Data Science',
      semester: 'Sem 5',
      attendance: 48,
      marks: 34,
      assignmentsCompleted: '6 / 12',
    },
  ];

  const csv = buildStudentReportCsv(sampleRecords);
  const parsed = Papa.parse(csv, { header: true });

  assert.equal(parsed.errors.length, 0);
  assert.deepEqual(parsed.meta.fields, REPORT_CSV_HEADERS);
  assert.equal(parsed.data.length, 2);

  // Formula-prefixed text cells are neutralized with leading apostrophe
  assert.equal(parsed.data[0].ID, "'=ID-01");
  assert.equal(parsed.data[0].Name, 'O\'Connor, "Liam"\nSenior');
  assert.equal(parsed.data[0].Department, "'+Computer Science");
  assert.equal(parsed.data[0].Semester, "'-Sem 5");
  assert.equal(parsed.data[0].Assignments, "'@12/12");

  // Numeric columns retain clean numeric values and computed risk scores
  assert.equal(parsed.data[0]['Attendance (%)'], '94');
  assert.equal(parsed.data[0]['Average Marks (%)'], '88.5');
  assert.equal(parsed.data[0]['Risk Score'], '9.3');
  assert.equal(parsed.data[0]['Risk Level'], 'Low');

  assert.equal(parsed.data[1]['Risk Score'], '60.4');
  assert.equal(parsed.data[1]['Risk Level'], 'High');
});
