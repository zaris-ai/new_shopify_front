import React from "react";

/**
 * SegmentBadge - A styled badge for customer segments
 * 
 * @param {string} segment - Segment type: 'vip', 'loyal', 'at-risk', 'churned', 'new', 'one-time'
 * @param {string} label - Optional custom label
 * @param {boolean} showIcon - Whether to show segment icon
 */
export default function SegmentBadge({ segment, label, showIcon = true }) {
  const segmentConfig = {
    vip: {
      label: 'VIP',
      icon: '👑',
      background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
      color: '#92400e',
      shadow: '0 2px 8px rgba(251, 191, 36, 0.3)',
    },
    loyal: {
      label: 'Loyal',
      icon: '💎',
      background: 'linear-gradient(135deg, var(--color-accent-light) 0%, var(--color-accent) 100%)',
      color: 'var(--color-primary)',
      shadow: '0 2px 8px rgba(238, 105, 131, 0.3)',
    },
    'at-risk': {
      label: 'At Risk',
      icon: '⚠️',
      background: 'linear-gradient(135deg, #fef3c7 0%, #fed7aa 100%)',
      color: '#c2410c',
      shadow: '0 2px 8px rgba(251, 146, 60, 0.3)',
    },
    churned: {
      label: 'Churned',
      icon: '💔',
      background: 'linear-gradient(135deg, var(--color-critical-light) 0%, #fecaca 100%)',
      color: 'var(--color-critical-dark)',
      shadow: '0 2px 8px rgba(239, 68, 68, 0.3)',
    },
    new: {
      label: 'New',
      icon: '✨',
      background: 'linear-gradient(135deg, var(--color-success-light) 0%, #bbf7d0 100%)',
      color: 'var(--color-success-dark)',
      shadow: '0 2px 8px rgba(34, 197, 94, 0.3)',
    },
    'one-time': {
      label: 'One-Time',
      icon: '1️⃣',
      background: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)',
      color: '#4338ca',
      shadow: '0 2px 8px rgba(99, 102, 241, 0.3)',
    },
  };

  const config = segmentConfig[segment] || segmentConfig['one-time'];
  
  const badgeStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 'var(--space-1)',
    padding: 'var(--space-1) var(--space-3)',
    borderRadius: 'var(--radius-full)',
    fontSize: 'var(--font-size-sm)',
    fontWeight: 600,
    background: config.background,
    color: config.color,
    boxShadow: config.shadow,
    whiteSpace: 'nowrap',
  };

  return (
    <span style={badgeStyle}>
      {showIcon && <span style={{ fontSize: '12px' }}>{config.icon}</span>}
      {label || config.label}
    </span>
  );
}
