import { isIP } from 'node:net';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const DEFAULT_REQUEST_TIMEOUT_MS = 25000;
export const MAX_REQUEST_BODY_BYTES = 64 * 1024;
export const RATE_LIMIT_MAX_REQUESTS = 5;
export const RATE_LIMIT_WINDOW_MS = 60 * 1000;
export const RATE_LIMIT_PREFIX = 'edupulse:insights';

const FORBIDDEN_KEYS = new Set([
  'students',
  'student',
  'records',
  'rows',
  'name',
  'studentname',
  'student_name',
  'studentid',
  'student_id',
  'email',
  'phone',
  'assignmentscompleted',
  'assignments_completed',
  'id',
]);

const INSIGHTS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: 'Concise 1-2 sentence executive summary of the cohort aggregates.',
    },
    keyInsights: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2 to 4 concise, data-grounded performance insights.',
    },
    concerningTrends: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2 to 4 concerning patterns in marks, attendance, subjects, or risk concentrations.',
    },
    recommendedInterventions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2 to 4 concrete, actionable faculty or advisor interventions.',
    },
  },
  required: [
    'summary',
    'keyInsights',
    'concerningTrends',
    'recommendedInterventions',
  ],
  propertyOrdering: [
    'summary',
    'keyInsights',
    'concerningTrends',
    'recommendedInterventions',
  ],
};

function sendJson(res, statusCode, payload) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(statusCode).json(payload);
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function getHeader(req, headerName) {
  const headers = req?.headers;
  if (!headers || typeof headers !== 'object') return undefined;
  const target = headerName.toLowerCase();
  if (headers[target] !== undefined) return headers[target];
  for (const [key, val] of Object.entries(headers)) {
    if (key.toLowerCase() === target) {
      return val;
    }
  }
  return undefined;
}

function isJsonContentType(req) {
  const raw = getHeader(req, 'content-type');
  if (!raw) return false;
  const value = Array.isArray(raw) ? raw[0] : String(raw);
  const mediaType = value.split(';')[0].trim().toLowerCase();
  return mediaType === 'application/json';
}

export function normalizeIp(rawIp) {
  if (!rawIp) return 'unknown';
  let ip = String(rawIp).trim().toLowerCase();
  if (!ip) return 'unknown';

  // Strip IPv4-mapped IPv6 prefix (::ffff:192.0.2.1 -> 192.0.2.1)
  if (ip.startsWith('::ffff:')) {
    ip = ip.slice(7);
  }

  // Strip optional port from IPv4:port (e.g. 192.0.2.1:54321)
  if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(ip)) {
    ip = ip.replace(/:\d+$/, '');
  }

  return ip || 'unknown';
}

function extractFirstIp(headerValue) {
  if (!headerValue) return '';
  const text = Array.isArray(headerValue) ? headerValue[0] : String(headerValue);
  const first = text.split(',')[0]?.trim();
  return first || '';
}

export function extractClientIp(
  req,
  {
    isVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV),
    isProduction = isProductionDeployment(process.env),
  } = {}
) {
  if (isVercel) {
    // On Vercel, trust only Vercel-managed forwarded IP headers
    const vercelIp = extractFirstIp(getHeader(req, 'x-vercel-forwarded-for'));
    if (vercelIp) return normalizeIp(vercelIp);

    const realIp = extractFirstIp(getHeader(req, 'x-real-ip'));
    if (realIp) return normalizeIp(realIp);

    return normalizeIp(req?.socket?.remoteAddress || req?.connection?.remoteAddress);
  }

  const realIp = extractFirstIp(getHeader(req, 'x-real-ip'));
  if (realIp) return normalizeIp(realIp);

  const forwardedFor = extractFirstIp(getHeader(req, 'x-forwarded-for'));
  if (forwardedFor) return normalizeIp(forwardedFor);

  const socketIp = req?.socket?.remoteAddress || req?.connection?.remoteAddress;
  if (socketIp) return normalizeIp(socketIp);

  return isProduction ? 'unknown' : '127.0.0.1';
}

