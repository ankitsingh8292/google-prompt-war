import Papa from 'papaparse';
import { calculateStudentRisk } from '../data/mockData.js';

export const REQUIRED_COLUMNS = [
  'id',
  'name',
  'department',
  'semester',
  'attendance',
  'marks',
];

const HEADER_ALIASES = {
  id: ['id', 'student_id', 'studentid', 'roll_no', 'rollno', 'roll_number'],
  name: ['name', 'student_name', 'studentname', 'full_name', 'fullname'],
  department: ['department', 'dept', 'program', 'branch', 'major'],
  semester: ['semester', 'sem', 'term', 'level'],
  attendance: [
    'attendance',
    'attendance_pct',
    'attendance_%',
    'attendance_rate',
    'attendance_(%)',
  ],
  marks: [
    'marks',
    'avg_marks',
    'average_marks',
    'average_marks_(%)',
    'score',
    'marks_pct',
    'marks_(%)',
  ],
  assignmentsCompleted: [
    'assignmentscompleted',
    'assignments_completed',
    'assignments',
    'coursework',
  ],
  trend: ['trend', 'term_change', 'change'],
  riskLevel: ['risklevel', 'risk_level', 'risk', 'risk_status'],
  subject: ['subject', 'course', 'subject_name'],
  period: ['period', 'month', 'assessment_period'],
};

const KNOWN_CANONICAL_SET = new Set(Object.keys(HEADER_ALIASES));

