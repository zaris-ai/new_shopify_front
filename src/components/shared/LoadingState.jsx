// LoadingState.jsx
// Reusable loading state component with multiple variants

import React from 'react';
import { 
  Spinner, 
  Text, 
  Box, 
  BlockStack, 
  SkeletonBodyText,
  SkeletonDisplayText,
  Card,
  InlineStack,
} from '@shopify/polaris';

/**
 * LoadingState component for showing loading indicators
 * 
 * @param {string} variant - 'spinner' | 'skeleton' | 'card' | 'inline'
 * @param {string} message - Optional loading message
 * @param {string} size - 'small' | 'large' for spinner
 * @param {number} lines - Number of skeleton lines (for skeleton variant)
 */
export default function LoadingState({ 
  variant = 'spinner', 
  message = 'Loading...',
  size = 'large',
  lines = 3,
}) {
  // Full page spinner
  if (variant === 'spinner') {
    return (
      <Box padding="800">
        <BlockStack gap="400" align="center">
          <Spinner size={size} />
          {message && (
            <Text as="p" variant="bodyMd" tone="subdued" alignment="center">
              {message}
            </Text>
          )}
        </BlockStack>
      </Box>
    );
  }

  // Skeleton loading for content
  if (variant === 'skeleton') {
    return (
      <Box padding="400">
        <BlockStack gap="400">
          <SkeletonDisplayText size="small" />
          <SkeletonBodyText lines={lines} />
        </BlockStack>
      </Box>
    );
  }

  // Card skeleton loading
  if (variant === 'card') {
    return (
      <Card>
        <BlockStack gap="400">
          <SkeletonDisplayText size="small" />
          <SkeletonBodyText lines={lines} />
        </BlockStack>
      </Card>
    );
  }

  // Inline loading
  if (variant === 'inline') {
    return (
      <InlineStack gap="200" align="center">
        <Spinner size="small" />
        {message && (
          <Text as="span" variant="bodySm" tone="subdued">
            {message}
          </Text>
        )}
      </InlineStack>
    );
  }

  // Default spinner
  return (
    <Box padding="400">
      <BlockStack gap="200" align="center">
        <Spinner size={size} />
        {message && (
          <Text as="p" variant="bodyMd" tone="subdued">
            {message}
          </Text>
        )}
      </BlockStack>
    </Box>
  );
}

/**
 * PageLoadingState - Full page loading overlay
 */
export function PageLoadingState({ message = 'Loading page...' }) {
  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '400px',
      flexDirection: 'column',
      gap: '16px',
    }}>
      <Spinner size="large" />
      <Text as="p" variant="bodyMd" tone="subdued">
        {message}
      </Text>
    </div>
  );
}

/**
 * CardLoadingState - Loading state for cards
 */
export function CardLoadingState({ lines = 3 }) {
  return (
    <Card>
      <BlockStack gap="400">
        <SkeletonDisplayText size="small" />
        <SkeletonBodyText lines={lines} />
      </BlockStack>
    </Card>
  );
}

/**
 * TableLoadingState - Loading state for tables
 */
export function TableLoadingState({ rows = 5 }) {
  return (
    <Card>
      <BlockStack gap="200">
        <SkeletonDisplayText size="small" />
        {Array.from({ length: rows }).map((_, i) => (
          <SkeletonBodyText key={i} lines={1} />
        ))}
      </BlockStack>
    </Card>
  );
}

/**
 * ChartLoadingState - Loading state for charts
 */
export function ChartLoadingState({ height = 300 }) {
  return (
    <Card>
      <BlockStack gap="400">
        <SkeletonDisplayText size="small" />
        <div style={{ 
          height: `${height}px`, 
          background: 'var(--p-color-bg-surface-secondary)',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Spinner size="large" />
        </div>
      </BlockStack>
    </Card>
  );
}
