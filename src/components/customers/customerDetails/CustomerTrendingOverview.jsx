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
import { ChartVerticalIcon, EmailIcon, HomeIcon, CheckIcon, MegaphoneIcon } from "@shopify/polaris-icons";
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

function TrendScoreBadge({ score }) {
  const getColor = (s) => {
    if (s >= 8) return THEME.success;
    if (s >= 5) return THEME.info;
    return THEME.warning;
  };

  const color = getColor(score);

  return (
    <div
      style={{
        background: `linear-gradient(135deg, ${color} 0%, ${color}CC 100%)`,
        color: THEME.surface,
        padding: "6px 14px",
        borderRadius: 8,
        fontSize: 13,
        fontWeight: 700,
        display: "flex",
        alignItems: "center",
        gap: 4,
        boxShadow: `0 2px 8px ${color}40`,
      }}
    >
      <Icon source={ChartVerticalIcon} tone="base" />
      {score}/10
    </div>
  );
}

function TrendingCard({ item, index, onFeatureInEmail, onPromoteHomepage }) {
  const title = item.title || "Untitled Product";
  const price = item.price !== undefined ? item.price : null;
  const purchaseCount = item.purchase_count || 0;
  const score = item.recommendation_score || 0;
  const reason = item.reason || "Popular among customers in this segment.";

  // Trending heat indicator based on purchase count
  const heatLevel = purchaseCount > 20 ? "hot" : purchaseCount > 10 ? "warm" : "rising";
  const heatColors = {
    hot: THEME.danger,
    warm: THEME.warning,
    rising: THEME.info,
  };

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
      {/* Heat indicator stripe */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          background: `linear-gradient(90deg, ${heatColors[heatLevel]} 0%, ${THEME.secondary} 100%)`,
        }}
      />

      {/* Rank badge */}
      <div
        style={{
          position: "absolute",
          top: 12,
          left: 12,
          width: 32,
          height: 32,
          background: `linear-gradient(135deg, ${THEME.primary} 0%, ${THEME.secondary} 100%)`,
          borderRadius: 8,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: THEME.surface,
          fontWeight: 700,
          fontSize: 12,
        }}
      >
        #{index + 1}
      </div>

      {/* Main content */}
      <div style={{ marginLeft: 48, paddingTop: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: THEME.primary, marginBottom: 4 }}>
              {title}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <div
                style={{
                  background: THEME.background,
                  padding: "4px 10px",
                  borderRadius: 6,
                  fontSize: 12,
                  color: THEME.gray,
                }}
              >
                <strong style={{ color: THEME.primary }}>{purchaseCount}</strong> purchases in segment
              </div>
              {price !== null && (
                <span style={{ fontSize: 16, fontWeight: 700, color: THEME.secondary }}>
                  {formatCurrency(price)}
                </span>
              )}
            </div>
          </div>

          <TrendScoreBadge score={score} />
        </div>

        {/* Reason */}
        <div
          style={{
            marginTop: 16,
            background: THEME.background,
            borderRadius: 12,
            padding: 14,
          }}
        >
          <div style={{ fontSize: 12, color: THEME.gray, marginBottom: 4 }}>
            Why it's trending
          </div>
          <div style={{ fontSize: 14, color: THEME.primary, lineHeight: 1.5 }}>
            {reason}
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
          <Button size="slim" icon={EmailIcon} onClick={() => onFeatureInEmail(title)}>
            Feature in Email/SMS
          </Button>
          <Button size="slim" plain icon={HomeIcon} onClick={() => onPromoteHomepage(title)}>
            Promote on Homepage
          </Button>
        </div>
      </div>
    </div>
  );
}

