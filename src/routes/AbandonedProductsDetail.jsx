// src/routes/AbandonedProductsDetail.jsx
import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  Icon,
  InlineStack,
  SkeletonBodyText,
  Text,
  Badge,
} from "@shopify/polaris";
import {
  CartIcon,
  ArrowLeftIcon,
  ProductIcon,
  CashDollarIcon,
} from "@shopify/polaris-icons";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/apiClient";
import { buildShopifyUrl } from "../lib/navigation";
import "../styles/global.css";

const THEME = {
  primary: "#850E35",
  secondary: "#EE6983",
  accent: "#FFC4C4",
  background: "#FCF5EE",
  warning: "#F59E0B",
  success: "#10B981",
};

function formatCurrency(value) {
  const num = Number(value) || 0;
  return `$${num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function ProductDetailCard({ product, rank }) {
  const title = product.product_title || product.title || "Unknown Product";
  const count = product.abandoned_carts || product.abandoned_count || product.count || 0;
  const value = product.abandoned_value !== undefined 
    ? Number(product.abandoned_value) 
    : Number(product.value || 0);
  const avgValue = count > 0 ? value / count : 0;

  return (
    <div
      style={{
        background: "white",
        borderRadius: "16px",
        padding: "24px",
        border: "1px solid var(--color-border)",
        display: "flex",
        gap: "20px",
        alignItems: "flex-start",
      }}
    >
      <div
        style={{
          width: "48px",
          height: "48px",
          borderRadius: "12px",
          background: `linear-gradient(135deg, ${THEME.primary}, ${THEME.secondary})`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "20px",
          fontWeight: "700",
          color: "white",
          flexShrink: 0,
        }}
      >
        #{rank}
      </div>

      <div style={{ flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
          <div>
            <Text as="h3" variant="headingMd" fontWeight="semibold">
              {title}
            </Text>
            <div style={{ marginTop: "4px" }}>
              <Badge tone="warning">{count} abandoned carts</Badge>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "12px", color: THEME.gray }}>Total Lost Value</div>
            <div style={{ fontSize: "24px", fontWeight: "700", color: THEME.primary }}>
              {formatCurrency(value)}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: "12px",
            marginTop: "16px",
          }}
        >
          <div
            style={{
              padding: "12px",
              background: `${THEME.accent}20`,
              borderRadius: "8px",
            }}
          >
            <div style={{ fontSize: "12px", color: THEME.gray, marginBottom: "4px" }}>
              Abandonment Rate
            </div>
            <div style={{ fontSize: "18px", fontWeight: "600", color: THEME.primary }}>
              {count > 0 ? "High" : "Low"}
            </div>
          </div>
          <div
            style={{
              padding: "12px",
              background: `${THEME.accent}20`,
              borderRadius: "8px",
            }}
          >
            <div style={{ fontSize: "12px", color: THEME.gray, marginBottom: "4px" }}>
              Avg. Cart Value
            </div>
            <div style={{ fontSize: "18px", fontWeight: "600", color: THEME.primary }}>
              {formatCurrency(avgValue)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AbandonedProductsDetail() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [products, setProducts] = useState([]);
  const [days, setDays] = useState(30);

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);
        const response = await api.get("/analytics/store/sales/abandoned-carts/", {
          params: { days },
        });

        if (!cancelled) {
          const data = response.data || {};
          const topProducts = data.top_abandoned_products || [];
          setProducts(topProducts);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err);
          console.error("Failed to fetch abandoned products:", err);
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
  }, [days]);

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ marginBottom: "32px" }}>
        <Button
          icon={ArrowLeftIcon}
          onClick={() => navigate(buildShopifyUrl("/"))}
          variant="plain"
          size="large"
        >
          Back to Store Analytics
        </Button>

        <div style={{ marginTop: "20px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "20px" }}>
          <div>
            <InlineStack gap="300" blockAlign="center">
              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "16px",
                  background: `linear-gradient(135deg, ${THEME.primary}, ${THEME.secondary})`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon source={CartIcon} tone="text-inverse" />
              </div>
              <Box>
                <Text as="h1" variant="heading2xl" fontWeight="bold">
                  Top Abandoned Products
                </Text>
                <Text as="p" variant="bodyLg" tone="subdued">
                  Detailed view of products most frequently left in carts
                </Text>
              </Box>
            </InlineStack>
          </div>

          <div
            style={{
              padding: "4px",
              background: "var(--color-background)",
              borderRadius: "12px",
              display: "flex",
              gap: "4px",
            }}
          >
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                style={{
                  padding: "8px 16px",
                  border: "none",
                  borderRadius: "8px",
                  background: days === d
                    ? `linear-gradient(135deg, ${THEME.primary}, ${THEME.secondary})`
                    : "transparent",
                  color: days === d ? "white" : "var(--color-text-secondary)",
                  fontWeight: days === d ? "600" : "500",
                  fontSize: "14px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                {d} days
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      {loading && (
        <Box padding="600">
          <SkeletonBodyText lines={10} />
        </Box>
      )}

      {!loading && error && (
        <div
          style={{
            padding: "48px",
            textAlign: "center",
            background: `${THEME.primary}08`,
            borderRadius: "16px",
            border: `1px dashed ${THEME.primary}40`,
          }}
        >
          <Icon source={CartIcon} tone="critical" />
          <Text as="p" variant="bodyLg" tone="critical">
            Failed to load abandoned products data
          </Text>
        </div>
      )}

      {!loading && !error && (
        <>
          {products.length === 0 ? (
            <div
              style={{
                padding: "64px",
                textAlign: "center",
                background: "var(--color-background)",
                borderRadius: "16px",
                border: "1px dashed var(--color-border)",
              }}
            >
              <Icon source={ProductIcon} tone="subdued" />
              <Text as="p" variant="bodyLg" tone="subdued">
                No abandoned products found for this period
              </Text>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {products.map((product, index) => (
                <ProductDetailCard
                  key={index}
                  product={product}
                  rank={index + 1}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default AbandonedProductsDetail;
