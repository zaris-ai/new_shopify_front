import {
  Badge,
  Box,
  Button,
  Icon,
  InlineStack,
  Modal,
  SkeletonBodyText,
  Text,
} from "@shopify/polaris";
import {
  ChartVerticalIcon,
  ExternalIcon,
  InfoIcon,
  HomeIcon,
  CashDollarIcon,
  TargetIcon,
} from "@shopify/polaris-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../../lib/apiClient";
import "../../styles/global.css";

const THEME = {
  primary: "#850E35",
  secondary: "#EE6983",
  accent: "#FFC4C4",
  background: "#FCF5EE",
  success: "#10B981",
  info: "#3B82F6",
};

const CHART_COLORS = ["#850E35", "#A91E47", "#C93A5C", "#EE6983", "#FFC4C4", "#FFD6D6"];

const DATE_RANGES = [
  { id: "7d", label: "7 days", days: 7 },
  { id: "30d", label: "30 days", days: 30 },
  { id: "90d", label: "90 days", days: 90 },
];

function formatDate(date) {
  // Local calendar date — avoids UTC roll-back for stores behind UTC.
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getRangeDates(days) {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (days - 1));
  return {
    start_date: formatDate(start),
    end_date: formatDate(end),
  };
}

function formatCurrency(value) {
  const num = Number(value) || 0;
  if (num >= 1000000) return "$" + (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return "$" + (num / 1000).toFixed(1) + "K";
  return "$" + num.toFixed(0);
}

function formatNumber(value) {
  const num = Number(value) || 0;
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return (num / 1000).toFixed(1) + "K";
  return num.toLocaleString();
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;

  const data = payload[0]?.payload;
  
  return (
    <div className="custom-tooltip">
      <p style={{ fontWeight: 600, marginBottom: "8px", color: THEME.primary }}>
        {label}
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: "16px" }}>
          <span style={{ color: "#666" }}>Revenue:</span>
          <span style={{ fontWeight: 600 }}>{formatCurrency(data?.revenue || 0)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: "16px" }}>
          <span style={{ color: "#666" }}>Sessions:</span>
          <span style={{ fontWeight: 600 }}>{formatNumber(data?.sessions || 0)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: "16px" }}>
          <span style={{ color: "#666" }}>Conversion:</span>
          <span style={{ fontWeight: 600 }}>{(data?.conversion || 0).toFixed(2)}%</span>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, icon: IconComponent, color }) {
  return (
    <div
      style={{
        flex: "1 1 200px",
        minWidth: "180px",
        padding: "20px",
        background: "white",
        borderRadius: "var(--radius-lg)",
        border: "1px solid var(--color-border)",
        transition: "all 0.2s ease",
      }}
    >
      <InlineStack gap="300" blockAlign="start">
        <div
          style={{
            width: "44px",
            height: "44px",
            borderRadius: "var(--radius-md)",
            background: (color || THEME.secondary) + "15",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon source={IconComponent} />
        </div>
        <Box style={{ flex: 1 }}>
          <Text as="p" variant="bodySm" tone="subdued">
            {label}
          </Text>
          <Text as="p" variant="headingLg" fontWeight="bold">
            {value}
          </Text>
        </Box>
      </InlineStack>
    </div>
  );
}

function ChannelRow({ channel, index, totalRevenue }) {
  const name = channel.name || channel.channel || channel.source || "Channel " + (index + 1);
  const sessions = channel.sessions || channel.total_sessions || channel.visits || 0;
  const revenue = channel.revenue !== undefined ? Number(channel.revenue) : Number(channel.total_revenue || 0);
  const conv = channel.conversion_rate !== undefined ? Number(channel.conversion_rate) : Number(channel.cr || 0);
  const share = totalRevenue > 0 ? Math.round((revenue / totalRevenue) * 100) : 0;

  return (
    <div
      style={{
        padding: "12px 16px",
        background: "var(--color-background)",
        borderRadius: "var(--radius-md)",
        border: "1px solid var(--color-border)",
        marginBottom: "10px",
        transition: "all 0.2s ease",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1, minWidth: 0 }}>
          <div
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "var(--radius-sm)",
              background: "linear-gradient(135deg, " + CHART_COLORS[index % CHART_COLORS.length] + ", " + CHART_COLORS[index % CHART_COLORS.length] + "88)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: "12px",
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            {index + 1}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <Text as="p" variant="bodyMd" fontWeight="semibold">
              {name.length > 18 ? name.slice(0, 16) + "..." : name}
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              {formatNumber(sessions)} sessions - {conv.toFixed(1)}% conv.
            </Text>
          </div>
        </div>

        <div style={{ textAlign: "right", flexShrink: 0, minWidth: "70px" }}>
          <Text as="p" variant="headingSm" fontWeight="bold">
            {formatCurrency(revenue)}
          </Text>
          <Text as="p" variant="bodySm" tone="subdued">
            {share}%
          </Text>
        </div>
      </div>
    </div>
  );
}

function SalesChannelsOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRangeId, setSelectedRangeId] = useState("7d");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const selectedRange = useMemo(
    () => DATE_RANGES.find((r) => r.id === selectedRangeId) || DATE_RANGES[0],
    [selectedRangeId]
  );

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);
        const { start_date, end_date } = getRangeDates(selectedRange.days);

        const response = await api.get("/analytics/store/sales/channels/", {
          params: { start_date, end_date },
        });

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
    return () => { cancelled = true; };
  }, [selectedRange]);

  const summary = data?.summary || {};
  const totalSessions = summary.total_sessions || 0;
  const totalRevenue = summary.total_revenue || 0;
  const conversionRate = summary.conversion_rate || 0;
  const channels = data?.channels || [];

  const hasTraffic = totalSessions > 0 || channels.length > 0;

  const totalRevenueForShare = channels.reduce(
    (sum, ch) => sum + (ch.revenue || ch.total_revenue || 0),
    0
  );

  const channelsChartData = useMemo(() => {
    if (!channels || channels.length === 0) return [];

    return channels.slice(0, 8).map((channel, index) => {
      const rawName = channel.name || channel.channel || channel.source || "Ch " + (index + 1);
      const name = rawName.length > 10 ? rawName.slice(0, 8).trim() + "..." : rawName;
      const sessions = channel.sessions || channel.total_sessions || channel.visits || 0;
      const revenue = channel.revenue !== undefined ? Number(channel.revenue) : Number(channel.total_revenue || 0);
      const conv = channel.conversion_rate !== undefined ? Number(channel.conversion_rate) : Number(channel.cr || 0);

      return { name: name, sessions: sessions, revenue: revenue, conversion: conv };
    });
  }, [channels]);

  const hasChartData = channelsChartData.length > 0 && 
    channelsChartData.some((c) => c.revenue > 0 || c.sessions > 0);

  return (
    <div className="sales-channels-overview">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "var(--spacing-md)",
          marginBottom: "var(--spacing-lg)",
        }}
      >
        <InlineStack gap="300" blockAlign="center">
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "var(--radius-md)",
              background: "linear-gradient(135deg, " + THEME.primary + ", " + THEME.secondary + ")",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon source={HomeIcon} tone="text-inverse" />
          </div>
          <Box>
            <InlineStack gap="200" blockAlign="center">
              <Text as="h2" variant="headingLg" fontWeight="bold">
                Sales Channels
              </Text>
              {hasTraffic ? (
                <Badge tone="info">
                  <InlineStack gap="100" blockAlign="center">
                    Active
                  </InlineStack>
                </Badge>
              ) : (
                <Badge tone="attention">No activity</Badge>
              )}
            </InlineStack>
            <Text as="p" variant="bodySm" tone="subdued">
              Traffic sources and revenue attribution
            </Text>
          </Box>
        </InlineStack>

        <div style={{ display: "flex", gap: "var(--spacing-sm)", alignItems: "center" }}>
          <div
            style={{
              padding: "4px",
              background: "var(--color-background)",
              borderRadius: "var(--radius-md)",
              display: "flex",
              gap: "4px",
            }}
          >
            {DATE_RANGES.map((range) => (
              <button
                key={range.id}
                onClick={() => setSelectedRangeId(range.id)}
                style={{
                  padding: "6px 14px",
                  border: "none",
                  borderRadius: "var(--radius-sm)",
                  background: selectedRangeId === range.id
                    ? "linear-gradient(135deg, " + THEME.primary + ", " + THEME.secondary + ")"
                    : "transparent",
                  color: selectedRangeId === range.id ? "white" : "var(--color-text-secondary)",
                  fontWeight: selectedRangeId === range.id ? "600" : "500",
                  fontSize: "13px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                {range.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--color-border)",
              background: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <Icon source={InfoIcon} />
          </button>
        </div>
      </div>

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Understanding Sales Channels"
      >
        <Modal.Section>
          <Box padding="200">
            <Text as="p" variant="bodyMd">
              Sales channels show where your traffic and revenue come from.
            </Text>
            <Box paddingBlockStart="300">
              <Text as="h3" variant="headingSm" fontWeight="semibold">
                Key Insights
              </Text>
              <Box paddingBlockStart="200">
                <Text as="p" variant="bodySm">
                  High sessions, low conversion: Traffic quality issue
                </Text>
                <Text as="p" variant="bodySm">
                  Low sessions, high revenue: High-value channel
                </Text>
                <Text as="p" variant="bodySm">
                  Revenue share: Channel contribution to total sales
                </Text>
              </Box>
            </Box>
          </Box>
        </Modal.Section>
      </Modal>

      {loading && (
        <Box padding="600">
          <SkeletonBodyText lines={6} />
        </Box>
      )}

      {!loading && error && (
        <div
          style={{
            padding: "var(--spacing-xl)",
            textAlign: "center",
            background: THEME.primary + "08",
            borderRadius: "var(--radius-lg)",
            border: "1px dashed " + THEME.primary + "40",
          }}
        >
          <Text as="p" variant="bodyMd" tone="critical">
            Could not load channel data
          </Text>
        </div>
      )}

      {!loading && !error && (
        <>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "16px",
              marginBottom: "24px",
            }}
          >
            <MetricCard
              label="Total Sessions"
              value={formatNumber(totalSessions)}
              icon={ChartVerticalIcon}
              color={THEME.info}
            />
            <MetricCard
              label="Total Revenue"
              value={formatCurrency(totalRevenue)}
              icon={CashDollarIcon}
              color={THEME.primary}
            />
            <MetricCard
              label="Conversion Rate"
              value={conversionRate.toFixed(2) + "%"}
              icon={TargetIcon}
              color={THEME.success}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
              gap: "24px",
            }}
          >
            <div
              style={{
                background: "white",
                borderRadius: "var(--radius-lg)",
                padding: "24px",
                border: "1px solid var(--color-border)",
                minHeight: "420px",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <div>
                  <Text as="h3" variant="headingMd" fontWeight="semibold">
                    Sessions by Channel
                  </Text>
                  <div style={{ marginTop: '6px' }}>
                    <Text as="p" variant="bodySm" tone="subdued">
                      Compare channel traffic
                    </Text>
                  </div>
                </div>
                <Icon source={ChartVerticalIcon} tone="subdued" />
              </div>

              <div style={{ flex: 1, minHeight: "320px", width: "100%" }}>
                {hasChartData ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={channelsChartData}
                      margin={{ top: 10, right: 20, left: 0, bottom: 50 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#eee"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: "#666" }}
                        axisLine={{ stroke: "#ddd" }}
                        tickLine={false}
                        angle={-30}
                        textAnchor="end"
                        height={60}
                        interval={0}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#666" }}
                        axisLine={{ stroke: "#ddd" }}
                        tickLine={false}
                        tickFormatter={(v) => formatNumber(v)}
                        width={40}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar
                        dataKey="sessions"
                        name="Sessions"
                        radius={[6, 6, 0, 0]}
                        minPointSize={5}
                      >
                        {channelsChartData.map((entry, index) => (
                          <Cell 
                            key={"cell-" + index} 
                            fill={CHART_COLORS[index % CHART_COLORS.length]} 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div
                    style={{
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      background: "var(--color-background)",
                      borderRadius: "var(--radius-md)",
                      gap: "12px",
                    }}
                  >
                    <Icon source={ChartVerticalIcon} tone="subdued" />
                    <Text as="p" variant="bodySm" tone="subdued">
                      No data for this period
                    </Text>
                  </div>
                )}
              </div>
            </div>

            <div
              style={{
                background: "white",
                borderRadius: "var(--radius-lg)",
                padding: "24px",
                border: "1px solid var(--color-border)",
                minHeight: "420px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <div>
                  <Text as="h3" variant="headingMd" fontWeight="semibold">
                    Channel Breakdown
                  </Text>
                  <div style={{ marginTop: '6px' }}>
                    <Text as="p" variant="bodySm" tone="subdued">
                      Sessions, revenue and share
                    </Text>
                  </div>
                </div>
                <Button size="slim" variant="plain" icon={ExternalIcon} onClick={() => setIsDetailsModalOpen(true)}>
                  Details
                </Button>
              </div>

              <div>
                {(!channels || channels.length === 0) ? (
                  <div
                    style={{
                      padding: "40px",
                      textAlign: "center",
                      background: "var(--color-background)",
                      borderRadius: "var(--radius-md)",
                      border: "1px dashed var(--color-border)",
                    }}
                  >
                    <Icon source={HomeIcon} tone="subdued" />
                    <Text as="p" variant="bodySm" tone="subdued">
                      No channel data for this period
                    </Text>
                  </div>
                ) : (
                  channels.slice(0, 5).map((channel, index) => (
                    <ChannelRow
                      key={(channel.name || channel.channel || "") + "-" + index}
                      channel={channel}
                      index={index}
                      totalRevenue={totalRevenueForShare}
                    />
                  ))
                )}
              </div>
            </div>
          </div>

          <div style={{ marginTop: "24px" }}>
            <div
              style={{
                padding: "16px 20px",
                background: "linear-gradient(135deg, " + THEME.accent + "40, " + THEME.secondary + "20)",
                borderRadius: "var(--radius-lg)",
                borderLeft: "4px solid " + THEME.secondary,
                display: "flex",
                alignItems: "flex-start",
                gap: "12px",
              }}
            >
              <div style={{ flexShrink: 0, marginTop: "2px" }}>
                <Icon source={InfoIcon} />
              </div>
              <Text as="p" variant="bodySm" fontWeight="medium">
                <span style={{ fontWeight: 600 }}>Pro tip:</span> Compare periods to spot trends. Focus on high-converting channels.
              </Text>
            </div>
          </div>
        </>
      )}

      <Modal
        open={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        title={
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: `linear-gradient(135deg, ${THEME.primary}, ${THEME.secondary})`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon source={HomeIcon} tone="text-inverse" />
            </div>
            <span>Channel Breakdown Details</span>
          </div>
        }
        large
      >
        <Modal.Section>
          <Box padding="400">
            {/* Summary Header */}
            <div
              style={{
                background: `linear-gradient(135deg, ${THEME.accent}30, ${THEME.background})`,
                borderRadius: "16px",
                padding: "24px",
                marginBottom: "24px",
                border: `1px solid ${THEME.accent}`,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "20px" }}>
                <div>
                  <Text as="h3" variant="headingLg" fontWeight="bold">
                    All Channels Overview
                  </Text>
                  <div style={{ marginTop: "8px" }}>
                    <Badge tone="info">{selectedRange.label}</Badge>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "24px" }}>
                  <div style={{ textAlign: "center" }}>
                    <Text as="p" variant="bodySm" tone="subdued">Total Channels</Text>
                    <Text as="p" variant="heading2xl" fontWeight="bold" style={{ color: THEME.primary }}>
                      {channels.length}
                    </Text>
                  </div>
                  <div
                    style={{
                      width: "1px",
                      background: `${THEME.accent}60`,
                    }}
                  />
                  <div style={{ textAlign: "center" }}>
                    <Text as="p" variant="bodySm" tone="subdued">Total Revenue</Text>
                    <Text as="p" variant="heading2xl" fontWeight="bold" style={{ color: THEME.primary }}>
                      {formatCurrency(totalRevenueForShare)}
                    </Text>
                  </div>
                </div>
              </div>
            </div>

            <Box paddingBlockStart="200">
              {channels.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "60px 40px",
                    background: `${THEME.accent}10`,
                    borderRadius: "16px",
                    border: `1px dashed ${THEME.accent}`,
                  }}
                >
                  <div
                    style={{
                      width: "80px",
                      height: "80px",
                      margin: "0 auto 20px",
                      borderRadius: "50%",
                      background: `${THEME.accent}40`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon source={HomeIcon} tone="subdued" />
                  </div>
                  <Text as="p" variant="headingMd" fontWeight="semibold">
                    No channel data available
                  </Text>
                  <Box paddingBlockStart="200">
                    <Text as="p" variant="bodySm" tone="subdued">
                      No channel data available for this period
                    </Text>
                  </Box>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  {channels.map((channel, index) => {
                    const name = channel.name || channel.channel || channel.source || "Channel " + (index + 1);
                    const sessions = channel.sessions || channel.total_sessions || channel.visits || 0;
                    const revenue = channel.revenue !== undefined ? Number(channel.revenue) : Number(channel.total_revenue || 0);
                    const conv = channel.conversion_rate !== undefined ? Number(channel.conversion_rate) : Number(channel.cr || 0);
                    const share = totalRevenueForShare > 0 ? Math.round((revenue / totalRevenueForShare) * 100) : 0;
                    
                    // Determine performance badge
                    const isTopPerformer = index < 3 && revenue > 0;
                    const hasGoodConversion = conv >= conversionRate;

                    return (
                      <div
                        key={index}
                        style={{
                          padding: "20px",
                          background: "white",
                          borderRadius: "16px",
                          border: `2px solid ${isTopPerformer ? CHART_COLORS[index % CHART_COLORS.length] : "var(--color-border)"}`,
                          display: "flex",
                          flexDirection: "column",
                          gap: "16px",
                          transition: "all 0.3s ease",
                          position: "relative",
                          overflow: "hidden",
                        }}
                      >
                        {/* Top performer badge */}
                        {isTopPerformer && (
                          <div
                            style={{
                              position: "absolute",
                              top: 0,
                              right: 0,
                              background: `linear-gradient(135deg, ${CHART_COLORS[index % CHART_COLORS.length]}, ${CHART_COLORS[index % CHART_COLORS.length]}CC)`,
                              color: "white",
                              padding: "4px 12px",
                              fontSize: "11px",
                              fontWeight: "600",
                              borderBottomLeftRadius: "8px",
                            }}
                          >
                            {index === 0 ? "🏆 Top Performer" : `#${index + 1} Top`}
                          </div>
                        )}

                        {/* Header */}
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "14px", flex: 1 }}>
                            <div
                              style={{
                                width: "48px",
                                height: "48px",
                                borderRadius: "12px",
                                background: `linear-gradient(135deg, ${CHART_COLORS[index % CHART_COLORS.length]}, ${CHART_COLORS[index % CHART_COLORS.length]}88)`,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "white",
                                fontSize: "18px",
                                fontWeight: "700",
                                flexShrink: 0,
                              }}
                            >
                              {index + 1}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <Text as="p" variant="headingMd" fontWeight="bold">
                                {name}
                              </Text>
                              <div style={{ marginTop: "4px", display: "flex", gap: "8px", alignItems: "center" }}>
                                <Badge tone={hasGoodConversion ? "success" : "attention"}>
                                  {conv.toFixed(2)}% conversion
                                </Badge>
                                <Badge>{share}% share</Badge>
                              </div>
                            </div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <Text as="p" variant="bodySm" tone="subdued">Revenue</Text>
                            <Text as="p" variant="heading2xl" fontWeight="bold" style={{ color: THEME.primary }}>
                              {formatCurrency(revenue)}
                            </Text>
                          </div>
                        </div>

                        {/* Metrics Grid */}
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                            gap: "12px",
                          }}
                        >
                          <div
                            style={{
                              padding: "14px",
                              background: `${THEME.info}08`,
                              borderRadius: "10px",
                              border: `1px solid ${THEME.info}20`,
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                              <Icon source={ChartVerticalIcon} tone="subdued" />
                              <Text as="p" variant="bodySm" tone="subdued">Sessions</Text>
                            </div>
                            <Text as="p" variant="headingLg" fontWeight="bold">
                              {formatNumber(sessions)}
                            </Text>
                          </div>
                          
                          <div
                            style={{
                              padding: "14px",
                              background: `${THEME.success}08`,
                              borderRadius: "10px",
                              border: `1px solid ${THEME.success}20`,
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                              <Icon source={TargetIcon} tone="subdued" />
                              <Text as="p" variant="bodySm" tone="subdued">Avg. Order Value</Text>
                            </div>
                            <Text as="p" variant="headingLg" fontWeight="bold">
                              {sessions > 0 ? formatCurrency(revenue / sessions) : "$0"}
                            </Text>
                          </div>

                          <div
                            style={{
                              padding: "14px",
                              background: `${THEME.primary}08`,
                              borderRadius: "10px",
                              border: `1px solid ${THEME.primary}20`,
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                              <Icon source={CashDollarIcon} tone="subdued" />
                              <Text as="p" variant="bodySm" tone="subdued">Revenue/Session</Text>
                            </div>
                            <Text as="p" variant="headingLg" fontWeight="bold">
                              {sessions > 0 ? "$" + (revenue / sessions).toFixed(2) : "$0"}
                            </Text>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                            <Text as="p" variant="bodySm" tone="subdued">Revenue Contribution</Text>
                            <Text as="p" variant="bodySm" fontWeight="semibold">{share}%</Text>
                          </div>
                          <div
                            style={{
                              width: "100%",
                              height: "8px",
                              background: `${THEME.accent}40`,
                              borderRadius: "4px",
                              overflow: "hidden",
                            }}
                          >
                            <div
                              style={{
                                width: `${share}%`,
                                height: "100%",
                                background: `linear-gradient(90deg, ${CHART_COLORS[index % CHART_COLORS.length]}, ${CHART_COLORS[index % CHART_COLORS.length]}CC)`,
                                transition: "width 0.6s ease",
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Box>
          </Box>
        </Modal.Section>
      </Modal>
    </div>
  );
}

export default SalesChannelsOverview;