function normalizeHeaderKey(rawHeader) {
  return String(rawHeader || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
}

function resolveCanonicalHeader(rawHeader) {
  const normalized = normalizeHeaderKey(rawHeader);
  for (const [canonical, aliases] of Object.entries(HEADER_ALIASES)) {
    if (aliases.includes(normalized)) {
      return canonical;
    }
  }
  return null;
}

function parsePercentageNumber(rawValue) {
  if (rawValue === null || rawValue === undefined) return NaN;
  const cleaned = String(rawValue).trim().replace(/%$/, '').trim();
  if (cleaned === '') return NaN;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

function normalizeRiskLabel(rawValue) {
  const cleaned = String(rawValue || '').trim().toLowerCase();
  if (cleaned === 'low' || cleaned === 'low risk') return 'Low';
  if (cleaned === 'medium' || cleaned === 'medium risk') return 'Medium';
  if (cleaned === 'high' || cleaned === 'high risk') return 'High';
  return null;
}

export function parseStudentCsv(file) {
  return new Promise((resolve) => {
    if (!file) {
      resolve({
        ok: false,
        error: 'No file selected.',
        details: ['Please choose a .csv file to upload.'],
      });
      return;
    }

    const fileName = file.name || 'uploaded.csv';
    if (!fileName.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      resolve({
        ok: false,
        error: 'Unsupported file format.',
        details: [`"${fileName}" does not appear to be a .csv file.`],
      });
      return;
    }

    if (file.size === 0) {
      resolve({
        ok: false,
        error: 'The uploaded CSV file is empty.',
        details: ['Add student rows or download the sample CSV template to get started.'],
      });
      return;
    }

    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (header) => header.trim(),
      complete: (results) => {
        const parseErrors = (results.errors || []).filter(
          (err) => err.code !== 'UndetectableDelimiter' || (results.data || []).length === 0
        );

        if (parseErrors.length > 0) {
          const formatted = parseErrors.slice(0, 4).map((err) => {
            const rowInfo = typeof err.row === 'number' ? `Row ${err.row + 2}: ` : '';
            return `${rowInfo}${err.message}`;
          });
          resolve({
            ok: false,
            error: 'Malformed CSV file detected.',
            details: formatted,
          });
          return;
        }

        const rawHeaders = results.meta?.fields || [];
        if (rawHeaders.length === 0) {
          resolve({
            ok: false,
            error: 'The CSV file has no header row.',
            details: [`Required columns: ${REQUIRED_COLUMNS.join(', ')}.`],
          });
          return;
        }

        // Map raw CSV headers to canonical fields and subject columns
        const headerMap = new Map();
        const subjectColumns = [];

        rawHeaders.forEach((rawHeader) => {
          const trimmed = rawHeader.trim();
          if (!trimmed) return;
          const canonical = resolveCanonicalHeader(trimmed);
          if (canonical && !headerMap.has(canonical)) {
            headerMap.set(canonical, trimmed);
          } else if (!canonical && !KNOWN_CANONICAL_SET.has(trimmed)) {
            subjectColumns.push(trimmed);
          }
        });

        const missingColumns = REQUIRED_COLUMNS.filter((col) => !headerMap.has(col));
        if (missingColumns.length > 0) {
          resolve({
            ok: false,
            error: `Missing required column(s): ${missingColumns.join(', ')}.`,
            details: [
              `Required columns are: ${REQUIRED_COLUMNS.join(', ')}.`,
              'Optional columns: assignmentsCompleted, trend, riskLevel, subject, period, or subject score columns.',
            ],
          });
          return;
        }

        const rows = results.data || [];
        if (rows.length === 0) {
          resolve({
            ok: false,
            error: 'The CSV file contains headers but no student records.',
            details: ['Add at least one student row and try uploading again.'],
          });
          return;
        }

        const rowErrors = [];
        const seenIds = new Set();
        const parsedStudents = [];

        rows.forEach((row, index) => {
          const rowNum = index + 2; // +1 for header, +1 for 1-based line numbers
          const getVal = (canonical) => {
            const key = headerMap.get(canonical);
            return key ? String(row[key] ?? '').trim() : '';
          };

          const id = getVal('id');
          const name = getVal('name');
          const department = getVal('department');
          const semester = getVal('semester');
          const rawAttendance = getVal('attendance');
          const rawMarks = getVal('marks');

          if (!id) rowErrors.push(`Row ${rowNum}: Missing required 'id' value.`);
          if (!name) rowErrors.push(`Row ${rowNum}: Missing required 'name' value.`);
          if (!department) rowErrors.push(`Row ${rowNum}: Missing required 'department' value.`);
          if (!semester) rowErrors.push(`Row ${rowNum}: Missing required 'semester' value.`);

          if (id) {
            if (seenIds.has(id.toLowerCase())) {
              rowErrors.push(`Row ${rowNum}: Duplicate student ID "${id}".`);
            }
            seenIds.add(id.toLowerCase());
          }

          const attendance = parsePercentageNumber(rawAttendance);
          if (Number.isNaN(attendance) || attendance < 0 || attendance > 100) {
            rowErrors.push(
              `Row ${rowNum}: Invalid attendance "${rawAttendance}" (must be a number between 0 and 100).`
            );
          }

          const marks = parsePercentageNumber(rawMarks);
          if (Number.isNaN(marks) || marks < 0 || marks > 100) {
            rowErrors.push(
              `Row ${rowNum}: Invalid marks "${rawMarks}" (must be a number between 0 and 100).`
            );
          }

          const rawRisk = getVal('riskLevel');
          if (rawRisk && !normalizeRiskLabel(rawRisk)) {
            rowErrors.push(
              `Row ${rowNum}: Invalid riskLevel "${rawRisk}" (expected Low, Medium, or High).`
            );
          }

          const hasValidNumbers =
            !Number.isNaN(marks) &&
            marks >= 0 &&
            marks <= 100 &&
            !Number.isNaN(attendance) &&
            attendance >= 0 &&
            attendance <= 100;

          const { riskScore, riskLevel } = hasValidNumbers
            ? calculateStudentRisk(marks, attendance)
            : { riskScore: 0, riskLevel: 'Low' };

          // Parse optional subject score columns if present
          const subjectScores = {};
          subjectColumns.forEach((colName) => {
            const rawSubjectVal = String(row[colName] ?? '').trim();
            if (rawSubjectVal !== '') {
              const score = parsePercentageNumber(rawSubjectVal);
              if (Number.isNaN(score) || score < 0 || score > 100) {
                rowErrors.push(
                  `Row ${rowNum}: Invalid score "${rawSubjectVal}" in subject column "${colName}" (must be 0–100).`
                );
              } else {
                subjectScores[colName] = Number(score.toFixed(1));
              }
            }
          });

          const rawTrend = getVal('trend');
          const assignmentsCompleted = getVal('assignmentsCompleted') || '—';
          const subject = getVal('subject');
          const period = getVal('period');

          parsedStudents.push({
            id,
            name,
            department,
            semester,
            attendance: Number(attendance.toFixed(1)),
            marks: Number(marks.toFixed(1)),
            assignmentsCompleted,
            riskScore,
            riskLevel,
            trend: rawTrend || '0.0%',
            ...(subject ? { subject } : {}),
            ...(period ? { period } : {}),
            ...(Object.keys(subjectScores).length > 0 ? { subjectScores } : {}),
          });
        });

        if (rowErrors.length > 0) {
          const preview = rowErrors.slice(0, 4);
          if (rowErrors.length > 4) {
            preview.push(`...and ${rowErrors.length - 4} more validation issue(s).`);
          }
          resolve({
            ok: false,
            error: `CSV validation failed with ${rowErrors.length} error(s).`,
            details: preview,
          });
          return;
        }

        resolve({
          ok: true,
          fileName,
          students: parsedStudents,
          subjectColumnsDetected: subjectColumns.length,
        });
      },
      error: (err) => {
        resolve({
          ok: false,
          error: 'Failed to read the CSV file.',
          details: [err?.message || 'Unknown file parsing error.'],
        });
      },
    });
  });
}

