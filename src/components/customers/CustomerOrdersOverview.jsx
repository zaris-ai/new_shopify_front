import React, { useEffect, useState, useMemo } from "react";
import {
  Box,
  Text,
  Badge,
  SkeletonBodyText,
  Icon,
  Modal,
} from "@shopify/polaris";
import { InfoIcon, OrderIcon, ProductIcon } from "@shopify/polaris-icons";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  Cell,
} from "recharts";
import { api } from "../../lib/apiClient";

// ── Date helpers (local-date, never toISOString/UTC) ───────────────────────
function localDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const DATE_RANGES = [
  { id: "7d",  label: "Last 7 days",  days: 7  },
  { id: "30d", label: "Last 30 days", days: 30 },
  { id: "90d", label: "Last 90 days", days: 90 },
];

function getRangeDates(days) {
  const end   = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (days - 1));
  return { start_date: localDateStr(start), end_date: localDateStr(end) };
}

// ── Theme ──────────────────────────────────────────────────────────────────
const THEME = {
  primary:   "#850E35",
  secondary: "#EE6983",
  accent:    "#FFC4C4",
  background:"#FCF5EE",
  surface:   "#FFFFFF",
  success:   "#10B981",
  warning:   "#F59E0B",
  danger:    "#EF4444",
  info:      "#3B82F6",
  gray:      "#6B7280",
};

const STATUS_COLORS = {
  fulfilled: THEME.success,
  pending:   THEME.warning,
  cancelled: THEME.danger,
  refunded:  THEME.info,
  other:     THEME.gray,
};

function formatCurrency(value) {
  const num = Number(value) || 0;
  return "$" + num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ── Sub-components ─────────────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div style={{ background: THEME.surface, border: "1px solid " + THEME.accent,
      borderRadius: 12, padding: "12px 16px", boxShadow: "0 4px 12px rgba(133,14,53,0.15)" }}>
      <p style={{ margin: 0, fontWeight: 600, color: THEME.primary, marginBottom: 8 }}>{label}</p>
      {payload.map((entry, i) => (
        <p key={i} style={{ margin: "4px 0", fontSize: 13, color: THEME.gray }}>
          <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: 2,
            background: entry.color, marginRight: 8 }} />
          {entry.name}:{" "}
          <strong style={{ color: entry.color }}>
            {entry.name === "Revenue" ? formatCurrency(entry.value) : entry.value}
          </strong>
        </p>
      ))}
    </div>
  );
};

function MetricCard({ label, value, description, emphasis, icon }) {
  return (
    <div style={{
      background: emphasis
        ? "linear-gradient(135deg, " + THEME.primary + " 0%, " + THEME.secondary + " 100%)"
        : THEME.surface,
      borderRadius: 16, padding: "20px 24px", minWidth: 200,
      boxShadow: emphasis ? "0 4px 16px rgba(133,14,53,0.25)" : "0 2px 8px rgba(0,0,0,0.06)",
      border: emphasis ? "none" : "1px solid " + THEME.accent,
      flex: "1 1 200px", position: "relative", overflow: "hidden",
    }}>
      {emphasis && (
        <div style={{ position: "absolute", top: -30, right: -30, width: 80, height: 80,
          background: "rgba(255,255,255,0.1)", borderRadius: "50%" }} />
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        {icon && (
          <div style={{ width: 32, height: 32, borderRadius: 8,
            background: emphasis ? "rgba(255,255,255,0.2)" : THEME.background,
            display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon source={icon} tone="base" />
          </div>
        )}
        <span style={{ fontSize: 13, color: emphasis ? "rgba(255,255,255,0.85)" : THEME.gray, fontWeight: 500 }}>
          {label}
        </span>
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, color: emphasis ? THEME.surface : THEME.primary, marginBottom: 4 }}>
        {value}
      </div>
      {description && (
        <div style={{ fontSize: 12, color: emphasis ? "rgba(255,255,255,0.7)" : THEME.gray }}>
          {description}
        </div>
      )}
    </div>
  );
}

function MiniMetric({ label, value, color }) {
  return (
    <div style={{ background: THEME.background, borderRadius: 10, padding: "12px 16px",
      flex: "1 1 100px", textAlign: "center" }}>
      <div style={{ fontSize: 11, color: THEME.gray, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 16, fontWeight: 700, color: color || THEME.primary }}>{value}</div>
    </div>
  );
}

function ProductCard({ product, index }) {
  const title    = product.title    || "Untitled Product";
  const quantity = product.quantity || 0;
  const revenue  = product.revenue  || 0;
  return (
    <div style={{ background: THEME.surface, borderRadius: 12, padding: 16,
      border: "1px solid " + THEME.accent, display: "flex", alignItems: "center", gap: 16 }}>
      <div style={{ width: 36, height: 36, borderRadius: 10,
        background: "linear-gradient(135deg, " + THEME.primary + " 0%, " + THEME.secondary + " 100%)",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: THEME.surface, fontWeight: 700, fontSize: 14,
        opacity: Math.max(0.4, 1 - index * 0.15) }}>
        #{index + 1}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: THEME.primary,
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {title}
        </div>
        <div style={{ fontSize: 12, color: THEME.gray }}>Product ID: {product.product_id}</div>
      </div>
      <div style={{ display: "flex", gap: 24 }}>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 11, color: THEME.gray }}>Quantity</div>
          <div style={{ fontSize: 16, fontWeight: 600, color: THEME.primary }}>{quantity}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 11, color: THEME.gray }}>Revenue</div>
          <div style={{ fontSize: 16, fontWeight: 600, color: THEME.success }}>{formatCurrency(revenue)}</div>
        </div>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────
