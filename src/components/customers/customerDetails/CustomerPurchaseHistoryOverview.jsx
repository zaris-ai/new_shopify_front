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
import { OrderIcon, DiscountIcon, ProductIcon, RefreshIcon, CalendarIcon, CheckIcon, StarIcon } from "@shopify/polaris-icons";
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

function MetricCard({ icon, label, value }) {
  return (
    <div
      style={{
        background: THEME.surface,
        borderRadius: 12,
        padding: "14px 18px",
        border: `1px solid ${THEME.accent}`,
        flex: "1 1 140px",
        minWidth: 140,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
        {icon && <Icon source={icon} tone="subdued" />}
        <span style={{ fontSize: 12, color: THEME.gray }}>{label}</span>
      </div>
      <div style={{ fontSize: 18, fontWeight: 700, color: THEME.primary }}>{value}</div>
    </div>
  );
}

function OrderCard({ order, index, onRebuildCart, onViewSimilar }) {
  const orderId = order.shopify_order_id;
  const orderTotal = order.order_total !== undefined ? parseFloat(order.order_total) : 0;
  const orderDate = order.order_date ? new Date(order.order_date) : null;
  const discountCode = order.discount_code_used || "";
  const discountAmount = order.discount_amount !== undefined ? parseFloat(order.discount_amount) : 0;
  const categories = order.categories_purchased || [];
  const products = order.products_purchased || [];
  const isCancelled = order.is_cancelled;
  const isRefunded = order.is_refunded;
  const fulfillmentStatus = order.fulfillment_status || "unknown";

  const hasDiscount = (discountCode && discountCode.trim() !== "") || discountAmount > 0;

  const getStatusColor = () => {
    if (isCancelled) return THEME.danger;
    if (isRefunded) return THEME.warning;
    if (fulfillmentStatus === "fulfilled") return THEME.success;
    return THEME.info;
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
      {/* Status stripe */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: 4,
          bottom: 0,
          background: getStatusColor(),
          borderRadius: "16px 0 0 16px",
        }}
      />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginLeft: 12 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
            <span style={{ fontSize: 16, fontWeight: 700, color: THEME.primary }}>
              Order #{orderId}
            </span>
            <Badge tone={isCancelled ? "critical" : isRefunded ? "attention" : "success"}>
              {fulfillmentStatus}
            </Badge>
            {isCancelled && <Badge tone="critical">Cancelled</Badge>}
            {isRefunded && <Badge tone="attention">Refunded</Badge>}
          </div>
          <div style={{ fontSize: 13, color: THEME.gray, display: "flex", alignItems: "center", gap: 6 }}>
            <Icon source={CalendarIcon} tone="subdued" />
            {orderDate ? orderDate.toLocaleDateString("en-US", { 
              year: "numeric", 
              month: "short", 
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit"
            }) : "Date unavailable"}
          </div>
        </div>

        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 12, color: THEME.gray }}>Order Total</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: THEME.primary }}>
            {formatCurrency(orderTotal)}
          </div>
        </div>
      </div>

      {/* Categories & Discount */}
      <div style={{ marginTop: 16, marginLeft: 12, display: "flex", gap: 24, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 200px" }}>
          <div style={{ fontSize: 12, color: THEME.gray, marginBottom: 8 }}>Categories</div>
          {categories.length === 0 ? (
            <span style={{ fontSize: 12, color: THEME.gray }}>No category info</span>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {categories.map((cat, i) => (
                <span
                  key={cat + "-" + i}
                  style={{
                    background: `${THEME.info}15`,
                    color: THEME.info,
                    padding: "4px 10px",
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 500,
                  }}
                >
                  {cat}
                </span>
              ))}
            </div>
          )}
        </div>

        <div style={{ flex: "1 1 180px" }}>
          <div style={{ fontSize: 12, color: THEME.gray, marginBottom: 8 }}>Discount</div>
          {hasDiscount ? (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Icon source={DiscountIcon} tone="base" />
              <span style={{ fontSize: 14, color: THEME.primary }}>
                {discountCode || "—"} • <strong style={{ color: THEME.success }}>{formatCurrency(discountAmount)}</strong> saved
              </span>
            </div>
          ) : (
            <span style={{ fontSize: 13, color: THEME.gray }}>No discount applied</span>
          )}
        </div>
      </div>

      {/* Products */}
      <div style={{ marginTop: 16, marginLeft: 12 }}>
        <div style={{ fontSize: 12, color: THEME.gray, marginBottom: 8 }}>Items Ordered</div>
        
        {products.length === 0 ? (
          <span style={{ fontSize: 12, color: THEME.gray }}>No line items available</span>
        ) : (
          <div
            style={{
              background: THEME.background,
              borderRadius: 12,
              padding: 12,
            }}
          >
            {products.map((item, i) => {
              const lineTitle = item.title || "Untitled Product";
              const quantity = item.quantity || 0;
              const price = item.price !== undefined ? parseFloat(item.price) : null;
              const sku = item.sku || "";

              return (
                <div
                  key={item.id || sku || i}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 0",
                    borderTop: i > 0 ? `1px solid ${THEME.accent}` : "none",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 500, color: THEME.primary }}>
                      {quantity} × {lineTitle}
                    </div>
                    {sku && (
                      <div style={{ fontSize: 11, color: THEME.gray }}>SKU: {sku}</div>
                    )}
                  </div>
                  {price !== null && (
                    <div style={{ fontSize: 14, fontWeight: 600, color: THEME.secondary }}>
                      {formatCurrency(price)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: 12, marginTop: 16, marginLeft: 12 }}>
        <Button size="slim" icon={RefreshIcon} onClick={() => onRebuildCart(orderId)}>
          Rebuild Cart for Win-back
        </Button>
        <Button size="slim" plain icon={ProductIcon} onClick={onViewSimilar}>
          View Similar Products
        </Button>
      </div>
    </div>
  );
}

function CustomerPurchaseHistoryOverview({ customerId }) {
  const [data, setData] = useState(null);
  const [topCount, setTopCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showRebuildModal, setShowRebuildModal] = useState(false);
  const [showSimilarModal, setShowSimilarModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchHistory() {
      try {
        setLoading(true);
        const response = await api.get(
          `/analytics/customer/customers/${customerId}/purchase_history/`,
          {
            params: { product_id: 513 },
          }
        );

        if (!cancelled) {
          const payload = response.data || {};
          setTopCount(payload.count || 0);
          setData(payload.results || null);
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
      fetchHistory();
    }

    return () => {
      cancelled = true;
    };
  }, [customerId]);

  const customer = data?.customer;
  const purchases = data?.purchases || [];
  const totalPurchases = data?.total_purchases || purchases.length;
  const hasPurchases = purchases.length > 0;

  const totalSpent = customer?.total_spent !== undefined ? parseFloat(customer.total_spent) : 0;
  const avgOrderValue = customer?.average_order_value !== undefined ? parseFloat(customer.average_order_value) : 0;
  const segment = customer?.customer_segment || "unknown";
  const lifetimeValue = customer?.lifetime_value !== undefined ? customer.lifetime_value : 0;
  const daysSinceLast = customer?.days_since_last_purchase;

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
              Purchase History
            </h3>
            <p style={{ margin: "8px 0 0", fontSize: 13, color: THEME.gray }}>
              Detailed view of past orders, items, and discount usage
            </p>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <Badge tone="info">Segment: {segment}</Badge>
            <Badge tone={hasPurchases ? "success" : "attention"}>
              {totalPurchases} {totalPurchases === 1 ? "order" : "orders"}
            </Badge>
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
            Couldn't load purchase history. Please try again later.
          </Text>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Summary Metrics */}
          {customer && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
              <MetricCard
                icon={OrderIcon}
                label="Total Orders"
                value={customer.total_orders || 0}
              />
              <MetricCard
                label="Total Spent"
                value={formatCurrency(totalSpent)}
              />
              <MetricCard
                label="Avg. Order Value"
                value={formatCurrency(avgOrderValue)}
              />
              <MetricCard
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
              <MetricCard
                label="Lifetime Value"
                value={formatCurrency(lifetimeValue)}
              />
            </div>
          )}

          {/* Empty State */}
          {!hasPurchases && (
            <div
              style={{
                background: THEME.surface,
                borderRadius: 16,
                padding: 32,
                textAlign: "center",
                border: `1px solid ${THEME.accent}`,
              }}
            >
              <Icon source={OrderIcon} tone="subdued" />
              <p style={{ margin: "12px 0 0", color: THEME.gray }}>
                No purchases recorded yet. Once this customer places orders, their history will appear here.
              </p>
            </div>
          )}

          {/* Order Cards */}
          {hasPurchases && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {purchases.map((order, index) => (
                <OrderCard 
                  key={order.id || order.shopify_order_id || index} 
                  order={order} 
                  index={index}
                  onRebuildCart={(orderId) => {
                    setSelectedOrderId(orderId);
                    setShowRebuildModal(true);
                  }}
                  onViewSimilar={() => setShowSimilarModal(true)}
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
                <span style={{ color: THEME.surface, fontSize: 16 }}>📦</span>
              </div>
              <div>
                <div style={{ fontWeight: 600, color: THEME.primary, marginBottom: 4 }}>
                  Retention Strategy
                </div>
                <div style={{ fontSize: 14, color: THEME.gray, lineHeight: 1.5 }}>
                  Use purchase history to design tailored follow-ups: restock reminders, category-based recommendations, and win-back offers for high-value orders. Combine with CLV and segment insights to prioritize your top customers.
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Rebuild Cart Modal */}
      <Modal
        open={showRebuildModal}
        onClose={() => setShowRebuildModal(false)}
        title="Rebuild Cart for Win-back"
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
              <Icon source={RefreshIcon} tone="text-inverse" />
            </div>
            
            <Text as="h3" variant="headingLg" alignment="center">
              Win-back Campaign
            </Text>
            
            <Box paddingBlockStart="400">
              <Text as="p" variant="bodyMd" alignment="center" tone="subdued">
                This feature will recreate the cart for Order #{selectedOrderId} and send a personalized win-back email to encourage the customer to repurchase.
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
                    We're working on this feature to help you re-engage customers with personalized cart recovery campaigns.
                  </Text>
                </Box>
              </div>
            </Box>
          </div>
        </Modal.Section>
        <Modal.Section>
          <InlineStack align="end">
            <Button onClick={() => setShowRebuildModal(false)}>Got it</Button>
          </InlineStack>
        </Modal.Section>
      </Modal>

      {/* Similar Products Modal */}
      <Modal
        open={showSimilarModal}
        onClose={() => setShowSimilarModal(false)}
        title="View Similar Products"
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
              <Icon source={StarIcon} tone="text-inverse" />
            </div>
            
            <Text as="h3" variant="headingLg" alignment="center">
              Smart Product Recommendations
            </Text>
            
            <Box paddingBlockStart="400">
              <Text as="p" variant="bodyMd" alignment="center" tone="subdued">
                This feature will show products similar to what the customer has purchased, helping you create targeted cross-sell and upsell campaigns.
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
                    We're building an AI-powered recommendation engine to suggest the most relevant products based on purchase history and behavior patterns.
                  </Text>
                </Box>
              </div>
            </Box>
          </div>
        </Modal.Section>
        <Modal.Section>
          <InlineStack align="end">
            <Button onClick={() => setShowSimilarModal(false)}>Got it</Button>
          </InlineStack>
        </Modal.Section>
      </Modal>
    </div>
  );
}

export default CustomerPurchaseHistoryOverview;
