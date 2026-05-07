// src/routes/PixelAnalytics.jsx
import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { buildShopifyUrl } from "../lib/navigation";
import {
  Box,
  Button,
  Card,
  Icon,
  InlineStack,
  Text,
  Badge,
  BlockStack,
  Grid,
  SkeletonBodyText,
  Divider,
  Page,
  Layout,
} from "@shopify/polaris";
import {
  RefreshIcon,
  ViewIcon,
  CartIcon,
  OrderIcon,
  ChartLineIcon,
  PersonIcon,
  ClockIcon,
  ProductIcon,
  ChartHistogramGrowthIcon,
  HomeIcon,
} from "@shopify/polaris-icons";
import DashboardHeader from "../components/shared/DashboardHeader";
import { api } from "../lib/apiClient";
import { REVIEWER_MODE } from "../lib/featureFlags";
import "../styles/global.css";

const PixelAnalytics = () => {
  // All hooks must run unconditionally (React rules of hooks).

  // WebSocket state
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);

  // Real-time data state
  const [activeSessions, setActiveSessions] = useState([]);
  const [hotProducts, setHotProducts] = useState([]);
  const [recentEvents, setRecentEvents] = useState([]);
  const [conversionFunnel, setConversionFunnel] = useState(null);
  const [cartAbandonment, setCartAbandonment] = useState(null);
  const [liveSegments, setLiveSegments] = useState(null);

  // UI state
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState(30); // minutes for sessions

  // Connect WebSocket on mount — skipped entirely when REVIEWER_MODE is active.
  useEffect(() => {
    if (REVIEWER_MODE) {
      setLoading(false);
      return;
    }
    connectWebSocket();
    fetchInitialData();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const connectWebSocket = () => {
    const shopDomain = localStorage.getItem("shopify_shop_domain");
    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const backendUrl =
      import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";
    const wsBaseUrl = backendUrl.replace(/^https?:\/\//, "");
    const wsUrl = `${wsProtocol}//${wsBaseUrl}/ws/analytics/?shop=${shopDomain}`;

    console.log("🔌 Connecting to WebSocket:", wsUrl);

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("✅ WebSocket connected");
      setConnected(true);
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      handleWebSocketMessage(data);
    };

    ws.onerror = (error) => {
      console.error("❌ WebSocket error:", error);
    };

    ws.onclose = () => {
      console.log("🔌 WebSocket disconnected");
      setConnected(false);
      // Reconnect after 3 seconds
      setTimeout(() => connectWebSocket(), 3000);
    };
  };

  const handleWebSocketMessage = (data) => {
    console.log("📨 WebSocket message:", data);

    if (!data || !data.type) {
      console.warn("⚠️ Invalid WebSocket message:", data);
      return;
    }

    if (data.type === "analytics_update") {
      // Update dashboard metrics
      if (data.data?.active_sessions) {
        // Check if it's the full object or just the sessions array
        const sessions =
          data.data.active_sessions.sessions || data.data.active_sessions;
        setActiveSessions(Array.isArray(sessions) ? sessions : []);
      }
      if (data.data?.hot_products) {
        // Ensure it's an array
        setHotProducts(
          Array.isArray(data.data.hot_products) ? data.data.hot_products : []
        );
      }
    } else if (data.type === "pixel_event") {
      // NEW real-time event just occurred
      if (data.event_data && data.event_data.event_type) {
        addEventToLog(data.event_data);
      }
    }
  };

  const addEventToLog = (eventData) => {
    if (!eventData || !eventData.event_type) {
      console.warn("⚠️ Invalid event data:", eventData);
      return;
    }

    setRecentEvents((prev) => {
      const newEvents = [
        {
          ...eventData,
          id: Date.now(),
          timestamp: eventData.timestamp || new Date().toISOString(),
        },
        ...prev,
      ].slice(0, 50); // Keep last 50 events
      return newEvents;
    });
  };

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [sessions, products, funnel, abandonment, segments] =
        await Promise.all([
          api.get(
            `analytics/customer/pixel/active-sessions/?minutes=${timeRange}`
          ),
          api.get("analytics/customer/pixel/hot-products/?hours=1"),
          api.get("analytics/customer/pixel/conversion-funnel/?hours=24"),
          api.get("analytics/customer/pixel/cart-abandonment/?hours=24"),
          api.get("analytics/customer/pixel/segment-distribution/"),
        ]);

      setActiveSessions(sessions.data.sessions || []);
      setHotProducts(products.data.products || []);
      setConversionFunnel(funnel.data || { funnel_stages: [] });
      setCartAbandonment(abandonment.data || { abandonment_rate: 0 });
      setLiveSegments(segments.data || { segments: [] });
    } catch (error) {
      console.error("Error fetching initial data:", error);
      // Set default empty values on error
      setActiveSessions([]);
      setHotProducts([]);
      setConversionFunnel({ funnel_stages: [] });
      setCartAbandonment({ abandonment_rate: 0 });
      setLiveSegments({ segments: [] });
    } finally {
      setLoading(false);
    }
  };

  const refreshData = () => {
    fetchInitialData();
  };

  // Guard — hooks have already run unconditionally above.
  if (REVIEWER_MODE) {
    return (
      <Page title="Pixel analytics disabled">
        <Layout>
          <Layout.Section>
            <div style={{ padding: 24, background: "white", borderRadius: 12, border: "1px solid #eee" }}>
              <Text as="p">
                Real-time pixel analytics are disabled for this scoped submission.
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
    <div className="analytics-container">
      <DashboardHeader
        title="Real-Time Pixel Analytics"
        subtitle="Monitor live customer behavior, track browsing sessions, and analyze conversion events as they happen. Get instant insights into product trends, cart abandonment, and customer journey paths."
        icon={<Icon source={ViewIcon} tone="inherit" />}
      />

      {/* Quick Navigation Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "20px",
          marginTop: "32px",
          marginBottom: "32px",
        }}
      >
        <NavigationCard
          title="Customer Analytics"
          description="Explore segments, retention, CLV, and customer behavior patterns"
          url="/customers"
          icon={PersonIcon}
          accentColor="#850E35"
        />
        <NavigationCard
          title="Product Analytics"
          description="Track top performers, sales trends, and conversion metrics"
          url="/products"
          icon={ProductIcon}
          accentColor="#EE6983"
        />
        <NavigationCard
          title="Store Overview"
          description="High-level KPIs and funnel metrics"
          url="/"
          icon={HomeIcon}
          accentColor="#8b5cf6"
        />
      </div>

      {/* Connection Status */}
      <Box paddingBlockEnd="400">
        <Card>
          <InlineStack align="space-between" blockAlign="center">
            <InlineStack gap="300" blockAlign="center">
              <div
                style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "50%",
                  backgroundColor: connected ? "#4ade80" : "#ef4444",
                  animation: connected ? "pulse 2s infinite" : "none",
                }}
              />
              <Text variant="headingMd" as="h3">
                {connected ? "Connected" : "Disconnected"}
              </Text>
              <Badge tone={connected ? "success" : "critical"}>
                {connected ? "Live" : "Offline"}
              </Badge>
            </InlineStack>

            <Button onClick={refreshData} icon={RefreshIcon}>
              Refresh
            </Button>
          </InlineStack>
        </Card>
      </Box>

      {loading ? (
        <Card>
          <SkeletonBodyText lines={10} />
        </Card>
      ) : (
        <BlockStack gap="400">
          {/* KPI Cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: "12px",
            }}
          >
            <KPICard
              title="Active Sessions"
              value={activeSessions.length}
              icon={PersonIcon}
              color="#6366f1"
            />
            <KPICard
              title="Recent Events"
              value={recentEvents.length}
              icon={ViewIcon}
              color="#8b5cf6"
            />
            <KPICard
              title="Hot Products"
              value={hotProducts.length}
              icon={ChartLineIcon}
              color="#ec4899"
            />
            <KPICard
              title="Abandonment Rate"
              value={(cartAbandonment?.abandonment_rate || 0).toFixed(1) + "%"}
              icon={CartIcon}
              color="#f59e0b"
            />
          </div>

          {/* Recent Events Stream */}
          <Card>
            <BlockStack gap="300">
              <InlineStack align="space-between" blockAlign="center">
                <Text variant="headingMd" as="h3">
                  Live Event Stream
                </Text>
                <Badge tone="info">{recentEvents.length} events</Badge>
              </InlineStack>
              <Divider />
              <div
                style={{
                  maxHeight: "400px",
                  overflowY: "auto",
                  padding: "8px",
                }}
              >
                {recentEvents.length === 0 ? (
                  <Text tone="subdued">
                    Waiting for events... (Events will appear here in real-time)
                  </Text>
                ) : (
                  <BlockStack gap="200">
                    {recentEvents
                      .filter((event) => event && event.event_type)
                      .map((event) => (
                        <EventCard key={event.id} event={event} />
                      ))}
                  </BlockStack>
                )}
              </div>
            </BlockStack>
          </Card>

          {/* Active Sessions */}
          <Card>
            <BlockStack gap="300">
              <Text variant="headingMd" as="h3">
                Active Sessions ({activeSessions.length})
              </Text>
              <Divider />
              <div style={{ maxHeight: "500px", overflowY: "auto" }}>
                {activeSessions.length === 0 ? (
                  <Text tone="subdued">No active sessions</Text>
                ) : (
                  <BlockStack gap="300">
                    {activeSessions.map((session, idx) => (
                      <SessionCard key={idx} session={session} />
                    ))}
                  </BlockStack>
                )}
              </div>
            </BlockStack>
          </Card>

          {/* Hot Products */}
          <Card>
            <BlockStack gap="300">
              <Text variant="headingMd" as="h3">
                Trending Products
              </Text>
              <Divider />
              <div style={{ maxHeight: "400px", overflowY: "auto" }}>
                {hotProducts.length === 0 ? (
                  <Text tone="subdued">No trending products</Text>
                ) : (
                  <BlockStack gap="200">
                    {hotProducts.map((product, idx) => (
                      <ProductCard key={idx} product={product} rank={idx + 1} />
                    ))}
                  </BlockStack>
                )}
              </div>
            </BlockStack>
          </Card>

          {/* Conversion Funnel */}
          {conversionFunnel && (
            <Card>
              <BlockStack gap="300">
                <Text variant="headingMd" as="h3">
                  Conversion Funnel (24h)
                </Text>
                <Divider />
                <ConversionFunnelChart funnel={conversionFunnel} />
              </BlockStack>
            </Card>
          )}

          {/* Live Segments */}
          {liveSegments && (
            <Card>
              <BlockStack gap="300">
                <Text variant="headingMd" as="h3">
                  Live Customer Segments
                </Text>
                <Divider />
                <SegmentDistribution segments={liveSegments} />
              </BlockStack>
            </Card>
          )}
        </BlockStack>
      )}
    </div>
  );
};

