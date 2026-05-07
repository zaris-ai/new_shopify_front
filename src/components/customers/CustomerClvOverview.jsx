// src/components/customers/CustomerClvOverview.jsx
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
import { InfoIcon, CashDollarIcon } from "@shopify/polaris-icons";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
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
  info: "#3B82F6",
};

const CLV_BAND_COLORS = {
  low: THEME.info,
  medium: THEME.warning,
  high: THEME.success,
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
        {data.label} CLV
      </p>
      <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
        {data.percentage.toFixed(1)}% of customers ({data.count})
      </p>
    </div>
  );
}

function MetricCard({ label, value, description, emphasis }) {
  return (
    <Box
      padding="400"
      borderRadius="200"
      style={{
        background: emphasis
          ? `linear-gradient(135deg, ${THEME.primary} 0%, ${THEME.secondary} 100%)`
          : `linear-gradient(135deg, ${THEME.surface} 0%, ${THEME.background} 100%)`,
        border: emphasis ? "none" : `1px solid ${THEME.accent}`,
        minWidth: "180px",
        flex: "1 1 180px",
        padding: 14,
        borderRadius: 14,
      }}
    >
      <Text as="p" variant="bodySm" tone={emphasis ? undefined : "subdued"}>
        <span style={{ color: emphasis ? "rgba(255,255,255,0.8)" : undefined }}>
          {label}
        </span>
      </Text>
      <Text as="p" variant="headingLg" fontWeight="bold">
        <span style={{ color: emphasis ? "#FFFFFF" : THEME.primary }}>
          {value}
        </span>
      </Text>
      {description && (
        <Text as="p" variant="bodySm">
          <span style={{ color: emphasis ? "rgba(255,255,255,0.7)" : "#666" }}>
            {description}
          </span>
        </Text>
      )}
    </Box>
  );
}

function BandCard({ band, color }) {
  const label = humanizeRange(band.range);
  const min = band.min;
  const max = band.max;
  const count = band.customer_count || 0;
  const percentage = band.percentage || 0;
  const rangeLabel = max === null ? `>${min}` : `$${min}–$${max}`;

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
              <span style={{ color: THEME.primary }}>{label} CLV</span>
            </Text>
            <Badge tone="info">{rangeLabel}</Badge>
          </InlineStack>
          <Box paddingBlockStart="150">
            <Text as="p" variant="bodySm" tone="subdued">
              {count} customers · {percentage.toFixed(1)}% of customer base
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
        <Box textAlign="right" style={{ minWidth: "80px" }}>
          <Text as="p" variant="headingMd" fontWeight="bold">
            <span style={{ color: THEME.primary }}>{count}</span>
          </Text>
          <Text as="p" variant="bodySm" tone="subdued">
            customers
          </Text>
        </Box>
      </InlineStack>
    </Box>
  );
}