export const SAMPLE_CSV_ROWS = [
  [
    'id',
    'name',
    'department',
    'semester',
    'attendance',
    'marks',
    'assignmentsCompleted',
    'trend',
    'Mathematics',
    'Data Structures',
    'Database Systems',
    'Operating Systems',
    'Applied Statistics',
    'Software Eng.',
  ],
  ['EP-2026-101', 'Riya Kulkarni', 'Computer Science', 'Sem 5', 95, 91, '12 / 12', '+4.8%', 92, 94, 90, 88, 89, 93],
  ['EP-2026-102', 'Kabir Mehta', 'Data Science', 'Sem 5', 89, 82, '11 / 12', '+2.4%', 84, 80, 85, 76, 86, 81],
  ['EP-2026-103', 'Elena Vance', 'Electrical Eng.', 'Sem 3', 68, 58, '9 / 12', '-1.8%', 60, 56, 62, 54, 57, 59],
  ['EP-2026-104', 'Marcus Reed', 'Business Analytics', 'Sem 3', 45, 34, '5 / 12', '-7.2%', 32, 36, 38, 29, 35, 34],
  ['EP-2026-105', 'Sana Mirza', 'Computer Science', 'Sem 7', 93, 87, '12 / 12', '+3.9%', 86, 90, 88, 82, 85, 91],
  ['EP-2026-106', 'Devansh Joshi', 'Biotechnology', 'Sem 5', 78, 69, '10 / 12', '+1.1%', 68, 66, 72, 64, 71, 73],
  ['EP-2026-107', 'Clara Lindqvist', 'Data Science', 'Sem 7', 91, 85, '11 / 12', '+3.0%', 88, 83, 86, 79, 89, 85],
  ['EP-2026-108', 'Tariq Hassan', 'Electrical Eng.', 'Sem 3', 61, 49, '6 / 12', '-5.5%', 48, 51, 52, 44, 49, 50],
  ['EP-2026-109', 'Neha Kapoor', 'Computer Science', 'Sem 5', 84, 77, '10 / 12', '+1.6%', 75, 79, 80, 72, 76, 80],
  ['EP-2026-110', 'Julian Ortiz', 'Business Analytics', 'Sem 5', 70, 58, '8 / 12', '-2.9%', 56, 55, 62, 53, 60, 62],
];

export function downloadSampleCsv() {
  const csvString = Papa.unparse(SAMPLE_CSV_ROWS);
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'edupulse-student-sample.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
