import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';

const RISK_CONFIG = {
  Low: {
    className: 'low',
    Icon: CheckCircle2,
    label: 'Low Risk',
  },
  Medium: {
    className: 'medium',
    Icon: AlertTriangle,
    label: 'Medium Risk',
  },
  High: {
    className: 'high',
    Icon: AlertCircle,
    label: 'High Risk',
  },
};

export function RiskBadge({ level }) {
  const config = RISK_CONFIG[level] || RISK_CONFIG.Low;
  const { Icon } = config;

  return (
    <span className={`risk-badge ${config.className}`}>
      <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
