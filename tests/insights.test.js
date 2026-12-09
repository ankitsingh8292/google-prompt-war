import assert from 'node:assert/strict';
import test from 'node:test';
import { STUDENTS } from '../src/data/mockData.js';
import { buildAnonymizedCohortSummary } from '../src/utils/insightsPayload.js';
import { createInsightsHandler, sanitizeAggregateSummary } from '../api/insights.js';

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(key, value) {
      this.headers[key] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    end(raw) {
      this.body = raw ? JSON.parse(raw) : null;
    },
  };
}

test('buildAnonymizedCohortSummary excludes all student PII and individual records', () => {
  const summary = buildAnonymizedCohortSummary(STUDENTS, {
    academicTerm: 'Fall 2026',
    passThreshold: 50,
    isCustomUpload: false,
  });

  const serialized = JSON.stringify(summary);

  STUDENTS.forEach((student) => {
    assert.equal(serialized.includes(student.name), false, `Name "${student.name}" leaked`);
    assert.equal(serialized.includes(student.id), false, `ID "${student.id}" leaked`);
  });

  assert.equal(summary.totalStudents, STUDENTS.length);
  assert.equal(
    summary.riskDistribution.low +
      summary.riskDistribution.medium +
      summary.riskDistribution.high,
    STUDENTS.length
  );
  assert.ok(summary.departmentSummaries.length > 0);
  assert.ok(summary.subjectSummaries.length > 0);
});

test('sanitizeAggregateSummary accepts valid aggregates and rejects PII fields', () => {
  const validSummary = buildAnonymizedCohortSummary(STUDENTS);
  const okResult = sanitizeAggregateSummary({ summary: validSummary });
  assert.equal(okResult.ok, true);
  assert.equal(okResult.summary.totalStudents, STUDENTS.length);

  const withStudentArray = sanitizeAggregateSummary({
    summary: validSummary,
    students: [{ name: 'Aarav Sharma', id: 'EP-2026-001' }],
  });
  assert.equal(withStudentArray.ok, false);
  assert.match(withStudentArray.error, /Forbidden field/i);

  const withNestedName = sanitizeAggregateSummary({
    summary: {
      ...validSummary,
      departmentSummaries: [{ department: 'CS', name: 'Leak' }],
    },
  });
  assert.equal(withNestedName.ok, false);
});

test('/api/insights handler enforces POST, API key presence, PII rejection, and returns structured insights', async () => {
  const validSummary = buildAnonymizedCohortSummary(STUDENTS);

  // 1. Method validation
  const getHandler = createInsightsHandler({ apiKey: 'test-key' });
  const getRes = createMockRes();
  await getHandler({ method: 'GET' }, getRes);
  assert.equal(getRes.statusCode, 405);

  // 2. Missing GEMINI_API_KEY
  const noKeyHandler = createInsightsHandler({ apiKey: '' });
  const noKeyRes = createMockRes();
  await noKeyHandler({ method: 'POST', body: { summary: validSummary } }, noKeyRes);
  assert.equal(noKeyRes.statusCode, 503);
  assert.match(noKeyRes.body.error, /GEMINI_API_KEY/);

  // 3. PII rejection
  const piiRes = createMockRes();
  await getHandler(
    {
      method: 'POST',
      body: { summary: validSummary, students: [{ id: '1', name: 'Test' }] },
    },
    piiRes
  );
  assert.equal(piiRes.statusCode, 400);

  // 4. Successful mocked Gemini response
  let capturedRequest = null;
  const mockClient = {
    models: {
      async generateContent(params) {
        capturedRequest = params;
        return {
          text: JSON.stringify({
            summary: 'Cohort averages 67.6% marks with 3 students in the High risk tier.',
            keyInsights: ['Data Science leads department averages.'],
            concerningTrends: ['Business Analytics shows elevated average risk score.'],
            recommendedInterventions: ['Schedule advisor outreach for High risk cohorts.'],
          }),
        };
      },
    },
  };

  const successHandler = createInsightsHandler({
    apiKey: 'mock-server-key',
    model: 'gemini-3.5-flash-lite',
    client: mockClient,
  });
  const okRes = createMockRes();
  await successHandler({ method: 'POST', body: { summary: validSummary } }, okRes);

  assert.equal(okRes.statusCode, 200);
  assert.equal(okRes.body.model, 'gemini-3.5-flash-lite');
  assert.equal(typeof okRes.body.durationMs, 'number');
  assert.ok(okRes.body.durationMs >= 1);
  assert.equal(okRes.body.insights.keyInsights.length, 1);
  assert.equal(okRes.body.insights.concerningTrends.length, 1);
  assert.equal(okRes.body.insights.recommendedInterventions.length, 1);
  assert.equal(capturedRequest.config?.thinkingConfig?.thinkingLevel, 'LOW');
  assert.equal(capturedRequest.config?.maxOutputTokens, 1024);
  assert.equal(capturedRequest.config?.httpOptions?.retryOptions?.attempts, 1);
  assert.equal(capturedRequest.contents.includes('\n  "academicTerm"'), false);
  assert.equal(capturedRequest.contents.includes('Aarav Sharma'), false);
  assert.equal(capturedRequest.contents.includes('EP-2026-001'), false);

  // 5. Timeout handling returns 504 with safe error message
  const slowClient = {
    models: {
      generateContent() {
        return new Promise(() => {});
      },
    },
  };
  const timeoutHandler = createInsightsHandler({
    apiKey: 'mock-server-key',
    timeoutMs: 25,
    client: slowClient,
  });
  const timeoutRes = createMockRes();
  await timeoutHandler({ method: 'POST', body: { summary: validSummary } }, timeoutRes);
  assert.equal(timeoutRes.statusCode, 504);
  assert.match(timeoutRes.body.error, /timed out/i);
});
