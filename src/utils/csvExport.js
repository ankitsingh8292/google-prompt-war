import Papa from 'papaparse';
import { calculateRiskScore, getRiskCategory } from '../data/mockData.js';

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]|^[ \t\r]+[=+\-@]/;

/**
 * Neutralize spreadsheet formula triggers (=, +, -, @, tab, CR) in untrusted text
 * while preserving genuine finite numeric values.
 */
export function sanitizeCsvCell(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (value === null || value === undefined) {
    return '';
  }

  const text = String(value);
  if (FORMULA_PREFIX_RE.test(text)) {
    return `'${text}`;
  }

  return text;
}

export const REPORT_CSV_HEADERS = [
  'ID',
  'Name',
  'Department',
  'Semester',
  'Attendance (%)',
  'Average Marks (%)',
  'Assignments',
  'Risk Score',
  'Risk Level',
];

/**
 * Build an RFC 4180 compliant, formula-safe CSV string for student reports.
 */
export function buildStudentReportCsv(students) {
  const rows = students.map((student) => {
    const score = calculateRiskScore(student.marks, student.attendance);
    const category = getRiskCategory(score);

    return [
      sanitizeCsvCell(student.id),
      sanitizeCsvCell(student.name),
      sanitizeCsvCell(student.department),
      sanitizeCsvCell(student.semester),
      sanitizeCsvCell(Number(student.attendance)),
      sanitizeCsvCell(Number(student.marks)),
      sanitizeCsvCell(student.assignmentsCompleted),
      sanitizeCsvCell(score),
      sanitizeCsvCell(category),
    ];
  });

  return Papa.unparse({
    fields: REPORT_CSV_HEADERS,
    data: rows,
  });
}

/**
 * Trigger a client-side CSV file download from serialized CSV text.
 */
export function downloadCsvFile(filename, csvContent) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
