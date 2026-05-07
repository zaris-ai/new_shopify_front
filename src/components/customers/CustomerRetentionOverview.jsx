// src/components/customers/CustomerRetentionOverview.jsx
import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Text,
  InlineStack,
  Badge,
  SkeletonBodyText,
  Icon,
  Modal,
} from "@shopify/polaris";
import { InfoIcon, RefreshIcon } from "@shopify/polaris-icons";
import { api } from "../../lib/apiClient";

const THEME = {
  primary: "#850E35",
  secondary: "#EE6983",
  accent: "#FFC4C4",
  background: "#FCF5EE",
  surface: "#FFFFFF",
  success: "#10B981",
  warning: "#F59E0B",
  danger: "#EF4444",
  info: "#3B82F6",
};

const DATE_RANGES = [
  { id: "30d", label: "Last 30 days", days: 30 },
  { id: "60d", label: "Last 60 days", days: 60 },
  { id: "90d", label: "Last 90 days", days: 90 },
];

function formatDate(date) {
  // Local calendar date — avoids UTC roll-back for stores behind UTC.
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getRangeDates(days) {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (days - 1));
  return { start_date: formatDate(start), end_date: formatDate(end) };
}

function FilterButton({ label, isActive, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "8px 16px",
        borderRadius: "6px",
        border: isActive
          ? `2px solid ${THEME.primary}`
          : `1px solid ${THEME.accent}`,
        background: isActive
          ? `linear-gradient(135deg, ${THEME.primary} 0%, ${THEME.secondary} 100%)`
          : THEME.surface,
        color: isActive ? "#FFFFFF" : THEME.primary,
        cursor: "pointer",
        fontWeight: isActive ? "600" : "500",
        fontSize: "13px",
        transition: "all 0.2s ease",
      }}
    >
      {label}
    </button>
  );
}

function MetricCard({ label, value, description, highlightTone, large }) {
  let bgColor = THEME.background;
  let borderColor = "transparent";

  if (highlightTone === "success") {
    bgColor = `${THEME.success}15`;
    borderColor = THEME.success;
  } else if (highlightTone === "critical") {
    bgColor = `${THEME.danger}15`;
    borderColor = THEME.danger;
  }

  return (
    <Box
      padding="400"
      borderRadius="200"
      style={{
        background: `linear-gradient(135deg, ${THEME.surface} 0%, ${bgColor} 100%)`,
        border: `1px solid ${THEME.accent}`,
        borderLeft: `4px solid ${borderColor || THEME.secondary}`,
        minWidth: "180px",
        flex: "1 1 180px",
        padding: 14,
        borderRadius: 14,
      }}
    >
      <Text as="p" variant="bodySm" tone="subdued">
        {label}
      </Text>
      <Text
        as="p"
        variant={large ? "headingXl" : "headingLg"}
        fontWeight="bold"
      >
        <span style={{ color: THEME.primary }}>{value}</span>
      </Text>
      {description && (
        <Text as="p" variant="bodySm" tone="subdued">
          {description}
        </Text>
      )}
    </Box>
  );
}

