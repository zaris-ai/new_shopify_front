import React, { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Box,
  Text,
  InlineStack,
  Badge,
  SkeletonBodyText,
  Button,
  Icon,
  Modal,
  Page,
  Layout,
} from "@shopify/polaris";
import { InfoIcon, PersonIcon, OrderIcon, CalendarIcon } from "@shopify/polaris-icons";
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
import { buildShopifyUrl } from "../../lib/navigation";
import { REVIEWER_MODE } from "../../lib/featureFlags";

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
  gray: "#6B7280",
};

const SEGMENT_COLORS = {
  new: THEME.info,
  loyal: THEME.success,
  vip: THEME.primary,
  churn_risk: THEME.warning,
  inactive: THEME.gray,
  unknown: THEME.secondary,
};

function formatCurrency(value) {
  const num = Number(value) || 0;
  return `$${num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function segmentTone(segment) {
  switch (segment) {
    case "new": return "info";
    case "loyal": return "success";
    case "vip": return "success";
    case "churn_risk": return "critical";
    case "inactive": return "attention";
    default: return "subdued";
  }
}

function segmentLabel(segment) {
  switch (segment) {
    case "new": return "New";
    case "loyal": return "Loyal";
    case "vip": return "VIP";
    case "churn_risk": return "Churn Risk";
    case "inactive": return "Inactive";
    default: return segment || "Unknown";
  }
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: THEME.surface,
        border: `1px solid ${THEME.accent}`,
        borderRadius: 12,
        padding: "12px 16px",
        boxShadow: "0 4px 12px rgba(133,14,53,0.15)",
      }}
    >
      <p style={{ margin: 0, fontWeight: 600, color: THEME.primary, marginBottom: 4 }}>
        {label}
      </p>
      {payload.map((entry, i) => (
        <p key={i} style={{ margin: 0, fontSize: 13, color: THEME.gray }}>
          {entry.name}: <strong style={{ color: entry.color }}>{entry.value}</strong> customers
        </p>
      ))}
    </div>
  );
};

function MetricCard({ label, value, description, emphasis, icon }) {
  return (
    <div
      style={{
        background: emphasis
          ? `linear-gradient(135deg, ${THEME.primary} 0%, ${THEME.secondary} 100%)`
          : THEME.surface,
        borderRadius: 16,
        padding: "20px 24px",
        minWidth: 180,
        boxShadow: emphasis
          ? "0 4px 16px rgba(133,14,53,0.25)"
          : "0 2px 8px rgba(0,0,0,0.06)",
        border: emphasis ? "none" : `1px solid ${THEME.accent}`,
        flex: "1 1 180px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        {icon && (
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: emphasis ? "rgba(255,255,255,0.2)" : THEME.background,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon source={icon} tone={emphasis ? "base" : "base"} />
          </div>
        )}
        <span
          style={{
            fontSize: 13,
            color: emphasis ? "rgba(255,255,255,0.85)" : THEME.gray,
            fontWeight: 500,
          }}
        >
          {label}
        </span>
      </div>
      <div
        style={{
          fontSize: 28,
          fontWeight: 700,
          color: emphasis ? THEME.surface : THEME.primary,
          marginBottom: 4,
        }}
      >
        {value}
      </div>
      {description && (
        <div
          style={{
            fontSize: 12,
            color: emphasis ? "rgba(255,255,255,0.7)" : THEME.gray,
          }}
        >
          {description}
        </div>
      )}
    </div>
  );
}

function CustomerCard({ customer, averageLtv, onViewDetails }) {
  const fullName =
    [customer.first_name, customer.last_name].filter(Boolean).join(" ") ||
    "Unnamed Customer";
  const email = customer.email || "No email";
  const segment = customer.customer_segment || "unknown";
  const totalOrders = customer.total_orders || 0;
  const totalSpent = customer.total_spent !== undefined ? parseFloat(customer.total_spent) : 0;
  const aov = customer.average_order_value !== undefined ? parseFloat(customer.average_order_value) : 0;
  const lifetimeValue = customer.lifetime_value !== undefined ? Number(customer.lifetime_value) || 0 : 0;
  const daysSinceLast = customer.days_since_last_purchase;

  const isHighValue = lifetimeValue >= averageLtv * 1.5;
  const isLowValue = lifetimeValue < averageLtv * 0.5;

  return (
    <div
      style={{
        background: THEME.surface,
        borderRadius: 16,
        padding: 20,
        border: `1px solid ${isHighValue ? THEME.success : THEME.accent}`,
        boxShadow: isHighValue
          ? `0 4px 16px rgba(16,185,129,0.15)`
          : "0 2px 8px rgba(0,0,0,0.04)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Accent stripe for high-value */}
      {isHighValue && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 4,
            background: `linear-gradient(90deg, ${THEME.success} 0%, ${THEME.info} 100%)`,
          }}
        />
      )}

      {/* Header: name, email, segment, LTV */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
        <div style={{ maxWidth: "60%" }}>
          <div style={{ fontSize: 16, fontWeight: 600, color: THEME.primary, marginBottom: 4 }}>
            {fullName}
          </div>
          <div style={{ fontSize: 13, color: THEME.gray }}>{email}</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Badge tone={segmentTone(segment)}>{segmentLabel(segment)}</Badge>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 11, color: THEME.gray, marginBottom: 2 }}>Lifetime Value</div>
            <div
              style={{
                fontSize: 18,
                fontWeight: 700,
                color: isHighValue ? THEME.success : isLowValue ? THEME.gray : THEME.primary,
              }}
            >
              {formatCurrency(lifetimeValue)}
            </div>
          </div>
        </div>
      </div>

      {/* Metrics row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <MetricChip
          icon={OrderIcon}
          label="Orders"
          value={totalOrders}
        />
        <MetricChip
          label="Total Spent"
          value={formatCurrency(totalSpent)}
        />
        <MetricChip
          label="Avg. Order"
          value={formatCurrency(aov)}
        />
        <MetricChip
          icon={CalendarIcon}
          label="Last Purchase"
          value={
            daysSinceLast === null || daysSinceLast === undefined
              ? "N/A"
              : daysSinceLast === 0
              ? "Today"
              : `${daysSinceLast}d ago`
          }
        />
      </div>

      {/* View details button */}
      {onViewDetails && customer.id && (
        <Link to={buildShopifyUrl(`/customers/${customer.id}`)} style={{ textDecoration: 'none' }}>
          <Button size="slim">
            View Details
          </Button>
        </Link>
      )}
    </div>
  );
}

function MetricChip({ icon, label, value }) {
  return (
    <div
      style={{
        background: THEME.background,
        borderRadius: 10,
        padding: "10px 12px",
        textAlign: "center",
      }}
    >
      {icon && (
        <div style={{ marginBottom: 4 }}>
          <Icon source={icon} tone="subdued" />
        </div>
      )}
      <div style={{ fontSize: 11, color: THEME.gray, marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 600, color: THEME.primary }}>{value}</div>
    </div>
  );
}

function CustomerListOverview() {
  // All hooks must run unconditionally (React rules of hooks).
  const [customers, setCustomers] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [nextUrl, setNextUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [modalActive, setModalActive] = useState(false);

  async function fetchPage(targetPage, append) {
    // Skip the API call entirely when REVIEWER_MODE is active.
    if (REVIEWER_MODE) return;
    try {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      const response = await api.get("/analytics/customer/customers/", {
        params: { page: targetPage },
      });

      const data = response.data;
      setCount(data.count || 0);
      setNextUrl(data.next || null);

      if (append) {
        setCustomers((prev) => [...prev, ...(data.results || [])]);
      } else {
        setCustomers(data.results || []);
      }

      setPage(targetPage);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    if (REVIEWER_MODE) {
      setLoading(false);
      return;
    }
    fetchPage(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasCustomers = customers.length > 0;
  const hasMore = Boolean(nextUrl);

  const segmentStats = useMemo(() => {
    const map = {};
    customers.forEach((c) => {
      const segment = c.customer_segment || "unknown";
      if (!map[segment]) map[segment] = { segment, count: 0 };
      map[segment].count += 1;
    });
    return Object.values(map)
      .sort((a, b) => b.count - a.count)
      .map((entry) => ({
        ...entry,
        label: segmentLabel(entry.segment),
      }));
  }, [customers]);

  const averageLtvLoaded = useMemo(() => {
    if (!hasCustomers) return 0;
    const sum = customers.reduce((acc, c) => {
      const lv = c.lifetime_value !== undefined ? Number(c.lifetime_value) || 0 : 0;
      return acc + lv;
    }, 0);
    return sum / customers.length;
  }, [customers, hasCustomers]);

  const totalSpendLoaded = useMemo(() => {
    if (!hasCustomers) return 0;
    return customers.reduce((acc, c) => {
      const t = c.total_spent !== undefined ? Number(c.total_spent) || 0 : 0;
      return acc + t;
    }, 0);
  }, [customers, hasCustomers]);

  const toggleModal = () => setModalActive(!modalActive);

  // Guard — hooks have already run unconditionally above.
  if (REVIEWER_MODE) {
    return (
      <Page title="Customer list disabled">
        <Layout>
          <Layout.Section>
            <div style={{ padding: 24, background: "white", borderRadius: 12, border: "1px solid #eee" }}>
              <Text as="p">
                The customer list is disabled for this scoped submission (PCD-free build).
              </Text>
              <div style={{ marginTop: 16 }}>
                <Link to="/"><Button primary>Return to Store Dashboard</Button></Link>
              </div>
            </div>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  return (
    <div style={{ background: THEME.background, borderRadius: 20, padding: 28 }}>
      {/* Header */}
      <div
        style={{
          background: `linear-gradient(135deg, ${THEME.primary} 0%, ${THEME.secondary} 100%)`,
          borderRadius: 16,
          padding: "24px 28px",
          marginBottom: 24,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -50,
            right: -50,
            width: 150,
            height: 150,
            background: "rgba(255,255,255,0.1)",
            borderRadius: "50%",
          }}
        />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: THEME.surface }}>
              Customer List
            </h2>
            <p style={{ margin: "10px 0 0", fontSize: 14, color: "rgba(255,255,255,0.85)" }}>
              Browse individual customers with their segment, spend, and lifetime value
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Badge tone="info">{count} customers</Badge>
            {page > 1 && (
              <span style={{ fontSize: 12, color: "rgba(255,255,255,0.7)" }}>Page {page}</span>
            )}
            <div
              onClick={toggleModal}
              style={{
                cursor: "pointer",
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "rgba(255,255,255,0.15)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon source={InfoIcon} tone="base" />
            </div>
          </div>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <Box paddingBlockStart="400">
          <SkeletonBodyText lines={6} />
        </Box>
      )}

      {/* Error */}
      {!loading && error && (
        <div
          style={{
            background: `${THEME.danger}15`,
            border: `1px solid ${THEME.danger}`,
            borderRadius: 12,
            padding: 16,
          }}
        >
          <Text as="p" tone="critical">
            Couldn't load customers. Please try again later.
          </Text>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Metrics + Segment Chart */}
          {hasCustomers && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 24,
                marginBottom: 24,
              }}
            >
              {/* KPI Cards */}
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <MetricCard
                  icon={PersonIcon}
                  label="Loaded Customers"
                  value={customers.length}
                  description="Currently loaded in this view"
                  emphasis
                />
                <MetricCard
                  label="Avg. Lifetime Value"
                  value={formatCurrency(averageLtvLoaded)}
                  description="Average LTV across loaded customers"
                />
                <MetricCard
                  label="Total Spend"
                  value={formatCurrency(totalSpendLoaded)}
                  description="Combined spend of loaded customers"
                />
              </div>

              {/* Segment Distribution Chart */}
              <div
                style={{
                  background: THEME.surface,
                  borderRadius: 16,
                  padding: 20,
                  border: `1px solid ${THEME.accent}`,
                }}
              >
                <div style={{ marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: THEME.primary }}>
                    Segment Distribution
                  </h3>
                  <p style={{ margin: "8px 0 0", fontSize: 13, color: THEME.gray }}>
                    How loaded customers are distributed across segments
                  </p>
                </div>

                {segmentStats.length > 0 ? (
                  <div style={{ height: 200 }}>
                    <ResponsiveContainer>
                      <BarChart data={segmentStats} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: THEME.gray }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: THEME.gray }}
                          tickLine={false}
                          axisLine={false}
                          allowDecimals={false}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar dataKey="count" name="Customers" radius={[8, 8, 0, 0]}>
                          {segmentStats.map((entry) => (
                            <Cell
                              key={entry.segment}
                              fill={SEGMENT_COLORS[entry.segment] || SEGMENT_COLORS.unknown}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div
                    style={{
                      background: THEME.background,
                      borderRadius: 12,
                      padding: 24,
                      textAlign: "center",
                    }}
                  >
                    <Text as="p" variant="bodySm" tone="subdued">
                      No segment data yet. As customers are tagged, the distribution will appear here.
                    </Text>
                  </div>
                )}

                {/* Legend */}
                {segmentStats.length > 0 && (
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 12,
                      marginTop: 12,
                      paddingTop: 12,
                      borderTop: `1px solid ${THEME.accent}`,
                    }}
                  >
                    {segmentStats.map((entry) => (
                      <div key={entry.segment} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <div
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 3,
                            background: SEGMENT_COLORS[entry.segment] || SEGMENT_COLORS.unknown,
                          }}
                        />
                        <span style={{ fontSize: 12, color: THEME.gray }}>
                          {entry.label} ({entry.count})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Customer Cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {!hasCustomers && (
              <div
                style={{
                  background: THEME.surface,
                  borderRadius: 16,
                  padding: 32,
                  textAlign: "center",
                  border: `1px solid ${THEME.accent}`,
                }}
              >
                <Icon source={PersonIcon} tone="subdued" />
                <p style={{ margin: "12px 0 0", color: THEME.gray }}>
                  No customers found yet. Once your store collects orders, customers will appear here.
                </p>
              </div>
            )}

            {hasCustomers &&
              customers.map((customer, index) => (
                <CustomerCard
                  key={customer.id || customer.shopify_customer_id || index}
                  customer={customer}
                  averageLtv={averageLtvLoaded}
                  onViewDetails
                />
              ))}
          </div>

          {/* Load More */}
          {hasMore && (
            <div style={{ display: "flex", justifyContent: "center", marginTop: 24 }}>
              <Button onClick={() => fetchPage(page + 1, true)} loading={loadingMore}>
                Load More Customers
              </Button>
            </div>
          )}

          {/* Insight Box */}
          <div
            style={{
              marginTop: 24,
              background: `linear-gradient(135deg, ${THEME.accent}40 0%, ${THEME.background} 100%)`,
              borderRadius: 16,
              padding: 20,
              border: `1px solid ${THEME.accent}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: THEME.primary,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <span style={{ color: THEME.surface, fontSize: 16 }}>💡</span>
              </div>
              <div>
                <div style={{ fontWeight: 600, color: THEME.primary, marginBottom: 4 }}>
                  Pro Tip
                </div>
                <div style={{ fontSize: 14, color: THEME.gray, lineHeight: 1.5 }}>
                  Use this list to spot high-value customers (high lifetime value and spend) and
                  low-engagement ones. Combine with segment and CLV panels to decide which customers
                  should get VIP treatment vs. reactivation campaigns.
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Modal */}
      {modalActive && (
        <Modal open={modalActive} onClose={toggleModal} title="Customer List Overview">
          <Modal.Section>
            <Text variant="bodyMd" tone="subdued">
              The Customer List Overview allows you to analyze customer data, view their lifetime
              value (LTV), total spend, and segmentation. Use this to identify high-value customers,
              improve engagement strategies, and target low-engagement or at-risk customers for
              reactivation.
            </Text>
          </Modal.Section>
        </Modal>
      )}
    </div>
  );
}

export default CustomerListOverview;
