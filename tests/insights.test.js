import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { STUDENTS } from '../src/data/mockData.js';
import { buildAnonymizedCohortSummary } from '../src/utils/insightsPayload.js';
import {
  createInMemoryRateLimiter,
  createInsightsHandler,
  extractClientIp,
  MAX_REQUEST_BODY_BYTES,
  normalizeIp,
  sanitizeAggregateSummary,
} from '../api/insights.js';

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

function createMockGeminiClient(counter = { calls: 0 }) {
  return {
    models: {
      async generateContent(params) {
        counter.calls += 1;
        counter.lastParams = params;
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
}

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8' };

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

test('extractClientIp normalizes IPv4, IPv6 lowercase, IPv4-mapped IPv6, and trusts x-vercel-forwarded-for on Vercel', () => {
  assert.equal(normalizeIp('::ffff:203.0.113.5'), '203.0.113.5');
  assert.equal(normalizeIp('::FFFF:203.0.113.5'), '203.0.113.5');
  assert.equal(normalizeIp('2001:DB8:85A3::8A2E:370:7334'), '2001:db8:85a3::8a2e:370:7334');
  assert.equal(normalizeIp('198.51.100.2:443'), '198.51.100.2');

  const vercelReq = {
    headers: {
      'x-forwarded-for': '1.1.1.1',
      'x-vercel-forwarded-for': '::ffff:203.0.113.10, 10.0.0.1',
    },
    socket: { remoteAddress: '10.0.0.2' },
  };
  assert.equal(extractClientIp(vercelReq, { isVercel: true, isProduction: true }), '203.0.113.10');

  const vercelMissingIpReq = {
    headers: {
      'x-forwarded-for': '1.1.1.1',
    },
  };
  assert.equal(extractClientIp(vercelMissingIpReq, { isVercel: true, isProduction: true }), 'unknown');

  const nonVercelProdMissingIpReq = { headers: {} };
  assert.equal(extractClientIp(nonVercelProdMissingIpReq, { isVercel: false, isProduction: true }), 'unknown');

  const localReq = {
    headers: {},
    socket: { remoteAddress: '::ffff:127.0.0.1' },
  };
  assert.equal(extractClientIp(localReq, { isVercel: false, isProduction: false }), '127.0.0.1');
  assert.equal(extractClientIp({ headers: {} }, { isVercel: false, isProduction: false }), '127.0.0.1');
});

test('/api/insights handler enforces POST, Content-Type, API key, PII rejection, body size, and timeout', async () => {
  const validSummary = buildAnonymizedCohortSummary(STUDENTS);
  const geminiStats = { calls: 0 };
  const mockClient = createMockGeminiClient(geminiStats);

  // 1. Method validation
  const baseHandler = createInsightsHandler({
    apiKey: 'mock-server-key',
    model: 'gemini-3.5-flash-lite',
    isProduction: false,
    client: mockClient,
  });
  const getRes = createMockRes();
  await baseHandler({ method: 'GET' }, getRes);
  assert.equal(getRes.statusCode, 405);

  // 2. Unsupported / missing Content-Type rejection
  const badCtRes = createMockRes();
  await baseHandler(
    {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: JSON.stringify({ summary: validSummary }),
    },
    badCtRes
  );
  assert.equal(badCtRes.statusCode, 415);

  const missingCtRes = createMockRes();
  await baseHandler(
    {
      method: 'POST',
      headers: {},
      body: { summary: validSummary },
    },
    missingCtRes
  );
  assert.equal(missingCtRes.statusCode, 415);

  // 3. Missing GEMINI_API_KEY
  const noKeyHandler = createInsightsHandler({
    apiKey: '',
    isProduction: false,
  });
  const noKeyRes = createMockRes();
  await noKeyHandler(
    { method: 'POST', headers: JSON_HEADERS, body: { summary: validSummary } },
    noKeyRes
  );
  assert.equal(noKeyRes.statusCode, 503);
  assert.match(noKeyRes.body.error, /GEMINI_API_KEY/);

  // 4. Oversized pre-parsed req.body (> 64 KB) rejected with 413 without calling Gemini
  const oversizedHandler = createInsightsHandler({
    apiKey: 'mock-server-key',
    isProduction: false,
    client: mockClient,
  });
  const hugePadding = 'x'.repeat(MAX_REQUEST_BODY_BYTES + 1024);
  const oversizedRes = createMockRes();
  await oversizedHandler(
    {
      method: 'POST',
      headers: JSON_HEADERS,
      body: { summary: { ...validSummary, academicTerm: hugePadding } },
    },
    oversizedRes
  );
  assert.equal(oversizedRes.statusCode, 413);
  assert.equal(geminiStats.calls, 0);

  // 5. PII rejection
  const piiRes = createMockRes();
  await baseHandler(
    {
      method: 'POST',
      headers: JSON_HEADERS,
      body: { summary: validSummary, students: [{ id: '1', name: 'Test' }] },
    },
    piiRes
  );
  assert.equal(piiRes.statusCode, 400);

  // 6. Successful mocked Gemini response (local dev works without Upstash credentials)
  const okRes = createMockRes();
  await baseHandler(
    { method: 'POST', headers: JSON_HEADERS, body: { summary: validSummary } },
    okRes
  );

  assert.equal(okRes.statusCode, 200);
  assert.equal(okRes.body.model, 'gemini-3.5-flash-lite');
  assert.equal(typeof okRes.body.durationMs, 'number');
  assert.ok(okRes.body.durationMs >= 1);
  assert.equal(okRes.body.insights.keyInsights.length, 1);
  assert.equal(okRes.body.insights.concerningTrends.length, 1);
  assert.equal(okRes.body.insights.recommendedInterventions.length, 1);
  assert.equal(geminiStats.lastParams.config?.thinkingConfig?.thinkingLevel, 'LOW');
  assert.equal(geminiStats.lastParams.config?.maxOutputTokens, 1024);
  assert.equal(geminiStats.lastParams.config?.httpOptions?.retryOptions?.attempts, 1);
  assert.equal(geminiStats.lastParams.contents.includes('\n  "academicTerm"'), false);
  assert.equal(geminiStats.lastParams.contents.includes('Aarav Sharma'), false);
  assert.equal(geminiStats.lastParams.contents.includes('EP-2026-001'), false);

  // 7. Timeout handling returns 504 with safe error message
  const slowClient = {
    models: {
      generateContent() {
        return new Promise(() => {});
      },
    },
  };
  const timeoutHandler = createInsightsHandler({
    apiKey: 'mock-server-key',
    isProduction: false,
    timeoutMs: 25,
    client: slowClient,
  });
  const timeoutRes = createMockRes();
  await timeoutHandler(
    { method: 'POST', headers: JSON_HEADERS, body: { summary: validSummary } },
    timeoutRes
  );
  assert.equal(timeoutRes.statusCode, 504);
  assert.match(timeoutRes.body.error, /timed out/i);
});

test('rate limiting allows 5 requests per IP and returns 429 on 6th while isolating separate IPs', async () => {
  const validSummary = buildAnonymizedCohortSummary(STUDENTS);
  const geminiStats = { calls: 0 };
  const mockClient = createMockGeminiClient(geminiStats);
  const mockLimiter = createInMemoryRateLimiter({ maxRequests: 5, windowMs: 60_000 });

  const handler = createInsightsHandler({
    apiKey: 'mock-server-key',
    isProduction: true,
    isVercel: true,
    rateLimiter: mockLimiter,
    client: mockClient,
  });

  // Five allowed requests for IP A
  for (let i = 1; i <= 5; i += 1) {
    const res = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: {
          ...JSON_HEADERS,
          'x-vercel-forwarded-for': '::ffff:198.51.100.1',
        },
        body: { summary: validSummary },
      },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers['X-RateLimit-Limit'], '5');
    assert.equal(res.headers['X-RateLimit-Remaining'], String(5 - i));
  }
  assert.equal(geminiStats.calls, 5);

  // 6th request from IP A returns 429 and does NOT call Gemini
  const blockedRes = createMockRes();
  await handler(
    {
      method: 'POST',
      headers: {
        ...JSON_HEADERS,
        'x-vercel-forwarded-for': '198.51.100.1',
      },
      body: { summary: validSummary },
    },
    blockedRes
  );
  assert.equal(blockedRes.statusCode, 429);
  assert.ok(Number(blockedRes.headers['Retry-After']) >= 1);
  assert.equal(blockedRes.headers['X-RateLimit-Limit'], '5');
  assert.equal(blockedRes.headers['X-RateLimit-Remaining'], '0');
  assert.ok(blockedRes.headers['X-RateLimit-Reset']);
  assert.match(blockedRes.body.error, /rate limit/i);
  assert.equal(geminiStats.calls, 5);

  // Request from separate IP B succeeds independently
  const ipBRes = createMockRes();
  await handler(
    {
      method: 'POST',
      headers: {
        ...JSON_HEADERS,
        'x-vercel-forwarded-for': '198.51.100.2',
      },
      body: { summary: validSummary },
    },
    ipBRes
  );
  assert.equal(ipBRes.statusCode, 200);
  assert.equal(ipBRes.headers['X-RateLimit-Remaining'], '4');
  assert.equal(geminiStats.calls, 6);
});

test('production fails closed with 503 when Upstash config is missing or Redis errors without calling Gemini', async () => {
  const validSummary = buildAnonymizedCohortSummary(STUDENTS);
  const geminiStats = { calls: 0 };
  const mockClient = createMockGeminiClient(geminiStats);

  // Missing Upstash configuration in production
  const missingUpstashHandler = createInsightsHandler({
    apiKey: 'mock-server-key',
    isProduction: true,
    isVercel: true,
    upstashUrl: '',
    upstashToken: '',
    client: mockClient,
  });
  const missingRes = createMockRes();
  await missingUpstashHandler(
    {
      method: 'POST',
      headers: { ...JSON_HEADERS, 'x-vercel-forwarded-for': '203.0.113.5' },
      body: { summary: validSummary },
    },
    missingRes
  );
  assert.equal(missingRes.statusCode, 503);
  assert.match(missingRes.body.error, /rate limiting is not configured/i);
  assert.equal(geminiStats.calls, 0);

  // Redis / rate limiter throws error -> fail closed with 503, no Gemini call
  const failingLimiter = {
    async limit() {
      throw new Error('ECONNREFUSED redis.upstash.io');
    },
  };
  const redisDownHandler = createInsightsHandler({
    apiKey: 'mock-server-key',
    isProduction: true,
    isVercel: true,
    rateLimiter: failingLimiter,
    client: mockClient,
  });
  const downRes = createMockRes();
  await redisDownHandler(
    {
      method: 'POST',
      headers: { ...JSON_HEADERS, 'x-vercel-forwarded-for': '203.0.113.5' },
      body: { summary: validSummary },
    },
    downRes
  );
  assert.equal(downRes.statusCode, 503);
  assert.match(downRes.body.error, /temporarily unavailable/i);
  assert.equal(geminiStats.calls, 0);
});

test('production rejects missing or invalid client IP with 400 before rate limiting or calling Gemini', async () => {
  const validSummary = buildAnonymizedCohortSummary(STUDENTS);
  const geminiStats = { calls: 0 };
  const mockClient = createMockGeminiClient(geminiStats);
  let rateLimiterCalls = 0;
  const seenIdentifiers = [];

  const spyLimiter = {
    async limit(identifier) {
      rateLimiterCalls += 1;
      seenIdentifiers.push(identifier);
      return { success: true, limit: 5, remaining: 4, reset: Date.now() + 60_000 };
    },
  };

  const vercelHandler = createInsightsHandler({
    apiKey: 'mock-server-key',
    isProduction: true,
    isVercel: true,
    rateLimiter: spyLimiter,
    client: mockClient,
  });

  // Missing Vercel IP headers (even if spoofed x-forwarded-for is sent) -> 400 before rate limiter
  const missingIpRes = createMockRes();
  await vercelHandler(
    {
      method: 'POST',
      headers: { ...JSON_HEADERS, 'x-forwarded-for': '203.0.113.99' },
      body: { summary: validSummary },
    },
    missingIpRes
  );
  assert.equal(missingIpRes.statusCode, 400);
  assert.match(missingIpRes.body.error, /client IP/i);
  assert.equal(rateLimiterCalls, 0);
  assert.equal(geminiStats.calls, 0);

  // Non-IP header value in x-vercel-forwarded-for -> 400 before rate limiter
  const invalidIpRes = createMockRes();
  await vercelHandler(
    {
      method: 'POST',
      headers: { ...JSON_HEADERS, 'x-vercel-forwarded-for': 'not-an-ip' },
      body: { summary: validSummary },
    },
    invalidIpRes
  );
  assert.equal(invalidIpRes.statusCode, 400);
  assert.equal(rateLimiterCalls, 0);
  assert.equal(geminiStats.calls, 0);

  // Uppercase IPv6 normalizes to lowercase for rate limiting
  const ipv6Res = createMockRes();
  await vercelHandler(
    {
      method: 'POST',
      headers: { ...JSON_HEADERS, 'x-vercel-forwarded-for': '2001:DB8::1' },
      body: { summary: validSummary },
    },
    ipv6Res
  );
  assert.equal(ipv6Res.statusCode, 200);
  assert.equal(rateLimiterCalls, 1);
  assert.equal(seenIdentifiers[0], '2001:db8::1');
  assert.equal(geminiStats.calls, 1);
});

test('streamed request bodies enforce 64 KB limit and process valid streams', async () => {
  const validSummary = buildAnonymizedCohortSummary(STUDENTS);
  const geminiStats = { calls: 0 };
  const mockClient = createMockGeminiClient(geminiStats);

  const handler = createInsightsHandler({
    apiKey: 'mock-server-key',
    isProduction: false,
    client: mockClient,
  });

  // 1. Valid streamed JSON body -> 200
  const validStreamReq = new EventEmitter();
  validStreamReq.method = 'POST';
  validStreamReq.headers = { ...JSON_HEADERS };
  const validPayload = JSON.stringify({ summary: validSummary });
  const okRes = createMockRes();
  const okPromise = handler(validStreamReq, okRes);
  setImmediate(() => {
    validStreamReq.emit('data', Buffer.from(validPayload.slice(0, 120), 'utf8'));
    validStreamReq.emit('data', Buffer.from(validPayload.slice(120), 'utf8'));
    validStreamReq.emit('end');
  });
  await okPromise;
  assert.equal(okRes.statusCode, 200);
  assert.equal(geminiStats.calls, 1);

  // 2. Oversized streamed JSON body (> 64 KB) -> 413 without calling Gemini
  const oversizedStreamReq = new EventEmitter();
  oversizedStreamReq.method = 'POST';
  oversizedStreamReq.headers = { ...JSON_HEADERS };
  const tooLargeRes = createMockRes();
  const tooLargePromise = handler(oversizedStreamReq, tooLargeRes);
  setImmediate(() => {
    oversizedStreamReq.emit('data', Buffer.alloc(36 * 1024, 'a'));
    oversizedStreamReq.emit('data', Buffer.alloc(36 * 1024, 'b'));
    oversizedStreamReq.emit('end');
  });
  await tooLargePromise;
  assert.equal(tooLargeRes.statusCode, 413);
  assert.equal(geminiStats.calls, 1);
});