// KPI Card Component
const KPICard = ({ title, value, icon: IconComponent, color }) => (
  <Card>
    <div style={{ padding: "20px" }}>
      <BlockStack gap="400">
        <InlineStack align="space-between" blockAlign="center">
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "14px",
              backgroundColor: `${color}15`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: `2px solid ${color}25`,
            }}
          >
            <div style={{ transform: "scale(1.2)" }}>
              <Icon source={IconComponent} tone="base" />
            </div>
          </div>
        </InlineStack>
        <BlockStack gap="100">
          <Text tone="subdued" variant="bodySm" fontWeight="medium">
            {title}
          </Text>
          <Text variant="heading2xl" as="h2" fontWeight="bold">
            {value}
          </Text>
        </BlockStack>
      </BlockStack>
    </div>
  </Card>
);

// Event Card Component
const EventCard = ({ event }) => {
  // Handle missing event data
  if (!event || !event.event_type) {
    return null;
  }

  const getEventIcon = (type) => {
    switch (type) {
      case "product_view":
        return ViewIcon;
      case "add_to_cart":
        return CartIcon;
      case "checkout_started":
      case "checkout_completed":
        return OrderIcon;
      default:
        return ViewIcon;
    }
  };

  const getEventColor = (type) => {
    switch (type) {
      case "product_view":
        return "#3b82f6";
      case "add_to_cart":
        return "#8b5cf6";
      case "checkout_started":
        return "#f59e0b";
      case "checkout_completed":
        return "#10b981";
      default:
        return "#6b7280";
    }
  };

  const eventType = event.event_type || "unknown";
  const eventColor = getEventColor(eventType);
  const eventIcon = getEventIcon(eventType);
  const displayType = eventType.replace(/_/g, " ");

  return (
    <div
      style={{
        padding: "12px",
        border: "1px solid #e5e7eb",
        borderRadius: "8px",
        backgroundColor: "#fafafa",
        borderLeft: `4px solid ${eventColor}`,
      }}
    >
      <InlineStack align="space-between" blockAlign="center">
        <InlineStack gap="300" blockAlign="center">
          <div
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "8px",
              backgroundColor: `${eventColor}15`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon source={eventIcon} tone="base" />
          </div>
          <BlockStack gap="050">
            <Text variant="bodyMd" fontWeight="semibold">
              {event.product_title || displayType}
            </Text>
            <Text tone="subdued" variant="bodySm">
              {displayType}
              {event.cart_total && ` • $${event.cart_total}`}
            </Text>
          </BlockStack>
        </InlineStack>
        <Text tone="subdued" variant="bodySm">
          {event.timestamp
            ? new Date(event.timestamp).toLocaleTimeString()
            : "N/A"}
        </Text>
      </InlineStack>
    </div>
  );
};

