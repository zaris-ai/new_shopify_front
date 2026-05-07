import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Box,
  Text,
  Badge,
  SkeletonBodyText,
  Icon,
  Button,
  Page,
  Layout,
} from "@shopify/polaris";
import { REVIEWER_MODE } from "../lib/featureFlags";
import {
  PersonIcon,
  OrderIcon,
  CalendarIcon,
  StarIcon,
  ChartVerticalIcon,
  ClockIcon,
  ArrowLeftIcon,
} from "@shopify/polaris-icons";
import { api } from "../lib/apiClient";
import { buildShopifyUrl } from "../lib/navigation";
import CustomerRecommendationsOverview from "../components/customers/customerDetails/CustomerRecommendationsOverview";
import CustomerTrendingOverview from "../components/customers/customerDetails/CustomerTrendingOverview";
import CustomerPurchaseHistoryOverview from "../components/customers/customerDetails/CustomerPurchaseHistoryOverview";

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

const PANELS = [
  { id: "recommendations", label: "Recommendations", icon: StarIcon },
  { id: "trending", label: "Trending", icon: ChartVerticalIcon },
  { id: "history", label: "Purchase History", icon: ClockIcon },
];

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

function MetricCard({ icon, label, value, emphasis }) {
  return (
    <div
      style={{
        background: emphasis
          ? `linear-gradient(135deg, ${THEME.primary} 0%, ${THEME.secondary} 100%)`
          : THEME.surface,
        borderRadius: 14,
        padding: "16px 20px",
        minWidth: 140,
        flex: "1 1 140px",
        boxShadow: emphasis
          ? "0 4px 16px rgba(133,14,53,0.2)"
          : "0 2px 8px rgba(0,0,0,0.05)",
        border: emphasis ? "none" : `1px solid ${THEME.accent}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        {icon && (
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 7,
              background: emphasis ? "rgba(255,255,255,0.2)" : THEME.background,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon source={icon} tone="base" />
          </div>
        )}
        <span
          style={{
            fontSize: 12,
            color: emphasis ? "rgba(255,255,255,0.85)" : THEME.gray,
            fontWeight: 500,
          }}
        >
          {label}
        </span>
      </div>
      <div
        style={{
          fontSize: 22,
          fontWeight: 700,
          color: emphasis ? THEME.surface : THEME.primary,
        }}
      >
        {value}
      </div>
    </div>
  );
}

function PanelButton({ panel, active, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "10px 18px",
        borderRadius: 10,
        border: "none",
        background: active
          ? `linear-gradient(135deg, ${THEME.primary} 0%, ${THEME.secondary} 100%)`
          : THEME.surface,
        color: active ? THEME.surface : THEME.primary,
        fontWeight: 600,
        fontSize: 14,
        cursor: "pointer",
        boxShadow: active
          ? "0 4px 12px rgba(133,14,53,0.25)"
          : "0 2px 6px rgba(0,0,0,0.06)",
        transition: "all 0.2s ease",
      }}
    >
      <Icon source={panel.icon} tone={active ? "base" : "base"} />
      {panel.label}
    </button>
  );
}

function CustomerDetail() {
  // All hooks must run unconditionally (React rules of hooks).
  const { customerId } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activePanel, setActivePanel] = useState("recommendations");

  useEffect(() => {
    // Skip the API call entirely when REVIEWER_MODE is active.
    if (REVIEWER_MODE) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchCustomer() {
      try {
        setLoading(true);
        const response = await api.get(
          `/analytics/customer/customers/${customerId}/`
        );
        if (!cancelled) {
          setCustomer(response.data);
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

    fetchCustomer();

    return () => {
      cancelled = true;
    };
  }, [customerId]);

  // Guard renders a safe stub — hooks have already run unconditionally above.
  if (REVIEWER_MODE) {
    return (
      <Page title="Customer details disabled">
        <Layout>
          <Layout.Section>
            <div style={{ padding: 24, background: "white", borderRadius: 12, border: "1px solid #eee" }}>
              <Text as="p">
                Customer detail pages are disabled for this scoped submission (PCD-free build).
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

  if (loading) {
    return (
      <div style={{ background: THEME.background, minHeight: "100vh", padding: 24 }}>
        <Box padding="400">
          <SkeletonBodyText lines={6} />
        </Box>
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div style={{ background: THEME.background, minHeight: "100vh", padding: 24 }}>
        <div
          style={{
            background: `${THEME.danger}15`,
            border: `1px solid ${THEME.danger}`,
            borderRadius: 16,
            padding: 24,
          }}
        >
          <Text as="p" tone="critical">
            Couldn't load customer details. Please try again later.
          </Text>
        </div>
      </div>
    );
  }

  const fullName =
    [customer.first_name, customer.last_name].filter(Boolean).join(" ") ||
    "Unnamed Customer";
  const email = customer.email || "No email";
  const segment = customer.customer_segment || "unknown";
  const totalOrders = customer.total_orders || 0;
  const totalSpent =
    customer.total_spent !== undefined ? parseFloat(customer.total_spent) : 0;
  const aov =
    customer.average_order_value !== undefined
      ? parseFloat(customer.average_order_value)
      : 0;
  const lifetimeValue =
    customer.lifetime_value !== undefined ? customer.lifetime_value : 0;
  const daysSinceLast =
    customer.days_since_last_purchase !== undefined
      ? customer.days_since_last_purchase
      : null;

  const renderActivePanel = () => {
    switch (activePanel) {
      case "recommendations":
        return <CustomerRecommendationsOverview customerId={customerId} />;
      case "trending":
        return <CustomerTrendingOverview customerId={customerId} />;
      case "history":
        return <CustomerPurchaseHistoryOverview customerId={customerId} />;
      default:
        return <CustomerRecommendationsOverview customerId={customerId} />;
    }
  };

  return (
    <div style={{ background: THEME.background, minHeight: "100vh", padding: 24 }}>
      {/* Back Button */}
      <div style={{ marginBottom: 16 }}>
        <Button
          icon={ArrowLeftIcon}
          onClick={() => navigate(buildShopifyUrl("/customers"))}
        >
          Back to Customers
        </Button>
      </div>

      {/* Customer Header Card */}
      <div
        style={{
          background: `linear-gradient(135deg, ${THEME.primary} 0%, ${THEME.secondary} 100%)`,
          borderRadius: 20,
          padding: "28px 32px",
          marginBottom: 24,
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Decorative elements */}
        <div
          style={{
            position: "absolute",
            top: -60,
            right: -60,
            width: 180,
            height: 180,
            background: "rgba(255,255,255,0.1)",
            borderRadius: "50%",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -40,
            left: "20%",
            width: 120,
            height: 120,
            background: "rgba(255,255,255,0.05)",
            borderRadius: "50%",
          }}
        />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", position: "relative", zIndex: 1 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 8 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  background: "rgba(255,255,255,0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon source={PersonIcon} tone="base" />
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700, color: THEME.surface }}>
                  {fullName}
                </h1>
                <p style={{ margin: "4px 0 0", fontSize: 14, color: "rgba(255,255,255,0.85)" }}>
                  {email}
                </p>
              </div>
            </div>
          </div>

          <Badge tone={segmentTone(segment)}>{segmentLabel(segment)}</Badge>
        </div>

        {/* Metrics row */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 16,
            marginTop: 24,
            position: "relative",
            zIndex: 1,
          }}
        >
          <MetricCard
            icon={OrderIcon}
            label="Total Orders"
            value={totalOrders}
            emphasis
          />
          <MetricCard
            label="Total Spent"
            value={formatCurrency(totalSpent)}
          />
          <MetricCard
            label="Avg. Order Value"
            value={formatCurrency(aov)}
          />
          <MetricCard
            icon={StarIcon}
            label="Lifetime Value"
            value={formatCurrency(lifetimeValue)}
          />
          <MetricCard
            icon={CalendarIcon}
            label="Last Purchase"
            value={
              daysSinceLast === null
                ? "N/A"
                : daysSinceLast === 0
                ? "Today"
                : `${daysSinceLast}d ago`
            }
          />
        </div>
      </div>

      {/* Metadata Card */}
      <div
        style={{
          background: THEME.surface,
          borderRadius: 16,
          padding: 20,
          marginBottom: 24,
          border: `1px solid ${THEME.accent}`,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
          <div>
            <span style={{ fontSize: 12, color: THEME.gray }}>Shopify ID</span>
            <div style={{ fontSize: 14, fontWeight: 600, color: THEME.primary }}>
              {customer.shopify_customer_id}
            </div>
          </div>
          <div>
            <span style={{ fontSize: 12, color: THEME.gray }}>Created</span>
            <div style={{ fontSize: 14, fontWeight: 600, color: THEME.primary }}>
              {customer.created_at ? new Date(customer.created_at).toLocaleDateString() : "N/A"}
            </div>
          </div>
          <div>
            <span style={{ fontSize: 12, color: THEME.gray }}>Last Updated</span>
            <div style={{ fontSize: 14, fontWeight: 600, color: THEME.primary }}>
              {customer.updated_at ? new Date(customer.updated_at).toLocaleDateString() : "N/A"}
            </div>
          </div>
        </div>
      </div>

      {/* Panel Navigation */}
      <div
        style={{
          background: THEME.surface,
          borderRadius: 20,
          padding: 24,
          border: `1px solid ${THEME.accent}`,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: THEME.primary }}>
              Customer Views
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 14, color: THEME.gray }}>
              Product recommendations, segment trends, and purchase history
            </p>
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            {PANELS.map((panel) => (
              <PanelButton
                key={panel.id}
                panel={panel}
                active={activePanel === panel.id}
                onClick={() => setActivePanel(panel.id)}
              />
            ))}
          </div>
        </div>

        {/* Active Panel Content */}
        <div
          style={{
            background: THEME.background,
            borderRadius: 16,
            padding: 4,
          }}
        >
          {renderActivePanel()}
        </div>
      </div>
    </div>
  );
}

export default CustomerDetail;