function CustomerOrdersOverview() {
  const [data,            setData]           = useState(null);
  const [loading,         setLoading]        = useState(true);
  const [error,           setError]          = useState(null);
  const [modalActive,     setModalActive]    = useState(false);
  const [selectedRangeId, setSelectedRangeId] = useState("30d");

  const selectedRange = useMemo(
    () => DATE_RANGES.find((r) => r.id === selectedRangeId) || DATE_RANGES[1],
    [selectedRangeId]
  );

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);
        const { start_date, end_date } = getRangeDates(selectedRange.days);
        const response = await api.get("/analytics/customer/orders/", {
          params: { start_date, end_date, days: selectedRange.days },
        });
        if (!cancelled) { setData(response.data || null); setError(null); }
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();
    return () => { cancelled = true; };
  }, [selectedRange]);

  const summary         = (data && data.summary)          || {};
  const statusBreakdown = (data && data.status_breakdown)  || {};
  const discountUsage   = (data && data.discount_usage)    || {};
  const ordersTrend     = (data && data.orders_trend)      || [];
  const topProducts     = (data && data.top_products)      || [];

  const totalOrders         = summary.total_orders          || 0;
  const recentOrders        = summary.recent_orders         || 0;
  const totalRevenue        = summary.total_revenue         || 0;
  const recentRevenue       = summary.recent_revenue        || 0;
  const avgOrderValue       = summary.avg_order_value       || 0;
  const recentAvgOrderValue = summary.recent_avg_order_value || 0;

  const { start_date: windowStart, end_date: windowEnd } = getRangeDates(selectedRange.days);

  const statusTotal = Object.values(statusBreakdown).reduce((s, v) => s + (v || 0), 0);
  const ordersWithDiscount  = discountUsage.orders_with_discount || 0;
  const totalDiscounts      = discountUsage.total_discounts      || 0;
  const discountRate        = discountUsage.discount_rate        || 0;
  const totalOrdersInWindow = discountUsage.total_orders         || recentOrders;

  const hasTrend       = ordersTrend.length > 0;
  const hasTopProducts = topProducts.length > 0;

  const statusChartData = useMemo(() => {
    if (!statusTotal) return [];
    return [
      { key: "fulfilled", label: "Fulfilled" },
      { key: "pending",   label: "Pending"   },
      { key: "cancelled", label: "Cancelled" },
      { key: "refunded",  label: "Refunded"  },
    ].map(({ key, label }) => {
      const count = statusBreakdown[key] || 0;
      if (!count) return null;
      return { status: key, label, count, percentage: ((count / statusTotal) * 100).toFixed(1) };
    }).filter(Boolean);
  }, [statusBreakdown, statusTotal]);

  const discountChartData = useMemo(() => {
    if (!totalOrdersInWindow) return [];
    const without = totalOrdersInWindow > ordersWithDiscount ? totalOrdersInWindow - ordersWithDiscount : 0;
    return [
      { type: "With Discount",    orders: ordersWithDiscount },
      { type: "Without Discount", orders: without            },
    ];
  }, [ordersWithDiscount, totalOrdersInWindow]);

  const topProductsChartData = useMemo(() =>
    topProducts.slice(0, 5).map((p) => ({
      name:     (p.title && p.title.length > 15 ? p.title.slice(0, 14) + "\u2026" : p.title) || "Untitled",
      quantity: p.quantity || 0,
      revenue:  p.revenue  || 0,
    })),
  [topProducts]);

  const toggleModal = () => setModalActive((v) => !v);

  return (
    <div style={{ background: THEME.background, borderRadius: 20, padding: 28 }}>

      {/* Header */}
      <div style={{ background: "linear-gradient(135deg, " + THEME.primary + " 0%, " + THEME.secondary + " 100%)",
        borderRadius: 16, padding: "24px 28px", marginBottom: 24, position: "relative", overflow: "hidden" }}>
        <div style={{ position:"absolute", top:-50, right:-50, width:150, height:150,
          background:"rgba(255,255,255,0.1)", borderRadius:"50%" }} />
        <div style={{ position:"absolute", bottom:-30, left:"30%", width:100, height:100,
          background:"rgba(255,255,255,0.05)", borderRadius:"50%" }} />

        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:12 }}>
          <div>
            <h2 style={{ margin:0, fontSize:22, fontWeight:700, color:THEME.surface }}>Orders Overview</h2>
            <p style={{ margin:"10px 0 0", fontSize:14, color:"rgba(255,255,255,0.85)" }}>
              Track order trends, revenue, fulfillment status, and discount usage
            </p>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:12, flexWrap:"wrap" }}>
            <div style={{ display:"flex", gap:4, padding:4, background:"rgba(255,255,255,0.15)", borderRadius:8 }}>
              {DATE_RANGES.map((range) => (
                <button key={range.id} onClick={() => setSelectedRangeId(range.id)} style={{
                  padding: "5px 12px", border: "none", borderRadius: 6,
                  background: selectedRangeId === range.id ? "rgba(255,255,255,0.9)" : "transparent",
                  color:      selectedRangeId === range.id ? THEME.primary : "rgba(255,255,255,0.85)",
                  fontWeight: selectedRangeId === range.id ? 700 : 500,
                  fontSize: 12, cursor: "pointer", whiteSpace: "nowrap",
                }}>
                  {range.label.replace("Last ", "")}
                </button>
              ))}
            </div>
            <Badge tone="info">{totalOrders} orders (lifetime)</Badge>
            <Badge tone="success">{selectedRange.label}: {recentOrders} orders</Badge>
            <div onClick={toggleModal} style={{ cursor:"pointer", width:36, height:36, borderRadius:10,
              background:"rgba(255,255,255,0.15)", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <Icon source={InfoIcon} tone="base" />
            </div>
          </div>
        </div>
      </div>

      {loading && <Box paddingBlockStart="400"><SkeletonBodyText lines={6} /></Box>}

      {!loading && error && (
        <div style={{ background: THEME.danger + "22", border: "1px solid " + THEME.danger, borderRadius:12, padding:16 }}>
          <Text as="p" tone="critical">Could not load orders analytics. Please try again later.</Text>
        </div>
      )}

      {!loading && !error && data && (
        <>
          {/* KPI cards — "Lifetime" bound to total_* fields, windowed bound to recent_* fields.
              Each windowed card shows windowStart → windowEnd so values are reviewer-verifiable. */}
          <div style={{ display:"flex", flexWrap:"wrap", gap:16, marginBottom:24 }}>
            <MetricCard icon={OrderIcon} emphasis
              label="Total Revenue (Lifetime)"
              value={formatCurrency(totalRevenue)}
              description="All-time revenue across every order" />
            <MetricCard
              label={"Revenue (" + selectedRange.label + ")"}
              value={formatCurrency(recentRevenue)}
              description={windowStart + " \u2192 " + windowEnd} />
            <MetricCard
              label="Avg. Order Value (Lifetime)"
              value={formatCurrency(avgOrderValue)}
              description="Average per order, all time" />
            <MetricCard
              label={"Avg. Order Value (" + selectedRange.label + ")"}
              value={formatCurrency(recentAvgOrderValue)}
              description={windowStart + " \u2192 " + windowEnd} />
          </div>

          {/* Status + Discount */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:24, marginBottom:24 }}>
            <div style={{ background:THEME.surface, borderRadius:16, padding:20, border:"1px solid " + THEME.accent }}>
              <h3 style={{ margin:0, fontSize:16, fontWeight:600, color:THEME.primary }}>Order Status Breakdown</h3>
              <p style={{ margin:"4px 0 16px", fontSize:13, color:THEME.gray }}>Distribution by fulfillment status</p>
              {statusChartData.length === 0 ? (
                <div style={{ background:THEME.background, borderRadius:12, padding:24, textAlign:"center" }}>
                  <Text as="p" variant="bodySm" tone="subdued">No status data available yet.</Text>
                </div>
              ) : (
                <>
                  <div style={{ height:180 }}>
                    <ResponsiveContainer>
                      <BarChart data={statusChartData} layout="vertical"
                        margin={{ top:8, right:16, left:0, bottom:8 }}>
                        <XAxis type="number" tick={{ fontSize:11, fill:THEME.gray }}
                          tickLine={false} axisLine={false} allowDecimals={false} />
                        <YAxis type="category" dataKey="label" width={80}
                          tick={{ fontSize:11, fill:THEME.gray }} tickLine={false} axisLine={false} />
                        <RechartsTooltip content={<ChartTooltip />} />
                        <Bar dataKey="count" name="Orders" radius={[0,8,8,0]} barSize={20}>
                          {statusChartData.map((entry) => (
                            <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || STATUS_COLORS.other} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div style={{ display:"flex", flexWrap:"wrap", gap:12, marginTop:12,
                    paddingTop:12, borderTop:"1px solid " + THEME.accent }}>
                    {statusChartData.map((entry) => (
                      <div key={entry.status} style={{ display:"flex", alignItems:"center", gap:6 }}>
                        <div style={{ width:10, height:10, borderRadius:3,
                          background: STATUS_COLORS[entry.status] || STATUS_COLORS.other }} />
                        <span style={{ fontSize:12, color:THEME.gray }}>{entry.label} ({entry.percentage}%)</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div style={{ background:THEME.surface, borderRadius:16, padding:20, border:"1px solid " + THEME.accent }}>
              <h3 style={{ margin:0, fontSize:16, fontWeight:600, color:THEME.primary }}>Discount Usage</h3>
              <p style={{ margin:"4px 0 16px", fontSize:13, color:THEME.gray }}>Orders with discounts and total value given</p>
              {discountChartData.length === 0 ? (
                <div style={{ background:THEME.background, borderRadius:12, padding:24, textAlign:"center" }}>
                  <Text as="p" variant="bodySm" tone="subdued">No discount data available yet.</Text>
                </div>
              ) : (
                <>
                  <div style={{ height:140 }}>
                    <ResponsiveContainer>
                      <BarChart data={discountChartData} margin={{ top:8, right:16, left:0, bottom:8 }}>
                        <XAxis dataKey="type" tick={{ fontSize:11, fill:THEME.gray }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fontSize:11, fill:THEME.gray }} tickLine={false} axisLine={false} allowDecimals={false} />
                        <RechartsTooltip content={<ChartTooltip />} />
                        <Bar dataKey="orders" name="Orders" radius={[8,8,0,0]} barSize={40}>
                          {discountChartData.map((entry, idx) => (
                            <Cell key={idx} fill={entry.type === "With Discount" ? THEME.info : THEME.accent} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div style={{ display:"flex", gap:12, marginTop:16 }}>
                    <MiniMetric label="With Discount"  value={ordersWithDiscount}             color={THEME.info}      />
                    <MiniMetric label="Total Given"    value={formatCurrency(totalDiscounts)} color={THEME.secondary} />
                    <MiniMetric label="Discount Rate"  value={discountRate.toFixed(1) + "%"}  color={THEME.primary}   />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Orders & Revenue Trend */}
          <div style={{ background:THEME.surface, borderRadius:16, padding:24,
            border:"1px solid " + THEME.accent, marginBottom:24 }}>
            <h3 style={{ margin:0, fontSize:18, fontWeight:600, color:THEME.primary }}>Orders &amp; Revenue Trend</h3>
            <p style={{ margin:"4px 0 20px", fontSize:13, color:THEME.gray }}>
              {selectedRange.label} &middot; {windowStart} &rarr; {windowEnd}
            </p>
            {!hasTrend ? (
              <div style={{ background:THEME.background, borderRadius:12, padding:32, textAlign:"center" }}>
                <Icon source={OrderIcon} tone="subdued" />
                <p style={{ margin:"12px 0 0", color:THEME.gray }}>No trend data for this period yet.</p>
              </div>
            ) : (
              <div style={{ height:300 }}>
                <ResponsiveContainer>
                  <AreaChart data={ordersTrend} margin={{ top:10, right:30, left:0, bottom:0 }}>
                    <defs>
                      <linearGradient id="gradOrders"  x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={THEME.primary} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={THEME.primary} stopOpacity={0}   />
                      </linearGradient>
                      <linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={THEME.success} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={THEME.success} stopOpacity={0}   />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={THEME.accent} />
                    <XAxis dataKey="date" tick={{ fontSize:11, fill:THEME.gray }} tickLine={false} axisLine={false} />
                    <YAxis yAxisId="left"  tick={{ fontSize:11, fill:THEME.gray }} tickLine={false} axisLine={false} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize:11, fill:THEME.gray }} tickLine={false} axisLine={false} />
                    <RechartsTooltip content={<ChartTooltip />} />
                    <Legend />
                    <Area yAxisId="left"  type="monotone" dataKey="count"   name="Orders"
                      stroke={THEME.primary} strokeWidth={2} fill="url(#gradOrders)"  />
                    <Area yAxisId="right" type="monotone" dataKey="revenue" name="Revenue"
                      stroke={THEME.success} strokeWidth={2} fill="url(#gradRevenue)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Top Products */}
          <div style={{ background:THEME.surface, borderRadius:16, padding:24,
            border:"1px solid " + THEME.accent, marginBottom:24 }}>
            <h3 style={{ margin:0, fontSize:18, fontWeight:600, color:THEME.primary }}>Top Products by Orders</h3>
            <p style={{ margin:"4px 0 20px", fontSize:13, color:THEME.gray }}>Products driving the most quantities and revenue</p>
            {!hasTopProducts ? (
              <div style={{ background:THEME.background, borderRadius:12, padding:32, textAlign:"center" }}>
                <Icon source={ProductIcon} tone="subdued" />
                <p style={{ margin:"12px 0 0", color:THEME.gray }}>No top products yet.</p>
              </div>
            ) : (
              <>
                {topProductsChartData.some((p) => p.quantity > 0) && (
                  <div style={{ height:220, marginBottom:20 }}>
                    <ResponsiveContainer>
                      <BarChart data={topProductsChartData} margin={{ top:8, right:16, left:0, bottom:8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={THEME.accent} />
                        <XAxis dataKey="name" tick={{ fontSize:10, fill:THEME.gray }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fontSize:11, fill:THEME.gray }} tickLine={false} axisLine={false} allowDecimals={false} />
                        <RechartsTooltip content={<ChartTooltip />} />
                        <Bar dataKey="quantity" name="Quantity" radius={[8,8,0,0]} fill={THEME.secondary} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
                <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                  {topProducts.slice(0, 5).map((product, index) => (
                    <ProductCard key={product.product_id != null ? product.product_id : index}
                      product={product} index={index} />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Insight box */}
          <div style={{ background:"linear-gradient(135deg, " + THEME.accent + "40 0%, " + THEME.background + " 100%)",
            borderRadius:16, padding:20, border:"1px solid " + THEME.accent }}>
            <div style={{ display:"flex", alignItems:"flex-start", gap:12 }}>
              <div style={{ width:36, height:36, borderRadius:10, background:THEME.primary, flexShrink:0,
                display:"flex", alignItems:"center", justifyContent:"center" }}>
                <span style={{ color:THEME.surface, fontSize:16 }}>&#128202;</span>
              </div>
              <div>
                <div style={{ fontWeight:600, color:THEME.primary, marginBottom:4 }}>Key Insights</div>
                <div style={{ fontSize:14, color:THEME.gray, lineHeight:1.5 }}>
                  Monitor whether orders and revenue are trending up or down, whether cancellations
                  and refunds are under control, and how aggressively discounts are being used.
                  Combine with product and customer views to adjust pricing, promotions, and operations.
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {modalActive && (
        <Modal open={modalActive} onClose={toggleModal} title="Orders Overview">
          <Modal.Section>
            <Text variant="bodyMd" tone="subdued">
              This overview monitors the health of your order system. All &quot;last N days&quot;
              metrics are scoped to the exact date window shown beneath each card
              ({windowStart} to {windowEnd}). Lifetime metrics cover all orders regardless of date.
              Use the date-range buttons to change the analysis window.
            </Text>
          </Modal.Section>
        </Modal>
      )}
    </div>
  );
}

export default CustomerOrdersOverview;