// Session Card Component
const SessionCard = ({ session }) => (
  <div
    style={{
      padding: "16px",
      border: "1px solid #e5e7eb",
      borderRadius: "8px",
      backgroundColor: "#fff",
    }}
  >
    <InlineStack align="space-between" blockAlign="start">
      <BlockStack gap="200">
        <InlineStack gap="200" blockAlign="center">
          <Icon source={PersonIcon} tone="base" />
          <Text variant="bodyMd" fontWeight="semibold">
            {session.customer_email || "Anonymous"}
          </Text>
          {session.customer_segment && (
            <Badge tone="info">{session.customer_segment}</Badge>
          )}
        </InlineStack>
        <Grid columns={{ xs: 2, sm: 4 }}>
          <MetricItem label="Page Views" value={session.page_views || 0} />
          <MetricItem label="Cart Items" value={session.cart_items || 0} />
          <MetricItem
            label="Cart Value"
            value={`$${(session.cart_value || 0).toFixed(2)}`}
          />
          <MetricItem
            label="Intent Score"
            value={`${session.intent_score || 0}/100`}
          />
        </Grid>
      </BlockStack>
      <Text tone="subdued" variant="bodySm">
        <Icon source={ClockIcon} />
        {new Date(session.last_activity).toLocaleTimeString()}
      </Text>
    </InlineStack>
  </div>
);

