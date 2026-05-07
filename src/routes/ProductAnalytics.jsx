// src/routes/ProductAnalytics.jsx
import React, { useState } from "react";
import { Box, Text, InlineStack, Icon, Button } from "@shopify/polaris";
import { useNavigate, Link } from "react-router-dom";
import { buildShopifyUrl } from "../lib/navigation";
import {
  PackageIcon,
  ChartVerticalFilledIcon,
  CashDollarFilledIcon,
  ChartHistogramGrowthIcon,
  StarFilledIcon,
  HomeIcon,
  ArrowLeftIcon,
} from "@shopify/polaris-icons";
import ProductPerformanceOverview from "../components/products/ProductPerformanceOverview";
import ProductPriceAnalysisOverview from "../components/products/ProductPriceAnalysisOverview";
import ProductSalesTrendsOverview from "../components/products/ProductSalesTrendsOverview";
import ProductTiersOverview from "../components/products/ProductTiersOverview";
import DashboardHeader from "../components/shared/DashboardHeader";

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

// Supported product analytics panels — all backed by enabled endpoints.
// Bundles and Conversion removed for submission (behavior/session-derived risk).
const PANELS = [
  {
    id: "performance",
    label: "Performance",
    icon: ChartVerticalFilledIcon,
    description: "Analyze product categories",
  },
  {
    id: "price",
    label: "Price Analysis",
    icon: CashDollarFilledIcon,
    description: "Revenue by price tiers",
  },
  {
    id: "trends",
    label: "Sales Trends",
    icon: ChartHistogramGrowthIcon,
    description: "Revenue and units by product over time",
  },
  {
    id: "tiers",
    label: "Product Tiers",
    icon: StarFilledIcon,
    description: "Gold, Silver, Bronze rankings",
  },
];

function NavigationCard({ title, description, url, icon }) {
  return (
    <Link
      to={buildShopifyUrl(url)}
      style={{
        display: "block",
        textDecoration: "none",
        color: "inherit",
        padding: "20px",
        borderRadius: "12px",
        background: "linear-gradient(135deg, #FFFFFF 0%, #FCF5EE 100%)",
        border: `1px solid ${THEME.accent}`,
        cursor: "pointer",
        transition: "all 0.3s ease",
        boxShadow: "0 2px 8px rgba(133, 14, 53, 0.06)",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-2px)";
        e.currentTarget.style.boxShadow = `0 8px 24px rgba(133, 14, 53, 0.12)`;
        e.currentTarget.style.borderColor = THEME.secondary;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "0 2px 8px rgba(133, 14, 53, 0.06)";
        e.currentTarget.style.borderColor = THEME.accent;
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
        <div
          style={{
            width: "40px",
            height: "40px",
            borderRadius: "10px",
            background: `linear-gradient(135deg, ${THEME.accent} 0%, ${THEME.secondary}40 100%)`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Icon source={icon} tone="base" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p
            style={{
              margin: 0,
              fontSize: "15px",
              fontWeight: "600",
              color: "#1a1a1a",
              lineHeight: "1.3",
            }}
          >
            {title}
          </p>
          <p
            style={{
              margin: "4px 0 0 0",
              fontSize: "13px",
              color: "#666",
              lineHeight: "1.4",
            }}
          >
            {description}
          </p>
        </div>
      </div>
      <p
        style={{
          margin: "14px 0 0 0",
          fontSize: "13px",
          fontWeight: "500",
          color: THEME.primary,
        }}
      >
        View analytics →
      </p>
    </Link>
  );
}

function PanelButton({ panel, isActive, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        padding: "10px 16px",
        borderRadius: "8px",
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
        fontSize: "13px",
        boxShadow: isActive ? `0 4px 12px rgba(133, 14, 53, 0.25)` : "none",
      }}
      onMouseEnter={(e) => {
        if (!isActive) {
          e.currentTarget.style.background = THEME.background;
          e.currentTarget.style.borderColor = THEME.secondary;
        }
      }}
      onMouseLeave={(e) => {
        if (!isActive) {
          e.currentTarget.style.background = THEME.surface;
          e.currentTarget.style.borderColor = THEME.accent;
        }
      }}
    >
      <Icon source={panel.icon} tone={isActive ? "inherit" : "base"} />
      <span>{panel.label}</span>
    </button>
  );
}

function ProductAnalytics() {
  const navigate = useNavigate();
  const [activePanel, setActivePanel] = useState("performance");

  const renderActivePanel = () => {
    switch (activePanel) {
      case "performance":
        return <ProductPerformanceOverview />;
      case "price":
        return <ProductPriceAnalysisOverview />;
      case "trends":
        return <ProductSalesTrendsOverview />;
      case "tiers":
        return <ProductTiersOverview />;
      default:
        return <ProductPerformanceOverview />;
    }
  };

  return (
    <Box
      padding="600"
      style={{
        background: `linear-gradient(180deg, ${THEME.background} 0%, #FFFFFF 100%)`,
        minHeight: "100vh",
      }}
    >
      {/* Back Button */}
      <div style={{ marginBottom: "20px" }}>
        <Button
          icon={ArrowLeftIcon}
          onClick={() => navigate(buildShopifyUrl("/"))}
          variant="plain"
        >
          Back to Store Analytics
        </Button>
      </div>

      {/* Header */}
      <DashboardHeader
        title="Product Analytics"
        subtitle="Analyze product performance, discover opportunities, and optimize your catalog"
        icon={<Icon source={ChartVerticalFilledIcon} tone="inherit" />}
      />
      {/* Navigation Cards */}
      <Box paddingBlockEnd="500">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "16px",
          }}
        >
          <NavigationCard
            title="Store Overview"
            description="Revenue, orders, and sales trends"
            url="/"
            icon={HomeIcon}
          />
          {/* Customer Analytics card removed for scoped submission (PCD-free). */}
        </div>
      </Box>

      {/* Panel Switcher */}
      <div
        style={{
          padding: "24px",
          borderRadius: "12px",
          background: THEME.surface,
          border: `1px solid ${THEME.accent}`,
          boxShadow: "0 4px 16px rgba(133, 14, 53, 0.06)",
        }}
      >
        <div style={{ marginBottom: "20px" }}>
          <h2
            style={{
              margin: "0 0 4px 0",
              fontSize: "18px",
              fontWeight: "600",
              color: THEME.primary,
            }}
          >
            Product Views
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "#666" }}>
            Switch between different product analytics views
          </p>
        </div>

        {/* Panel Buttons */}
        <div style={{ marginBottom: "20px" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "10px",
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
        </div>

        {/* Active Panel Description */}
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "8px",
            background: `linear-gradient(135deg, ${THEME.background} 0%, ${THEME.accent}30 100%)`,
            borderLeft: `4px solid ${THEME.secondary}`,
            marginBottom: "24px",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "14px",
              fontWeight: "500",
              color: THEME.primary,
            }}
          >
            {PANELS.find((p) => p.id === activePanel)?.description}
          </p>
        </div>

        {/* Panel Content */}
        <div>{renderActivePanel()}</div>
      </div>
    </Box>
  );
}

export default ProductAnalytics;
