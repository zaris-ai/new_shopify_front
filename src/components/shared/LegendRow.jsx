import React from "react";

/**
 * LegendRow - A styled legend item for charts
 * 
 * @param {string} color - The color for the indicator dot
 * @param {string} label - Main label text
 * @param {string} text - Description text
 * @param {string|number} count - Count or value to display
 * @param {string} countSuffix - Suffix for count (e.g., "products", "%")
 * @param {boolean} compact - If true, uses compact styling
 */
function LegendRow({ color, label, text, count, countSuffix = "products", compact = false }) {
  const containerStyle = {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 'var(--space-3)',
    padding: compact ? 'var(--space-2) 0' : 'var(--space-3) 0',
    borderBottom: compact ? 'none' : '1px solid rgba(133, 14, 53, 0.04)',
  };

  const dotStyle = {
    width: '12px',
    height: '12px',
    borderRadius: 'var(--radius-full)',
    backgroundColor: color,
    flexShrink: 0,
    marginTop: '4px',
    boxShadow: `0 2px 4px ${color}40`,
  };

  const contentStyle = {
    flex: 1,
    minWidth: 0,
  };

  const labelContainerStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 'var(--space-2)',
    flexWrap: 'wrap',
  };

  const labelStyle = {
    fontSize: 'var(--font-size-md)',
    fontWeight: 500,
    color: 'var(--color-text-primary)',
    margin: 0,
  };

  const countStyle = {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 600,
    color: 'var(--color-text-secondary)',
    background: 'var(--color-background)',
    padding: 'var(--space-1) var(--space-2)',
    borderRadius: 'var(--radius-full)',
  };

  const textStyle = {
    fontSize: 'var(--font-size-xs)',
    color: 'var(--color-text-subdued)',
    margin: 'var(--space-1) 0 0',
    lineHeight: 1.4,
  };

  return (
    <div style={containerStyle}>
      <div style={dotStyle} />
      <div style={contentStyle}>
        <div style={labelContainerStyle}>
          <span style={labelStyle}>{label}</span>
          {count !== undefined && (
            <span style={countStyle}>
              {count} {countSuffix}
            </span>
          )}
        </div>
        {text && <p style={textStyle}>{text}</p>}
      </div>
    </div>
  );
}

export default LegendRow;
