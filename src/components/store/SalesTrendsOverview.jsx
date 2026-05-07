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
  CalendarIcon,
  ChartVerticalFilledIcon,
  InfoIcon,
  OrderIcon,
  ChartHistogramGrowthIcon,
} from "@shopify/polaris-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../../lib/apiClient";
import "../../styles/global.css";

const THEME = {
  primary: "#850E35",
  secondary: "#EE6983",
  accent: "#FFC4C4",
  background: "#FCF5EE",
  success: "#10B981",
  purple: "#7C3AED",
  cyan: "#06B6D4",
};

const TREND_COLORS = {
  orders: THEME.primary,
  revenue: THEME.secondary,
  units: THEME.purple,
  aov: THEME.cyan,
};

const DATE_RANGES = [
  { id: "7d", label: "7 days", days: 7 },
  { id: "30d", label: "30 days", days: 30 },
  { id: "90d", label: "90 days", days: 90 },
];

const GRANULARITY_OPTIONS = [
  { id: "daily", label: "Daily", apiValue: "daily" },
  { id: "weekly", label: "Weekly", apiValue: "weekly" },
  { id: "monthly", label: "Monthly", apiValue: "monthly" },
];

const PRODUCT_TYPE_OPTIONS = [
  { id: "all", label: "All", apiValue: undefined },
  // { id: "shirt", label: "Shirts", apiValue: "shirt" },
  // { id: "pants", label: "Pants", apiValue: "pants" },
];