// Product Card Component
const ProductCard = ({ product, rank }) => (
  <div
    style={{
      padding: "12px",
      border: "1px solid #e5e7eb",
      borderRadius: "8px",
      backgroundColor: rank <= 3 ? "#fef3c7" : "#fff",
    }}
  >
    <InlineStack align="space-between" blockAlign="center">
      <InlineStack gap="300" blockAlign="center">
        <div
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "50%",
            backgroundColor: rank <= 3 ? "#fbbf24" : "#e5e7eb",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: "bold",
            color: rank <= 3 ? "#fff" : "#6b7280",
          }}
        >
          {rank}
        </div>
        <BlockStack gap="050">
          <Text variant="bodyMd" fontWeight="semibold">
            {product.product_title}
          </Text>
          <Text tone="subdued" variant="bodySm">
            {product.view_count || 0} views • {product.add_to_cart_count || 0}{" "}
            adds
          </Text>
        </BlockStack>
      </InlineStack>
      <Badge tone={(product.conversion_rate || 0) > 5 ? "success" : "info"}>
        {(product.conversion_rate || 0).toFixed(1)}% CR
      </Badge>
    </InlineStack>
  </div>
);

// Metric Item Component
const MetricItem = ({ label, value }) => (
  <BlockStack gap="050">
    <Text tone="subdued" variant="bodySm">
      {label}
    </Text>
    <Text variant="bodyMd" fontWeight="semibold">
      {value}
    </Text>
  </BlockStack>
);

