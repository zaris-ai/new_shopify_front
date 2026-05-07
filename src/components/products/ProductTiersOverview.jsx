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
import { StarFilledIcon, InfoIcon } from "@shopify/polaris-icons";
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
};

const TIER_CONFIG = {
  gold: {
    color: "#EAB308",
    label: "Gold",
    icon: "🥇",
    description: "Top performers",
  },
  silver: {
    color: "#9CA3AF",
    label: "Silver",
    icon: "🥈",
    description: "Strong performers",
  },
  bronze: {
    color: "#F97316",
    label: "Bronze",
    icon: "🥉",
    description: "Good performers",
  },
  other: {
    color: "#6366F1",
    label: "Other",
    icon: "📦",
    description: "Standard products",
  },
};

const TIER_FILTERS = [
  { id: "all", label: "All" },
  { id: "gold", label: "Gold" },
  { id: "silver", label: "Silver" },
  { id: "bronze", label: "Bronze" },
  { id: "other", label: "Other" },
];

const DATE_RANGES = [
  { id: "7d", label: "7 days", days: 7 },
  { id: "30d", label: "30 days", days: 30 },
  { id: "90d", label: "90 days", days: 90 },
];

function formatDate(date) {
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

function TierCard({ tierKey, count, total }) {
  const config = TIER_CONFIG[tierKey] || TIER_CONFIG.other;
  const percentage = total > 0 ? ((count / total) * 100).toFixed(1) : 0;

  return (
    <Box
      padding="400"
      borderRadius="200"
      style={{
        background: THEME.surface,
        border: `1px solid ${config.color}40`,
        borderTop: `4px solid ${config.color}`,
        flex: "1 1 160px",
        textAlign: "center",
      }}
    >
      <span style={{ fontSize: "32px" }}>{config.icon}</span>
      <Box paddingBlockStart="200">
        <Text as="p" variant="headingSm" fontWeight="bold">
          <span style={{ color: config.color }}>{config.label}</span>
        </Text>
        <Text as="p" variant="headingLg" fontWeight="bold">
          <span style={{ color: THEME.primary }}>{count}</span>
        </Text>
        <Text as="p" variant="bodySm" tone="subdued">
          {percentage}% of catalog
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
            }}
          />
        </div>
      </Box>
    </Box>
  );
}

