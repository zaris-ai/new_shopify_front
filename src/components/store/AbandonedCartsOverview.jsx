import {
  Badge,
  Box,
  Button,
  Icon,
  InlineStack,
  Modal,
  SkeletonBodyText,
  Text,
} from "@shopify/polaris";
import {
  AlertTriangleIcon,
  CartIcon,
  InfoIcon,
  CashDollarIcon,
  RefreshIcon,
  ArrowRightIcon,
} from "@shopify/polaris-icons";
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../../lib/apiClient";
import { buildShopifyUrl } from "../../lib/navigation";
import "../../styles/global.css";

const THEME = {
  primary: "#850E35",
  secondary: "#EE6983",
  accent: "#FFC4C4",
  background: "#FCF5EE",
  warning: "#F59E0B",
  success: "#10B981",
};

const CHART_COLORS = ["#850E35", "#A91E47", "#C93A5C", "#EE6983", "#FFC4C4"];

const DATE_RANGES = [
  { id: "7d", label: "7 days", days: 7 },
  { id: "30d", label: "30 days", days: 30 },
  { id: "90d", label: "90 days", days: 90 },
];

const CHANNEL_OPTIONS = [
  { id: "all", label: "All", apiValue: undefined },
  { id: "new", label: "New customers", apiValue: "new" },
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
  return {
    start_date: formatDate(start),
    end_date: formatDate(end),
  };
}

function formatCurrency(value) {
  const num = Number(value) || 0;
  if (num >= 1000) return "$" + (num / 1000).toFixed(1) + "K";
  return "$" + num.toFixed(0);
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="custom-tooltip">
      <p style={{ fontWeight: 600, marginBottom: "8px", color: THEME.primary }}>
        {label}
      </p>
      {payload.map((entry, index) => (
        <div
          key={index}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "4px",
          }}
        >
          <div
            style={{
              width: "10px",
              height: "10px",
              borderRadius: "2px",
              background: entry.fill || entry.color,
            }}
          />
          <span style={{ color: "#666" }}>{entry.name}:</span>
          <span style={{ fontWeight: 600 }}>{formatCurrency(entry.value)}</span>
        </div>
      ))}
    </div>
  );
}

function MetricPill({ label, value, description, icon: IconComponent, emphasis, color }) {
  const bgColor = emphasis ? color + "10" : "white";
  const borderColor = emphasis ? color : "var(--color-border)";

  return (
    <div
      style={{
        flex: "1 1 200px",
        minWidth: "180px",
        maxWidth: "280px",
        padding: "var(--spacing-md)",
        background: bgColor,
        borderRadius: "var(--radius-lg)",
        border: "1px solid " + borderColor,
        transition: "all 0.2s ease",
      }}
    >
      <InlineStack gap="200" blockAlign="center">
        {IconComponent && (
          <div
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "var(--radius-sm)",
              background: (color || THEME.secondary) + "20",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon source={IconComponent} />
          </div>
        )}
        <Box>
          <Text as="p" variant="bodySm" tone="subdued">
            {label}
          </Text>
          <Text
            as="p"
            variant={emphasis ? "headingLg" : "headingMd"}
            fontWeight="bold"
          >
            {value}
          </Text>
        </Box>
      </InlineStack>
      {description && (
        <Text as="p" variant="bodySm" tone="subdued" style={{ marginTop: "4px" }}>
          {description}
        </Text>
      )}
    </div>
  );
}