function isProductionDeployment(env = process.env) {
  return (
    env.VERCEL === '1' ||
    Boolean(env.VERCEL_ENV) ||
    env.NODE_ENV === 'production'
  );
}

function hasValidUpstashConfig(url, token) {
  if (!url || !token) return false;
  if (url.includes('your_upstash') || token.includes('your_upstash')) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Isolated in-memory sliding-window fallback for local development only.
 * Never used in production or Vercel deployments.
 */
export function createInMemoryRateLimiter({
  maxRequests = RATE_LIMIT_MAX_REQUESTS,
  windowMs = RATE_LIMIT_WINDOW_MS,
} = {}) {
  const buckets = new Map();

  return {
    async limit(identifier) {
      const now = Date.now();
      const windowStart = now - windowMs;
      const existing = buckets.get(identifier) || [];
      const recent = existing.filter((ts) => ts > windowStart);

      if (recent.length >= maxRequests) {
        const oldest = recent[0];
        const reset = oldest + windowMs;
        buckets.set(identifier, recent);
        return {
          success: false,
          limit: maxRequests,
          remaining: 0,
          reset,
        };
      }

      recent.push(now);
      buckets.set(identifier, recent);
      return {
        success: true,
        limit: maxRequests,
        remaining: Math.max(0, maxRequests - recent.length),
        reset: recent[0] + windowMs,
      };
    },
  };
}

let cachedUpstashKey = '';
let cachedUpstashLimiter = null;

function getUpstashRateLimiter(url, token) {
  const cacheKey = `${url}|${token}`;
  if (cachedUpstashLimiter && cachedUpstashKey === cacheKey) {
    return cachedUpstashLimiter;
  }

  const redis = new Redis({ url, token });
  cachedUpstashLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(RATE_LIMIT_MAX_REQUESTS, '1 m'),
    prefix: RATE_LIMIT_PREFIX,
  });
  cachedUpstashKey = cacheKey;
  return cachedUpstashLimiter;
}

function applyRateLimitHeaders(res, limitResult) {
  if (!limitResult || typeof limitResult !== 'object') return;
  if (Number.isFinite(limitResult.limit)) {
    res.setHeader('X-RateLimit-Limit', String(limitResult.limit));
  }
  if (Number.isFinite(limitResult.remaining)) {
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, limitResult.remaining)));
  }
  if (Number.isFinite(limitResult.reset)) {
    res.setHeader('X-RateLimit-Reset', String(limitResult.reset));
  }
}

function createPayloadTooLargeError() {
  const err = new Error('Request payload exceeds the 64 KB limit.');
  err.status = 413;
  return err;
}

function readJsonBody(req) {
  const contentLengthHeader = getHeader(req, 'content-length');
  if (contentLengthHeader !== undefined) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BODY_BYTES) {
      return Promise.reject(createPayloadTooLargeError());
    }
  }

  if (req.body && typeof req.body === 'object') {
    const byteLength = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
    if (byteLength > MAX_REQUEST_BODY_BYTES) {
      return Promise.reject(createPayloadTooLargeError());
    }
    return Promise.resolve(req.body);
  }

  if (typeof req.body === 'string') {
    const byteLength = Buffer.byteLength(req.body, 'utf8');
    if (byteLength > MAX_REQUEST_BODY_BYTES) {
      return Promise.reject(createPayloadTooLargeError());
    }
    try {
      return Promise.resolve(JSON.parse(req.body));
    } catch {
      return Promise.reject(new Error('Invalid JSON request body.'));
    }
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8');
      totalBytes += buf.length;
      if (totalBytes > MAX_REQUEST_BODY_BYTES) {
        settled = true;
        reject(createPayloadTooLargeError());
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (settled) return;
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) {
        reject(new Error('Request body is required.'));
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON request body.'));
      }
    });
    req.on('error', () => {
      if (settled) return;
      reject(new Error('Failed to read request body.'));
    });
  });
}

