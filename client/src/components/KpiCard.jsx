import React from 'react';

const variantStyles = {
  primary: { bg: 'rgba(99, 102, 241, 0.16)', color: '#a5b4fc' },
  accent: { bg: 'rgba(20, 184, 166, 0.16)', color: '#5eead4' },
  success: { bg: 'rgba(34, 197, 94, 0.16)', color: '#86efac' },
  warning: { bg: 'rgba(245, 158, 11, 0.16)', color: '#fcd34d' },
  danger: { bg: 'rgba(239, 68, 68, 0.16)', color: '#fca5a5' },
  info: { bg: 'rgba(56, 189, 248, 0.16)', color: '#7dd3fc' },
};

const KpiCard = ({ label, value, subtitle, icon: Icon, variant = 'primary' }) => {
  const style = variantStyles[variant] || variantStyles.primary;
  return (
    <div className="ss-kpi d-flex align-items-start justify-content-between gap-3">
      <div className="min-w-0">
        <div className="ss-kpi-label mb-1">{label}</div>
        <div className="ss-kpi-value">{value}</div>
        {subtitle && (
          <div className="mt-2" style={{ fontSize: '0.78rem', color: 'var(--ss-text-muted)' }}>
            {subtitle}
          </div>
        )}
      </div>
      {Icon && (
        <div className="ss-kpi-icon" style={{ background: style.bg, color: style.color }}>
          <Icon size={21} />
        </div>
      )}
    </div>
  );
};

export default KpiCard;
