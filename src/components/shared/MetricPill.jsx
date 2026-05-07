import React from "react";

/**
 * MetricPill - A styled metric display component following the soft-pink theme
 * 
 * @param {string} label - The metric label (e.g., "Total Revenue")
 * @param {string|number} value - The metric value to display
 * @param {string} description - Optional description text
 * @param {string} highlightTone - 'success' | 'warning' | 'critical' | 'info' | undefined
 * @param {boolean} emphasis - If true, displays with larger styling
 * @param {string} prefix - Optional prefix (e.g., "$")
 * @param {string} trend - Optional trend indicator: 'up' | 'down'
 * @param {string} trendValue - Optional trend percentage (e.g., "+12%")
 * @param {string} icon - Optional icon component to display
 */
export default function MetricPill({
  label,
  value,
  description,
  highlightTone,
  emphasis,
  prefix,
  trend,
  trendValue,
  icon,
}) {
  // Map tone to CSS class modifier
  const toneClass = highlightTone ? `metric-card--${highlightTone}` : '';
  
  return (
    <div className={`metric-card ${toneClass}`} style={{ flex: '1 1 200px', minWidth: '180px', maxWidth: '280px' }}>
      {icon && (
        <div style={{ marginBottom: '8px', opacity: 0.7 }}>
          {icon}
        </div>
      )}
      <div className="metric-card__label">{label}</div>
      <div className={`metric-card__value ${emphasis ? 'metric-card__value--lg' : ''}`}>
        {prefix && <span style={{ opacity: 0.7, marginRight: '2px' }}>{prefix}</span>}
        {value}
      </div>
      {trendValue && (
        <div className={`metric-card__trend metric-card__trend--${trend || 'up'}`}>
          {trend === 'down' ? '↓' : '↑'} {trendValue}
        </div>
      )}
      {description && (
        <div className="metric-card__description">{description}</div>
      )}
    </div>
  );
}
