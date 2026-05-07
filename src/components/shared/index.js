// Shared UI Components Index
// Export all reusable components for easy importing

export { default as MetricPill } from './MetricPill';
export { default as MetricChip } from './MetricChip';
export { default as StatCard } from './StatCard';
export { default as ChartCard } from './ChartCard';
export { default as DashboardHeader } from './DashboardHeader';
export { default as NavigationCard } from './NavigationCard';
export { default as KPIGrid } from './KPIGrid';
export { default as LegendRow } from './LegendRow';
export { default as SegmentBadge } from './SegmentBadge';
export { default as TierBadge } from './TierBadge';
export { default as EmptyState } from './EmptyState';
export { default as FilterBar } from './FilterBar';

// Loading and Error States
export { 
  default as LoadingState, 
  PageLoadingState, 
  CardLoadingState, 
  TableLoadingState,
  ChartLoadingState,
} from './LoadingState';

export { 
  default as ErrorState, 
  getErrorMessage,
  APIErrorBanner,
  EmptyResultsState,
} from './ErrorState';

// Theme color constants for consistent chart colors
export const CHART_COLORS = {
  primary: '#850E35',
  secondary: '#EE6983',
  accent: '#FFC4C4',
  purple: '#7c3aed',
  cyan: '#06b6d4',
  amber: '#f59e0b',
  // Semantic colors
  success: '#34a853',
  warning: '#fbbc04',
  critical: '#ea4335',
  info: '#4285f4',
};

// Gradient definitions for charts
export const CHART_GRADIENTS = {
  primary: ['#850E35', '#EE6983'],
  success: ['#34a853', '#22c55e'],
  warning: ['#f59e0b', '#fbbf24'],
  funnel: ['#850E35', '#EE6983', '#FFC4C4'],
};

// Segment color mapping
export const SEGMENT_COLORS = {
  vip: '#f59e0b',
  loyal: '#EE6983',
  'at-risk': '#fb923c',
  churned: '#ef4444',
  new: '#22c55e',
  'one-time': '#6366f1',
};

// Product tier colors
export const TIER_COLORS = {
  gold: '#fde047',
  silver: '#94a3b8',
  bronze: '#fb923c',
  standard: '#e5e7eb',
};

// Performance classification colors
// Backend contract: zero-purchase products are "no_sales_data", not "dead_stock".
export const PERFORMANCE_COLORS = {
  best_sellers: '#22c55e',
  fast_movers:  '#0ea5e9',
  slow_movers:  '#f97316',
  no_sales_data: '#9ca3af',
};
