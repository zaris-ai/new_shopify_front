// src/pages/StoreAnalytics.jsx
import {
  Box,
  Icon,
  InlineStack,
  SkeletonDisplayText,
  Text,
} from "@shopify/polaris";
import {
  ChartVerticalFilledIcon,
  OrderIcon,
  ProductIcon,
  ChartHistogramGrowthIcon,
} from "@shopify/polaris-icons";
import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import SalesTrendsOverview from "../components/store/SalesTrendsOverview";
import IntentCardsOverview from "../components/store/IntentCardsOverview";
import InsightFeedbackCard, { shouldShowFeedback } from "../components/store/InsightFeedbackCard";
import Heading from "../components/store/Heading";
import { api, getShopDomain } from "../lib/apiClient";
import { buildShopifyUrl } from "../lib/navigation";
import "../styles/global.css";

// Only the one panel that maps to a supported, enabled endpoint.
const PANELS = [
  { id: "trends", label: "Sales Trends", icon: ChartHistogramGrowthIcon },
];

// Navigation card component
function NavigationCard({ title, description, url, icon: IconComponent, accentColor }) {
  return (
    <Link
      to={buildShopifyUrl(url)}
      style={{
        display: "block",
        textDecoration: "none",
        color: "inherit",
        background: "white",
        borderRadius: "16px",
        padding: "24px",
        border: "1px solid #eee",
        transition: "all 0.3s ease",
        cursor: "pointer",
        position: "relative",
        overflow: "hidden",
        boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.boxShadow = "0 8px 24px rgba(133, 14, 53, 0.12)";
        e.currentTarget.style.borderColor = accentColor;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.04)";
        e.currentTarget.style.borderColor = "#eee";
      }}
    >
      {/* Accent bar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "4px",
          background: `linear-gradient(90deg, ${accentColor}, ${accentColor}88)`,
        }}
      />

      <div style={{ display: "flex", alignItems: "flex-start", gap: "16px", paddingTop: "8px" }}>
        <div
          style={{
            width: "56px",
            height: "56px",
            borderRadius: "12px",
            background: `${accentColor}15`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Icon source={IconComponent} tone="base" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={{ 
            margin: "0 0 8px 0", 
            fontSize: "16px", 
            fontWeight: "600",
            color: "#1a1a1a",
          }}>
            {title}
          </h3>
          <p style={{ 
            margin: "0 0 16px 0", 
            fontSize: "14px", 
            color: "#666",
            lineHeight: "1.5",
          }}>
            {description}
          </p>
          <span
            style={{
              display: "inline-block",
              padding: "8px 16px",
              fontSize: "13px",
              fontWeight: "600",
              color: "white",
              background: `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)`,
              borderRadius: "8px",
              textDecoration: "none",
            }}
          >
            View analytics →
          </span>
        </div>
      </div>
    </Link>
  );
}

// Panel button component
function PanelButton({ panel, isActive, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`panel-button ${isActive ? "active" : ""}`}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        padding: "10px 16px",
        border: "none",
        borderRadius: "var(--radius-md)",
        background: isActive
          ? "linear-gradient(135deg, var(--color-primary), var(--color-secondary))"
          : "transparent",
        color: isActive ? "white" : "var(--color-text-secondary)",
        fontWeight: isActive ? "600" : "500",
        fontSize: "14px",
        cursor: "pointer",
        transition: "all 0.2s ease",
        whiteSpace: "nowrap",
      }}
      onMouseEnter={(e) => {
        if (!isActive) {
          e.currentTarget.style.background = "var(--color-accent-light)";
          e.currentTarget.style.color = "var(--color-primary)";
        }
      }}
      onMouseLeave={(e) => {
        if (!isActive) {
          e.currentTarget.style.background = "transparent";
          e.currentTarget.style.color = "var(--color-text-secondary)";
        }
      }}
    >
      <Icon source={panel.icon} />
      <span>{panel.label}</span>
    </button>
  );
}

function StoreAnalytics() {
  const [activePanel, setActivePanel] = useState("trends");
  const [selectedDays, setSelectedDays] = useState(30);
  const [intentCards, setIntentCards] = useState([]);
  // Feedback state
  const shopDomain = getShopDomain();
  const storageScope = shopDomain || "default-shop";
  const [valueMoment, setValueMoment] = useState(false);
  const [feedbackDismissed, setFeedbackDismissed] = useState(false);
  const dwellTimerRef = useRef(null);
  const [dashboardStats, setDashboardStats] = useState({
    totalRevenue: null,
    totalOrders: null,
    totalUnits: null,
    avgOrderValue: null,
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchDashboardOverview() {
      try {
        setStatsLoading(true);
        setStatsError(null);

        // Endpoint: GET /analytics/store/dashboard/overview/?days=N
        // Passing selectedDays keeps intent cards aligned with the Sales Trends period.
        const resp = await api.get("/analytics/store/dashboard/overview/", {
          params: { days: selectedDays },
        });

        if (!cancelled) {
          const d = resp?.data ?? {};
          setDashboardStats({
            totalRevenue:  d.sales?.total_revenue        ?? 0,
            totalOrders:   d.sales?.total_orders         ?? 0,
            totalUnits:    d.sales?.total_units          ?? 0,
            avgOrderValue: d.sales?.average_order_value  ?? 0,
          });
          const cards = Array.isArray(d.intent_cards) ? d.intent_cards : [];
          setIntentCards(cards);
        }
      } catch (err) {
        console.error("Failed to fetch dashboard overview:", err);
        if (!cancelled) {
          setStatsError(
            err?.response?.status === 404
              ? "Dashboard overview endpoint not found (404). Check backend deployment."
              : "Could not load store summary. Please refresh."
          );
          setIntentCards([]);
        }
      } finally {
        if (!cancelled) setStatsLoading(false);
      }
    }

    fetchDashboardOverview();
    return () => { cancelled = true; };
  }, [selectedDays]);

  // ── 20-second dwell timer ─────────────────────────────────────────────────
  // Start timer when non-neutral cards are loaded. Fire value moment if the
  // user is still on the page 20 seconds later. Clear on cards change.
  const hasNonNeutralCards = intentCards.some((c) => c.severity !== "neutral");

  useEffect(() => {
    if (dwellTimerRef.current) clearTimeout(dwellTimerRef.current);
    if (!hasNonNeutralCards) return;
    dwellTimerRef.current = setTimeout(() => {
      setValueMoment(true);
    }, 20_000);
    return () => clearTimeout(dwellTimerRef.current);
  }, [intentCards]); // eslint-disable-line react-hooks/exhaustive-deps

  // Helper: trigger value moment immediately (e.g., card expand/click)
  function handleValueMoment() {
    setValueMoment(true);
    if (dwellTimerRef.current) clearTimeout(dwellTimerRef.current);
  }

  // Decide whether to show feedback card
  const showFeedback =
    hasNonNeutralCards &&
    valueMoment &&
    !feedbackDismissed &&
    shouldShowFeedback(storageScope);

  const formatCurrency = (value) => {
    const num = Number(value) || 0;
    if (num >= 1000000) return "$" + (num / 1000000).toFixed(1) + "M";
    if (num >= 1000) return "$" + (num / 1000).toFixed(1) + "K";
    return "$" + num.toFixed(0);
  };

  const formatNumber = (value) => {
    const num = Number(value) || 0;
    if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
    if (num >= 1000) return (num / 1000).toFixed(1) + "K";
    return num.toLocaleString();
  };

  const renderActivePanel = () => {
    // Only Sales Trends is backed by a supported endpoint.
    return <SalesTrendsOverview selectedDays={selectedDays} onDaysChange={setSelectedDays} />;
  };

  return (
    <div
      className="store-analytics-page"
      style={{
        minHeight: "100vh",
        background: "var(--color-background)",
        padding: "var(--spacing-xl)",
      }}
    >
      <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
        {/* Header Section */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <Heading />
        </div>

        {/* Quick Navigation Cards */}
        <div style={{ 
          display: "grid", 
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", 
          gap: "20px",
          marginTop: "32px",
          marginBottom: "32px",
        }}>
          {/* Customer analytics removed for scoped submission (PCD-free). */}
          <NavigationCard
            title="Product Analytics"
            description="Track top performers, sales trends, and price analysis"
            url="/products"
            icon={ProductIcon}
            accentColor="#EE6983"
          />
          {/* Real-time pixel tracking removed for scoped submission. */}
        </div>

        {/* Main Analytics Section */}
        <div
          style={{
            background: "white",
            borderRadius: "var(--radius-xl)",
            border: "1px solid var(--color-border)",
            overflow: "hidden",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          {/* Section Header */}
          <div
            style={{
              padding: "var(--spacing-lg) var(--spacing-xl)",
              borderBottom: "1px solid var(--color-border)",
              background: "linear-gradient(135deg, rgba(133, 14, 53, 0.02), rgba(238, 105, 131, 0.02))",
            }}
          >
            <InlineStack align="space-between" blockAlign="center" wrap={false}>
              <Box>
                <InlineStack gap="400" blockAlign="center">
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "var(--radius-md)",
                      background: "linear-gradient(135deg, var(--color-primary), var(--color-secondary))",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon source={ChartVerticalFilledIcon} tone="text-inverse" />
                  </div>
                  <Box>
                    <Text as="h2" variant="headingLg" fontWeight="bold">
                      Store Performance
                    </Text>
                    <div style={{ marginTop: '6px' }}>
                      <Text as="p" variant="bodySm" tone="subdued">
                        Sales performance, trends, and key metrics
                      </Text>
                    </div>
                  </Box>
                </InlineStack>
              </Box>

              {/* Panel Tabs */}
              <div
                style={{
                  display: "flex",
                  gap: "4px",
                  padding: "4px",
                  background: "var(--color-background)",
                  borderRadius: "var(--radius-lg)",
                }}
              >
                {PANELS.map((panel) => (
                  <PanelButton
                    key={panel.id}
                    panel={panel}
                    isActive={activePanel === panel.id}
                    onClick={() => setActivePanel(panel.id)}
                  />
                ))}
              </div>
            </InlineStack>
          </div>

          {/* Panel Content */}
          <div
            style={{
              padding: "24px",
              minHeight: "600px",
              background: "var(--color-background)",
            }}
          >
            {/* Insight Pulse — shown only when cards are available */}
            {intentCards.length > 0 && (
              <div style={{ marginBottom: "24px" }}>
                <IntentCardsOverview
                  cards={intentCards}
                  selectedDays={selectedDays}
                  onValueMoment={handleValueMoment}
                />
                {showFeedback && (
                  <div style={{ marginTop: "16px" }}>
                    <InsightFeedbackCard
                      shopDomain={shopDomain}
                      onDismiss={() => setFeedbackDismissed(true)}
                    />
                  </div>
                )}
              </div>
            )}
            <div
              key={activePanel}
              className="panel-content"
              style={{
                animation: "fadeIn 0.3s ease-out",
              }}
            >
              {renderActivePanel()}
            </div>
          </div>
        </div>

        {/* Footer Stats Summary */}
        <div style={{ marginTop: "32px" }}>
          {statsError ? (
            <div
              style={{
                padding: "16px 20px",
                borderRadius: "12px",
                background: "#fff5f5",
                border: "1px solid #fecaca",
                color: "#991b1b",
                fontSize: "14px",
              }}
            >
              ⚠️ {statsError}
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "16px",
              }}
            >
              {[
                {
                  label: `Revenue (last ${selectedDays} days)`,
                  value: statsLoading ? null : formatCurrency(dashboardStats.totalRevenue),
                  icon: OrderIcon,
                  color: "#850E35",
                },
                {
                  label: `Orders (last ${selectedDays} days)`,
                  value: statsLoading ? null : formatNumber(dashboardStats.totalOrders),
                  icon: ChartVerticalFilledIcon,
                  color: "#EE6983",
                },
                {
                  label: "Units Sold",
                  value: statsLoading ? null : formatNumber(dashboardStats.totalUnits),
                  icon: ProductIcon,
                  color: "#10B981",
                },
                {
                  label: "Avg Order Value",
                  value: statsLoading ? null : formatCurrency(dashboardStats.avgOrderValue),
                  icon: ChartHistogramGrowthIcon,
                  color: "#7C3AED",
                },
              ].map((stat, index) => (
                <div
                  key={index}
                  style={{
                    background: "white",
                    borderRadius: "12px",
                    padding: "20px",
                    border: "1px solid #eee",
                    display: "flex",
                    alignItems: "center",
                    gap: "16px",
                  }}
                >
                  <div
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "10px",
                      background: `${stat.color}15`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon source={stat.icon} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: "13px", color: "#666" }}>
                      {stat.label}
                    </p>
                    {statsLoading ? (
                      <div style={{ marginTop: "6px", width: "60px" }}>
                        <SkeletonDisplayText size="small" />
                      </div>
                    ) : (
                      <p style={{ margin: "4px 0 0 0", fontSize: "18px", fontWeight: "600", color: "#1a1a1a" }}>
                        {stat.value}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default StoreAnalytics;