function ProductCard({ product, index, formatCurrency }) {
  const title = product.title || product.product_title || product.name || "Product " + (index + 1);
  const count = product.abandoned_carts || product.abandoned_count || product.count || 0;
  const value = product.abandoned_value !== undefined ? product.abandoned_value : product.value || 0;

  return (
    <div
      style={{
        padding: "12px 16px",
        background: "white",
        borderRadius: "var(--radius-md)",
        border: "1px solid var(--color-border)",
        marginBottom: index < 2 ? "8px" : 0,
        transition: "all 0.2s ease",
        minWidth: "280px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1, minWidth: 0 }}>
          <div
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "var(--radius-sm)",
              background: "linear-gradient(135deg, " + (CHART_COLORS[index] || THEME.secondary) + ", " + (CHART_COLORS[index] || THEME.secondary) + "88)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: "13px",
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            {index + 1}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <Text as="p" variant="bodyMd" fontWeight="semibold">
              {title.length > 20 ? title.slice(0, 18) + "..." : title}
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              {count} carts - {formatCurrency(value)} lost
            </Text>
          </div>
        </div>
        <div
          style={{
            padding: "6px 12px",
            background: THEME.primary + "12",
            borderRadius: "var(--radius-sm)",
            flexShrink: 0,
          }}
        >
          <Text as="p" variant="headingSm" fontWeight="bold">
            {count}
          </Text>
        </div>
      </div>
    </div>
  );
}

function AbandonedCartsOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRangeId, setSelectedRangeId] = useState("7d");
  const [selectedChannelId, setSelectedChannelId] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const selectedRange = useMemo(
    () => DATE_RANGES.find((r) => r.id === selectedRangeId) || DATE_RANGES[0],
    [selectedRangeId]
  );

  const selectedChannel = useMemo(
    () => CHANNEL_OPTIONS.find((c) => c.id === selectedChannelId) || CHANNEL_OPTIONS[0],
    [selectedChannelId]
  );

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);
        const { start_date, end_date } = getRangeDates(selectedRange.days);
        const params = { start_date, end_date };

        if (selectedChannel.apiValue) {
          params.channel = selectedChannel.apiValue;
        }

        const response = await api.get("/analytics/store/sales/abandoned-carts/", { params });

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
    return () => { cancelled = true; };
  }, [selectedRange, selectedChannel]);

  const summary = data?.summary || {};
  const totalAbandoned = summary.total_abandoned_carts || 0;
  const abandonmentRate = summary.abandonment_rate || 0;
  const recoveryRate = summary.recovery_rate || 0;
  const potentialRevenue = summary.potential_revenue || 0;
  const topProducts = data?.top_abandoned_products || [];

  const hasAbandoned = totalAbandoned > 0;

  const topProductsChartData = useMemo(() => {
    if (!topProducts || topProducts.length === 0) return [];

    return topProducts.slice(0, 6).map((product, index) => {
      const rawTitle = product.title || product.product_title || product.name || "Product " + (index + 1);
      const title = rawTitle.length > 12 ? rawTitle.slice(0, 10).trim() + "..." : rawTitle;
      const count = product.abandoned_carts || product.abandoned_count || product.count || 0;
      const value = product.abandoned_value !== undefined ? Number(product.abandoned_value) : Number(product.value || 0);

      return { title: title, carts: count, lostValue: value };
    });
  }, [topProducts]);

  const hasChartData = topProductsChartData.length > 0 && 
    topProductsChartData.some((p) => p.lostValue > 0 || p.carts > 0);

  return (
    <div className="abandoned-carts-overview">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "var(--spacing-md)",
          marginBottom: "var(--spacing-lg)",
        }}
      >
        <InlineStack gap="300" blockAlign="center">
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "var(--radius-md)",
              background: "linear-gradient(135deg, " + THEME.primary + ", " + THEME.secondary + ")",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon source={CartIcon} tone="text-inverse" />
          </div>
          <Box>
            <InlineStack gap="200" blockAlign="center">
              <Text as="h2" variant="headingLg" fontWeight="bold">
                Abandoned Carts
              </Text>
              {hasAbandoned ? (
                <Badge tone="critical">
                  <InlineStack gap="100" blockAlign="center">
                    <Icon source={AlertTriangleIcon} />
                    Needs attention
                  </InlineStack>
                </Badge>
              ) : (
                <Badge tone="success">
                  <InlineStack gap="100" blockAlign="center">
                    Healthy
                  </InlineStack>
                </Badge>
              )}
            </InlineStack>
            <Text as="p" variant="bodySm" tone="subdued">
              Track lost checkouts and recover potential revenue
            </Text>
          </Box>
        </InlineStack>

        <div style={{ display: "flex", gap: "var(--spacing-md)", flexWrap: "wrap", alignItems: "center" }}>
          <div
            style={{
              padding: "4px",
              background: "var(--color-background)",
              borderRadius: "var(--radius-md)",
              display: "flex",
              gap: "4px",
            }}
          >
            {DATE_RANGES.map((range) => (
              <button
                key={range.id}
                onClick={() => setSelectedRangeId(range.id)}
                style={{
                  padding: "6px 12px",
                  border: "none",
                  borderRadius: "var(--radius-sm)",
                  background: selectedRangeId === range.id
                    ? "linear-gradient(135deg, " + THEME.primary + ", " + THEME.secondary + ")"
                    : "transparent",
                  color: selectedRangeId === range.id ? "white" : "var(--color-text-secondary)",
                  fontWeight: selectedRangeId === range.id ? "600" : "500",
                  fontSize: "13px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                {range.label}
              </button>
            ))}
          </div>

          <div
            style={{
              padding: "4px",
              background: "var(--color-background)",
              borderRadius: "var(--radius-md)",
              display: "flex",
              gap: "4px",
            }}
          >
            {CHANNEL_OPTIONS.map((ch) => (
              <button
                key={ch.id}
                onClick={() => setSelectedChannelId(ch.id)}
                style={{
                  padding: "6px 12px",
                  border: "none",
                  borderRadius: "var(--radius-sm)",
                  background: selectedChannelId === ch.id
                    ? "linear-gradient(135deg, " + THEME.primary + ", " + THEME.secondary + ")"
                    : "transparent",
                  color: selectedChannelId === ch.id ? "white" : "var(--color-text-secondary)",
                  fontWeight: selectedChannelId === ch.id ? "600" : "500",
                  fontSize: "13px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                {ch.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--color-border)",
              background: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transition: "all 0.2s ease",
            }}
          >
            <Icon source={InfoIcon} />
          </button>
        </div>
      </div>

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Understanding Abandoned Carts"
      >
        <Modal.Section>
          <Box padding="200">
            <Text as="p" variant="bodyMd">
              Abandoned carts represent checkouts that were started but not completed. 
              Tracking this metric helps identify friction points in your checkout process.
            </Text>
            <Box paddingBlockStart="300">
              <Text as="h3" variant="headingSm" fontWeight="semibold">
                Key Metrics Explained
              </Text>
              <Box paddingBlockStart="200">
                <Text as="p" variant="bodySm">
                  Abandonment Rate: Percentage of started checkouts not completed.
                </Text>
                <Text as="p" variant="bodySm">
                  Recovery Rate: Percentage of abandoned carts later recovered.
                </Text>
                <Text as="p" variant="bodySm">
                  Potential Revenue: Estimated value if all abandoned carts converted.
                </Text>
              </Box>
            </Box>
          </Box>
        </Modal.Section>
      </Modal>

      {loading && (
        <Box padding="600">
          <SkeletonBodyText lines={6} />
        </Box>
      )}

      {!loading && error && (
        <div
          style={{
            padding: "var(--spacing-xl)",
            textAlign: "center",
            background: THEME.primary + "08",
            borderRadius: "var(--radius-lg)",
            border: "1px dashed " + THEME.primary + "40",
          }}
        >
          <Icon source={AlertTriangleIcon} tone="critical" />
          <Text as="p" variant="bodyMd" tone="critical">
            Could not load abandoned cart data
          </Text>
        </div>
      )}

      {!loading && !error && (
        <>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "var(--spacing-md)",
              marginBottom: "var(--spacing-lg)",
            }}
          >
            <MetricPill
              label="Abandonment Rate"
              value={abandonmentRate.toFixed(1) + "%"}
              description="Of started checkouts"
              icon={ArrowRightIcon}
              emphasis={true}
              color={THEME.primary}
            />
            <MetricPill
              label="Potential Revenue"
              value={formatCurrency(potentialRevenue)}
              description="Could be recovered"
              icon={CashDollarIcon}
              color={THEME.warning}
            />
            <MetricPill
              label="Abandoned Carts"
              value={totalAbandoned.toLocaleString()}
              description="Total in period"
              icon={CartIcon}
              color={THEME.secondary}
            />
            <MetricPill
              label="Recovery Rate"
              value={recoveryRate.toFixed(1) + "%"}
              description="Successfully recovered"
              icon={RefreshIcon}
              color={THEME.success}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "var(--spacing-lg)",
            }}
          >
            <div
              style={{
                background: "var(--color-background)",
                borderRadius: "var(--radius-lg)",
                padding: "var(--spacing-lg)",
                border: "1px solid var(--color-border)",
              }}
            >
              <InlineStack align="space-between" blockAlign="center">
                <Box>
                  <Text as="h3" variant="headingMd" fontWeight="semibold">
                    Top Abandoned Products
                  </Text>
                  <div style={{ marginTop: '6px' }}>
                    <Text as="p" variant="bodySm" tone="subdued">
                      Products most left behind in carts
                    </Text>
                  </div>
                </Box>
                <Link to={buildShopifyUrl("/store/abandoned-products")} style={{ textDecoration: 'none' }}>
                  <Button
                    size="slim"
                    icon={ArrowRightIcon}
                    variant="plain"
                  >
                    View all
                  </Button>
                </Link>
              </InlineStack>

              <Box paddingBlockStart="400">
                {(!topProducts || topProducts.length === 0) ? (
                  <div
                    style={{
                      padding: "var(--spacing-lg)",
                      textAlign: "center",
                      background: "white",
                      borderRadius: "var(--radius-md)",
                      border: "1px dashed var(--color-border)",
                    }}
                  >
                    <Icon source={CartIcon} tone="subdued" />
                    <Text as="p" variant="bodySm" tone="subdued">
                      No abandoned products for this period
                    </Text>
                  </div>
                ) : (
                  topProducts.slice(0, 3).map((product, index) => (
                    <ProductCard
                      key={"product-" + index}
                      product={product}
                      index={index}
                      formatCurrency={formatCurrency}
                    />
                  ))
                )}
              </Box>
            </div>

            <div
              style={{
                background: "white",
                borderRadius: "var(--radius-lg)",
                padding: "var(--spacing-lg)",
                border: "1px solid var(--color-border)",
              }}
            >
              <Text as="h3" variant="headingMd" fontWeight="semibold">
                Lost Value by Product
              </Text>
              <div style={{ marginTop: '6px' }}>
                <Text as="p" variant="bodySm" tone="subdued">
                  Revenue impact from abandoned products
                </Text>
              </div>

              <Box paddingBlockStart="400" style={{ height: "260px" }}>
                {hasChartData ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={topProductsChartData}
                      margin={{ top: 10, right: 10, left: -10, bottom: 20 }}
                    >
                      <defs>
                        <linearGradient id="abandonedGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={THEME.primary} stopOpacity={1} />
                          <stop offset="100%" stopColor={THEME.secondary} stopOpacity={0.8} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--color-border)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="title"
                        tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
                        axisLine={{ stroke: "var(--color-border)" }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
                        axisLine={{ stroke: "var(--color-border)" }}
                        tickLine={false}
                        tickFormatter={(v) => "$" + (v >= 1000 ? (v/1000).toFixed(0) + "k" : v)}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar
                        dataKey="lostValue"
                        name="Lost Value"
                        fill="url(#abandonedGradient)"
                        radius={[6, 6, 0, 0]}
                      >
                        {topProductsChartData.map((entry, index) => (
                          <Cell key={"cell-" + index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div
                    style={{
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      background: "var(--color-background)",
                      borderRadius: "var(--radius-md)",
                    }}
                  >
                    <Icon source={CartIcon} tone="subdued" />
                    <Text as="p" variant="bodySm" tone="subdued">
                      Chart will appear with more data
                    </Text>
                  </div>
                )}
              </Box>
            </div>
          </div>

          <Box paddingBlockStart="500">
            <div
              style={{
                padding: "16px 20px",
                background: "linear-gradient(135deg, " + THEME.accent + "40, " + THEME.secondary + "20)",
                borderRadius: "var(--radius-lg)",
                borderLeft: "4px solid " + THEME.secondary,
                display: "flex",
                alignItems: "flex-start",
                gap: "12px",
              }}
            >
              <div style={{ flexShrink: 0, marginTop: "2px" }}>
                <Icon source={InfoIcon} />
              </div>
              <Text as="p" variant="bodySm" fontWeight="medium">
                <span style={{ fontWeight: 600 }}>Pro tip:</span> Use time and channel filters to spot patterns. 
                Consider email reminders or checkout simplification to reduce abandonment.
              </Text>
            </div>
          </Box>
        </>
      )}
    </div>
  );
}

export default AbandonedCartsOverview;
