import React from "react";

/**
 * FilterBar - A styled container for filter controls
 * 
 * @param {React.ReactNode} children - Filter components
 * @param {string} label - Optional label for the filter section
 */
export default function FilterBar({ children, label }) {
  const containerStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--space-3)',
    flexWrap: 'wrap',
  };

  const labelStyle = {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 500,
    color: 'var(--color-text-subdued)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  };

  return (
    <div style={containerStyle}>
      {label && <span style={labelStyle}>{label}</span>}
      {children}
    </div>
  );
}
