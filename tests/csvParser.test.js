import assert from 'node:assert/strict';
import test from 'node:test';
import { parseStudentCsv } from '../src/utils/csvParser.js';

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

test('parseStudentCsv rejects null, non-CSV (.txt, .pdf), and empty files', async () => {
  const noFile = await parseStudentCsv(null);
  assert.equal(noFile.ok, false);
  assert.match(noFile.error, /No file selected/i);

  const txtFile = new File(['hello,world'], 'notes.txt', { type: 'text/plain' });
  const txtResult = await parseStudentCsv(txtFile);
  assert.equal(txtResult.ok, false);
  assert.match(txtResult.error, /Unsupported file format/i);

  const pdfFile = new File(['%PDF-1.4'], 'report.pdf', { type: 'application/pdf' });
  const pdfResult = await parseStudentCsv(pdfFile);
  assert.equal(pdfResult.ok, false);
  assert.match(pdfResult.error, /Unsupported file format/i);

  const emptyFile = new File([''], 'empty.csv', { type: 'text/csv' });
  const emptyResult = await parseStudentCsv(emptyFile);
  assert.equal(emptyResult.ok, false);
  assert.match(emptyResult.error, /empty/i);
});

test('parseStudentCsv rejects header-only, missing-column, and malformed CSV files', async () => {
  const headerOnly = new File(
    ['id,name,department,semester,attendance,marks\n'],
    'headers-only.csv',
    { type: 'text/csv' }
  );
  const headerOnlyResult = await parseStudentCsv(headerOnly);
  assert.equal(headerOnlyResult.ok, false);
  assert.match(headerOnlyResult.error, /no student records/i);

  const missingCols = new File(['id,name\nEP-1,Aarav'], 'missing.csv', {
    type: 'text/csv',
  });
  const missingResult = await parseStudentCsv(missingCols);
  assert.equal(missingResult.ok, false);
  assert.match(missingResult.error, /Missing required column/i);
  assert.match(missingResult.error, /department/);
  assert.match(missingResult.error, /marks/);

  const malformed = new File(
    ['id,name,department,semester,attendance,marks\n1,"Unclosed,CS,Sem 1,80,75'],
    'malformed.csv',
    { type: 'text/csv' }
  );
  const malformedResult = await parseStudentCsv(malformed);
  assert.equal(malformedResult.ok, false);
  assert.match(malformedResult.error, /Malformed CSV/i);
});

test('parseStudentCsv rejects duplicate IDs, out-of-range numbers, and invalid risk/subject values', async () => {
  const duplicateCsv = [
    'id,name,department,semester,attendance,marks',
    'EP-1,Aarav,CS,Sem 3,85,80',
    'ep-1,Maya,CS,Sem 3,90,82',
  ].join('\n');
  const dupResult = await parseStudentCsv(
    new File([duplicateCsv], 'dup.csv', { type: 'text/csv' })
  );
  assert.equal(dupResult.ok, false);
  assert.ok(dupResult.details.some((d) => /Duplicate student ID/i.test(d)));

  const invalidValuesCsv = [
    'id,name,department,semester,attendance,marks,riskLevel,Mathematics',
    'EP-1,Aarav,CS,Sem 3,105,-5,Extreme,abc',
  ].join('\n');
  const badValResult = await parseStudentCsv(
    new File([invalidValuesCsv], 'invalid.csv', { type: 'text/csv' })
  );
  assert.equal(badValResult.ok, false);
  assert.ok(badValResult.details.some((d) => /Invalid attendance/i.test(d)));
  assert.ok(badValResult.details.some((d) => /Invalid marks/i.test(d)));
  assert.ok(badValResult.details.some((d) => /Invalid riskLevel/i.test(d)));
  assert.ok(badValResult.details.some((d) => /Mathematics/i.test(d)));
});

test('parseStudentCsv accepts report header aliases and percentage-suffixed numeric cells', async () => {
  const exportedReportCsv = [
    'ID,Name,Department,Semester,Attendance (%),Average Marks (%),Assignments,Risk Level',
    'EP-2026-001,Aarav Sharma,Computer Science,Sem 5,94%,88%,12 / 12,Low',
  ].join('\n');

  const result = await parseStudentCsv(
    new File([exportedReportCsv], 'reimport.csv', { type: 'text/csv' })
  );
  assert.equal(result.ok, true);
  assert.equal(result.students.length, 1);
  assert.equal(result.students[0].attendance, 94);
  assert.equal(result.students[0].marks, 88);
  assert.equal(result.students[0].riskScore, 9.6);
  assert.equal(result.students[0].riskLevel, 'Low');
});