function formatDate(date) {
  // Use local calendar date to avoid UTC roll-back for stores in UTC- timezones.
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
  if (num >= 1000000) return "$" + (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return "$" + (num / 1000).toFixed(1) + "K";
  return "$" + num.toFixed(0);
}

function formatNumber(value) {
  const num = Number(value) || 0;
  if (num >= 1000) return (num / 1000).toFixed(1) + "K";
  return num.toLocaleString();
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="custom-tooltip">
      <p style={{ fontWeight: 600, marginBottom: "10px", color: THEME.primary }}>
        {label}
      </p>
      {payload.map((entry, index) => (
        <div
          key={index}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            marginBottom: "6px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "2px",
                background: entry.stroke || entry.fill,
              }}
            />
            <span style={{ color: "#666" }}>{entry.name}:</span>
          </div>
          <span style={{ fontWeight: 600 }}>
            {entry.name === "Revenue" || entry.name === "AOV"
              ? formatCurrency(entry.value)
              : formatNumber(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

function MetricCard({ label, value, icon: IconComponent, color, trend, subtext }) {
  return (
    <div
      style={{
        flex: "1 1 200px",
        minWidth: "180px",
        padding: "20px",
        background: "white",
        borderRadius: "var(--radius-lg)",
        border: "1px solid var(--color-border)",
        transition: "all 0.2s ease",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: "14px" }}>
        <div
          style={{
            width: "44px",
            height: "44px",
            borderRadius: "var(--radius-md)",
            background: color + "15",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Icon source={IconComponent} />
        </div>
        <div style={{ flex: 1 }}>
          <Text as="p" variant="bodySm" tone="subdued">
            {label}
          </Text>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "4px" }}>
            <Text as="p" variant="headingLg" fontWeight="bold">
              {value}
            </Text>
            {trend !== undefined && (
              <span
                style={{
                  fontSize: "11px",
                  padding: "2px 6px",
                  borderRadius: "var(--radius-sm)",
                  background: trend >= 0 ? THEME.success + "15" : THEME.primary + "15",
                  color: trend >= 0 ? THEME.success : THEME.primary,
                  fontWeight: 500,
                }}
              >
                {trend >= 0 ? "↑" : "↓"}{Math.abs(trend)}%
              </span>
            )}
          </div>
          {subtext && (
            <Text as="p" variant="bodySm" tone="subdued">
              {subtext}
            </Text>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterButton({ options, selected, onSelect }) {
  return (
    <div
      style={{
        padding: "4px",
        background: "var(--color-background)",
        borderRadius: "var(--radius-md)",
        display: "flex",
        gap: "4px",
      }}
    >
      {options.map((opt) => (
        <button
          key={opt.id}
          onClick={() => onSelect(opt.id)}
          style={{
            padding: "6px 12px",
            border: "none",
            borderRadius: "var(--radius-sm)",
            background: selected === opt.id
              ? "linear-gradient(135deg, " + THEME.primary + ", " + THEME.secondary + ")"
              : "transparent",
            color: selected === opt.id ? "white" : "var(--color-text-secondary)",
            fontWeight: selected === opt.id ? "600" : "500",
            fontSize: "13px",
            cursor: "pointer",
            transition: "all 0.2s ease",
            whiteSpace: "nowrap",
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function SalesTrendsOverview({ selectedDays, onDaysChange }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // When lifted state is provided, derive the range id from it; otherwise use internal state.
  const [internalRangeId, setInternalRangeId] = useState("30d");
  const selectedRangeId = selectedDays
    ? (DATE_RANGES.find((r) => r.days === selectedDays)?.id ?? "30d")
    : internalRangeId;
  const setSelectedRangeId = (id) => {
    setInternalRangeId(id);
    if (onDaysChange) {
      const range = DATE_RANGES.find((r) => r.id === id);
      if (range) onDaysChange(range.days);
    }
  };
  const [selectedGranularityId, setSelectedGranularityId] = useState("daily");
  const [selectedProductTypeId, setSelectedProductTypeId] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const selectedRange = useMemo(
    () => DATE_RANGES.find((r) => r.id === selectedRangeId) || DATE_RANGES[1],
    [selectedRangeId]
  );

  const selectedGranularity = useMemo(
    () => GRANULARITY_OPTIONS.find((g) => g.id === selectedGranularityId) || GRANULARITY_OPTIONS[0],
    [selectedGranularityId]
  );

  const selectedProductType = useMemo(
    () => PRODUCT_TYPE_OPTIONS.find((p) => p.id === selectedProductTypeId) || PRODUCT_TYPE_OPTIONS[0],
    [selectedProductTypeId]
  );

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);
        const { start_date, end_date } = getRangeDates(selectedRange.days);

        const params = {
          start_date,
          end_date,
          granularity: selectedGranularity.apiValue,
        };

        if (selectedProductType.apiValue) {
          params.product_type = selectedProductType.apiValue;
        }

        const response = await api.get("/analytics/store/sales/trends/", { params });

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
  }, [selectedRange, selectedGranularity, selectedProductType]);

  const summary = data?.summary || {};
  const totalOrders = summary.total_orders || 0;
  const totalRevenue = summary.total_revenue || 0;
  // Contract: prefer summary.total_units; total_units_sold is legacy compat only.
  const totalUnits = summary.total_units ?? summary.total_units_sold ?? 0;
  // Contract field is average_order_value (not avg_order_value).
  const avgOrderValue = summary.average_order_value ?? summary.avg_order_value ?? 0;
  const trendData = data?.time_series || data?.trends || [];

  // Derive the displayed window label from the current range selection.
  const { start_date: windowStart, end_date: windowEnd } = getRangeDates(selectedRange.days);
  const windowSubtext = `${windowStart} → ${windowEnd}`;

  const hasData = trendData.length > 0;

  const chartData = useMemo(() => {
    if (!trendData || trendData.length === 0) return [];

    return trendData.map((point) => {
      const dateStr = point.date || point.period || "";
      const label = dateStr.length > 10 ? dateStr.slice(5, 10) : dateStr;

      return {
        date: label,
        orders: point.orders || point.order_count || 0,
        revenue: point.revenue || point.total_revenue || 0,
        // Contract: time_series[].units_sold is the authoritative field.
        units: point.units_sold ?? point.units ?? point.total_units ?? 0,
        aov: point.aov || point.avg_order_value || 0,
      };
    });
  }, [trendData]);

  return (
    <div className="sales-trends-overview">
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
            <Icon source={ChartHistogramGrowthIcon} tone="text-inverse" />
          </div>
          <Box>
            <InlineStack gap="200" blockAlign="center">
              <Text as="h2" variant="headingLg" fontWeight="bold">
                Sales Trends
              </Text>
              {hasData ? (
                <Badge tone="success">
                  <InlineStack gap="100" blockAlign="center">
                    Data available
                  </InlineStack>
                </Badge>
              ) : (
                <Badge tone="attention">No data</Badge>
              )}
            </InlineStack>
            <Text as="p" variant="bodySm" tone="subdued">
              Track orders, revenue, and units over time
            </Text>
          </Box>
        </InlineStack>

        <div
          style={{
            display: "flex",
            gap: "var(--spacing-sm)",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <FilterButton
            options={DATE_RANGES}
            selected={selectedRangeId}
            onSelect={setSelectedRangeId}
          />
          <FilterButton
            options={GRANULARITY_OPTIONS}
            selected={selectedGranularityId}
            onSelect={setSelectedGranularityId}
          />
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
            }}
          >
            <Icon source={InfoIcon} />
          </button>
        </div>
      </div>

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Understanding Sales Trends"
      >
        <Modal.Section>
          <Box padding="200">
            <Text as="p" variant="bodyMd">
              Sales trends show how your key metrics change over time.
            </Text>
            <Box paddingBlockStart="300">
              <Text as="h3" variant="headingSm" fontWeight="semibold">
                Metrics Explained
              </Text>
              <Box paddingBlockStart="200">
                <Text as="p" variant="bodySm">Orders: Number of completed purchases</Text>
                <Text as="p" variant="bodySm">Revenue: Total sales value</Text>
                <Text as="p" variant="bodySm">Units: Total items sold</Text>
                <Text as="p" variant="bodySm">AOV: Average order value</Text>
              </Box>
            </Box>
          </Box>
        </Modal.Section>
      </Modal>

      {loading && (
        <Box padding="600">
          <SkeletonBodyText lines={8} />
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
          <Text as="p" variant="bodyMd" tone="critical">
            Could not load sales trends
          </Text>
        </div>
      )}

      {!loading && !error && (
        <>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "16px",
              marginBottom: "24px",
            }}
          >
            <MetricCard
              label={`Total Orders (${selectedRange.label})`}
              value={formatNumber(totalOrders)}
              icon={OrderIcon}
              color={TREND_COLORS.orders}
              subtext={windowSubtext}
            />
            <MetricCard
              label={`Total Revenue (${selectedRange.label})`}
              value={formatCurrency(totalRevenue)}
              icon={ChartVerticalFilledIcon}
              color={TREND_COLORS.revenue}
              subtext={windowSubtext}
            />
            <MetricCard
              label={`Units Sold (${selectedRange.label})`}
              value={formatNumber(totalUnits)}
              icon={CalendarIcon}
              color={TREND_COLORS.units}
              subtext={windowSubtext}
            />
            <MetricCard
              label={`Avg Order Value (${selectedRange.label})`}
              value={formatCurrency(avgOrderValue)}
              icon={ChartHistogramGrowthIcon}
              color={TREND_COLORS.aov}
              subtext={windowSubtext}
            />
          </div>

          <div
            style={{
              background: "white",
              borderRadius: "var(--radius-lg)",
              padding: "24px",
              border: "1px solid var(--color-border)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div>
                <Text as="h3" variant="headingMd" fontWeight="semibold">
                  Performance Over Time
                </Text>
                <div style={{ marginTop: '6px' }}>
                  <Text as="p" variant="bodySm" tone="subdued">
                    {selectedRange.label} - {selectedGranularity.label} view
                  </Text>
                </div>
              </div>
              <FilterButton
                options={PRODUCT_TYPE_OPTIONS}
                selected={selectedProductTypeId}
                onSelect={setSelectedProductTypeId}
              />
            </div>

            <div style={{ height: "380px" }}>
              {hasData ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 10, right: 30, left: 0, bottom: 10 }}
                  >
                    <defs>
                      <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={TREND_COLORS.revenue} stopOpacity={0.3} />
                        <stop offset="100%" stopColor={TREND_COLORS.revenue} stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--color-border)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
                      axisLine={{ stroke: "var(--color-border)" }}
                      tickLine={false}
                    />
                    <YAxis
                      yAxisId="left"
                      tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
                      axisLine={{ stroke: "var(--color-border)" }}
                      tickLine={false}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
                      axisLine={{ stroke: "var(--color-border)" }}
                      tickLine={false}
                      tickFormatter={(v) => formatCurrency(v)}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                      wrapperStyle={{ paddingTop: "20px" }}
                      iconType="circle"
                      iconSize={8}
                    />
                    <Area
                      yAxisId="right"
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue"
                      stroke={TREND_COLORS.revenue}
                      fill="url(#revenueGradient)"
                      strokeWidth={2}
                    />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="orders"
                      name="Orders"
                      stroke={TREND_COLORS.orders}
                      strokeWidth={2}
                      dot={{ r: 3, fill: TREND_COLORS.orders }}
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="units"
                      name="Units"
                      stroke={TREND_COLORS.units}
                      strokeWidth={2}
                      dot={{ r: 3, fill: TREND_COLORS.units }}
                      activeDot={{ r: 5 }}
                    />
                  </ComposedChart>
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
                  <Icon source={ChartVerticalFilledIcon} tone="subdued" />
                  <Text as="p" variant="bodySm" tone="subdued">
                    No trend data for this period
                  </Text>
                </div>
              )}
            </div>
          </div>

          <div style={{ marginTop: "24px" }}>
            <div
              style={{
                padding: "16px 24px",
                background: "linear-gradient(135deg, " + THEME.accent + "40, " + THEME.secondary + "20)",
                borderRadius: "var(--radius-lg)",
                borderLeft: "4px solid " + THEME.secondary,
                display: "flex",
                alignItems: "flex-start",
                gap: "12px",
              }}
            >
              <div style={{ flexShrink: 0, paddingTop: '2px' }}>
                <Icon source={InfoIcon} />
              </div>
              <Text as="p" variant="bodySm">
                <strong>Pro tip:</strong> Use different granularities to spot daily fluctuations or longer-term trends.
              </Text>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default SalesTrendsOverview;