function containsForbiddenPiiKey(value, depth = 0) {
  if (depth > 6 || value === null || typeof value !== 'object') {
    return null;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const found = containsForbiddenPiiKey(item, depth + 1);
      if (found) return found;
    }
    return null;
  }

  for (const [key, nested] of Object.entries(value)) {
    const normalized = key.trim().toLowerCase();
    if (FORBIDDEN_KEYS.has(normalized)) {
      return key;
    }
    const found = containsForbiddenPiiKey(nested, depth + 1);
    if (found) return found;
  }
  return null;
}

function toBoundedNumber(value, min = 0, max = 100) {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Number(Math.min(max, Math.max(min, num)).toFixed(1));
}

function toNonNegativeInt(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num);
}

/**
 * Validate and whitelist strictly anonymized aggregate statistics.
 * Rejects any payload containing individual student identifiers or records.
 */
export function sanitizeAggregateSummary(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      ok: false,
      error: 'Request body must be a JSON object with an anonymized summary.',
    };
  }

  const forbiddenKey = containsForbiddenPiiKey(body);
  if (forbiddenKey) {
    return {
      ok: false,
      error: `Forbidden field "${forbiddenKey}" detected. Only anonymized aggregate statistics may be sent to /api/insights.`,
    };
  }

  const source = body.summary && typeof body.summary === 'object' ? body.summary : body;
  const totalStudents = toNonNegativeInt(source.totalStudents);
  const averageMarks = toBoundedNumber(source.averageMarks);
  const averageAttendance = toBoundedNumber(source.averageAttendance);
  const passPercentage = toBoundedNumber(source.passPercentage);
  const passThreshold = toBoundedNumber(source.passThreshold ?? 50) ?? 50;
  const averageRiskScore = toBoundedNumber(source.averageRiskScore);

  if (
    totalStudents <= 0 ||
    averageMarks === null ||
    averageAttendance === null ||
    passPercentage === null ||
    averageRiskScore === null
  ) {
    return {
      ok: false,
      error:
        'Missing or invalid aggregate metrics (totalStudents, averageMarks, averageAttendance, passPercentage, averageRiskScore).',
    };
  }

  const riskRaw = source.riskDistribution || {};
  const riskDistribution = {
    low: toNonNegativeInt(riskRaw.low),
    medium: toNonNegativeInt(riskRaw.medium),
    high: toNonNegativeInt(riskRaw.high),
  };

  const departmentSummaries = Array.isArray(source.departmentSummaries)
    ? source.departmentSummaries.slice(0, 20).map((d) => ({
        department: String(d?.department || 'General').slice(0, 60),
        studentCount: toNonNegativeInt(d?.studentCount),
        averageMarks: toBoundedNumber(d?.averageMarks) ?? 0,
        averageAttendance: toBoundedNumber(d?.averageAttendance) ?? 0,
        averageRiskScore: toBoundedNumber(d?.averageRiskScore) ?? 0,
        highRiskCount: toNonNegativeInt(d?.highRiskCount),
      }))
    : [];

  const subjectSummaries = Array.isArray(source.subjectSummaries)
    ? source.subjectSummaries.slice(0, 20).map((s) => ({
        subject: String(s?.subject || 'Subject').slice(0, 60),
        averageMarks: toBoundedNumber(s?.averageMarks) ?? 0,
        passRate: toBoundedNumber(s?.passRate) ?? 0,
        highestMarks: toBoundedNumber(s?.highestMarks) ?? 0,
      }))
    : [];

  const trendSummaries = Array.isArray(source.trendSummaries)
    ? source.trendSummaries.slice(0, 24).map((t) => ({
        period: String(t?.period || 'Period').slice(0, 30),
        averageMarks: toBoundedNumber(t?.averageMarks) ?? 0,
        averageAttendance: toBoundedNumber(t?.averageAttendance) ?? 0,
        passRate: toBoundedNumber(t?.passRate) ?? 0,
      }))
    : [];

  return {
    ok: true,
    summary: {
      academicTerm: String(source.academicTerm || 'Current Term').slice(0, 40),
      datasetSource: source.datasetSource === 'uploaded-csv' ? 'uploaded-csv' : 'sample',
      totalStudents,
      averageMarks,
      averageAttendance,
      passPercentage,
      passThreshold,
      averageRiskScore,
      riskDistribution,
      departmentSummaries,
      subjectSummaries,
      trendSummaries,
    },
  };
}

