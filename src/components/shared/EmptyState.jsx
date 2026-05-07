import React from "react";

/**
 * EmptyState - A placeholder for empty data states
 * 
 * @param {string} title - Main message
 * @param {string} description - Additional description
 * @param {React.ReactNode} icon - Optional icon
 * @param {React.ReactNode} action - Optional action button
 */
export default function EmptyState({ title, description, icon, action }) {
  const containerStyle = {
    textAlign: 'center',
    padding: 'var(--space-12) var(--space-6)',
    background: 'var(--color-background-alt)',
    borderRadius: 'var(--radius-lg)',
    border: '2px dashed rgba(133, 14, 53, 0.15)',
  };

  const iconContainerStyle = {
    width: '80px',
    height: '80px',
    margin: '0 auto var(--space-5)',
    background: 'linear-gradient(135deg, var(--color-accent-light) 0%, var(--color-accent) 100%)',
    borderRadius: 'var(--radius-xl)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '32px',
  };

  const titleStyle = {
    fontSize: 'var(--font-size-lg)',
    fontWeight: 600,
    color: 'var(--color-text-secondary)',
    margin: '0 0 var(--space-2)',
  };

  const descriptionStyle = {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-subdued)',
    margin: '0 auto',
    maxWidth: '360px',
    lineHeight: 1.5,
  };

  const actionContainerStyle = {
    marginTop: 'var(--space-5)',
  };

  return (
    <div style={containerStyle}>
      {icon && <div style={iconContainerStyle}>{icon}</div>}
      <h3 style={titleStyle}>{title}</h3>
      {description && <p style={descriptionStyle}>{description}</p>}
      {action && <div style={actionContainerStyle}>{action}</div>}
    </div>
  );
}
