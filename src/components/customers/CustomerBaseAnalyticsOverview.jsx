// src/components/customers/CustomerBaseAnalyticsOverview.jsx
import React, { useEffect, useState, useMemo } from "react";
import {
  Box,
  Text,
  InlineStack,
  Badge,
  SkeletonBodyText,
  Icon,
  Modal,
} from "@shopify/polaris";
import {
  InfoIcon,
  PersonIcon,
  HeartIcon,
  AlertTriangleIcon,
} from "@shopify/polaris-icons";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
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

const SEGMENT_COLORS = {
  new: THEME.info,
  potential_loyal: "#22c55e",
  loyal: THEME.success,
  vip: THEME.primary,
  one_time: "#6b7280",
  at_risk: THEME.warning,
  churned: THEME.danger,
  default: THEME.secondary,
};

function formatCurrency(value) {
  const num = Number(value) || 0;
  return `$${num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  return (
    <div
      style={{
        background: THEME.surface,
        border: `1px solid ${THEME.accent}`,
        borderRadius: "8px",
        padding: "10px 14px",
        boxShadow: "0 4px 12px rgba(133, 14, 53, 0.1)",
      }}
    >
      <p style={{ margin: 0, fontWeight: "600", color: THEME.primary }}>
        {data.name}
      </p>
      <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
        {data.value} customers
      </p>
    </div>
  );
}

function MetricCard({ label, value, description, icon, trend, trendUp }) {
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
      <InlineStack gap="200" blockAlign="start">
        {icon && (
          <Box
            padding="150"
            borderRadius="150"
            style={{ background: `${THEME.accent}50` }}
          >
            <Icon source={icon} tone="base" />
          </Box>
        )}
        <Box>
          <Text as="p" variant="bodySm" tone="subdued">
            {label}
          </Text>
          <Text as="p" variant="headingLg" fontWeight="bold">
            <span style={{ color: THEME.primary }}>{value}</span>
          </Text>
          {trend !== undefined && (
            <Text as="p" variant="bodySm">
              <span style={{ color: trendUp ? THEME.success : THEME.danger }}>
                {trendUp ? "↑" : "↓"} {trend}
              </span>
            </Text>
          )}
        </Box>
      </InlineStack>
      {description && (
        <Text as="p" variant="bodySm" tone="subdued">
          {description}
        </Text>
      )}
    </Box>
  );
}

function SegmentCard({ segment, totalCustomers, color }) {
  const count = segment.count || 0;
  const totalRevenue = segment.total_revenue || 0;
  const avgOrderValue = segment.avg_order_value || 0;
  const percentage = totalCustomers > 0 ? (count / totalCustomers) * 100 : 0;

  return (
    <Box
      padding="400"
      borderRadius="200"
      style={{
        background: THEME.surface,
        border: `1px solid ${THEME.accent}`,
        borderLeft: `4px solid ${color}`,
        padding: 14,
        borderRadius: 14,
      }}
    >
      <InlineStack align="space-between" blockAlign="center">
        <Box style={{ flex: 1 }}>
          <InlineStack gap="200" blockAlign="center">
            <Text as="p" variant="bodyMd" fontWeight="semibold">
              <span style={{ color: THEME.primary }}>
                {segmentLabel(segment.customer_segment)}
              </span>
            </Text>
            <Badge tone={segmentTone(segment.customer_segment)}>
              {count} customers
            </Badge>
          </InlineStack>
          <Box paddingBlockStart="150">
            <Text as="p" variant="bodySm" tone="subdued">
              {percentage.toFixed(1)}% of your customer base
            </Text>
          </Box>
          {/* Progress bar */}
          <Box paddingBlockStart="200">
            <div
              style={{
                height: "6px",
                background: THEME.background,
                borderRadius: "3px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${percentage}%`,
                  background: `linear-gradient(90deg, ${color} 0%, ${color}99 100%)`,
                  borderRadius: "3px",
                  transition: "width 0.3s ease",
                }}
              />
            </div>
          </Box>
        </Box>
        <InlineStack gap="300">
          <Box textAlign="right">
            <Text as="p" variant="bodySm" tone="subdued">
              Revenue
            </Text>
            <Text as="p" variant="bodyMd" fontWeight="semibold">
              <span style={{ color: THEME.primary }}>
                {formatCurrency(totalRevenue)}
              </span>
            </Text>
          </Box>
          <Box textAlign="right">
            <Text as="p" variant="bodySm" tone="subdued">
              Avg. Order
            </Text>
            <Text as="p" variant="bodyMd" fontWeight="semibold">
              <span style={{ color: THEME.primary }}>
                {formatCurrency(avgOrderValue)}
              </span>
            </Text>
          </Box>
        </InlineStack>
      </InlineStack>
    </Box>
  );
}