function buildInsightsPrompt(summary) {
  return [
    'Analyze this anonymized EduPulse AI cohort aggregate JSON and return concise insights:',
    '- summary: 1-2 sentence overview',
    '- keyInsights: 2-4 data-backed bullets',
    '- concerningTrends: 2-4 weak-subject, attendance, or high-risk concentration bullets',
    '- recommendedInterventions: 2-4 actionable faculty/advisor steps',
    'Rules: Use only the provided numbers; keep rule-based risk scores/counts unchanged; frame interventions as decision support, not guaranteed predictions.',
    `Data:${JSON.stringify(summary)}`,
  ].join('\n');
}

function withTimeout(promise, timeoutMs) {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      const timeoutErr = new Error('Gemini API request timed out.');
      timeoutErr.status = 504;
      timeoutErr.isTimeout = true;
      reject(timeoutErr);
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timerId);
  });
}

export function createInsightsHandler(options = {}) {
  const devFallbackLimiter = options.devFallbackLimiter ?? createInMemoryRateLimiter();

  return async function handler(req, res) {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return sendJson(res, 405, { error: 'Method not allowed. Use POST /api/insights.' });
    }

    if (!isJsonContentType(req)) {
      return sendJson(res, 415, {
        error: 'Unsupported Content-Type. Expected application/json.',
      });
    }

    const apiKey = (options.apiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      return sendJson(res, 503, {
        error:
          'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to your server environment variables and retry.',
      });
    }

    const isVercel =
      typeof options.isVercel === 'boolean'
        ? options.isVercel
        : Boolean(process.env.VERCEL === '1' || process.env.VERCEL_ENV);
    const isProd =
      typeof options.isProduction === 'boolean'
        ? options.isProduction
        : isVercel || isProductionDeployment(process.env);

    const upstashUrl = (
      options.upstashUrl ??
      process.env.UPSTASH_REDIS_REST_URL ??
      ''
    ).trim();
    const upstashToken = (
      options.upstashToken ??
      process.env.UPSTASH_REDIS_REST_TOKEN ??
      ''
    ).trim();

    let activeRateLimiter = options.rateLimiter || null;
    if (!activeRateLimiter) {
      if (hasValidUpstashConfig(upstashUrl, upstashToken)) {
        activeRateLimiter = getUpstashRateLimiter(upstashUrl, upstashToken);
      } else if (isProd) {
        return sendJson(res, 503, {
          error:
            'Rate limiting is not configured on the server. Set Upstash Redis environment variables and retry.',
        });
      } else {
        activeRateLimiter = devFallbackLimiter;
      }
    }

    const clientIp = extractClientIp(req, { isVercel, isProduction: isProd });
    if (isProd && (clientIp === 'unknown' || isIP(clientIp) === 0)) {
      return sendJson(res, 400, {
        error: 'Unable to determine a valid client IP address.',
      });
    }

    let rateLimitResult;
    try {
      rateLimitResult = await activeRateLimiter.limit(clientIp);
    } catch {
      return sendJson(res, 503, {
        error: 'Rate limiting service is temporarily unavailable. Please try again shortly.',
      });
    }

    if (!rateLimitResult || typeof rateLimitResult.success !== 'boolean') {
      return sendJson(res, 503, {
        error: 'Rate limiting service returned an invalid response. Please try again shortly.',
      });
    }

    applyRateLimitHeaders(res, rateLimitResult);

    if (!rateLimitResult.success) {
      const resetMs = Number(rateLimitResult.reset);
      const retryAfterSeconds = Number.isFinite(resetMs)
        ? Math.max(1, Math.ceil((resetMs - Date.now()) / 1000))
        : 60;
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return sendJson(res, 429, {
        error: `Rate limit exceeded (max 5 requests per minute). Please wait ${retryAfterSeconds} second(s) and retry.`,
      });
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      const bodyStatus = err?.status === 413 ? 413 : 400;
      return sendJson(res, bodyStatus, { error: err.message || 'Invalid JSON body.' });
    }

    const validation = sanitizeAggregateSummary(body);
    if (!validation.ok) {
      return sendJson(res, 400, { error: validation.error });
    }

    const model = (
      options.model ??
      process.env.GEMINI_MODEL ??
      DEFAULT_GEMINI_MODEL
    ).trim();
    const timeoutMs =
      typeof options.timeoutMs === 'number' && options.timeoutMs > 0
        ? options.timeoutMs
        : DEFAULT_REQUEST_TIMEOUT_MS;
    const startedAt = Date.now();

    try {
      const ai = options.client ?? new GoogleGenAI({ apiKey });
      const supportsThinkingLevel =
        model.includes('gemini-3') || model.includes('gemini-4');

      const config = {
        systemInstruction:
          'You are an academic analytics advisor for EduPulse AI. You receive strictly anonymized cohort-level aggregates. Never recalculate or overwrite the existing rule-based risk scores or category counts.',
        responseMimeType: 'application/json',
        responseJsonSchema: INSIGHTS_RESPONSE_SCHEMA,
        temperature: 0.2,
        maxOutputTokens: 1024,
        httpOptions: {
          timeout: Math.max(1000, timeoutMs - 500),
          retryOptions: { attempts: 1 },
        },
        ...(supportsThinkingLevel
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
      };

      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: buildInsightsPrompt(validation.summary),
          config,
        }),
        timeoutMs
      );

      const rawText = response?.text;
      if (!rawText) {
        return sendJson(res, 502, {
          error: 'Gemini returned an empty response. Please try again.',
        });
      }

      const parsed = JSON.parse(rawText);
      const insights = {
        summary: String(parsed.summary || '').trim(),
        keyInsights: Array.isArray(parsed.keyInsights)
          ? parsed.keyInsights.map((item) => String(item).trim()).filter(Boolean)
          : [],
        concerningTrends: Array.isArray(parsed.concerningTrends)
          ? parsed.concerningTrends.map((item) => String(item).trim()).filter(Boolean)
          : [],
        recommendedInterventions: Array.isArray(parsed.recommendedInterventions)
          ? parsed.recommendedInterventions.map((item) => String(item).trim()).filter(Boolean)
          : [],
      };

      return sendJson(res, 200, {
        insights,
        model,
        durationMs: Math.max(1, Date.now() - startedAt),
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const status = typeof err?.status === 'number' && err.status >= 400 ? err.status : 502;
      const safeMessage =
        status === 504 || err?.isTimeout
          ? 'The AI insights request timed out while waiting for Gemini. Please retry.'
          : status === 503
            ? 'Gemini is currently experiencing high demand. Please try again in a few moments.'
            : status === 401 || status === 403
              ? 'Gemini API authentication failed. Verify the server-side GEMINI_API_KEY configuration.'
              : status === 429
                ? 'Gemini API rate limit or quota reached. Please wait a moment and retry.'
                : 'Unable to generate AI insights from Gemini right now. Please try again.';

      return sendJson(res, status, { error: safeMessage });
    }
  };
}

export default createInsightsHandler();