function ProductRow({ product, tierKey }) {
  const config = TIER_CONFIG[tierKey] || TIER_CONFIG.other;
  const title = product.title || product.product_title || "Untitled";
  const revenue = product.total_revenue || product.revenue || 0;
  const units = product.units_sold ?? null;

  return (
    <Box
      padding="300"
      borderRadius="200"
      style={{
        background: THEME.surface,
        border: `1px solid ${THEME.accent}`,
        borderLeft: `3px solid ${config.color}`,
        borderRadius: 14,
        padding: 14,
      }}
    >
      <InlineStack align="space-between" blockAlign="center">
        <InlineStack gap="200" blockAlign="center">
          <span style={{ fontSize: "16px" }}>{config.icon}</span>
          <Box>
            <Text as="p" variant="bodySm" fontWeight="medium">
              {title}
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              {revenue > 0
                ? `$${revenue.toLocaleString()}${units !== null ? ` · ${units} units` : ""}`
                : "No revenue in this period"}
            </Text>
          </Box>
        </InlineStack>
        <Badge
          tone={
            tierKey === "gold"
              ? "success"
              : tierKey === "silver"
              ? "info"
              : "attention"
          }
        >
          {config.label}
        </Badge>
      </InlineStack>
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

function ProductTiersOverview() {
  const [data, setData] = useState(null);
  const [selectedTierFilter, setSelectedTierFilter] = useState("all");
  const [selectedRangeId, setSelectedRangeId] = useState("30d");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalActive, setModalActive] = useState(false);

  const selectedRange = useMemo(
    () => DATE_RANGES.find((r) => r.id === selectedRangeId) || DATE_RANGES[1],
    [selectedRangeId]
  );

  const products = data?.products || [];
  const totalProducts = products.length;

  const tierCounts = useMemo(() => {
    const counts = { gold: 0, silver: 0, bronze: 0, other: 0 };
    products.forEach((p) => {
      const tier = p.tier?.toLowerCase();
      if (["gold", "silver", "bronze"].includes(tier)) {
        counts[tier]++;
      } else {
        counts.other++;
      }
    });
    return counts;
  }, [products]);

  const chartData = useMemo(() => {
    return Object.entries(tierCounts)
      .filter(([_, value]) => value > 0)
      .map(([key, value]) => ({
        key,
        name: TIER_CONFIG[key]?.label || key,
        value,
        color: TIER_CONFIG[key]?.color || THEME.primary,
      }));
  }, [tierCounts]);

  const visibleProducts = useMemo(() => {
    if (selectedTierFilter === "all") return products.slice(0, 10);
    if (selectedTierFilter === "other") {
      return products
        .filter(
          (p) => !["gold", "silver", "bronze"].includes(p.tier?.toLowerCase())
        )
        .slice(0, 10);
    }
    return products
      .filter((p) => p.tier?.toLowerCase() === selectedTierFilter)
      .slice(0, 10);
  }, [products, selectedTierFilter]);

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      try {
        setLoading(true);
        const { start_date, end_date } = getRangeDates(selectedRange.days);
        const response = await api.get("/analytics/product/products/tiers/", {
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
            <Icon source={StarFilledIcon} tone="inherit" />
          </Box>
          <Box>
            <Text as="h2" variant="headingMd" fontWeight="bold">
              <span style={{ color: THEME.primary }}>Product Tiers</span>
            </Text>
            <div style={{ marginTop: '6px' }}>
              <Text as="p" variant="bodySm" tone="subdued">
                Gold, Silver, Bronze rankings by period revenue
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
          {totalProducts > 0 && (
            <Badge tone="info">{totalProducts} products tiered</Badge>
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
        title="About Product Tiers"
      >
        <Modal.Section>
          <Text as="p">
            Products are ranked into tiers based on revenue within the selected
            time period:
          </Text>
          <Box paddingBlockStart="300">
            <InlineStack gap="200" blockAlign="center">
              <span>��</span>
              <Text as="p" variant="bodySm">
                <strong>Gold:</strong> Top 10% by revenue in this period
              </Text>
            </InlineStack>
            <InlineStack gap="200" blockAlign="center">
              <span>🥈</span>
              <Text as="p" variant="bodySm">
                <strong>Silver:</strong> Next 20% by revenue
              </Text>
            </InlineStack>
            <InlineStack gap="200" blockAlign="center">
              <span>🥉</span>
              <Text as="p" variant="bodySm">
                <strong>Bronze:</strong> Next 20% by revenue
              </Text>
            </InlineStack>
            <InlineStack gap="200" blockAlign="center">
              <span>📦</span>
              <Text as="p" variant="bodySm">
                <strong>Standard:</strong> Remaining products
              </Text>
            </InlineStack>
          </Box>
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
            Unable to load tier data. Please try again.
          </Text>
        </Box>
      )}

      {!loading && !error && (
        <>
          {/* Tier Cards & Chart */}
          {totalProducts > 0 && (
            <Box paddingBlockStart="400">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  gap: "24px",
                  alignItems: "start",
                }}
              >
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                  <TierCard
                    tierKey="gold"
                    count={tierCounts.gold}
                    total={totalProducts}
                  />
                  <TierCard
                    tierKey="silver"
                    count={tierCounts.silver}
                    total={totalProducts}
                  />
                  <TierCard
                    tierKey="bronze"
                    count={tierCounts.bronze}
                    total={totalProducts}
                  />
                  <TierCard
                    tierKey="other"
                    count={tierCounts.other}
                    total={totalProducts}
                  />
                </div>
                <Box style={{ width: "180px", height: "180px" }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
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
              </div>
            </Box>
          )}

          {/* Filter Buttons */}
          <Box paddingBlockStart="400">
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {TIER_FILTERS.map((filter) => (
                <FilterButton
                  key={filter.id}
                  label={filter.label}
                  isActive={selectedTierFilter === filter.id}
                  onClick={() => setSelectedTierFilter(filter.id)}
                />
              ))}
            </div>
          </Box>

          {/* Product List */}
          {visibleProducts.length > 0 && (
            <Box paddingBlockStart="400">
              <Text as="h3" variant="headingSm" fontWeight="semibold">
                <span style={{ color: THEME.primary }}>
                  {selectedTierFilter === "all"
                    ? "All Products"
                    : `${
                        TIER_CONFIG[selectedTierFilter]?.label ||
                        selectedTierFilter
                      } Tier Products`}
                </span>
              </Text>
              <Box paddingBlockStart="300">
                <div style={{ display: "grid", gap: "8px" }}>
                  {visibleProducts.map((product, index) => (
                    <ProductRow
                      key={product.product_id || index}
                      product={product}
                      tierKey={product.tier?.toLowerCase() || "other"}
                    />
                  ))}
                </div>
              </Box>
            </Box>
          )}

          {totalProducts === 0 && (
            <Box
              paddingBlockStart="500"
              padding="500"
              borderRadius="200"
              style={{ background: THEME.background, textAlign: "center" }}
            >
              <Icon source={StarFilledIcon} tone="subdued" />
              <Box paddingBlockStart="200">
                <Text as="p" variant="bodyMd" tone="subdued">
                  No tier data available yet.
                </Text>
              </Box>
            </Box>
          )}

          {/* Insight */}
          {tierCounts.gold > 0 && (
            <Box
              paddingBlockStart="400"
              padding="400"
              borderRadius="200"
              style={{
                background: `linear-gradient(135deg, #EAB30815 0%, ${THEME.background} 100%)`,
                borderLeft: `4px solid #EAB308`,
                padding: 14,
                borderRadius: 14,
                marginTop: 4,
              }}
            >
              <Text as="p" variant="bodySm">
                <span style={{ color: "#EAB308", fontWeight: "600" }}>
                  🏆 Top Performers:{" "}
                </span>
                <span style={{ color: "#666" }}>
                  Your {tierCounts.gold} gold tier products are your stars.
                  Focus promotions and inventory on these winners.
                </span>
              </Text>
            </Box>
          )}
        </>
      )}
    </div>
  );
}

export default ProductTiersOverview;
