import React, { useEffect, useState, useMemo } from "react";
import {
  Box,
  Text,
  InlineStack,
  Badge,
  SkeletonBodyText,
  Button,
  ButtonGroup,
  Icon,
  Modal,
} from "@shopify/polaris";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  FunnelChart,
  Funnel,
  LabelList,
} from "recharts";
import { api } from "../../lib/apiClient";
import { InfoIcon } from "@shopify/polaris-icons";
import { ChartCard, MetricPill, KPIGrid, EmptyState, CHART_COLORS } from "../shared";

// Theme colors for funnel
const FUNNEL_COLORS = [
  '#850E35', // Primary - Sessions
  '#a01240', // Primary light - Product views
  '#EE6983', // Secondary - Add to cart
  '#f48a9e', // Secondary light - Checkout
  '#FFC4C4', // Accent - Purchase
];

// Time range options
const DATE_RANGES = [
  { id: "7d", label: "Last 7 days", days: 7 },
  { id: "30d", label: "Last 30 days", days: 30 },
  { id: "90d", label: "Last 90 days", days: 90 },
];

// Channel options
const CHANNEL_OPTIONS = [
  { id: "all", label: "All channels", apiValue: undefined },
  { id: "new", label: "New customers", apiValue: "new" },
];

// Device options
const DEVICE_OPTIONS = [
  { id: "all", label: "All devices", apiValue: undefined },
  { id: "mobile", label: "Mobile", apiValue: "mobile" },
  { id: "desktop", label: "Desktop", apiValue: "desktop" },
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

function humanizeStage(stage) {
  const map = {
    sessions: "Sessions",
    product_views: "Product views",
    add_to_cart: "Add to cart",
    checkout_started: "Checkout started",
    purchase_completed: "Purchase completed",
  };
  return map[stage] || stage;
}

function formatMinutes(value) {
  const minutes = Number(value) || 0;
  if (minutes < 60) return `${minutes.toFixed(0)} min`;
  const hours = minutes / 60;
  if (hours < 24) return `${hours.toFixed(1)} h`;
  const days = hours / 24;
  return `${days.toFixed(1)} d`;
}

// Custom Tooltip component for charts
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  
  return (
    <div className="custom-tooltip">
      <p className="custom-tooltip__label">{label}</p>
      {payload.map((entry, index) => (
        <p key={index} className="custom-tooltip__value" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}
          {entry.name === 'Reach' || entry.name === 'Drop-off' ? '%' : ''}
        </p>
      ))}
    </div>
  );
};

function SalesFunnelOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [selectedRangeId, setSelectedRangeId] = useState("7d");
  const [selectedChannelId, setSelectedChannelId] = useState("all");
  const [selectedDeviceId, setSelectedDeviceId] = useState("all");

  const selectedRange = useMemo(
    () => DATE_RANGES.find((r) => r.id === selectedRangeId) || DATE_RANGES[0],
    [selectedRangeId]
  );
  const selectedChannel = useMemo(
    () => CHANNEL_OPTIONS.find((c) => c.id === selectedChannelId) || CHANNEL_OPTIONS[0],
    [selectedChannelId]
  );
  const selectedDevice = useMemo(
    () => DEVICE_OPTIONS.find((d) => d.id === selectedDeviceId) || DEVICE_OPTIONS[0],
    [selectedDeviceId]
  );

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);

        const { start_date, end_date } = getRangeDates(selectedRange.days);

        const params = {
          start_date,
          end_date,
        };

        if (selectedChannel.apiValue) {
          params.channel = selectedChannel.apiValue;
        }
        if (selectedDevice.apiValue) {
          params.device_type = selectedDevice.apiValue;
        }

        const response = await api.get("/analytics/store/sales/funnel/", {
          params,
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

    return () => {
      cancelled = true;
    };
  }, [selectedRange, selectedChannel, selectedDevice]);

  const funnelStages = data?.funnel_stages || [];
  const overallConversionRate = data?.overall_conversion_rate || 0;
  const averageTimeToPurchase = data?.average_time_to_purchase || 0;

  const hasTraffic = funnelStages.length > 0 && (funnelStages[0].count || 0) > 0;

  const chartData = useMemo(() => {
    if (!funnelStages || funnelStages.length === 0) return [];
    return funnelStages.map((stage, index) => ({
      name: humanizeStage(stage.stage),
      value: Number(stage.percentage || 0),
      count: Number(stage.count || 0),
      dropOff: Number(stage.drop_off_rate || 0),
      fill: FUNNEL_COLORS[index % FUNNEL_COLORS.length],
    }));
  }, [funnelStages]);

  const hasChartData = chartData.length > 0 && chartData.some((s) => s.value > 0 || s.count > 0);

  const toggleModal = () => setIsModalOpen(!isModalOpen);

  // Filter controls
  const filterControls = (
    <InlineStack gap="300" blockAlign="center" wrap>
      <ButtonGroup segmented>
        {DATE_RANGES.map((range) => (
          <Button
            key={range.id}
            size="slim"
            pressed={selectedRangeId === range.id}
            onClick={() => setSelectedRangeId(range.id)}
          >
            {range.label.replace("Last ", "")}
          </Button>
        ))}
      </ButtonGroup>

      <ButtonGroup segmented>
        {CHANNEL_OPTIONS.map((ch) => (
          <Button
            key={ch.id}
            size="slim"
            pressed={selectedChannelId === ch.id}
            onClick={() => setSelectedChannelId(ch.id)}
          >
            {ch.label}
          </Button>
        ))}
      </ButtonGroup>

      <ButtonGroup segmented>
        {DEVICE_OPTIONS.map((d) => (
          <Button
            key={d.id}
            size="slim"
            pressed={selectedDeviceId === d.id}
            onClick={() => setSelectedDeviceId(d.id)}
          >
            {d.label}
          </Button>
        ))}
      </ButtonGroup>

      <Box onClick={toggleModal} style={{ cursor: "pointer" }}>
        <Icon source={InfoIcon} tone="base" />
      </Box>
    </InlineStack>
  );

  const statusBadge = hasTraffic ? (
    <Badge tone="success">Active</Badge>
  ) : (
    <Badge tone="attention">No data</Badge>
  );

  return (
    <ChartCard
      title="Sales Funnel Performance"
      subtitle="Track how visitors progress through your conversion funnel — from first visit to completed purchase."
      actions={filterControls}
      badge={statusBadge}
      minHeight={400}
    >
      {/* Info Modal */}
      <Modal
        open={isModalOpen}
        onClose={toggleModal}
        title="Understanding Your Sales Funnel"
      >
        <Modal.Section>
          <Box padding="400">
            <Text as="p" variant="bodyMd">
              The sales funnel visualizes your customer journey through five key stages:
            </Text>
            <Box paddingBlockStart="300">
              {[
                { stage: 'Sessions', desc: 'Total unique visits to your store' },
                { stage: 'Product Views', desc: 'Visitors who viewed at least one product' },
                { stage: 'Add to Cart', desc: 'Visitors who added items to their cart' },
                { stage: 'Checkout Started', desc: 'Visitors who began the checkout process' },
                { stage: 'Purchase Completed', desc: 'Visitors who completed a purchase' },
              ].map((item, i) => (
                <Box key={i} paddingBlockStart="200">
                  <Text as="p" variant="bodyMd" fontWeight="semibold">
                    {item.stage}
                  </Text>
                  <Text as="p" variant="bodySm" tone="subdued">
                    {item.desc}
                  </Text>
                </Box>
              ))}
            </Box>
            <Box paddingBlockStart="400">
              <Text as="p" variant="bodySm" tone="subdued">
                💡 Focus on stages with the highest drop-off rates. These represent
                the best opportunities to improve your conversion.
              </Text>
            </Box>
          </Box>
        </Modal.Section>
      </Modal>

      {/* Loading State */}
      {loading && (
        <Box paddingBlockStart="300">
          <SkeletonBodyText lines={6} />
        </Box>
      )}

      {/* Error State */}
      {!loading && error && (
        <EmptyState
          title="Couldn't load funnel data"
          description="Please try again later or check your connection."
          icon="⚠️"
        />
      )}

      {/* Data Display */}
      {!loading && !error && (
        <>
          {/* KPI Metrics */}
          <KPIGrid columns={3}>
            <MetricPill
              label="Overall Conversion Rate"
              value={`${overallConversionRate.toFixed(2)}%`}
              description="Sessions that result in a purchase"
              highlightTone={overallConversionRate > 2 ? "success" : overallConversionRate > 0 ? "info" : undefined}
              emphasis
            />
            <MetricPill
              label="Avg. Time to Purchase"
              value={formatMinutes(averageTimeToPurchase)}
              description="From first visit to completed order"
            />
            <MetricPill
              label="Total Sessions"
              value={(funnelStages[0]?.count || 0).toLocaleString()}
              description={`${selectedRange.label} · ${selectedChannel.label}`}
            />
          </KPIGrid>

          {/* Funnel Visualization */}
          <Box paddingBlockStart="400">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
              {/* Funnel Chart */}
              <div style={{ 
                background: 'var(--color-background-alt)', 
                borderRadius: 'var(--radius-lg)', 
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
              }}>
                <Text as="h3" variant="headingSm">Conversion by Stage</Text>
                <div style={{ marginTop: '6px' }}>
                  <Text as="p" variant="bodySm" tone="subdued">
                    Percentage of sessions reaching each funnel step
                  </Text>
                </div>
                
                <div style={{ 
                  flex: 1, 
                  minHeight: 320, 
                  width: '100%', 
                  marginTop: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  {hasChartData ? (
                    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                      {chartData.map((stage, index) => {
                        // Create funnel effect: first bar is 100%, last bar is smaller
                        const totalStages = chartData.length;
                        const minWidthPercent = 25;
                        const maxWidthPercent = 100;
                        const widthPercent = maxWidthPercent - ((maxWidthPercent - minWidthPercent) * (index / (totalStages - 1 || 1)));
                        
                        return (
                          <div
                            key={`funnel-${index}`}
                            style={{
                              width: `${widthPercent}%`,
                              background: `linear-gradient(90deg, ${stage.fill} 0%, ${stage.fill}dd 100%)`,
                              padding: '12px 20px',
                              borderRadius: '4px',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              transition: 'all 0.3s ease',
                              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                              minWidth: '120px',
                            }}
                          >
                            <span style={{ 
                              color: 'white', 
                              fontSize: '13px', 
                              fontWeight: 500,
                              textShadow: '0 1px 2px rgba(0,0,0,0.2)',
                            }}>
                              {stage.name}
                            </span>
                            <span style={{ 
                              color: 'white', 
                              fontSize: '14px', 
                              fontWeight: 700,
                              textShadow: '0 1px 2px rgba(0,0,0,0.2)',
                            }}>
                              {stage.value.toFixed(1)}%
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <EmptyState
                      title="No funnel data yet"
                      description="Data will appear once you have traffic"
                      icon="📊"
                    />
                  )}
                </div>
              </div>

              {/* Funnel Stages List */}
              <div style={{
                background: 'var(--color-background-alt)', 
                borderRadius: 'var(--radius-lg)', 
                padding: '24px',
              }}>
                <Text as="h3" variant="headingSm">Stage Details</Text>
                <div style={{ marginTop: '6px' }}>
                  <Text as="p" variant="bodySm" tone="subdued">
                    Focus on high drop-off stages to improve conversions
                  </Text>
                </div>
                
                <div style={{ marginTop: '20px' }}>
                  {!funnelStages.length ? (
                    <div style={{ 
                      padding: '20px', 
                      background: 'white',
                      borderRadius: 'var(--radius-md)',
                      textAlign: 'center'
                    }}>
                      <Text as="p" variant="bodySm" tone="subdued">
                        No funnel stages available for this selection.
                      </Text>
                    </div>
                  ) : (
                    <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 8px' }}>
                      <tbody>
                        {funnelStages.map((stage, index) => {
                          const label = humanizeStage(stage.stage);
                          const count = stage.count || 0;
                          const percentage = stage.percentage || 0;
                          const dropOff = stage.drop_off_rate || 0;
                          const isHighDropOff = dropOff > 30;

                          return (
                            <tr
                              key={stage.stage + "-" + index}
                              style={{
                                background: `linear-gradient(90deg, ${FUNNEL_COLORS[index]}10 0%, white 100%)`,
                              }}
                            >
                              {/* Left: Label and visitors */}
                              <td style={{ 
                                padding: '14px 16px',
                                borderRadius: 'var(--radius-md) 0 0 var(--radius-md)',
                                borderLeft: `4px solid ${FUNNEL_COLORS[index]}`,
                              }}>
                                <Text as="p" variant="bodyMd" fontWeight="semibold">
                                  {label}
                                </Text>
                                <Text as="p" variant="bodySm" tone="subdued">
                                  {count.toLocaleString()} visitors
                                </Text>
                                
                                {/* Progress bar */}
                                <div style={{ 
                                  marginTop: '8px',
                                  height: '6px',
                                  background: 'rgba(133, 14, 53, 0.1)',
                                  borderRadius: '3px',
                                  overflow: 'hidden',
                                  maxWidth: '120px',
                                }}>
                                  <div style={{
                                    width: `${percentage}%`,
                                    height: '100%',
                                    background: `linear-gradient(90deg, ${FUNNEL_COLORS[index]}, ${FUNNEL_COLORS[Math.min(index + 1, FUNNEL_COLORS.length - 1)]})`,
                                    borderRadius: '3px',
                                    transition: 'width 0.5s ease-out',
                                  }} />
                                </div>
                              </td>
                              
                              {/* Middle: Percentage */}
                              <td style={{ 
                                padding: '14px 12px',
                                textAlign: 'right',
                                width: '80px',
                                verticalAlign: 'middle',
                              }}>
                                <Text as="p" variant="headingSm" fontWeight="bold">
                                  {percentage.toFixed(1)}%
                                </Text>
                              </td>

                              {/* Right: Drop-off badge */}
                              <td style={{ 
                                padding: '14px 16px 14px 12px',
                                textAlign: 'right',
                                width: '80px',
                                borderRadius: '0 var(--radius-md) var(--radius-md) 0',
                                verticalAlign: 'middle',
                              }}>
                                {dropOff > 0 ? (
                                  <span style={{
                                    display: 'inline-block',
                                    background: isHighDropOff ? '#FEE2E2' : '#FEF3C7',
                                    color: isHighDropOff ? '#DC2626' : '#D97706',
                                    fontSize: '11px',
                                    padding: '3px 8px',
                                    borderRadius: '12px',
                                    fontWeight: 500,
                                  }}>
                                    ↓{dropOff.toFixed(1)}%
                                  </span>
                                ) : (
                                  <span style={{ fontSize: '11px', color: '#9CA3AF' }}>—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </Box>

          {/* Insight Box */}
          <Box paddingBlockStart="400">
            <div style={{
              padding: 'var(--space-4)',
              background: 'linear-gradient(135deg, var(--color-accent-light) 0%, var(--color-accent) 50%)',
              borderRadius: 'var(--radius-md)',
              borderLeft: '4px solid var(--color-primary)',
            }}>
              <Text as="p" variant="bodySm" fontWeight="medium">
                💡 <strong>Pro tip:</strong> Stages with drop-off rates above 30% represent your 
                biggest optimization opportunities. Consider A/B testing checkout flow, 
                product descriptions, or pricing strategies to improve conversion.
              </Text>
            </div>
          </Box>
        </>
      )}
    </ChartCard>
  );
}

export default SalesFunnelOverview;
