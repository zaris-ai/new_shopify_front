// src/components/customers/CustomerSegmentsOverview.jsx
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
import { InfoIcon } from "@shopify/polaris-icons";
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

function formatCurrency(value) {
  const num = Number(value) || 0;
  return `$${num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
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

function MetricCard({ label, value, description, prefix }) {
  return (
    <Box
      padding="400"
      borderRadius="200"
      style={{
        background: `linear-gradient(135deg, ${THEME.surface} 0%, ${THEME.background} 100%)`,
        border: `1px solid ${THEME.accent}`,
        minWidth: "160px",
        flex: "1 1 160px",
        padding: 14,
        borderRadius: 14,
      }}
    >
      <Text as="p" variant="bodySm" tone="subdued">
        {label}
      </Text>
      <Text as="p" variant="headingLg" fontWeight="bold">
        <span style={{ color: THEME.primary }}>
          {prefix}
          {value}
        </span>
      </Text>
      {description && (
        <Text as="p" variant="bodySm" tone="subdued">
          {description}
        </Text>
      )}
    </Box>
  );
}

function SegmentCard({ segment }) {
  const code = segment.segment || "unknown";
  const label = segment.label || segmentLabel(code);
  const count = segment.customer_count || 0;
  const segmentRevenue =
    segment.total_revenue !== undefined ? segment.total_revenue : 0;
  const aov =
    segment.avg_order_value !== undefined ? segment.avg_order_value : 0;
  const avgClv = segment.avg_clv !== undefined ? segment.avg_clv : 0;
  const retention =
    segment.retention_rate !== undefined ? segment.retention_rate : 0;
  const customerPct = segment.percentage !== undefined ? segment.percentage : 0;
  const revenuePct =
    segment.revenue_percentage !== undefined ? segment.revenue_percentage : 0;

  return (
    <Box
      padding="400"
      borderRadius="200"
      style={{
        background: THEME.surface,
        border: `1px solid ${THEME.accent}`,
        borderLeft: `4px solid ${THEME.secondary}`,
        padding: 14,
        borderRadius: 14,
      }}
    >
      {/* Header */}
      <InlineStack align="space-between" blockAlign="center">
        <Box>
          <Text as="p" variant="bodyMd" fontWeight="semibold">
            <span style={{ color: THEME.primary }}>{label}</span>
          </Text>
          <Text as="p" variant="bodySm" tone="subdued">
            {count} customers · {customerPct.toFixed(1)}% of customers ·{" "}
            {revenuePct.toFixed(1)}% of revenue
          </Text>
        </Box>
        <Badge tone={segmentTone(code)}>{segmentBadgeLabel(code)}</Badge>
      </InlineStack>

      {/* Customer vs Revenue Share Bars */}
      <Box paddingBlockStart="300">
        <Text as="p" variant="bodySm" tone="subdued">
          Customer vs. revenue share
        </Text>
        <Box paddingBlockStart="150">
          {/* Customer Share */}
          <div style={{ marginBottom: "8px" }}>
            <div
              style={{
                height: "8px",
                background: THEME.background,
                borderRadius: "4px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${customerPct}%`,
                  background: `linear-gradient(90deg, ${THEME.info} 0%, ${THEME.info}CC 100%)`,
                  borderRadius: "4px",
                  transition: "width 0.3s ease",
                }}
              />
            </div>
          </div>
          {/* Revenue Share */}
          <div>
            <div
              style={{
                height: "8px",
                background: THEME.background,
                borderRadius: "4px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${revenuePct}%`,
                  background: `linear-gradient(90deg, ${THEME.success} 0%, ${THEME.success}CC 100%)`,
                  borderRadius: "4px",
                  transition: "width 0.3s ease",
                }}
              />
            </div>
          </div>
          <Box paddingBlockStart="150">
            <InlineStack gap="300" align="start">
              <InlineStack gap="100" blockAlign="center">
                <div
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "2px",
                    background: THEME.info,
                  }}
                />
                <Text as="p" variant="bodySm" tone="subdued">
                  Customers: {customerPct.toFixed(1)}%
                </Text>
              </InlineStack>
              <InlineStack gap="100" blockAlign="center">
                <div
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "2px",
                    background: THEME.success,
                  }}
                />
                <Text as="p" variant="bodySm" tone="subdued">
                  Revenue: {revenuePct.toFixed(1)}%
                </Text>
              </InlineStack>
            </InlineStack>
          </Box>
        </Box>
      </Box>

      {/* Metrics Row */}
      <Box paddingBlockStart="300">
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <Box
            padding="200"
            borderRadius="150"
            style={{
              background: THEME.background,
              padding: 4,
              borderRadius: 8,
            }}
          >
            <Text as="p" variant="bodySm" tone="subdued">
              Revenue
            </Text>
            <Text as="p" variant="bodySm" fontWeight="semibold">
              <span style={{ color: THEME.success }}>
                {formatCurrency(segmentRevenue)}
              </span>
            </Text>
          </Box>
          <Box
            padding="200"
            borderRadius="150"
            style={{
              background: THEME.background,
              padding: 4,
              borderRadius: 8,
            }}
          >
            <Text as="p" variant="bodySm" tone="subdued">
              Avg. AOV
            </Text>
            <Text as="p" variant="bodySm" fontWeight="semibold">
              <span style={{ color: THEME.primary }}>
                {formatCurrency(aov)}
              </span>
            </Text>
          </Box>
          <Box
            padding="200"
            borderRadius="150"
            style={{
              background: THEME.background,
              padding: 4,
              borderRadius: 8,
            }}
          >
            <Text as="p" variant="bodySm" tone="subdued">
              Avg. CLV
            </Text>
            <Text as="p" variant="bodySm" fontWeight="semibold">
              <span style={{ color: THEME.primary }}>
                {formatCurrency(avgClv)}
              </span>
            </Text>
          </Box>
          <Box
            padding="200"
            borderRadius="150"
            style={{
              background: THEME.background,
              padding: 4,
              borderRadius: 8,
            }}
          >
            <Text as="p" variant="bodySm" tone="subdued">
              Retention
            </Text>
            <Text as="p" variant="bodySm" fontWeight="semibold">
              <span style={{ color: THEME.info }}>{retention.toFixed(1)}%</span>
            </Text>
          </Box>
        </div>
      </Box>
    </Box>
  );
}

