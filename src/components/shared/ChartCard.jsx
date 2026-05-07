import React from "react";

/**
 * ChartCard - A container for chart visualizations with header
 * 
 * @param {string} title - Chart title
 * @param {string} subtitle - Optional subtitle/description
 * @param {React.ReactNode} actions - Optional action buttons (e.g., filters)
 * @param {React.ReactNode} badge - Optional badge element
 * @param {React.ReactNode} children - Chart content
 * @param {number} minHeight - Minimum height for the chart area
 */
export default function ChartCard({
  title,
  subtitle,
  actions,
  badge,
  children,
  minHeight = 300,
  noPadding = false,
}) {
  const cardStyle = {
    background: 'var(--color-surface)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: 'var(--shadow-sm)',
    border: '1px solid rgba(133, 14, 53, 0.06)',
    overflow: 'hidden',
  };

  const headerStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 'var(--space-5) var(--space-6)',
    borderBottom: '1px solid rgba(133, 14, 53, 0.06)',
    flexWrap: 'wrap',
    gap: 'var(--space-4)',
  };

  const titleContainerStyle = {
    flex: '1 1 auto',
    minWidth: '200px',
  };

  const titleStyle = {
    fontSize: 'var(--font-size-lg)',
    fontWeight: 600,
    color: 'var(--color-text-primary)',
    margin: 0,
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--space-3)',
  };

  const subtitleStyle = {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-subdued)',
    margin: '8px 0 0',
    lineHeight: 1.5,
  };

  const actionsStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--space-3)',
    flexWrap: 'wrap',
  };

  const contentStyle = {
    padding: noPadding ? 0 : 'var(--space-6)',
    minHeight: minHeight,
  };

  return (
    <div style={cardStyle} className="chart-card">
      <div style={headerStyle}>
        <div style={titleContainerStyle}>
          <h3 style={titleStyle}>
            {title}
            {badge}
          </h3>
          {subtitle && <p style={subtitleStyle}>{subtitle}</p>}
        </div>
        {actions && <div style={actionsStyle}>{actions}</div>}
      </div>
      <div style={contentStyle}>{children}</div>
    </div>
  );
}
