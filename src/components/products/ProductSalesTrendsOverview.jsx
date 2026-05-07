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
import {
  ChartHistogramGrowthIcon,
  InfoIcon,
  ArrowUpIcon,
} from "@shopify/polaris-icons";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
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
};

const CHART_COLORS = [
  "#850E35",
  "#EE6983",
  "#FFC4C4",
  "#F8B4B4",
  "#FECDD3",
  "#10B981",
  "#3B82F6",
  "#F59E0B",
];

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

function trimTitle(title, max = 16) {
  if (!title) return "";
  return title.length > max ? `${title.slice(0, max - 1)}…` : title;
}

function getTrendConfig(trend) {
  switch (trend?.toLowerCase()) {
    case "growing":
    case "rising":
      return {
        icon: ArrowUpIcon,
        color: THEME.success,
        label: "Growing",
        tone: "success",
      };
    case "stable":
    case "flat":
      return {
        icon: null,
        color: THEME.warning,
        label: "Stable",
        tone: "warning",
      };
    // Backend contract: "declining" is never returned.
    // Map any unexpected value to a neutral "No trend data" state.
    default:
      return {
        icon: null,
        color: THEME.primary,
        label: "No trend data",
        tone: "info",
      };
  }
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

function ProductCard({ product, index }) {
  const title = product.product_title || product.title || "Untitled";
  const revenue = product.total_revenue || 0;
  const units = product.total_units_sold || 0;
  const trend = product.trend;
  const trendConfig = getTrendConfig(trend);

  return (
    <Box
      padding="400"
      borderRadius="200"
      style={{
        background: THEME.surface,
        border: `1px solid ${THEME.accent}`,
        borderLeft: `4px solid ${CHART_COLORS[index % CHART_COLORS.length]}`,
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
                background: CHART_COLORS[index % CHART_COLORS.length],
                minWidth: "20px",
                textAlign: "center",
              }}
            >
              <Text as="span" variant="bodySm" fontWeight="bold">
                <span style={{ color: "#FFFFFF", fontSize: "10px" }}>
                  #{index + 1}
                </span>
              </Text>
            </Box>
            <Text as="p" variant="bodyMd" fontWeight="semibold">
              {title}
            </Text>
          </InlineStack>
          <Box paddingBlockStart="200">
            <InlineStack gap="300">
              <Box>
                <Text as="p" variant="bodySm" tone="subdued">
                  Revenue
                </Text>
                <Text as="p" variant="headingSm" fontWeight="bold">
                  <span style={{ color: THEME.primary }}>
                    {formatCurrency(revenue)}
                  </span>
                </Text>
              </Box>
              <Box>
                <Text as="p" variant="bodySm" tone="subdued">
                  Units
                </Text>
                <Text as="p" variant="headingSm" fontWeight="bold">
                  <span style={{ color: THEME.secondary }}>{units}</span>
                </Text>
              </Box>
            </InlineStack>
          </Box>
        </Box>
        <Badge tone={trendConfig.tone}>
          {trendConfig.icon && <Icon source={trendConfig.icon} />}
          {trendConfig.label}
        </Badge>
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
          <span style={{ fontWeight: "600" }}>
            {formatCurrency(item.value)}
          </span>
        </Text>
      ))}
    </div>
  );
}

