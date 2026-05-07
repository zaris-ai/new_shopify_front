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
  CashDollarFilledIcon,
  InfoIcon,
  ChartHistogramGrowthIcon,
} from "@shopify/polaris-icons";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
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
  info: "#3B82F6",
};

const TIER_COLORS = {
  low: { color: "#10B981", label: "Low-Priced", icon: "💚" },
  mid: { color: "#3B82F6", label: "Mid-Priced", icon: "💙" },
  high: { color: "#850E35", label: "High-Priced", icon: "💎" },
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

function formatCurrency(value) {
  const num = Number(value) || 0;
  return `$${num.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function humanizeTier(tier) {
  return TIER_COLORS[tier]?.label || tier || "Unknown";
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

function TierCard({ tier, data }) {
  const config = TIER_COLORS[tier] || {
    color: THEME.primary,
    label: tier,
    icon: "📦",
  };
  const revenueShare = data.percentage_of_revenue || 0;
  const productCount = data.product_count || 0;
  // units_sold may not be returned — only show row if present in backend response.
  const unitsSold = data.units_sold ?? null;

  return (
    <Box
      padding="400"
      borderRadius="200"
      style={{
        background: THEME.surface,
        border: `1px solid ${config.color}30`,
        borderTop: `4px solid ${config.color}`,
        flex: "1 1 200px",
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
        {/* Only show percentage badge when there is actual revenue to distribute */}
        {revenueShare > 0 && (
          <Badge tone="info">{revenueShare.toFixed(1)}%</Badge>
        )}
      </InlineStack>
      <Box paddingBlockStart="300">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: unitsSold !== null ? "1fr 1fr" : "1fr",
            gap: "12px",
          }}
        >
          <Box>
            <Text as="p" variant="bodySm" tone="subdued">
              Products
            </Text>
            <Text as="p" variant="headingSm" fontWeight="bold">
              <span style={{ color: config.color }}>{productCount}</span>
            </Text>
          </Box>
          {unitsSold !== null && (
            <Box>
              <Text as="p" variant="bodySm" tone="subdued">
                Units Sold
              </Text>
              <Text as="p" variant="headingSm" fontWeight="bold">
                <span style={{ color: config.color }}>
                  {unitsSold.toLocaleString()}
                </span>
              </Text>
            </Box>
          )}
        </div>
      </Box>
      {revenueShare > 0 && (
        <Box paddingBlockStart="200">
          <div
            style={{
              height: "6px",
              background: `${config.color}20`,
              borderRadius: "3px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${revenueShare}%`,
                background: config.color,
                borderRadius: "3px",
              }}
            />
          </div>
        </Box>
      )}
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
          <span style={{ fontWeight: "600" }}>{item.value}%</span>
        </Text>
      ))}
    </div>
  );
}

