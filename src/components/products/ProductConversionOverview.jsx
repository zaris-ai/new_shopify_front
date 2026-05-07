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
  TargetIcon,
  InfoIcon,
  ArrowUpIcon,
  ArrowDownIcon,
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

function formatPercent(value) {
  return `${(Number(value) || 0).toFixed(1)}%`;
}

function truncateTitle(title) {
  if (!title) return "Untitled";
  return title.length > 24 ? title.slice(0, 21) + "..." : title;
}

function SortButton({ label, isActive, onClick }) {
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
    danger: {
      bg: `${THEME.danger}15`,
      border: THEME.danger,
      text: THEME.danger,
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
        background: colors.bg,
        border: `1px solid ${colors.border}30`,
        flex: "1 1 200px",
        borderRadius: 14,
        padding: 14,
      }}
    >
      <InlineStack gap="200" blockAlign="start">
        <Box>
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

function ProductCard({ product, index, isTop }) {
  const title = product.product_title || "Untitled";
  const overall = product.overall_conversion_rate || 0;
  const viewToCart = product.view_to_cart_rate || 0;
  const cartToPurchase = product.cart_to_purchase_rate || 0;

  return (
    <Box
      padding="400"
      borderRadius="200"
      style={{
        background: THEME.surface,
        border: `1px solid ${THEME.accent}`,
        borderLeft: `4px solid ${isTop ? THEME.success : THEME.danger}`,
        padding: 14,
        borderRadius: 14,
      }}
    >
      <InlineStack align="space-between" blockAlign="start">
        <Box style={{ flex: 1 }}>
          <InlineStack gap="200" blockAlign="start">
            <Box
              padding="100"
              borderRadius="100"
              style={{
                background: isTop ? THEME.success : THEME.danger,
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
              {truncateTitle(title)}
            </Text>
          </InlineStack>
          <Box paddingBlockStart="300">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "8px",
              }}
            >
              <Box>
                <Text as="p" variant="bodySm" tone="subdued">
                  Overall
                </Text>
                <Text as="p" variant="headingSm" fontWeight="bold">
                  <span style={{ color: THEME.primary }}>
                    {formatPercent(overall)}
                  </span>
                </Text>
              </Box>
              <Box>
                <Text as="p" variant="bodySm" tone="subdued">
                  View→Cart
                </Text>
                <Text as="p" variant="headingSm" fontWeight="bold">
                  <span style={{ color: THEME.secondary }}>
                    {formatPercent(viewToCart)}
                  </span>
                </Text>
              </Box>
              <Box>
                <Text as="p" variant="bodySm" tone="subdued">
                  Cart→Buy
                </Text>
                <Text as="p" variant="headingSm" fontWeight="bold">
                  <span style={{ color: THEME.success }}>
                    {formatPercent(cartToPurchase)}
                  </span>
                </Text>
              </Box>
            </div>
          </Box>
        </Box>
        <Badge tone={isTop ? "success" : "critical"}>
          <Icon source={isTop ? ArrowUpIcon : ArrowDownIcon} />
          {isTop ? "High" : "Low"}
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
          <span style={{ fontWeight: "600" }}>{formatPercent(item.value)}</span>
        </Text>
      ))}
    </div>
  );
}

