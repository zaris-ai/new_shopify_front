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
  PackageIcon,
  InfoIcon,
  ChartHistogramGrowthIcon,
  CartIcon,
} from "@shopify/polaris-icons";
import { api } from "../../lib/apiClient";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";

const THEME = {
  primary: "#850E35",
  secondary: "#EE6983",
  accent: "#FFC4C4",
  background: "#FCF5EE",
  surface: "#FFFFFF",
  success: "#10B981",
  warning: "#F59E0B",
};

const CHART_COLORS = ["#850E35", "#EE6983", "#FFC4C4", "#F8B4B4", "#FECDD3"];

const DATE_RANGES = [
  { id: "7d", label: "7 days", days: 7 },
  { id: "30d", label: "30 days", days: 30 },
  { id: "90d", label: "90 days", days: 90 },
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
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function makePairLabel(primaryTitle, secondaryTitle) {
  const base = `${primaryTitle} + ${secondaryTitle}`;
  return base.length > 32 ? base.slice(0, 29) + "..." : base;
}

function FilterButton({ label, isActive, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "6px 14px",
        borderRadius: "20px",
        border: isActive
          ? `2px solid ${THEME.primary}`
          : `1px solid ${THEME.accent}`,
        background: isActive
          ? `linear-gradient(135deg, ${THEME.primary} 0%, ${THEME.secondary} 100%)`
          : THEME.surface,
        color: isActive ? "#FFFFFF" : THEME.primary,
        cursor: "pointer",
        transition: "all 0.2s ease",
        fontWeight: isActive ? "600" : "500",
        fontSize: "12px",
      }}
    >
      {label}
    </button>
  );
}

function MetricCard({ icon, label, value, subtext, tone }) {
  const toneColors = {
    success: {
      bg: `${THEME.success}15`,
      border: THEME.success,
      text: THEME.success,
    },
    warning: {
      bg: `${THEME.warning}15`,
      border: THEME.warning,
      text: THEME.warning,
    },
    primary: {
      bg: `${THEME.primary}10`,
      border: THEME.primary,
      text: THEME.primary,
    },
  };
  const colors = toneColors[tone] || toneColors.primary;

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
        <Box
          padding="150"
          borderRadius="150"
          style={{ background: `${THEME.accent}50` }}
        >
          <Icon source={icon} tone="base" />
        </Box>
        <Text as="p" variant="bodySm" tone="subdued">
          {label}
        </Text>
      </InlineStack>
      <Box paddingBlockStart="200">
        <Text as="p" variant="headingLg" fontWeight="bold">
          <span style={{ color: colors.text }}>{value}</span>
        </Text>
        {subtext && (
          <Text as="p" variant="bodySm" tone="subdued">
            {subtext}
          </Text>
        )}
      </Box>
    </Box>
  );
}

function BundleCard({ pair, index }) {
  const primaryTitle =
    pair.primary_product_title || pair.product_1_title || "Product A";
  const secondaryTitle =
    pair.secondary_product_title || pair.product_2_title || "Product B";
  const count = pair.times_bought_together || pair.count || 0;
  const revenue = pair.revenue || pair.total_revenue || 0;

  return (
    <Box
      padding="400"
      borderRadius="200"
      style={{
        background: THEME.surface,
        border: `1px solid ${THEME.accent}`,
        transition: "all 0.2s ease",
        padding: 14,
        borderRadius: 14,
      }}
    >
      <InlineStack align="space-between" blockAlign="start">
        <Box style={{ flex: 1 }}>
          <InlineStack gap="200" blockAlign="center">
            <Box
              padding="100"
              borderRadius="100"
              style={{
                background: `linear-gradient(135deg, ${
                  CHART_COLORS[index % CHART_COLORS.length]
                } 0%, ${CHART_COLORS[(index + 1) % CHART_COLORS.length]} 100%)`,
                minWidth: "24px",
                textAlign: "center",
              }}
            >
              <Text as="span" variant="bodySm" fontWeight="bold">
                <span style={{ color: "#FFFFFF" }}>#{index + 1}</span>
              </Text>
            </Box>
            <Badge tone="info">Bundle</Badge>
          </InlineStack>
          <Box paddingBlockStart="200">
            <Text as="p" variant="bodyMd" fontWeight="semibold">
              {primaryTitle}
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              + {secondaryTitle}
            </Text>
          </Box>
        </Box>
        <Box style={{ textAlign: "right" }}>
          <Text as="p" variant="headingSm" fontWeight="bold">
            <span style={{ color: THEME.primary }}>{count}×</span>
          </Text>
          <Text as="p" variant="bodySm" tone="subdued">
            {formatCurrency(revenue)}
          </Text>
        </Box>
      </InlineStack>
    </Box>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: THEME.surface,
        border: `1px solid ${THEME.accent}`,
        borderRadius: "8px",
        padding: "12px",
        boxShadow: "0 4px 12px rgba(133, 14, 53, 0.15)",
      }}
    >
      <Text as="p" variant="bodySm" fontWeight="semibold">
        {label}
      </Text>
      {payload.map((item, i) => (
        <Text key={i} as="p" variant="bodySm">
          <span style={{ color: THEME.secondary }}>{item.name}: </span>
          <span style={{ fontWeight: "600" }}>{item.value}</span>
        </Text>
      ))}
    </div>
  );
}

function ProductBundlesOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRangeId, setSelectedRangeId] = useState("30d");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const selectedRange = useMemo(
    () => DATE_RANGES.find((r) => r.id === selectedRangeId) || DATE_RANGES[1],
    [selectedRangeId]
  );

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      try {
        setLoading(true);
        const { start_date, end_date } = getRangeDates(selectedRange.days);
        const response = await api.get("/analytics/product/products/bundles/", {
          params: { start_date, end_date },
        });
        if (!cancelled) {
          setData(response.data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchData();
    return () => {
      cancelled = true;
    };
  }, [selectedRange]);

  const summary = data?.summary || {};
  const totalOpportunities = summary.total_bundle_opportunities || 0;
  const pairs = data?.frequently_bought_together || [];
  const topPairs = useMemo(() => pairs.slice(0, 5), [pairs]);

  const chartData = useMemo(() => {
    return topPairs.map((pair) => {
      const primaryTitle =
        pair.primary_product_title || pair.product_1_title || "Product A";
      const secondaryTitle =
        pair.secondary_product_title || pair.product_2_title || "Product B";
      return {
        name: makePairLabel(primaryTitle, secondaryTitle),
        count: pair.times_bought_together || pair.count || 0,
        revenue: pair.revenue || pair.total_revenue || 0,
      };
    });
  }, [topPairs]);

  const totalBundleRevenue = chartData.reduce(
    (sum, item) => sum + item.revenue,
    0
  );
  const avgPairFrequency =
    chartData.length > 0
      ? Math.round(
          chartData.reduce((sum, item) => sum + item.count, 0) /
            chartData.length
        )
      : 0;

  return (
    <div
      style={{
        padding: "28px",
        borderRadius: "12px",
        background: THEME.surface,
        border: `1px solid ${THEME.accent}`,
        boxShadow: "0 2px 8px rgba(133, 14, 53, 0.06)",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "24px",
        }}
      >
        <div style={{ display: "flex", gap: "14px", alignItems: "center" }}>
          <div
            style={{
              padding: "12px",
              borderRadius: "10px",
              background: `linear-gradient(135deg, ${THEME.primary} 0%, ${THEME.secondary} 100%)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon source={PackageIcon} tone="inherit" />
          </div>
          <div>
            <h2
              style={{
                margin: "0 0 8px 0",
                fontSize: "18px",
                fontWeight: "600",
                color: THEME.primary,
              }}
            >
              Bundle Opportunities
            </h2>
            <p style={{ margin: 0, fontSize: "14px", color: "#666" }}>
              Products your customers frequently buy together
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <div style={{ display: "flex", gap: "6px" }}>
            {DATE_RANGES.map((range) => (
              <FilterButton
                key={range.id}
                label={range.label}
                isActive={selectedRangeId === range.id}
                onClick={() => setSelectedRangeId(range.id)}
              />
            ))}
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              padding: "4px",
            }}
          >
            <Icon source={InfoIcon} tone="subdued" />
          </button>
        </div>
      </div>

      {/* Modal */}
      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="About Bundle Opportunities"
      >
        <Modal.Section>
          <Text as="p">
            This view shows products that are frequently purchased together. Use
            these insights to create bundle offers that can increase your
            average order value.
          </Text>
        </Modal.Section>
      </Modal>

      {/* Loading */}
      {loading && (
        <Box paddingBlockStart="400">
          <SkeletonBodyText lines={4} />
        </Box>
      )}

      {/* Error */}
      {!loading && error && (
        <Box paddingBlockStart="400">
          <Text as="p" tone="critical">
            Unable to load bundle data. Please try again.
          </Text>
        </Box>
      )}

      {/* Content */}
      {!loading && !error && (
        <>
          {/* KPI Row */}
          <Box paddingBlockStart="400">
            <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
              <MetricCard
                icon={PackageIcon}
                label="Total Opportunities"
                value={totalOpportunities}
                subtext="Potential bundles identified"
                tone="primary"
              />
              <MetricCard
                icon={ChartHistogramGrowthIcon}
                label="Bundle Revenue"
                value={formatCurrency(totalBundleRevenue)}
                subtext="From top pairs"
                tone="success"
              />
              <MetricCard
                icon={CartIcon}
                label="Avg Pair Frequency"
                value={`${avgPairFrequency}×`}
                subtext="Times bought together"
                tone="warning"
              />
            </div>
          </Box>

          {/* Chart */}
          {chartData.length > 0 && (
            <Box paddingBlockStart="500">
              <Text as="h3" variant="headingSm" fontWeight="semibold">
                <span style={{ color: THEME.primary }}>Top Bundle Pairs</span>
              </Text>
              <Box paddingBlockStart="300" style={{ height: "280px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 10, right: 30, left: 120, bottom: 10 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={THEME.accent}
                    />
                    <XAxis
                      type="number"
                      tick={{ fill: THEME.primary, fontSize: 11 }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      tick={{ fill: THEME.primary, fontSize: 11 }}
                      width={110}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar
                      dataKey="count"
                      name="Times Purchased"
                      radius={[0, 6, 6, 0]}
                    >
                      {chartData.map((_, index) => (
                        <Cell
                          key={index}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </Box>
          )}

          {/* Bundle Cards */}
          {topPairs.length > 0 && (
            <Box paddingBlockStart="500">
              <Text as="h3" variant="headingSm" fontWeight="semibold">
                <span style={{ color: THEME.primary }}>Bundle Details</span>
              </Text>
              <Box paddingBlockStart="300">
                <div style={{ display: "grid", gap: "12px" }}>
                  {topPairs.map((pair, index) => (
                    <BundleCard key={index} pair={pair} index={index} />
                  ))}
                </div>
              </Box>
            </Box>
          )}

          {/* Empty State */}
          {pairs.length === 0 && (
            <Box
              paddingBlockStart="500"
              padding="500"
              borderRadius="200"
              style={{
                background: THEME.background,
                textAlign: "center",
              }}
            >
              <Icon source={PackageIcon} tone="subdued" />
              <Box paddingBlockStart="200">
                <Text as="p" variant="bodyMd" tone="subdued">
                  No bundle opportunities found yet. As customers purchase more
                  products together, you'll see bundle suggestions here.
                </Text>
              </Box>
            </Box>
          )}

          {/* Insight Box */}
          {pairs.length > 0 && (
            <Box
              paddingBlockStart="400"
              padding="400"
              borderRadius="200"
              style={{
                background: `linear-gradient(135deg, ${THEME.background} 0%, ${THEME.accent}20 100%)`,
                borderLeft: `4px solid ${THEME.secondary}`,
                marginTop: 4,
                padding: 14,
                borderRadius: 14,
              }}
            >
              <Text as="p" variant="bodySm">
                <span style={{ color: THEME.primary, fontWeight: "600" }}>
                  💡 Pro Tip:{" "}
                </span>
                <span style={{ color: "#666" }}>
                  Create bundle discounts for your top pairs to encourage larger
                  orders and increase average order value.
                </span>
              </Text>
            </Box>
          )}
        </>
      )}
    </div>
  );
}

export default ProductBundlesOverview;
