import { useEffect, useRef, useState } from 'react';
import { Save } from 'lucide-react';
import { SectionCard } from '../common/SectionCard';

function clampPercentage(rawValue, fallback) {
  if (rawValue === '' || rawValue === null || rawValue === undefined) {
    return fallback;
  }
  const num = Number(rawValue);
  if (!Number.isFinite(num)) {
    return fallback;
  }
  return Math.min(100, Math.max(0, num));
}

export function SettingsView({
  passThreshold,
  attendanceThreshold,
  onSaveThresholds,
}) {
  const [passInput, setPassInput] = useState(passThreshold);
  const [attendanceInput, setAttendanceInput] = useState(attendanceThreshold);
  const [weeklyDigest, setWeeklyDigest] = useState(true);
  const [savedMessage, setSavedMessage] = useState(false);
  const savedTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) {
        clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanPass = clampPercentage(passInput, 50);
    const cleanAttendance = clampPercentage(attendanceInput, 75);

    setPassInput(cleanPass);
    setAttendanceInput(cleanAttendance);
    onSaveThresholds({
      passThreshold: cleanPass,
      attendanceThreshold: cleanAttendance,
    });

    setSavedMessage(true);
    if (savedTimerRef.current) {
      clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = setTimeout(() => {
      setSavedMessage(false);
      savedTimerRef.current = null;
    }, 3000);
  };

  return (
    <SectionCard
      title="Evaluation & Threshold Settings"
      subtitle="Adjust pass marks and minimum attendance benchmarks used across dashboard cards"
    >
      <form className="settings-form" onSubmit={handleSubmit}>
        {savedMessage && (
          <div className="saved-banner" role="status">
            Dashboard thresholds updated. Pass percentage KPIs and attendance benchmarks now
            reflect your changes.
          </div>
        )}

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="pass-threshold" className="form-label">
              Pass Percentage Threshold (%)
            </label>
            <input
              id="pass-threshold"
              type="number"
              min="0"
              max="100"
              className="form-control"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="attendance-threshold" className="form-label">
              Minimum Attendance Benchmark (%)
            </label>
            <input
              id="attendance-threshold"
              type="number"
              min="0"
              max="100"
              className="form-control"
              value={attendanceInput}
              onChange={(e) => setAttendanceInput(e.target.value)}
            />
          </div>
        </div>

        <div className="toggle-row">
          <div>
            <div className="form-label">Weekly Department Summary Digest</div>
            <div className="student-id">
              Include attendance drops and pass-rate changes in weekly faculty emails
            </div>
          </div>
          <input
            type="checkbox"
            checked={weeklyDigest}
            onChange={(e) => setWeeklyDigest(e.target.checked)}
            aria-label="Toggle weekly department summary digest"
            className="toggle-checkbox"
          />
        </div>

        <div>
          <button type="submit" className="btn-primary">
            <Save size={15} />
            <span>Save Preferences</span>
          </button>
        </div>
      </form>
    </SectionCard>
  );
}