function ProductSalesTrendsOverview() {
  const [data, setData] = useState(null);
  const [selectedRangeId, setSelectedRangeId] = useState("30d");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalActive, setModalActive] = useState(false);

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
        const response = await api.get(
          "/analytics/product/products/sales-trends/",
          {
            params: { start_date, end_date },
          }
        );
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

  const products = data?.products || [];
  const sortedProducts = [...products].sort(
    (a, b) => (b.total_revenue || 0) - (a.total_revenue || 0)
  );
  const topProducts = sortedProducts.slice(0, 8);

  const chartData = topProducts.map((p) => ({
    name: trimTitle(p.product_title || p.title || "Unnamed"),
    revenue: Number(p.total_revenue || 0),
    units: p.total_units_sold || 0,
  }));

  const totalRevenue = chartData.reduce((sum, p) => sum + p.revenue, 0);
  const growingCount = products.filter((p) =>
    ["growing", "rising"].includes(p.trend?.toLowerCase())
  ).length;
  // Backend contract: trend will NEVER be "declining". Do not compute or display it.
  const stableCount = products.filter((p) =>
    ["stable", "flat"].includes(p.trend?.toLowerCase())
  ).length;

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
      <InlineStack align="space-between" blockAlign="start">
        <InlineStack gap="300" blockAlign="center">
          <Box
            padding="300"
            borderRadius="200"
            style={{
              background: `linear-gradient(135deg, ${THEME.primary} 0%, ${THEME.secondary} 100%)`,
              padding: 14,
              borderRadius: 14,
            }}
          >
            <Icon source={ChartHistogramGrowthIcon} tone="inherit" />
          </Box>
          <Box>
            <Text as="h2" variant="headingMd" fontWeight="bold">
              <span style={{ color: THEME.primary }}>Sales Trends</span>
            </Text>
            <div style={{ marginTop: '6px' }}>
              <Text as="p" variant="bodySm" tone="subdued">
                Revenue and units by product over time
              </Text>
            </div>
          </Box>
        </InlineStack>
        <InlineStack gap="200" blockAlign="center">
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
          {products.length > 0 && (
            <Badge tone="success">
              {growingCount} growing
            </Badge>
          )}
          <button
            onClick={() => setModalActive(true)}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              padding: "4px",
            }}
          >
            <Icon source={InfoIcon} tone="subdued" />
          </button>
        </InlineStack>
      </InlineStack>

      <Modal
        open={modalActive}
        onClose={() => setModalActive(false)}
        title="About Sales Trends"
      >
        <Modal.Section>
          <Text as="p">
            Track which products are growing or stable based on
            revenue and units sold over time.
          </Text>
        </Modal.Section>
      </Modal>

      {loading && (
        <Box paddingBlockStart="400">
          <SkeletonBodyText lines={4} />
        </Box>
      )}
      {!loading && error && (
        <Box paddingBlockStart="400">
          <Text as="p" tone="critical">
            Unable to load sales trends. Please try again.
          </Text>
        </Box>
      )}

      {!loading && !error && (
        <>
          {/* Summary Stats */}
          {products.length > 0 && (
            <Box paddingBlockStart="400">
              <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
                <Box
                  padding="400"
                  borderRadius="200"
                  style={{
                    background: `${THEME.primary}10`,
                    border: `1px solid ${THEME.primary}30`,
                    flex: "1 1 180px",
                    padding: 14,
                    borderRadius: 14,
                  }}
                >
                  <Text as="p" variant="bodySm" tone="subdued">
                    Total Revenue
                  </Text>
                  <Text as="p" variant="headingLg" fontWeight="bold">
                    <span style={{ color: THEME.primary }}>
                      {formatCurrency(totalRevenue)}
                    </span>
                  </Text>
                </Box>
                <Box
                  padding="400"
                  borderRadius="200"
                  style={{
                    background: `${THEME.success}10`,
                    border: `1px solid ${THEME.success}30`,
                    flex: "1 1 180px",
                    padding: 14,
                    borderRadius: 14,
                  }}
                >
                  <Text as="p" variant="bodySm" tone="subdued">
                    Growing Products
                  </Text>
                  <Text as="p" variant="headingLg" fontWeight="bold">
                    <span style={{ color: THEME.success }}>{growingCount}</span>
                  </Text>
                </Box>
                <Box
                  padding="400"
                  borderRadius="200"
                  style={{
                    background: `${THEME.warning}10`,
                    border: `1px solid ${THEME.warning}30`,
                    flex: "1 1 180px",
                    padding: 14,
                    borderRadius: 14,
                  }}
                >
                  <Text as="p" variant="bodySm" tone="subdued">
                    Stable Products
                  </Text>
                  <Text as="p" variant="headingLg" fontWeight="bold">
                    <span style={{ color: THEME.warning }}>
                      {stableCount}
                    </span>
                  </Text>
                </Box>
              </div>
            </Box>
          )}

          {/* Chart */}
          {chartData.length > 0 && (
            <Box paddingBlockStart="500">
              <Text as="h3" variant="headingSm" fontWeight="semibold">
                <span style={{ color: THEME.primary }}>
                  Top Products by Revenue
                </span>
              </Text>
              <Box paddingBlockStart="300" style={{ height: "280px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 10, right: 30, left: 80, bottom: 10 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={THEME.accent}
                    />
                    <XAxis
                      type="number"
                      tick={{ fill: THEME.primary, fontSize: 11 }}
                      tickFormatter={(v) => formatCurrency(v)}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      tick={{ fill: THEME.primary, fontSize: 11 }}
                      width={75}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="revenue" name="Revenue" radius={[0, 6, 6, 0]}>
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

          {/* Product Cards */}
          {topProducts.length > 0 && (
            <Box paddingBlockStart="500">
              <Text as="h3" variant="headingSm" fontWeight="semibold">
                <span style={{ color: THEME.primary }}>Product Details</span>
              </Text>
              <Box paddingBlockStart="300">
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                    gap: "12px",
                  }}
                >
                  {topProducts.map((product, index) => (
                    <ProductCard
                      key={product.product_id || index}
                      product={product}
                      index={index}
                    />
                  ))}
                </div>
              </Box>
            </Box>
          )}

          {products.length === 0 && (
            <Box
              paddingBlockStart="500"
              padding="500"
              borderRadius="200"
              style={{ background: THEME.background, textAlign: "center" }}
            >
              <Icon source={ChartHistogramGrowthIcon} tone="subdued" />
              <Box paddingBlockStart="200">
                <Text as="p" variant="bodyMd" tone="subdued">
                  No sales trend data available yet.
                </Text>
              </Box>
            </Box>
          )}

          {/* Insight: removed declining-based callout — backend never returns "declining" trend */}
        </>
      )}
    </div>
  );
}

export default ProductSalesTrendsOverview;