function CustomerRetentionOverview() {
  const [data, setData] = useState(null);
  const [selectedRangeId, setSelectedRangeId] = useState("30d");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const selectedRange = useMemo(
    () => DATE_RANGES.find((r) => r.id === selectedRangeId) || DATE_RANGES[0],
    [selectedRangeId]
  );

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);
        const { start_date, end_date } = getRangeDates(selectedRange.days);
        const response = await api.get(
          "/analytics/customer/analytics/retention/",
          {
            params: { start_date, end_date },
          }
        );
        if (!cancelled) {
          setData(response.data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchData();
    return () => {
      cancelled = true;
    };
  }, [selectedRange]);

  const summary = data?.summary || {};
  const repeatPurchaseRate = summary.repeat_purchase_rate || 0;
  const retentionRate = summary.retention_rate || 0;
  const churnRate = summary.churn_rate || 0;
  const avgLifetimeMonths = summary.avg_customer_lifetime_months || 0;
  const totalCustomers = summary.total_customers || 0;
  const repeatCustomers = summary.repeat_customers || 0;
  const churnedCustomers = summary.churned_customers || 0;

  const hasHistory = totalCustomers > 0;
  const toggleModal = () => setModalOpen(!modalOpen);

  return (
    <div
      style={{
        padding: "28px",
        borderRadius: "12px",
        background: THEME.surface,
        border: `1px solid ${THEME.accent}`,
        boxShadow: "0 4px 16px rgba(133, 14, 53, 0.06)",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "24px",
        }}
      >
        <div>
          <h2
            style={{
              margin: "0 0 8px 0",
              fontSize: "18px",
              fontWeight: "600",
              color: THEME.primary,
            }}
          >
            Customer Retention & Churn
          </h2>
          <p style={{ margin: 0, fontSize: "14px", color: "#666" }}>
            Track how well you keep customers coming back and how many churn
          </p>
        </div>
        <InlineStack gap="200" blockAlign="center">
          <div style={{ display: "flex", gap: "8px" }}>
            {DATE_RANGES.map((range) => (
              <FilterButton
                key={range.id}
                label={range.label.replace("Last ", "")}
                isActive={selectedRangeId === range.id}
                onClick={() => setSelectedRangeId(range.id)}
              />
            ))}
          </div>
          {hasHistory && (
            <Badge tone={retentionRate >= 60 ? "success" : "info"}>
              {retentionRate.toFixed(1)}% retained
            </Badge>
          )}
          <button
            onClick={toggleModal}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "4px",
            }}
          >
            <Icon source={InfoIcon} tone="base" />
          </button>
        </InlineStack>
      </div>

      {/* Loading */}
      {loading && (
        <Box paddingBlockStart="400">
          <SkeletonBodyText lines={4} />
        </Box>
      )}

      {/* Error */}
      {!loading && error && (
        <Box paddingBlockStart="400">
          <Box
            padding="400"
            borderRadius="200"
            style={{
              background: `${THEME.danger}10`,
              border: `1px solid ${THEME.danger}30`,
            }}
          >
            <Text as="p" tone="critical">
              Couldn't load retention metrics. Please try again later.
            </Text>
          </Box>
        </Box>
      )}

      {/* Content */}
      {!loading && !error && (
        <>
          {/* Key KPIs */}
          <Box paddingBlockStart="400">
            <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
              <MetricCard
                label="Retention Rate"
                value={retentionRate.toFixed(1) + "%"}
                description="Customers staying active"
                highlightTone={retentionRate >= 60 ? "success" : undefined}
                large
              />
              <MetricCard
                label="Churn Rate"
                value={churnRate.toFixed(1) + "%"}
                description="Customers becoming inactive"
                highlightTone={churnRate > 20 ? "critical" : undefined}
              />
              <MetricCard
                label="Repeat Purchase Rate"
                value={repeatPurchaseRate.toFixed(1) + "%"}
                description="Customers with 2+ orders"
              />
              <MetricCard
                label="Avg. Customer Lifetime"
                value={avgLifetimeMonths + " mo"}
                description="Time customers stay active"
              />
            </div>
          </Box>

          {/* Customer Population */}
          <Box paddingBlockStart="500">
            <Text as="h3" variant="headingSm" fontWeight="semibold">
              <span style={{ color: THEME.primary }}>Customer Population</span>
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              Balance acquisition and retention efforts
            </Text>
            <Box paddingBlockStart="300">
              <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
                <MetricCard
                  label="Total Customers"
                  value={totalCustomers}
                  description="In this retention window"
                />
                <MetricCard
                  label="Repeat Customers"
                  value={repeatCustomers}
                  description="Multiple orders placed"
                />
                <MetricCard
                  label="Churned Customers"
                  value={churnedCustomers}
                  description="Became inactive"
                  highlightTone={churnedCustomers > 0 ? "critical" : undefined}
                />
              </div>
            </Box>
          </Box>

          {/* Retention vs Churn Visual */}
          <Box paddingBlockStart="500">
            <Text as="h3" variant="headingSm" fontWeight="semibold">
              <span style={{ color: THEME.primary }}>Retention vs. Churn</span>
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              Visual breakdown of customer status
            </Text>
            <Box paddingBlockStart="300">
              <Box
                padding="400"
                borderRadius="200"
                style={{
                  background: THEME.background,
                  border: `1px solid ${THEME.accent}`,
                  padding: 14,
                  borderRadius: 14,
                }}
              >
                {/* Main bar */}
                <div
                  style={{
                    height: "24px",
                    background: THEME.accent,
                    borderRadius: "12px",
                    overflow: "hidden",
                    display: "flex",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${retentionRate}%`,
                      background: `linear-gradient(90deg, ${THEME.success} 0%, ${THEME.success}CC 100%)`,
                      transition: "width 0.3s ease",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {retentionRate > 10 && (
                      <span
                        style={{
                          color: "#FFFFFF",
                          fontSize: "11px",
                          fontWeight: "600",
                        }}
                      >
                        {retentionRate.toFixed(0)}%
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      height: "100%",
                      width: `${churnRate}%`,
                      background: `linear-gradient(90deg, ${THEME.danger} 0%, ${THEME.danger}CC 100%)`,
                      transition: "width 0.3s ease",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {churnRate > 10 && (
                      <span
                        style={{
                          color: "#FFFFFF",
                          fontSize: "11px",
                          fontWeight: "600",
                        }}
                      >
                        {churnRate.toFixed(0)}%
                      </span>
                    )}
                  </div>
                </div>
                {/* Legend */}
                <Box paddingBlockStart="300">
                  <InlineStack gap="400" align="center">
                    <InlineStack gap="150" blockAlign="center">
                      <div
                        style={{
                          width: "12px",
                          height: "12px",
                          borderRadius: "3px",
                          background: THEME.success,
                        }}
                      />
                      <Text as="p" variant="bodySm">
                        Retained: {retentionRate.toFixed(1)}%
                      </Text>
                    </InlineStack>
                    <InlineStack gap="150" blockAlign="center">
                      <div
                        style={{
                          width: "12px",
                          height: "12px",
                          borderRadius: "3px",
                          background: THEME.danger,
                        }}
                      />
                      <Text as="p" variant="bodySm">
                        Churned: {churnRate.toFixed(1)}%
                      </Text>
                    </InlineStack>
                  </InlineStack>
                </Box>
              </Box>
            </Box>
          </Box>

          {/* Range indicator */}
          <Box paddingBlockStart="300">
            <Text as="p" variant="bodySm" tone="subdued">
              Showing data for: {selectedRange.label}
            </Text>
          </Box>

          {/* Insight Box */}
          <Box paddingBlockStart="400">
            <Box
              padding="400"
              borderRadius="200"
              style={{
                background: `linear-gradient(135deg, ${THEME.background} 0%, ${THEME.accent}30 100%)`,
                borderLeft: `4px solid ${THEME.secondary}`,
                padding: 14,
                borderRadius: 14,
              }}
            >
              <Text as="p" variant="bodySm">
                <span style={{ color: THEME.primary, fontWeight: "500" }}>
                  💡 Watch retention and repeat purchase rate together. If
                  retention is high but repeat purchase rate is low, try
                  targeted email flows, replenishment reminders, or loyalty
                  incentives.
                </span>
              </Text>
            </Box>
          </Box>
        </>
      )}

      {/* Modal */}
      <Modal open={modalOpen} onClose={toggleModal} title="Retention Overview">
        <Modal.Section>
          <Text as="p" variant="bodySm">
            This view tracks how well you keep customers coming back and
            identifies churn patterns. Use these insights to improve customer
            loyalty programs and win-back campaigns.
          </Text>
        </Modal.Section>
      </Modal>
    </div>
  );
}

export default CustomerRetentionOverview;