function ProductConversionOverview() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortMode, setSortMode] = useState("top");
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      try {
        setLoading(true);
        const response = await api.get(
          "/analytics/product/products/conversion"
        );
        if (!cancelled) {
          setProducts(response.data?.products || []);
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
  }, []);

  const sortedByConversionDesc = useMemo(
    () =>
      [...products].sort(
        (a, b) =>
          (b.overall_conversion_rate || 0) - (a.overall_conversion_rate || 0)
      ),
    [products]
  );

  const sortedByConversionAsc = useMemo(
    () =>
      [...products].sort(
        (a, b) =>
          (a.overall_conversion_rate || 0) - (b.overall_conversion_rate || 0)
      ),
    [products]
  );

  const chartSource =
    sortMode === "low" ? sortedByConversionAsc : sortedByConversionDesc;
  const chartProducts = chartSource.slice(0, 8);

  const chartData = useMemo(
    () =>
      chartProducts.map((p) => ({
        name: truncateTitle(p.product_title || "Untitled"),
        overall: Number(p.overall_conversion_rate || 0),
        viewToCart: Number(p.view_to_cart_rate || 0),
        cartToPurchase: Number(p.cart_to_purchase_rate || 0),
      })),
    [chartProducts]
  );

  const avgOverall = useMemo(() => {
    if (!products.length) return 0;
    return (
      products.reduce(
        (acc, p) => acc + Number(p.overall_conversion_rate || 0),
        0
      ) / products.length
    );
  }, [products]);

  const bestProduct = sortedByConversionDesc[0];
  const worstProduct = sortedByConversionAsc[0];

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
            <Icon source={TargetIcon} tone="inherit" />
          </Box>
          <Box>
            <Text as="h2" variant="headingMd" fontWeight="bold">
              <span style={{ color: THEME.primary }}>
                Conversion Performance
              </span>
            </Text>
            <div style={{ marginTop: '6px' }}>
              <Text as="p" variant="bodySm" tone="subdued">
                View-to-cart and purchase rates
              </Text>
            </div>
          </Box>
        </InlineStack>
        <InlineStack gap="200" blockAlign="center">
          {products.length > 0 && (
            <Badge tone="info">{products.length} products</Badge>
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

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="About Conversion Performance"
      >
        <Modal.Section>
          <Text as="p">
            Track how products convert from views to carts and purchases:
          </Text>
          <Box paddingBlockStart="200">
            <Text as="p" variant="bodySm">
              <strong>View→Cart:</strong> Percentage of views that add to cart
            </Text>
            <Text as="p" variant="bodySm">
              <strong>Cart→Buy:</strong> Percentage of carts that purchase
            </Text>
            <Text as="p" variant="bodySm">
              <strong>Overall:</strong> Combined conversion rate
            </Text>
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
            Unable to load conversion data.
          </Text>
        </Box>
      )}

      {!loading && !error && (
        <>
          {/* KPI Row */}
          {products.length > 0 && (
            <Box paddingBlockStart="400">
              <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
                <MetricCard
                  icon={TargetIcon}
                  label="Avg Conversion"
                  value={formatPercent(avgOverall)}
                  subtext="Across all products"
                  tone="primary"
                />
                {bestProduct && (
                  <MetricCard
                    icon={ArrowUpIcon}
                    label="Best Performer"
                    value={formatPercent(bestProduct.overall_conversion_rate)}
                    subtext={truncateTitle(bestProduct.product_title)}
                    tone="success"
                  />
                )}
                {worstProduct && (
                  <MetricCard
                    icon={ArrowDownIcon}
                    label="Needs Attention"
                    value={formatPercent(worstProduct.overall_conversion_rate)}
                    subtext={truncateTitle(worstProduct.product_title)}
                    tone="danger"
                  />
                )}
              </div>
            </Box>
          )}

          {/* Sort Buttons */}
          <Box paddingBlockStart="400">
            <InlineStack gap="200" blockAlign="center">
              <Text as="p" variant="bodySm" tone="subdued">
                Show:
              </Text>
              <SortButton
                label="Top Converters"
                isActive={sortMode === "top"}
                onClick={() => setSortMode("top")}
              />
              <SortButton
                label="Low Converters"
                isActive={sortMode === "low"}
                onClick={() => setSortMode("low")}
              />
            </InlineStack>
          </Box>

          {/* Chart */}
          {chartData.length > 0 && (
            <Box paddingBlockStart="400">
              <Text as="h3" variant="headingSm" fontWeight="semibold">
                <span style={{ color: THEME.primary }}>
                  {sortMode === "top" ? "Top" : "Low"} Converting Products
                </span>
              </Text>
              <Box paddingBlockStart="300" style={{ height: "280px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 10, right: 30, left: 100, bottom: 10 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={THEME.accent}
                    />
                    <XAxis
                      type="number"
                      tick={{ fill: THEME.primary, fontSize: 11 }}
                      unit="%"
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      tick={{ fill: THEME.primary, fontSize: 11 }}
                      width={95}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar
                      dataKey="overall"
                      name="Overall Conversion"
                      radius={[0, 6, 6, 0]}
                    >
                      {chartData.map((_, index) => (
                        <Cell
                          key={index}
                          fill={
                            sortMode === "top"
                              ? CHART_COLORS[index % CHART_COLORS.length]
                              : THEME.danger
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </Box>
          )}

          {/* Product Cards */}
          {chartProducts.length > 0 && (
            <Box paddingBlockStart="500">
              <Text as="h3" variant="headingSm" fontWeight="semibold">
                <span style={{ color: THEME.primary }}>Product Details</span>
              </Text>
              <Box paddingBlockStart="300">
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                    gap: "12px",
                  }}
                >
                  {chartProducts.slice(0, 4).map((product, index) => (
                    <ProductCard
                      key={product.product_id || index}
                      product={product}
                      index={index}
                      isTop={sortMode === "top"}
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
              <Icon source={TargetIcon} tone="subdued" />
              <Box paddingBlockStart="200">
                <Text as="p" variant="bodyMd" tone="subdued">
                  No conversion data available yet.
                </Text>
              </Box>
            </Box>
          )}

          {/* Insight */}
          {worstProduct && worstProduct.overall_conversion_rate < 1 && (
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
                  <Icon source={CartIcon} tone="warning" />
                </Box>
                <Text as="p" variant="bodySm">
                  <span style={{ color: THEME.warning, fontWeight: "600" }}>
                    Optimization Opportunity:{" "}
                  </span>
                  <span style={{ color: "#666" }}>
                    Some products have low conversion rates. Consider improving
                    product images, descriptions, or pricing.
                  </span>
                </Text>
              </InlineStack>
            </Box>
          )}
        </>
      )}
    </div>
  );
}

export default ProductConversionOverview;
