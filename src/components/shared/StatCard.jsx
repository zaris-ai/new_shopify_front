import React from "react";

/**
 * StatCard - A prominent statistic display card
 * 
 * @param {string} title - Card title
 * @param {string|number} value - Main value to display
 * @param {string} subtitle - Secondary text below title
 * @param {string} trend - 'up' | 'down' | 'neutral'
 * @param {string} trendValue - Trend percentage (e.g., "+15.2%")
 * @param {React.ReactNode} icon - Icon component
 * @param {string} accentColor - Custom accent color
 * @param {Function} onClick - Optional click handler
 */
export default function StatCard({
  title,
  value,
  subtitle,
  trend,
  trendValue,
  icon,
  accentColor,
  onClick,
  children,
}) {
  const cardStyle = {
    background: 'var(--color-surface)',
    borderRadius: 'var(--radius-lg)',
    padding: 'var(--space-6)',
    boxShadow: 'var(--shadow-sm)',
    border: '1px solid rgba(133, 14, 53, 0.06)',
    transition: 'all var(--transition-normal)',
    cursor: onClick ? 'pointer' : 'default',
    position: 'relative',
    overflow: 'hidden',
  };

  const accentStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '4px',
    background: accentColor || 'linear-gradient(90deg, var(--color-primary) 0%, var(--color-secondary) 100%)',
    borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0',
  };

  const iconContainerStyle = {
    width: '48px',
    height: '48px',
    borderRadius: 'var(--radius-md)',
    background: 'linear-gradient(135deg, var(--color-accent-light) 0%, var(--color-accent) 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 'var(--space-4)',
  };

  const titleStyle = {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 500,
    color: 'var(--color-text-subdued)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    margin: '0 0 var(--space-2)',
  };

  const valueStyle = {
    fontSize: 'var(--font-size-3xl)',
    fontWeight: 700,
    color: 'var(--color-text-primary)',
    lineHeight: 1.1,
    margin: '0 0 var(--space-2)',
  };

  const subtitleStyle = {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-subdued)',
    margin: 0,
  };

  const trendStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 'var(--space-1)',
    fontSize: 'var(--font-size-sm)',
    fontWeight: 600,
    padding: 'var(--space-1) var(--space-2)',
    borderRadius: 'var(--radius-full)',
    marginTop: 'var(--space-3)',
    background: trend === 'up' 
      ? 'var(--color-success-light)' 
      : trend === 'down' 
        ? 'var(--color-critical-light)' 
        : 'var(--color-background)',
    color: trend === 'up' 
      ? 'var(--color-success-dark)' 
      : trend === 'down' 
        ? 'var(--color-critical-dark)' 
        : 'var(--color-text-secondary)',
  };

  return (
    <div 
      style={cardStyle}
      onClick={onClick}
      className="stat-card"
    >
      <div style={accentStyle} />
      
      {icon && (
        <div style={iconContainerStyle}>
          {icon}
        </div>
      )}
      
      <p style={titleStyle}>{title}</p>
      <p style={valueStyle}>{value}</p>
      
      {subtitle && <p style={subtitleStyle}>{subtitle}</p>}
      
      {trendValue && (
        <div style={trendStyle}>
          {trend === 'up' && '↑'}
          {trend === 'down' && '↓'}
          {trendValue}
        </div>
      )}
      
      {children}
    </div>
  );
}