function TopCustomerCard({ customer, index }) {
  const email = customer.email || "Unknown email";
  const clv = customer.clv !== undefined ? Number(customer.clv) : 0;
  const totalOrders = customer.total_orders || 0;
  const avgOrderValue = customer.avg_order_value || 0;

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
              Top CLV contributor
            </Text>
          </Box>
        </InlineStack>
        <InlineStack gap="300">
          <Box textAlign="right">
            <Text as="p" variant="bodySm" tone="subdued">
              CLV
            </Text>
            <Text as="p" variant="headingSm" fontWeight="bold">
              <span style={{ color: THEME.success }}>
                {formatCurrency(clv)}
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
          <Box textAlign="right">
            <Text as="p" variant="bodySm" tone="subdued">
              Avg. Order
            </Text>
            <Text as="p" variant="headingSm" fontWeight="bold">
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

function CustomerClvOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalActive, setModalActive] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);
        const response = await api.get("/analytics/customer/analytics/clv/");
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
  }, []);

  const summary = data?.summary || {};
  const totalClv = summary.total_clv || 0;
  const avgClv = summary.avg_clv || 0;
  const medianClv = summary.median_clv || 0;

  const distribution = data?.distribution || [];
  const topCustomers = data?.top_customers || [];
  const hasCustomers = topCustomers && topCustomers.length > 0;

  const distributionChartData = useMemo(
    () =>
      (distribution || []).map((band) => ({
        key: band.range,
        label: humanizeRange(band.range),
        percentage: band.percentage || 0,
        count: band.customer_count || 0,
      })),
    [distribution]
  );

  const hasDistribution = distributionChartData.length > 0;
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
            Customer Lifetime Value (CLV)
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "#666" }}>
            See how much value customers generate over time and distribution
            across CLV bands
          </p>
        </div>
        <InlineStack gap="200" blockAlign="center">
          {hasCustomers ? (
            <Badge tone="success">CLV insights available</Badge>
          ) : (
            <Badge tone="attention">Limited CLV history</Badge>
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
              Couldn't load CLV analytics. Please try again later.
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
                label="Average CLV"
                value={formatCurrency(avgClv)}
                description="Per customer"
                emphasis
              />
              <MetricCard
                label="Total CLV"
                value={formatCurrency(totalClv)}
                description="All customers"
              />
              <MetricCard
                label="Median CLV"
                value={formatCurrency(medianClv)}
                description="Middle value"
              />
            </div>
          </Box>

          {/* CLV Distribution */}
          <div style={{ marginTop: "28px" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1.5fr",
                gap: "24px",
              }}
            >
              {/* Chart */}
              <div>
                <h3
                  style={{
                    margin: "0 0 4px 0",
                    fontSize: "15px",
                    fontWeight: "600",
                    color: THEME.primary,
                  }}
                >
                  CLV Distribution
                </h3>
                <p
                  style={{
                    margin: "0 0 16px 0",
                    fontSize: "13px",
                    color: "#666",
                  }}
                >
                  Share of customers in each CLV band
                </p>
                <div style={{ height: "220px" }}>
                  {hasDistribution ? (
                    <ResponsiveContainer>
                      <BarChart
                        data={distributionChartData}
                        margin={{ top: 8, right: 8, bottom: 8, left: 0 }}
                      >
                        <XAxis
                          dataKey="label"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: "#666" }}
                        />
                        <YAxis
                          unit="%"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: "#666" }}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar dataKey="percentage" radius={[4, 4, 0, 0]}>
                          {distributionChartData.map((entry) => (
                            <Cell
                              key={entry.key}
                              fill={
                                CLV_BAND_COLORS[entry.key] ||
                                CLV_BAND_COLORS.default
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <Box
                      padding="400"
                      borderRadius="200"
                      style={{ background: THEME.background }}
                    >
                      <Text as="p" variant="bodySm" tone="subdued">
                        No distribution data yet.
                      </Text>
                    </Box>
                  )}
                </div>
              </div>

              {/* Band Details */}
              <div>
                <h3
                  style={{
                    margin: "0 0 4px 0",
                    fontSize: "15px",
                    fontWeight: "600",
                    color: THEME.primary,
                  }}
                >
                  CLV Band Details
                </h3>
                <p
                  style={{
                    margin: "0 0 16px 0",
                    fontSize: "13px",
                    color: "#666",
                  }}
                >
                  Customers in each CLV tier
                </p>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  {distribution.length === 0 ? (
                    <Box
                      padding="400"
                      borderRadius="200"
                      style={{ background: THEME.background }}
                    >
                      <Text as="p" variant="bodySm" tone="subdued">
                        No CLV bands available.
                      </Text>
                    </Box>
                  ) : (
                    distribution.map((band, idx) => (
                      <BandCard
                        key={band.range + "-" + idx}
                        band={band}
                        color={
                          CLV_BAND_COLORS[band.range] || CLV_BAND_COLORS.default
                        }
                      />
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Top CLV Customers */}
          <div style={{ marginTop: "28px" }}>
            <h3
              style={{
                margin: "0 0 4px 0",
                fontSize: "15px",
                fontWeight: "600",
                color: THEME.primary,
              }}
            >
              Top CLV Customers
            </h3>
            <p
              style={{ margin: "0 0 16px 0", fontSize: "13px", color: "#666" }}
            >
              Your highest lifetime value customers - reward them with loyalty
              programs
            </p>
            <div>
              {!hasCustomers ? (
                <Box
                  padding="400"
                  borderRadius="200"
                  style={{ background: THEME.background }}
                >
                  <Text as="p" variant="bodySm" tone="subdued">
                    No high-value customers yet. Top CLV profiles will appear
                    here.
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
                  {topCustomers.slice(0, 5).map((customer, index) => (
                    <TopCustomerCard
                      key={customer.email + "-" + index}
                      customer={customer}
                      index={index}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Insight Box */}
          <div style={{ marginTop: "20px" }}>
            <div
              style={{
                padding: "16px",
                borderRadius: "8px",
                background: `linear-gradient(135deg, ${THEME.background} 0%, ${THEME.accent}30 100%)`,
                borderLeft: `4px solid ${THEME.secondary}`,
              }}
            >
              <p
                style={{
                  margin: 0,
                  fontSize: "13px",
                  color: THEME.primary,
                  fontWeight: "500",
                }}
              >
                💡 Focus on moving customers from low to medium CLV through
                targeted upselling and cross-selling. High CLV customers should
                receive VIP treatment.
              </p>
            </div>
          </div>
        </>
      )}

      {/* Modal */}
      <Modal
        open={modalActive}
        onClose={toggleModal}
        title="Customer Lifetime Value"
      >
        <Modal.Section>
          <Text as="p" variant="bodySm">
            CLV measures the total value a customer brings over their entire
            relationship with your store. Use this data to prioritize retention
            efforts and identify your most valuable customers.
          </Text>
        </Modal.Section>
      </Modal>
    </div>
  );
}

function humanizeRange(range) {
  switch (range) {
    case "low":
      return "Low";
    case "medium":
      return "Medium";
    case "high":
      return "High";
    default:
      return range || "Unknown";
  }
}

export default CustomerClvOverview;