function CustomerSegmentsOverview() {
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
          "/analytics/customer/analytics/segments/",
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
  const totalCustomers = summary.total_customers || 0;
  const totalRevenue =
    summary.total_revenue !== undefined ? summary.total_revenue : 0;
  const segments = data?.segments || [];
  const hasSegments = segments.length > 0;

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
      <InlineStack align="space-between" blockAlign="center">
        <Box>
          <Text as="h2" variant="headingMd" fontWeight="bold">
            <span style={{ color: THEME.primary }}>Customer Segments</span>
          </Text>
          <div style={{ marginTop: '6px' }}>
            <Text as="p" variant="bodySm" tone="subdued">
              Customer distribution across behavioral segments and revenue
              contribution
            </Text>
          </div>
        </Box>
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
          {hasSegments ? (
            <Badge tone="info">Segments active</Badge>
          ) : (
            <Badge tone="attention">No segment data</Badge>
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
      </InlineStack>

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
              Couldn't load customer segments. Please try again later.
            </Text>
          </Box>
        </Box>
      )}

      {/* Content */}
      {!loading && !error && (
        <>
          {/* Summary Metrics */}
          <Box paddingBlockStart="400">
            <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
              <MetricCard
                label="Total Customers"
                value={totalCustomers}
                description="In this window"
              />
              <MetricCard
                label="Total Revenue"
                value={formatCurrency(totalRevenue)}
                description="All segments"
              />
              <MetricCard
                label="Active Segments"
                value={segments.length}
                description="Behavioral groups"
              />
            </div>
            <Box paddingBlockStart="200">
              <Text as="p" variant="bodySm" tone="subdued">
                Range: {selectedRange.label}
              </Text>
            </Box>
          </Box>

          {/* Segment Cards */}
          <Box paddingBlockStart="500">
            <Text as="h3" variant="headingSm" fontWeight="semibold">
              <span style={{ color: THEME.primary }}>Segment Breakdown</span>
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              Each segment's share of customers and revenue with key metrics
            </Text>
            <Box paddingBlockStart="300">
              {!hasSegments ? (
                <Box
                  padding="400"
                  borderRadius="200"
                  style={{
                    background: THEME.background,
                    padding: 4,
                    borderRadius: 8,
                  }}
                >
                  <Text as="p" variant="bodySm" tone="subdued">
                    No segment data available yet.
                  </Text>
                </Box>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                  }}
                >
                  {segments.map((segment, index) => (
                    <SegmentCard
                      key={segment.segment + "-" + index}
                      segment={segment}
                    />
                  ))}
                </div>
              )}
            </Box>
          </Box>

          {/* Insight Box */}
          <Box paddingBlockStart="400">
            <Box
              padding="400"
              borderRadius="200"
              style={{
                background: `linear-gradient(135deg, ${THEME.background} 0%, ${THEME.accent}30 100%)`,
                borderLeft: `4px solid ${THEME.secondary}`,
              }}
            >
              <Text as="p" variant="bodySm">
                <span style={{ color: THEME.primary, fontWeight: "500" }}>
                  💡 Compare customer share vs. revenue share. Segments small in
                  size but high in revenue deserve VIP treatment. Large segments
                  with low revenue are ideal for education and upsell campaigns.
                </span>
              </Text>
            </Box>
          </Box>
        </>
      )}

      {/* Modal */}
      <Modal open={modalOpen} onClose={toggleModal} title="Segment Overview">
        <Modal.Section>
          <Text as="p" variant="bodySm">
            Customer segments group your customers by behavior patterns. Use
            this data to prioritize marketing efforts and personalize campaigns.
          </Text>
        </Modal.Section>
      </Modal>
    </div>
  );
}

function segmentLabel(code) {
  switch (code) {
    case "vip":
      return "VIP";
    case "loyal":
      return "Loyal";
    case "potential_loyal":
      return "Potential Loyal";
    case "new":
      return "New";
    case "at_risk":
      return "At Risk";
    case "churned":
      return "Churned";
    case "one_time":
      return "One-time Buyers";
    default:
      return code || "Unknown";
  }
}

function segmentTone(code) {
  switch (code) {
    case "vip":
      return "success";
    case "loyal":
    case "potential_loyal":
      return "new";
    case "new":
      return "info";
    case "at_risk":
      return "attention";
    case "churned":
      return "critical";
    default:
      return "info";
  }
}

function segmentBadgeLabel(code) {
  switch (code) {
    case "vip":
      return "High Value";
    case "loyal":
      return "Engaged";
    case "new":
      return "Recent";
    case "at_risk":
      return "At Risk";
    case "churned":
      return "Lost";
    default:
      return "Active";
  }
}

export default CustomerSegmentsOverview;