function VipCard({ vip, index }) {
  const email = vip.email || "Unknown email";
  const totalSpent =
    vip.total_spent !== undefined ? parseFloat(vip.total_spent) : 0;
  const totalOrders = vip.total_orders || 0;

  return (
    <Box
      padding="400"
      borderRadius="200"
      style={{
        background: `linear-gradient(135deg, ${THEME.surface} 0%, ${THEME.accent}20 100%)`,
        border: `1px solid ${THEME.accent}`,
        padding: 14,
        borderRadius: 14,
      }}
    >
      <InlineStack align="space-between" blockAlign="center">
        <InlineStack gap="300" blockAlign="center">
          <Box
            padding="200"
            borderRadius="200"
            style={{
              background: `linear-gradient(135deg, ${THEME.primary} 0%, ${THEME.secondary} 100%)`,
              color: "#FFFFFF",
              minWidth: "32px",
              textAlign: "center",
              fontWeight: "bold",
              fontSize: "14px",
            }}
          >
            #{index + 1}
          </Box>
          <Box>
            <Text as="p" variant="bodyMd" fontWeight="semibold">
              <span style={{ color: THEME.primary }}>{email}</span>
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              VIP customer • High lifetime value
            </Text>
          </Box>
        </InlineStack>
        <InlineStack gap="300">
          <Box textAlign="right">
            <Text as="p" variant="bodySm" tone="subdued">
              Total Spent
            </Text>
            <Text as="p" variant="headingSm" fontWeight="bold">
              <span style={{ color: THEME.success }}>
                {formatCurrency(totalSpent)}
              </span>
            </Text>
          </Box>
          <Box textAlign="right">
            <Text as="p" variant="bodySm" tone="subdued">
              Orders
            </Text>
            <Text as="p" variant="headingSm" fontWeight="bold">
              <span style={{ color: THEME.primary }}>{totalOrders}</span>
            </Text>
          </Box>
        </InlineStack>
      </InlineStack>
    </Box>
  );
}

