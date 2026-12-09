import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Lightbulb,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { SectionCard } from '../common/SectionCard';

const REQUEST_TIMEOUT_MS = 30000;

export function AiInsightsPanel({ summary }) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [result, setResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [completedMs, setCompletedMs] = useState(null);

  const inFlightRef = useRef(false);
  const abortControllerRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleGenerateInsights = async () => {
    if (inFlightRef.current || summary.totalStudents === 0) {
      return;
    }

    inFlightRef.current = true;
    const startedAt = performance.now();
    setStatus('loading');
    setErrorMessage('');
    setElapsedMs(0);

    stopTimer();
    timerRef.current = setInterval(() => {
      setElapsedMs(Math.round(performance.now() - startedAt));
    }, 100);

    const controller = new AbortController();
    abortControllerRef.current = controller;
    let timedOut = false;

    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch('/api/insights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ summary }),
        signal: controller.signal,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.error || `Request failed with status ${response.status}.`
        );
      }

      if (!data?.insights) {
        throw new Error('Server returned an unexpected response format.');
      }

      const roundTripMs = Math.max(1, Math.round(performance.now() - startedAt));
      setResult(data);
      setCompletedMs(roundTripMs);
      setStatus('success');
    } catch (err) {
      if (err?.name === 'AbortError') {
        if (!timedOut) {
          return;
        }
        setErrorMessage(
          'The insights request timed out after 30 seconds. Please retry.'
        );
      } else {
        setErrorMessage(
          err?.message || 'Unable to connect to /api/insights. Please retry.'
        );
      }
      setStatus('error');
    } finally {
      clearTimeout(timeoutId);
      stopTimer();
      abortControllerRef.current = null;
      inFlightRef.current = false;
    }
  };

  const formattedElapsed = `${(elapsedMs / 1000).toFixed(1)}s`;
  const formattedCompleted =
    typeof completedMs === 'number'
      ? `${(completedMs / 1000).toFixed(2)}s`
      : typeof result?.durationMs === 'number'
        ? `${(result.durationMs / 1000).toFixed(2)}s`
        : null;

  return (
    <SectionCard
      title="AI Cohort Insights"
      subtitle="Server-side Gemini analysis from anonymized aggregate cohort metrics"
      action={
        <div className="insights-header-actions">
          <span
            className="privacy-pill"
            title="Student names, IDs, and individual rows are never sent"
          >
            <ShieldCheck size={14} aria-hidden="true" />
            <span>No PII Sent</span>
          </span>

          <button
            type="button"
            className="btn-primary"
            onClick={handleGenerateInsights}
            disabled={status === 'loading' || summary.totalStudents === 0}
          >
            {status === 'loading' ? (
              <>
                <Loader2 size={15} className="spin-icon" aria-hidden="true" />
                <span>Analyzing ({formattedElapsed})</span>
              </>
            ) : status === 'success' ? (
              <>
                <RefreshCw size={15} aria-hidden="true" />
                <span>Refresh Insights</span>
              </>
            ) : (
              <>
                <Sparkles size={15} aria-hidden="true" />
                <span>Generate AI Insights</span>
              </>
            )}
          </button>
        </div>
      }
    >
      {status === 'idle' && (
        <div className="insights-empty-state">
          <div className="insights-empty-icon">
            <Sparkles size={20} aria-hidden="true" />
          </div>
          <div>
            <div className="insights-empty-title">
              Ready to summarize {summary.totalStudents} students ({summary.academicTerm})
            </div>
            <p className="insights-empty-desc">
              Click <strong>Generate AI Insights</strong> to analyze anonymized averages, risk
              distribution counts, department standings, and subject pass rates via{' '}
              <code>/api/insights</code>. Rule-based risk scores remain unchanged as the source of
              truth.
            </p>
          </div>
        </div>
      )}

      {status === 'loading' && (
        <div className="insights-loading-state" role="status" aria-live="polite">
          <Loader2 size={22} className="spin-icon" aria-hidden="true" />
          <div className="insights-loading-body">
            <div className="insights-loading-row">
              <div className="insights-empty-title">Generating cohort insights...</div>
              <span className="elapsed-badge">
                <Clock size={12} aria-hidden="true" />
                <span>{formattedElapsed}</span>
              </span>
            </div>
            <p className="insights-empty-desc">
              Sending anonymized cohort averages to <code>/api/insights</code> (low-latency mode,
              30s timeout). Duplicate requests are blocked while running.
            </p>
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="upload-alert error" role="alert">
          <div className="upload-alert-content">
            <AlertCircle size={18} className="upload-alert-icon" aria-hidden="true" />
            <div>
              <div className="upload-alert-title">Could not generate AI Insights</div>
              <p className="upload-alert-message">{errorMessage}</p>
            </div>
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleGenerateInsights}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {status === 'success' && result?.insights && (
        <div className="insights-results">
          {result.insights.summary && (
            <div className="insights-summary-banner">
              <div className="formula-label">Executive Summary</div>
              <p className="insights-summary-text">{result.insights.summary}</p>
            </div>
          )}

          <div className="three-col-grid">
            <div className="insight-column-card">
              <div className="insight-column-header">
                <Lightbulb size={16} className="insight-icon-purple" aria-hidden="true" />
                <h3>Performance Insights</h3>
              </div>
              <ul className="insight-bullet-list">
                {result.insights.keyInsights.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="insight-column-card">
              <div className="insight-column-header">
                <TrendingDown size={16} className="insight-icon-amber" aria-hidden="true" />
                <h3>Concerning Trends</h3>
              </div>
              <ul className="insight-bullet-list">
                {result.insights.concerningTrends.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="insight-column-card">
              <div className="insight-column-header">
                <CheckCircle2 size={16} className="insight-icon-emerald" aria-hidden="true" />
                <h3>Recommended Interventions</h3>
              </div>
              <ul className="insight-bullet-list">
                {result.insights.recommendedInterventions.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="insights-meta-footer">
            <span>
              Model: <code>{result.model}</code>
              {formattedCompleted ? ` • Completed in ${formattedCompleted}` : ''}
              {' • '}Advisory analysis from anonymized aggregates • Rule-based risk scores remain
              authoritative
            </span>
          </div>
        </div>
      )}
    </SectionCard>
  );
}