function CustomerTrendingOverview({ customerId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showHomepageModal, setShowHomepageModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchTrending() {
      try {
        setLoading(true);
        const response = await api.get(
          `/analytics/customer/customers/${customerId}/trending/`,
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
      fetchTrending();
    }

    return () => {
      cancelled = true;
    };
  }, [customerId]);

  const customer = data?.customer;
  const recommendations = data?.recommendations || [];
  const total = data?.total || recommendations.length;
  const periodDays = data?.period_days || 30;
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
              Trending in This Segment
            </h3>
            <p style={{ margin: "8px 0 0", fontSize: 13, color: THEME.gray }}>
              Recently popular products among customers in the same segment
            </p>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            {customer && (
              <Badge tone="info">Segment: {customer.segment || "unknown"}</Badge>
            )}
            <Badge tone="subdued">Last {periodDays} days</Badge>
            <Badge tone={hasRecs ? "success" : "attention"}>
              {hasRecs ? `${total} trending` : "No data"}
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
            Couldn't load trending products. Please try again later.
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
              <Icon source={ChartVerticalIcon} tone="subdued" />
              <p style={{ margin: "12px 0 0", color: THEME.gray }}>
                No trending products for this segment yet. Once more customers in this segment purchase, top movers will appear here.
              </p>
            </div>
          )}

          {/* Trending Cards */}
          {hasRecs && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {recommendations.map((item, index) => (
                <TrendingCard 
                  key={item.id || index} 
                  item={item} 
                  index={index}
                  onFeatureInEmail={(productName) => {
                    setSelectedProduct(productName);
                    setShowEmailModal(true);
                  }}
                  onPromoteHomepage={(productName) => {
                    setSelectedProduct(productName);
                    setShowHomepageModal(true);
                  }}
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
                <span style={{ color: THEME.surface, fontSize: 16 }}>��</span>
              </div>
              <div>
                <div style={{ fontWeight: 600, color: THEME.primary, marginBottom: 4 }}>
                  Trending Strategy
                </div>
                <div style={{ fontSize: 14, color: THEME.gray, lineHeight: 1.5 }}>
                  Use trending products to design "popular with similar customers" sections. Combining these with customer-specific recommendations unlocks strong cross-sell and social proof effects.
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Feature in Email/SMS Modal */}
      <Modal
        open={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        title="Feature in Email/SMS Campaign"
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
              Email & SMS Marketing
            </Text>
            
            <Box paddingBlockStart="400">
              <Text as="p" variant="bodyMd" alignment="center" tone="subdued">
                This feature will help you create and send targeted email or SMS campaigns featuring "{selectedProduct}" to customers who are most likely to be interested based on trending data and purchase behavior.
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
                    We're building an integrated email/SMS campaign builder with beautiful templates, A/B testing, and real-time analytics to help you promote trending products effectively.
                  </Text>
                </Box>
              </div>
            </Box>
          </div>
        </Modal.Section>
        <Modal.Section>
          <InlineStack align="end">
            <Button onClick={() => setShowEmailModal(false)}>Got it</Button>
          </InlineStack>
        </Modal.Section>
      </Modal>

      {/* Promote on Homepage Modal */}
      <Modal
        open={showHomepageModal}
        onClose={() => setShowHomepageModal(false)}
        title="Promote on Homepage"
      >
        <Modal.Section>
          <div style={{ padding: "20px" }}>
            <div
              style={{
                width: "80px",
                height: "80px",
                margin: "0 auto 24px",
                borderRadius: "50%",
                background: `linear-gradient(135deg, ${THEME.warning}, ${THEME.secondary})`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                animation: "pulse 2s ease-in-out infinite",
              }}
            >
              <Icon source={MegaphoneIcon} tone="text-inverse" />
            </div>
            
            <Text as="h3" variant="headingLg" alignment="center">
              Homepage Promotion
            </Text>
            
            <Box paddingBlockStart="400">
              <Text as="p" variant="bodyMd" alignment="center" tone="subdued">
                This feature will add "{selectedProduct}" to your homepage featured products section, hero banners, or promotional spots to maximize visibility and drive sales from your trending items.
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
                    We're creating a homepage content manager that will let you schedule featured products, manage promotional banners, and optimize your homepage layout based on trending insights.
                  </Text>
                </Box>
              </div>
            </Box>
          </div>
        </Modal.Section>
        <Modal.Section>
          <InlineStack align="end">
            <Button onClick={() => setShowHomepageModal(false)}>Got it</Button>
          </InlineStack>
        </Modal.Section>
      </Modal>
    </div>
  );
}

export default CustomerTrendingOverview;