function CustomerBaseAnalyticsOverview() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalActive, setModalActive] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchAnalytics() {
      try {
        setLoading(true);
        const response = await api.get(
          "/analytics/customer/customers/analytics/"
        );
        if (!cancelled) {
          setAnalytics(response.data || null);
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

    fetchAnalytics();
    return () => {
      cancelled = true;
    };
  }, []);

  const totalCustomers = analytics?.total_customers || 0;
  const segments = analytics?.segments || [];
  const atRiskCount = analytics?.at_risk_count || 0;
  const churnedCount = analytics?.churned_count || 0;
  const vipCustomers = analytics?.vip_customers || [];

  const sortedSegments = useMemo(
    () => [...segments].sort((a, b) => (b.count || 0) - (a.count || 0)),
    [segments]
  );

  const segmentChartData = useMemo(
    () =>
      sortedSegments
        .filter((s) => (s.count || 0) > 0)
        .map((seg) => ({
          key: seg.customer_segment,
          name: segmentLabel(seg.customer_segment),
          value: seg.count || 0,
        })),
    [sortedSegments]
  );

  const hasSegments = segmentChartData.length > 0;
  const toggleModal = () => setModalActive(!modalActive);

  return (
    <div
      style={{
        padding: "24px",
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
          marginBottom: "20px",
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
            Customer Base Health
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "#666" }}>
            High-level view of how your customers are distributed across
            lifecycle segments
          </p>
        </div>
        <InlineStack gap="200" blockAlign="center">
          <Badge tone="info">{totalCustomers} customers</Badge>
          <Badge tone={atRiskCount > 0 ? "attention" : "success"}>
            {atRiskCount} at risk
          </Badge>
          <Badge tone={churnedCount > 0 ? "critical" : "success"}>
            {churnedCount} churned
          </Badge>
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
              Couldn't load customer analytics. Please try again later.
            </Text>
          </Box>
        </Box>
      )}

      {/* Content */}
      {!loading && !error && analytics && (
        <>
          {/* Key Metrics */}
          <Box paddingBlockStart="400">
            <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
              <MetricCard
                label="Total Customers"
                value={totalCustomers}
                icon={PersonIcon}
                description="Active customer base"
              />
              <MetricCard
                label="VIP Customers"
                value={vipCustomers.length}
                icon={HeartIcon}
                description="Top spenders"
              />
              <MetricCard
                label="At Risk"
                value={atRiskCount}
                icon={AlertTriangleIcon}
                description="Need attention"
              />
            </div>
          </Box>

          {/* Segment Distribution */}
          <div style={{ marginTop: "28px" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 2fr",
                gap: "24px",
              }}
            >
              {/* Donut Chart */}
              <div>
                <h3
                  style={{
                    margin: "0 0 4px 0",
                    fontSize: "15px",
                    fontWeight: "600",
                    color: THEME.primary,
                  }}
                >
                  Segment Distribution
                </h3>
                <p
                  style={{
                    margin: "0 0 16px 0",
                    fontSize: "13px",
                    color: "#666",
                  }}
                >
                  Customer lifecycle breakdown
                </p>
                <div style={{ height: "220px" }}>
                  {hasSegments ? (
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={segmentChartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          innerRadius={50}
                          paddingAngle={2}
                        >
                          {segmentChartData.map((entry) => (
                            <Cell
                              key={entry.key}
                              fill={
                                SEGMENT_COLORS[entry.key] ||
                                SEGMENT_COLORS.default
                              }
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <Box
                      padding="400"
                      borderRadius="200"
                      style={{ background: THEME.background }}
                    >
                      <Text as="p" variant="bodySm" tone="subdued">
                        No segment data yet.
                      </Text>
                    </Box>
                  )}
                </div>
                {/* Legend */}
                {hasSegments && (
                  <Box paddingBlockStart="200">
                    <div
                      style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}
                    >
                      {segmentChartData.map((entry) => (
                        <div
                          key={entry.key}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            fontSize: "11px",
                            color: "#666",
                          }}
                        >
                          <div
                            style={{
                              width: "10px",
                              height: "10px",
                              borderRadius: "2px",
                              background:
                                SEGMENT_COLORS[entry.key] ||
                                SEGMENT_COLORS.default,
                            }}
                          />
                          {entry.name}
                        </div>
                      ))}
                    </div>
                  </Box>
                )}
              </div>

              {/* Segment Details */}
              <Box>
                <Text as="h3" variant="headingSm" fontWeight="semibold">
                  <span style={{ color: THEME.primary }}>Segment Details</span>
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  Compare size and value of each segment
                </Text>
                <Box paddingBlockStart="300">
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    {sortedSegments.length === 0 ? (
                      <Box
                        padding="400"
                        borderRadius="200"
                        style={{ background: THEME.background }}
                      >
                        <Text as="p" variant="bodySm" tone="subdued">
                          No segment data available.
                        </Text>
                      </Box>
                    ) : (
                      sortedSegments.map((seg) => (
                        <SegmentCard
                          key={seg.customer_segment}
                          segment={seg}
                          totalCustomers={totalCustomers}
                          color={
                            SEGMENT_COLORS[seg.customer_segment] ||
                            SEGMENT_COLORS.default
                          }
                        />
                      ))
                    )}
                  </div>
                </Box>
              </Box>
            </div>
          </div>

          {/* VIP Customers */}
          <Box paddingBlockStart="500">
            <Text as="h3" variant="headingSm" fontWeight="semibold">
              <span style={{ color: THEME.primary }}>
                VIP Customers (Top Spenders)
              </span>
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              Prioritize white-glove support and loyalty perks for these
              high-value customers
            </Text>
            <Box paddingBlockStart="300">
              {vipCustomers.length === 0 ? (
                <Box
                  padding="400"
                  borderRadius="200"
                  style={{ background: THEME.background }}
                >
                  <Text as="p" variant="bodySm" tone="subdued">
                    No VIP customers yet. Top spenders will appear here.
                  </Text>
                </Box>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  {vipCustomers.map((vip, index) => (
                    <VipCard
                      key={vip.email + "-" + index}
                      vip={vip}
                      index={index}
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
                padding: 14,
                borderRadius: 14,
              }}
            >
              <Text as="p" variant="bodySm">
                <span style={{ color: THEME.primary, fontWeight: "500" }}>
                  💡 Focus on growing "new" and "potential loyal" customers into
                  "loyal" and "VIP", while designing win-back campaigns for "at
                  risk" and "churned" segments.
                </span>
              </Text>
            </Box>
          </Box>
        </>
      )}

      {/* Modal */}
      <Modal
        open={modalActive}
        onClose={toggleModal}
        title="Customer Base Analytics"
      >
        <Modal.Section>
          <Text as="p" variant="bodySm">
            This overview shows how your customer base is distributed across
            lifecycle segments. Use this data for retention planning and
            lifecycle marketing strategies.
          </Text>
        </Modal.Section>
      </Modal>
    </div>
  );
}

function segmentLabel(segment) {
  switch (segment) {
    case "potential_loyal":
      return "Potential Loyal";
    case "loyal":
      return "Loyal";
    case "vip":
      return "VIP";
    case "one_time":
      return "One-time Buyers";
    case "at_risk":
      return "At Risk";
    case "new":
      return "New";
    case "churned":
      return "Churned";
    default:
      return segment || "Unknown";
  }
}

function segmentTone(segment) {
  switch (segment) {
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
    case "one_time":
      return "info";
    default:
      return "info";
  }
}

export default CustomerBaseAnalyticsOverview;