function ProductPriceAnalysisOverview() {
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
          "/analytics/product/products/price-analysis/",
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

  const priceTiers = data?.price_tiers || [];
  const pareto = data?.pareto_analysis || {};
  const top20Products = pareto.top_20_percent_products || 0;
  const top20Percent = Number(pareto.top_20_percentage) || 0;
  const rawTop20Revenue = Number(pareto.top_20_revenue_contribution) || 0;

  // Only build Pareto chart if there is real revenue backing the percentage.
  const hasParetoData = top20Percent > 0 && rawTop20Revenue > 0;

  const tierChartData = priceTiers
    .filter((tier) => (Number(tier.percentage_of_revenue) || 0) > 0)
    .map((tier) => ({
      name: humanizeTier(tier.tier),
      revenueShare: Number(tier.percentage_of_revenue) || 0,
      color: TIER_COLORS[tier.tier]?.color || THEME.primary,
    }));

  const paretoChartData = hasParetoData
      ? [
          {
            name: "Top 20% Products",
            value: top20Percent,
            color: THEME.primary,
          },
          {
            name: "Other Products",
            value: Math.max(0, 100 - top20Percent),
            color: THEME.accent,
          },
        ]
      : [];

  let paretoBadgeTone = "attention";
  let paretoBadgeLabel = "Limited insight";
  if (top20Percent >= 80) {
    paretoBadgeTone = "success";
    paretoBadgeLabel = "Strong 80/20 pattern";
  } else if (top20Percent >= 50) {
    paretoBadgeTone = "info";
    paretoBadgeLabel = "Moderate concentration";
  }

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
            <Icon source={CashDollarFilledIcon} tone="inherit" />
          </Box>
          <Box>
            <Text as="h2" variant="headingMd" fontWeight="bold">
              <span style={{ color: THEME.primary }}>Price Analysis</span>
            </Text>
            <div style={{ marginTop: '6px' }}>
              <Text as="p" variant="bodySm" tone="subdued">
                Revenue distribution across price tiers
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
          {hasParetoData && (
            <Badge tone={paretoBadgeTone}>{paretoBadgeLabel}</Badge>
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
        title="About Price Analysis"
      >
        <Modal.Section>
          <Text as="p">
            Understand how revenue is distributed across price tiers and how
            your top 20% of products contribute to overall revenue (Pareto
            principle).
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
            Unable to load price analysis. Please try again.
          </Text>
        </Box>
      )}

      {!loading && !error && (
        <>
          {/* Tier Cards */}
          {priceTiers.length > 0 && (
            <Box paddingBlockStart="400">
              <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
                {priceTiers.map((tier) => (
                  <TierCard key={tier.tier} tier={tier.tier} data={tier} />
                ))}
              </div>
            </Box>
          )}

          {/* Charts Row */}
          <Box paddingBlockStart="500">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                gap: "24px",
              }}
            >
              {/* Bar Chart */}
              {tierChartData.length > 0 && (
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
                  <Text as="h3" variant="headingSm" fontWeight="semibold">
                    <span style={{ color: THEME.primary }}>
                      Revenue by Tier
                    </span>
                  </Text>
                  <Box paddingBlockStart="300" style={{ height: "200px" }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={tierChartData}
                        margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke={THEME.accent}
                        />
                        <XAxis
                          dataKey="name"
                          tick={{ fill: THEME.primary, fontSize: 11 }}
                        />
                        <YAxis
                          tick={{ fill: THEME.primary, fontSize: 11 }}
                          unit="%"
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar
                          dataKey="revenueShare"
                          name="Revenue Share"
                          radius={[6, 6, 0, 0]}
                        >
                          {tierChartData.map((entry, index) => (
                            <Cell key={index} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                </Box>
              )}

              {/* Pareto Donut */}
              {hasParetoData ? (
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
                  <Text as="h3" variant="headingSm" fontWeight="semibold">
                    <span style={{ color: THEME.primary }}>
                      Pareto Analysis
                    </span>
                  </Text>
                  <Box paddingBlockStart="200">
                    <InlineStack align="center" blockAlign="center">
                      <Box style={{ width: "160px", height: "160px" }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={paretoChartData}
                              cx="50%"
                              cy="50%"
                              innerRadius={45}
                              outerRadius={70}
                              paddingAngle={2}
                              dataKey="value"
                            >
                              {paretoChartData.map((entry, index) => (
                                <Cell key={index} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      </Box>
                      <Box paddingInlineStart="300">
                        <Text as="p" variant="bodySm" tone="subdued">
                          Top 20% Products
                        </Text>
                        <Text as="p" variant="headingLg" fontWeight="bold">
                          <span style={{ color: THEME.primary }}>
                            {top20Percent.toFixed(1)}%
                          </span>
                        </Text>
                        <Text as="p" variant="bodySm" tone="subdued">
                          of revenue
                        </Text>
                        <Box paddingBlockStart="100">
                          <Text as="p" variant="bodySm">
                            <span style={{ color: THEME.success }}>
                              {formatCurrency(rawTop20Revenue)}
                            </span>
                          </Text>
                        </Box>
                      </Box>
                    </InlineStack>
                  </Box>
                </Box>
              ) : (
                <Box
                  padding="400"
                  borderRadius="200"
                  style={{
                    background: THEME.background,
                    border: `1px solid ${THEME.accent}`,
                    padding: 14,
                    borderRadius: 14,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Box style={{ textAlign: "center" }}>
                    <Text as="h3" variant="headingSm" fontWeight="semibold">
                      <span style={{ color: THEME.primary }}>
                        Pareto Analysis
                      </span>
                    </Text>
                    <Box paddingBlockStart="200">
                      <Text as="p" variant="bodySm" tone="subdued">
                        Not enough revenue data to compute concentration.
                      </Text>
                    </Box>
                  </Box>
                </Box>
              )}
            </div>
          </Box>

          {/* Insight — only shown when Pareto data is real and strong */}
          {hasParetoData && top20Percent >= 80 && (
            <Box
              paddingBlockStart="400"
              padding="400"
              borderRadius="200"
              style={{
                background: `linear-gradient(135deg, ${THEME.success}10 0%, ${THEME.background} 100%)`,
                borderLeft: `4px solid ${THEME.success}`,
                padding: 14,
                borderRadius: 14,
                marginTop: 4,
              }}
            >
              <InlineStack gap="200" blockAlign="start">
                <Box>
                  <Icon source={ChartHistogramGrowthIcon} tone="success" />
                </Box>
                <Text as="p" variant="bodySm">
                  <span style={{ color: THEME.success, fontWeight: "600" }}>
                    Strong 80/20 Pattern:{" "}
                  </span>
                  <span style={{ color: "#666" }}>
                    Your top 20% of products drive {top20Percent.toFixed(0)}% of
                    revenue. Focus marketing and inventory on these winners.
                  </span>
                </Text>
              </InlineStack>
            </Box>
          )}

          {priceTiers.length === 0 && (
            <Box
              paddingBlockStart="500"
              padding="500"
              borderRadius="200"
              style={{ background: THEME.background, textAlign: "center" }}
            >
              <Icon source={CashDollarFilledIcon} tone="subdued" />
              <Box paddingBlockStart="200">
                <Text as="p" variant="bodyMd" tone="subdued">
                  No price tier data available yet.
                </Text>
              </Box>
            </Box>
          )}
        </>
      )}
    </div>
  );
}

export default ProductPriceAnalysisOverview;
