import React from "react";

/**
 * KPIGrid - A responsive grid layout for KPI metrics
 * 
 * @param {React.ReactNode} children - KPI components
 * @param {number} columns - Number of columns (2, 3, or 4)
 */
export default function KPIGrid({ children, columns = 4 }) {
  const gridStyle = {
    display: 'grid',
    gridTemplateColumns: `repeat(auto-fit, minmax(200px, 1fr))`,
    gap: 'var(--space-4)',
    marginBottom: 'var(--space-6)',
  };

  // Apply specific column count on larger screens
  const mediaQuery = columns === 4 
    ? 'repeat(4, 1fr)' 
    : columns === 3 
      ? 'repeat(3, 1fr)' 
      : 'repeat(2, 1fr)';

  return (
    <div className={`kpi-grid kpi-grid--${columns}`} style={gridStyle}>
      {children}
    </div>
  );
}
