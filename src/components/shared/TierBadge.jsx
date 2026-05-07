import React from "react";

/**
 * TierBadge - A styled badge for product tiers
 * 
 * @param {string} tier - Tier type: 'gold', 'silver', 'bronze', 'standard'
 * @param {string} label - Optional custom label
 */
export default function TierBadge({ tier, label }) {
  const tierConfig = {
    gold: {
      label: 'Gold',
      icon: '🥇',
      background: 'linear-gradient(135deg, #fef3c7 0%, #fde047 100%)',
      color: '#854d0e',
      shadow: '0 2px 8px rgba(250, 204, 21, 0.4)',
    },
    silver: {
      label: 'Silver',
      icon: '🥈',
      background: 'linear-gradient(135deg, #f1f5f9 0%, #cbd5e1 100%)',
      color: '#475569',
      shadow: '0 2px 8px rgba(148, 163, 184, 0.4)',
    },
    bronze: {
      label: 'Bronze',
      icon: '🥉',
      background: 'linear-gradient(135deg, #fed7aa 0%, #fb923c 100%)',
      color: '#7c2d12',
      shadow: '0 2px 8px rgba(251, 146, 60, 0.4)',
    },
    standard: {
      label: 'Standard',
      icon: '',
      background: 'var(--color-background)',
      color: 'var(--color-text-secondary)',
      shadow: 'none',
      border: '1px solid rgba(133, 14, 53, 0.1)',
    },
  };

  const config = tierConfig[tier] || tierConfig.standard;
  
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
    border: config.border || 'none',
    whiteSpace: 'nowrap',
  };

  return (
    <span style={badgeStyle}>
      {config.icon && <span style={{ fontSize: '14px' }}>{config.icon}</span>}
      {label || config.label}
    </span>
  );
}
