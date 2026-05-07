import React, { useEffect, useState } from "react";
import {
  Box,
  Text,
  Badge,
  SkeletonBodyText,
  Button,
  Icon,
  Modal,
  InlineStack,
} from "@shopify/polaris";
import { StarIcon, ProductIcon, ExternalIcon, CheckIcon, EmailIcon } from "@shopify/polaris-icons";
import { api } from "../../../lib/apiClient";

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

function formatCurrency(value) {
  const num = Number(value) || 0;
  return `$${num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function ScoreBadge({ score }) {
  const getScoreColor = (s) => {
    if (s >= 8) return THEME.success;
    if (s >= 6) return THEME.info;
    return THEME.warning;
  };

  const color = getScoreColor(score);

  return (
    <div
      style={{
        background: `${color}20`,
        color: color,
        padding: "6px 12px",
        borderRadius: 8,
        fontSize: 13,
        fontWeight: 700,
        display: "flex",
        alignItems: "center",
        gap: 4,
      }}
    >
      <Icon source={StarIcon} tone="base" />
      {score}/10
    </div>
  );
}

function RecommendationCard({ item, index, onAddToCampaign, onViewProduct }) {
  const title = item.title || "Untitled Product";
  const price = item.price !== undefined ? item.price : null;
  const category = item.category || "Uncategorized";
  const score = item.recommendation_score || 0;
  const reason = item.reason || "Based on purchase patterns and customer behavior.";

  return (
    <div
      style={{
        background: THEME.surface,
        borderRadius: 16,
        padding: 20,
        border: `1px solid ${THEME.accent}`,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Rank indicator */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: 40,
          height: 40,
          background: `linear-gradient(135deg, ${THEME.primary} 0%, ${THEME.secondary} 100%)`,
          borderRadius: "0 0 16px 0",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: THEME.surface,
          fontWeight: 700,
          fontSize: 14,
        }}
      >
        #{index + 1}
      </div>

      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginLeft: 48 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 600, color: THEME.primary, marginBottom: 4 }}>
            {title}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Badge tone="info">{category}</Badge>
            {price !== null && (
              <span style={{ fontSize: 16, fontWeight: 700, color: THEME.secondary }}>
                {formatCurrency(price)}
              </span>
            )}
          </div>
        </div>

        <ScoreBadge score={score} />
      </div>

      {/* Reason */}
      <div
        style={{
          marginTop: 16,
          background: THEME.background,
          borderRadius: 12,
          padding: 16,
        }}
      >
        <div style={{ fontSize: 12, color: THEME.gray, marginBottom: 4 }}>
          Why this product?
        </div>
        <div style={{ fontSize: 14, color: THEME.primary, lineHeight: 1.5 }}>
          {reason}
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
        <Button size="slim" icon={ExternalIcon} onClick={() => onAddToCampaign(title)}>
          Add to Campaign
        </Button>
        <Button size="slim" plain icon={ProductIcon} onClick={onViewProduct}>
          View Product
        </Button>
      </div>
    </div>
  );
}

function CustomerRecommendationsOverview({ customerId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCampaignModal, setShowCampaignModal] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchRecommendations() {
      try {
        setLoading(true);
        const response = await api.get(
          `/analytics/customer/customers/${customerId}/recommendations/`,
          {
            params: { product_id: 513 },
          }
        );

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

    if (customerId) {
      fetchRecommendations();
    }

    return () => {
      cancelled = true;
    };
  }, [customerId]);

  const customer = data?.customer;
  const recommendations = data?.recommendations || [];
  const total = data?.total || recommendations.length;
  const hasRecs = recommendations.length > 0;

  return (
    <div style={{ background: THEME.background, borderRadius: 16, padding: 20 }}>
      {/* Header */}
      <div
        style={{
          background: THEME.surface,
          borderRadius: 16,
          padding: 20,
          marginBottom: 20,
          border: `1px solid ${THEME.accent}`,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: THEME.primary }}>
              Recommended Products
            </h3>
            <p style={{ margin: "8px 0 0", fontSize: 13, color: THEME.gray }}>
              Personalized suggestions based on behavior and similarity to other customers
            </p>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            {customer && (
              <Badge tone="info">Segment: {customer.segment || "unknown"}</Badge>
            )}
            <Badge tone={hasRecs ? "success" : "attention"}>
              {hasRecs ? `${total} recommendations` : "No recommendations"}
            </Badge>
          </div>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <Box paddingBlockStart="400">
          <SkeletonBodyText lines={4} />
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
            Couldn't load recommendations. Please try again later.
          </Text>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Empty State */}
          {!hasRecs && (
            <div
              style={{
                background: THEME.surface,
                borderRadius: 16,
                padding: 32,
                textAlign: "center",
                border: `1px solid ${THEME.accent}`,
              }}
            >
              <Icon source={StarIcon} tone="subdued" />
              <p style={{ margin: "12px 0 0", color: THEME.gray }}>
                No product recommendations for this customer yet. Once they browse and purchase more, tailored suggestions will appear here.
              </p>
            </div>
          )}

          {/* Recommendation Cards */}
          {hasRecs && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {recommendations.map((item, index) => (
                <RecommendationCard 
                  key={item.id || index} 
                  item={item} 
                  index={index}
                  onAddToCampaign={(productName) => {
                    setSelectedProduct(productName);
                    setShowCampaignModal(true);
                  }}
                  onViewProduct={() => setShowProductModal(true)}
                />
              ))}
            </div>
          )}

          {/* Insight Box */}
          <div
            style={{
              marginTop: 20,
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
                  Test these recommendations in a simple email flow or on-site widget. Track click-through and conversion to validate your strategy before rolling it out broadly.
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Add to Campaign Modal */}
      <Modal
        open={showCampaignModal}
        onClose={() => setShowCampaignModal(false)}
        title="Add to Campaign"
      >
        <Modal.Section>
          <div style={{ padding: "20px" }}>
            <div
              style={{
                width: "80px",
                height: "80px",
                margin: "0 auto 24px",
                borderRadius: "50%",
                background: `linear-gradient(135deg, ${THEME.primary}, ${THEME.secondary})`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                animation: "pulse 2s ease-in-out infinite",
              }}
            >
              <Icon source={EmailIcon} tone="text-inverse" />
            </div>
            
            <Text as="h3" variant="headingLg" alignment="center">
              Marketing Campaign Builder
            </Text>
            
            <Box paddingBlockStart="400">
              <Text as="p" variant="bodyMd" alignment="center" tone="subdued">
                This feature will add "{selectedProduct}" to your marketing campaign and help you create targeted email, SMS, or push notifications to promote this product to the right customers.
              </Text>
            </Box>

            <Box paddingBlockStart="500">
              <div
                style={{
                  background: `${THEME.accent}20`,
                  borderRadius: "12px",
                  padding: "16px",
                  border: `1px solid ${THEME.accent}`,
                }}
              >
                <InlineStack gap="200" blockAlign="center">
                  <Icon source={CheckIcon} tone="success" />
                  <Text as="p" variant="bodySm" fontWeight="semibold">
                    Coming Soon
                  </Text>
                </InlineStack>
                <Box paddingBlockStart="200">
                  <Text as="p" variant="bodySm" tone="subdued">
                    We're building an integrated campaign builder that will help you create, schedule, and track personalized marketing campaigns based on product recommendations.
                  </Text>
                </Box>
              </div>
            </Box>
          </div>
        </Modal.Section>
        <Modal.Section>
          <InlineStack align="end">
            <Button onClick={() => setShowCampaignModal(false)}>Got it</Button>
          </InlineStack>
        </Modal.Section>
      </Modal>

      {/* View Product Modal */}
      <Modal
        open={showProductModal}
        onClose={() => setShowProductModal(false)}
        title="View Product Details"
      >
        <Modal.Section>
          <div style={{ padding: "20px" }}>
            <div
              style={{
                width: "80px",
                height: "80px",
                margin: "0 auto 24px",
                borderRadius: "50%",
                background: `linear-gradient(135deg, ${THEME.info}, ${THEME.secondary})`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                animation: "pulse 2s ease-in-out infinite",
              }}
            >
              <Icon source={ProductIcon} tone="text-inverse" />
            </div>
            
            <Text as="h3" variant="headingLg" alignment="center">
              Product Detail View
            </Text>
            
            <Box paddingBlockStart="400">
              <Text as="p" variant="bodyMd" alignment="center" tone="subdued">
                This feature will show you comprehensive product details including inventory, sales history, customer reviews, and performance analytics.
              </Text>
            </Box>

            <Box paddingBlockStart="500">
              <div
                style={{
                  background: `${THEME.accent}20`,
                  borderRadius: "12px",
                  padding: "16px",
                  border: `1px solid ${THEME.accent}`,
                }}
              >
                <InlineStack gap="200" blockAlign="center">
                  <Icon source={CheckIcon} tone="success" />
                  <Text as="p" variant="bodySm" fontWeight="semibold">
                    Coming Soon
                  </Text>
                </InlineStack>
                <Box paddingBlockStart="200">
                  <Text as="p" variant="bodySm" tone="subdued">
                    We're creating a detailed product view that consolidates all product information, analytics, and recommendations in one place.
                  </Text>
                </Box>
              </div>
            </Box>
          </div>
        </Modal.Section>
        <Modal.Section>
          <InlineStack align="end">
            <Button onClick={() => setShowProductModal(false)}>Got it</Button>
          </InlineStack>
        </Modal.Section>
      </Modal>
    </div>
  );
}

export default CustomerRecommendationsOverview;