// Conversion Funnel Chart Component
const ConversionFunnelChart = ({ funnel }) => {
  const stages = [
    { key: "page_views", label: "Page Views", color: "#3b82f6" },
    { key: "product_views", label: "Product Views", color: "#8b5cf6" },
    { key: "add_to_cart", label: "Add to Cart", color: "#f59e0b" },
    { key: "checkout_started", label: "Checkout Started", color: "#ef4444" },
    { key: "checkout_completed", label: "Completed", color: "#10b981" },
  ];

  const maxValue = Math.max(...stages.map((s) => funnel[s.key] || 0));

  return (
    <BlockStack gap="300">
      {stages.map((stage, idx) => {
        const value = funnel[stage.key] || 0;
        const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;
        const dropoff = idx > 0 ? funnel[`${stage.key}_dropoff`] : null;

        return (
          <div key={stage.key}>
            <InlineStack align="space-between" blockAlign="center">
              <Text variant="bodyMd">{stage.label}</Text>
              <InlineStack gap="200">
                <Text variant="bodyMd" fontWeight="semibold">
                  {value}
                </Text>
                {dropoff !== null && dropoff !== undefined && (
                  <Badge tone="critical">-{(dropoff || 0).toFixed(1)}%</Badge>
                )}
              </InlineStack>
            </InlineStack>
            <div
              style={{
                marginTop: "8px",
                height: "32px",
                backgroundColor: "#f3f4f6",
                borderRadius: "4px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${percentage}%`,
                  backgroundColor: stage.color,
                  transition: "width 0.5s ease",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  paddingRight: "8px",
                }}
              >
                <Text variant="bodySm" tone="text-inverse">
                  {percentage.toFixed(0)}%
                </Text>
              </div>
            </div>
          </div>
        );
      })}
    </BlockStack>
  );
};

// Segment Distribution Component
const SegmentDistribution = ({ segments }) => {
  if (!segments || !segments.segments) return null;

  return (
    <BlockStack gap="200">
      {segments.segments.map((segment) => (
        <div
          key={segment.segment}
          style={{
            padding: "12px",
            border: "1px solid #e5e7eb",
            borderRadius: "8px",
          }}
        >
          <InlineStack align="space-between" blockAlign="center">
            <InlineStack gap="200">
              <Badge>{segment.segment}</Badge>
              <Text variant="bodyMd">{segment.count || 0} active</Text>
            </InlineStack>
            <Text variant="bodyMd" fontWeight="semibold">
              {(segment.percentage || 0).toFixed(1)}%
            </Text>
          </InlineStack>
        </div>
      ))}
    </BlockStack>
  );
};

// Navigation card component
function NavigationCard({
  title,
  description,
  url,
  icon: IconComponent,
  accentColor,
}) {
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

      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: "16px",
          paddingTop: "8px",
        }}
      >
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
          <h3
            style={{
              margin: "0 0 8px 0",
              fontSize: "16px",
              fontWeight: "600",
              color: "#1a1a1a",
            }}
          >
            {title}
          </h3>
          <p
            style={{
              margin: "0 0 16px 0",
              fontSize: "14px",
              color: "#666",
              lineHeight: "1.5",
            }}
          >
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

export default PixelAnalytics;
