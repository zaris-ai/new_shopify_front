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
  ChartVerticalFilledIcon,
  InfoIcon,
  StarFilledIcon,
  AlertTriangleIcon,
} from "@shopify/polaris-icons";
import { api } from "../../lib/apiClient";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";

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

const PERFORMANCE_COLORS = {
  best_sellers:  { color: "#10B981", label: "Best Sellers",    icon: "🏆" },
  fast_movers:   { color: "#3B82F6", label: "Fast Movers",     icon: "🚀" },
  slow_movers:   { color: "#F59E0B", label: "Slow Movers",     icon: "⚠️" },
  // Backend contract: zero-purchase products are "no_sales_data", NOT "dead_stock".
  // dead_stock_count is kept in the schema for stability but semantically means no-sales-data.
  no_sales_data: { color: "#9CA3AF", label: "No Sales Data",   icon: "�" },
};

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

function PerformanceCard({ categoryKey, count, total }) {
  const config = PERFORMANCE_COLORS[categoryKey] || {
    color: THEME.primary,
    label: categoryKey,
    icon: "📦",
  };
  const percentage = total > 0 ? ((count / total) * 100).toFixed(1) : 0;

  return (
    <Box
      padding="400"
      borderRadius="200"
      style={{
        background: THEME.surface,
        border: `1px solid ${config.color}30`,
        borderLeft: `4px solid ${config.color}`,
        flex: "1 1 200px",
        transition: "all 0.2s ease",
        padding: 14,
        borderRadius: 14,
      }}
    >
      <InlineStack align="space-between" blockAlign="center">
        <InlineStack gap="200" blockAlign="center">
          <span style={{ fontSize: "20px" }}>{config.icon}</span>
          <Text as="p" variant="bodySm" fontWeight="medium">
            {config.label}
          </Text>
        </InlineStack>
        <Badge
          tone={
            categoryKey === "no_sales_data"
              ? "info"
              : categoryKey === "slow_movers"
              ? "warning"
              : "success"
          }
        >
          {percentage}%
        </Badge>
      </InlineStack>
      <Box paddingBlockStart="200">
        <Text as="p" variant="headingLg" fontWeight="bold">
          <span style={{ color: config.color }}>{count}</span>
        </Text>
        <Text as="p" variant="bodySm" tone="subdued">
          products
        </Text>
      </Box>
      <Box paddingBlockStart="200">
        <div
          style={{
            height: "4px",
            background: `${config.color}20`,
            borderRadius: "2px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${percentage}%`,
              background: config.color,
              borderRadius: "2px",
              transition: "width 0.5s ease",
            }}
          />
        </div>
      </Box>
    </Box>
  );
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
        padding: "12px",
        boxShadow: "0 4px 12px rgba(133, 14, 53, 0.15)",
      }}
    >
      <InlineStack gap="200" blockAlign="center">
        <div
          style={{
            width: "12px",
            height: "12px",
            borderRadius: "50%",
            background: data.color,
          }}
        />
        <Text as="p" variant="bodySm" fontWeight="semibold">
          {data.name}
        </Text>
      </InlineStack>
      <Text as="p" variant="bodyMd" fontWeight="bold">
        <span style={{ color: data.color }}>{data.value} products</span>
      </Text>
    </div>
  );
}

