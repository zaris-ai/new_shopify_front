// ErrorState.jsx
// Reusable error state component for handling API failures gracefully

import React from 'react';
import { 
  Banner, 
  Text, 
  Box, 
  BlockStack, 
  Button,
  Card,
  InlineStack,
  Icon,
} from '@shopify/polaris';
import { AlertCircleIcon, RefreshIcon } from '@shopify/polaris-icons';

/**
 * ErrorState component for showing user-friendly error messages
 * 
 * @param {string} title - Error title
 * @param {string} message - Error description
 * @param {function} onRetry - Retry callback function
 * @param {string} variant - 'banner' | 'card' | 'inline' | 'page'
 * @param {string} tone - 'critical' | 'warning' | 'info'
 */
export default function ErrorState({ 
  title = 'Something went wrong',
  message = 'We encountered an error. Please try again.',
  onRetry,
  variant = 'banner',
  tone = 'critical',
}) {
  // Banner variant (default)
  if (variant === 'banner') {
    return (
      <Banner
        title={title}
        tone={tone}
        action={onRetry ? { content: 'Try again', onAction: onRetry } : undefined}
      >
        <p>{message}</p>
      </Banner>
    );
  }

  // Card variant
  if (variant === 'card') {
    return (
      <Card>
        <BlockStack gap="400">
          <InlineStack gap="200" align="center">
            <Icon source={AlertCircleIcon} tone={tone} />
            <Text as="h3" variant="headingSm">
              {title}
            </Text>
          </InlineStack>
          <Text as="p" variant="bodyMd" tone="subdued">
            {message}
          </Text>
          {onRetry && (
            <Button onClick={onRetry} icon={RefreshIcon}>
              Try again
            </Button>
          )}
        </BlockStack>
      </Card>
    );
  }

  // Inline variant
  if (variant === 'inline') {
    return (
      <InlineStack gap="200" align="center">
        <Icon source={AlertCircleIcon} tone={tone} />
        <Text as="span" variant="bodySm" tone={tone}>
          {message}
        </Text>
        {onRetry && (
          <Button size="slim" onClick={onRetry}>
            Retry
          </Button>
        )}
      </InlineStack>
    );
  }

  // Page variant - full page error
  if (variant === 'page') {
    return (
      <Box padding="800">
        <BlockStack gap="400" align="center">
          <Icon source={AlertCircleIcon} tone={tone} />
          <Text as="h2" variant="headingMd" alignment="center">
            {title}
          </Text>
          <Text as="p" variant="bodyMd" tone="subdued" alignment="center">
            {message}
          </Text>
          {onRetry && (
            <Button variant="primary" onClick={onRetry} icon={RefreshIcon}>
              Try again
            </Button>
          )}
        </BlockStack>
      </Box>
    );
  }

  // Default banner
  return (
    <Banner title={title} tone={tone}>
      <p>{message}</p>
    </Banner>
  );
}

/**
 * Helper function to get user-friendly error messages
 */
export function getErrorMessage(error) {
  // Handle different error types
  if (!error) {
    return 'An unexpected error occurred.';
  }

  // Axios error with response
  if (error.response) {
    const status = error.response.status;
    const data = error.response.data;

    switch (status) {
      case 400:
        return data?.error || data?.message || 'Invalid request. Please check your input.';
      case 401:
        return 'Your session has expired. Please refresh the page.';
      case 403:
        return 'You don\'t have permission to perform this action.';
      case 404:
        return 'The requested resource was not found.';
      case 429:
        return 'Too many requests. Please wait a moment and try again.';
      case 500:
        return 'Server error. Our team has been notified.';
      case 502:
      case 503:
      case 504:
        return 'Service temporarily unavailable. Please try again in a few minutes.';
      default:
        return data?.error || data?.message || `Error ${status}: Something went wrong.`;
    }
  }

  // Network error
  if (error.request && !error.response) {
    return 'Network error. Please check your internet connection.';
  }

  // Error message string
  if (typeof error === 'string') {
    return error;
  }

  // Error object with message
  if (error.message) {
    return error.message;
  }

  return 'An unexpected error occurred. Please try again.';
}

/**
 * API Error Banner - Pre-configured for API errors
 */
export function APIErrorBanner({ error, onRetry }) {
  return (
    <ErrorState
      title="Failed to load data"
      message={getErrorMessage(error)}
      onRetry={onRetry}
      variant="banner"
      tone="critical"
    />
  );
}

/**
 * Empty Results State - When no data is found
 */
export function EmptyResultsState({ 
  title = 'No results found',
  message = 'Try adjusting your filters or search criteria.',
  action,
}) {
  return (
    <Card>
      <Box padding="800">
        <BlockStack gap="400" align="center">
          <Text as="h3" variant="headingMd" alignment="center">
            {title}
          </Text>
          <Text as="p" variant="bodyMd" tone="subdued" alignment="center">
            {message}
          </Text>
          {action && (
            <Button onClick={action.onAction}>
              {action.content}
            </Button>
          )}
        </BlockStack>
      </Box>
    </Card>
  );
}
