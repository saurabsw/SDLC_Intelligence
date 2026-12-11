import React from 'react';

interface MetricCardProps {
  label: string;
  value: string;
  badgeText?: string;
  badgeTone?: 'green' | 'teal' | 'amber' | 'red' | 'blue' | 'purple' | 'neutral';
  footLeft?: string;
  footRight?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  badgeText,
  badgeTone = 'neutral',
  footLeft,
  footRight,
}) => {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span className="metric-label">{label}</span>
        {badgeText && <span className={`badge badge-${badgeTone}`}>{badgeText}</span>}
      </div>
      <div className="metric-value">{value}</div>
      {(footLeft || footRight) && (
        <div className="metric-foot">
          <span>{footLeft}</span>
          <span style={{ fontWeight: 600 }}>{footRight}</span>
        </div>
      )}
    </div>
  );
};