function ProductPerformanceOverview() {
  const [data, setData] = useState(null);
  const [selectedRangeId, setSelectedRangeId] = useState("30d");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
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
        const response = await api.get(
          "/analytics/product/products/performance/",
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

  const summary = data?.summary || {};
  const bestSellersCount = summary.best_sellers_count  || 0;
  const fastMoversCount  = summary.fast_movers_count   || 0;
  const slowMoversCount  = summary.slow_movers_count   || 0;
  // Backend contract: no_sales_data_count is the truthful field.
  // dead_stock_count is kept for schema stability but maps to the same concept.
  const noSalesDataCount =
    summary.no_sales_data_count ?? summary.dead_stock_count ?? 0;

  const totalClassified =
    bestSellersCount + fastMoversCount + slowMoversCount + noSalesDataCount;
  // "Needs attention" = slow movers only. No-sales-data products have no sales
  // history and do not represent action-required inventory risk.
  const riskyCount = slowMoversCount;

  const chartData = useMemo(
    () =>
      [
        {
          key: "best_sellers",
          name: "Best Sellers",
          value: bestSellersCount,
          color: PERFORMANCE_COLORS.best_sellers.color,
        },
        {
          key: "fast_movers",
          name: "Fast Movers",
          value: fastMoversCount,
          color: PERFORMANCE_COLORS.fast_movers.color,
        },
        {
          key: "slow_movers",
          name: "Slow Movers",
          value: slowMoversCount,
          color: PERFORMANCE_COLORS.slow_movers.color,
        },
        {
          key: "no_sales_data",
          name: "No Sales Data",
          value: noSalesDataCount,
          color: PERFORMANCE_COLORS.no_sales_data.color,
        },
      ].filter((d) => d.value > 0),
    [bestSellersCount, fastMoversCount, slowMoversCount, noSalesDataCount]
  );

  const healthScore =
    totalClassified > 0
      ? Math.round(
          ((bestSellersCount + fastMoversCount) / totalClassified) * 100
        )
      : 0;

  return (
    <Box
      padding="500"
      borderRadius="300"
      style={{
        background: THEME.surface,
        border: `1px solid ${THEME.accent}`,
        boxShadow: "0 2px 8px rgba(133, 14, 53, 0.06)",
        padding: 14,
        borderRadius: 14,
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
              padding : 14 ,
              borderRadius : 14
            }}
          >
            <Icon source={ChartVerticalFilledIcon} tone="inherit" />
          </Box>
          <Box>
            <Text as="h2" variant="headingMd" fontWeight="bold">
              <span style={{ color: THEME.primary }}>Product Performance</span>
            </Text>
            <div style={{ marginTop: '6px' }}>
              <Text as="p" variant="bodySm" tone="subdued">
                Classify products by sales velocity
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
          {totalClassified > 0 && (
            <Badge tone={riskyCount > 0 ? "warning" : "success"}>
              {riskyCount > 0
                ? `${riskyCount} need attention`
                : "Healthy catalog"}
            </Badge>
          )}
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
        </InlineStack>
      </InlineStack>

      {/* Modal */}
      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Performance Categories"
      >
        <Modal.Section>
          <Box paddingBlockEnd="300">
            <Text as="p" fontWeight="semibold">
              🏆 Best Sellers
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              High volume, consistent demand products
            </Text>
          </Box>
          <Box paddingBlockEnd="300">
            <Text as="p" fontWeight="semibold">
              🚀 Fast Movers
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              Products with growing sales velocity
            </Text>
          </Box>
          <Box paddingBlockEnd="300">
            <Text as="p" fontWeight="semibold">
              ⚠️ Slow Movers
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              Products with lower recent sales — consider promotions
            </Text>
          </Box>
          <Box>
            <Text as="p" fontWeight="semibold">
              � No Sales Data
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              Products with no purchase history in this period
            </Text>
          </Box>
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
            Unable to load performance data. Please try again.
          </Text>
        </Box>
      )}

      {/* Content */}
      {!loading && !error && (
        <>
          {/* Health Score */}
          {totalClassified > 0 && (
            <Box paddingBlockStart="400">
              <Box
                padding="400"
                borderRadius="200"
                style={{
                  background: `linear-gradient(135deg, ${
                    healthScore >= 70
                      ? THEME.success
                      : healthScore >= 40
                      ? THEME.warning
                      : THEME.danger
                  }15 0%, ${THEME.background} 100%)`,
                  border: `1px solid ${
                    healthScore >= 70
                      ? THEME.success
                      : healthScore >= 40
                      ? THEME.warning
                      : THEME.danger
                  }30`,
                  padding: 14,
                  borderRadius: 14,
                }}
              >
                <InlineStack align="space-between" blockAlign="center">
                  <Box>
                    <Text as="p" variant="bodySm" tone="subdued">
                      Catalog Health Score
                    </Text>
                    <Text as="p" variant="headingXl" fontWeight="bold">
                      <span
                        style={{
                          color:
                            healthScore >= 70
                              ? THEME.success
                              : healthScore >= 40
                              ? THEME.warning
                              : THEME.danger,
                        }}
                      >
                        {healthScore}%
                      </span>
                    </Text>
                  </Box>
                  <Box style={{ width: "160px", height: "160px" }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={70}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          {chartData.map((entry, index) => (
                            <Cell key={index} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>
                </InlineStack>
              </Box>
            </Box>
          )}

          {/* Category Cards */}
          <Box paddingBlockStart="400">
            <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
              <PerformanceCard
                categoryKey="best_sellers"
                count={bestSellersCount}
                total={totalClassified}
              />
              <PerformanceCard
                categoryKey="fast_movers"
                count={fastMoversCount}
                total={totalClassified}
              />
              <PerformanceCard
                categoryKey="slow_movers"
                count={slowMoversCount}
                total={totalClassified}
              />
              <PerformanceCard
                categoryKey="no_sales_data"
                count={noSalesDataCount}
                total={totalClassified}
              />
            </div>
          </Box>

          {/* Legend */}
          <Box paddingBlockStart="400">
            <InlineStack gap="400" align="center">
              {chartData.map((item) => (
                <InlineStack key={item.key} gap="100" blockAlign="center">
                  <div
                    style={{
                      width: "10px",
                      height: "10px",
                      borderRadius: "50%",
                      background: item.color,
                    }}
                  />
                  <Text as="span" variant="bodySm" tone="subdued">
                    {item.name}
                  </Text>
                </InlineStack>
              ))}
            </InlineStack>
          </Box>

          {/* Empty State */}
          {totalClassified === 0 && (
            <Box
              paddingBlockStart="500"
              padding="500"
              borderRadius="200"
              style={{ background: THEME.background, textAlign: "center" }}
            >
              <Icon source={ChartVerticalFilledIcon} tone="subdued" />
              <Box paddingBlockStart="200">
                <Text as="p" variant="bodyMd" tone="subdued">
                  No performance data available yet. As products accumulate
                  sales history, classifications will appear here.
                </Text>
              </Box>
            </Box>
          )}

          {/* Insight */}
          {riskyCount > 0 && (
            <Box
              paddingBlockStart="400"
              padding="400"
              borderRadius="200"
              style={{
                background: `linear-gradient(135deg, ${THEME.warning}10 0%, ${THEME.background} 100%)`,
                borderLeft: `4px solid ${THEME.warning}`,
                padding: 14,
                borderRadius: 14,
                marginTop: 4,
              }}
            >
              <InlineStack gap="200" blockAlign="start">
                <Box>
                  <Icon source={AlertTriangleIcon} tone="warning" />
                </Box>
                <Text as="p" variant="bodySm">
                  <span style={{ color: THEME.warning, fontWeight: "600" }}>
                    Action Needed:{" "}
                  </span>
                  <span style={{ color: "#666" }}>
                    {riskyCount} slow-moving products may benefit from
                    promotions or pricing adjustments.
                  </span>
                </Text>
              </InlineStack>
            </Box>
          )}
        </>
      )}
    </Box>
  );
}

export default ProductPerformanceOverview;
