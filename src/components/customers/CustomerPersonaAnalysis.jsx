// src/components/customers/CustomerPersonaAnalysis.jsx
import React, { useEffect, useState, useMemo } from "react";
import {
  Box,
  Text,
  InlineStack,
  Badge,
  SkeletonBodyText,
} from "@shopify/polaris";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { api } from "../../lib/apiClient";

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
};

const PERSONA_COLORS = {
  new: THEME.info,
  loyal: THEME.success,
  vip: THEME.primary,
  churn_risk: THEME.warning,
  inactive: "#6b7280",
  other: THEME.secondary,
};

function formatCurrency(value) {
  const num = Number(value) || 0;
  return `$${num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: THEME.surface,
        border: `1px solid ${THEME.accent}`,
        borderRadius: "8px",
        padding: "12px 16px",
        boxShadow: "0 4px 12px rgba(133, 14, 53, 0.1)",
      }}
    >
      <p
        style={{
          margin: 0,
          fontWeight: "600",
          color: THEME.primary,
          marginBottom: "8px",
        }}
      >
        {label}
      </p>
      {payload.map((item, idx) => (
        <p
          key={idx}
          style={{ margin: "4px 0", fontSize: "13px", color: "#666" }}
        >
          <span style={{ color: item.color }}>●</span> {item.name}:{" "}
          {item.name.includes("spent") || item.name.includes("order value")
            ? formatCurrency(item.value)
            : item.value?.toFixed(2)}
        </p>
      ))}
    </div>
  );
}

function PersonaChip({ code, count }) {
  const color = PERSONA_COLORS[code] || PERSONA_COLORS.other;
  const label = personaLabel(code);

  return (
    <Box
      padding="300"
      borderRadius="200"
      style={{
        background: `linear-gradient(135deg, ${THEME.surface} 0%, ${color}15 100%)`,
        border: `1px solid ${color}40`,
        minWidth: "120px",
        padding: 14,
        borderRadius: 14,
      }}
    >
      <InlineStack gap="200" blockAlign="center">
        <div
          style={{
            width: "10px",
            height: "10px",
            borderRadius: "50%",
            background: color,
          }}
        />
        <Box>
          <Text as="p" variant="bodySm" fontWeight="semibold">
            <span style={{ color: THEME.primary }}>{label}</span>
          </Text>
          <Text as="p" variant="bodySm" tone="subdued">
            {count} {count === 1 ? "persona" : "personas"}
          </Text>
        </Box>
      </InlineStack>
    </Box>
  );
}

function PersonaCard({ persona, index }) {
  const code = persona.persona || "unknown";
  const label = persona.label || personaLabel(code);
  const characteristics = persona.characteristics || {};
  const avgOrders = characteristics.avg_orders || 0;
  const avgSpent =
    characteristics.avg_spent !== undefined
      ? Number(characteristics.avg_spent)
      : 0;
  const avgAov =
    characteristics.avg_aov !== undefined ? Number(characteristics.avg_aov) : 0;
  const recommendations = persona.recommendations || [];

  const color = PERSONA_COLORS[code] || PERSONA_COLORS.other;
  const bgTone = personaBgTone(code);

  return (
    <Box
      padding="400"
      borderRadius="200"
      style={{
        background: `linear-gradient(135deg, ${THEME.surface} 0%, ${color}10 100%)`,
        border: `1px solid ${THEME.accent}`,
        borderLeft: `4px solid ${color}`,
        padding: 14,
        borderRadius: 14,
      }}
    >
      {/* Header */}
      <InlineStack align="space-between" blockAlign="center">
        <Box>
          <Text as="p" variant="bodyMd" fontWeight="semibold">
            <span style={{ color: THEME.primary }}>{label}</span>
          </Text>
          <Text as="p" variant="bodySm" tone="subdued">
            Persona code: {code}
          </Text>
        </Box>
        <Badge tone={bgTone}>{personaBadgeLabel(code)}</Badge>
      </InlineStack>

      {/* Metrics */}
      <Box paddingBlockStart="300">
        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
          <Box
            padding="250"
            borderRadius="150"
            style={{ background: THEME.background, minWidth: "100px" }}
          >
            <Text as="p" variant="bodySm" tone="subdued">
              Avg. Orders
            </Text>
            <Text as="p" variant="headingSm" fontWeight="bold">
              <span style={{ color: THEME.primary }}>
                {avgOrders.toFixed(1)}
              </span>
            </Text>
          </Box>
          <Box
            padding="250"
            borderRadius="150"
            style={{ background: THEME.background, minWidth: "100px" }}
          >
            <Text as="p" variant="bodySm" tone="subdued">
              Avg. Spent
            </Text>
            <Text as="p" variant="headingSm" fontWeight="bold">
              <span style={{ color: THEME.success }}>
                {formatCurrency(avgSpent)}
              </span>
            </Text>
          </Box>
          <Box
            padding="250"
            borderRadius="150"
            style={{ background: THEME.background, minWidth: "100px" }}
          >
            <Text as="p" variant="bodySm" tone="subdued">
              Avg. AOV
            </Text>
            <Text as="p" variant="headingSm" fontWeight="bold">
              <span style={{ color: THEME.info }}>
                {formatCurrency(avgAov)}
              </span>
            </Text>
          </Box>
        </div>
      </Box>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <Box paddingBlockStart="300">
          <Text as="p" variant="bodySm" fontWeight="semibold">
            <span style={{ color: THEME.primary }}>Recommendations</span>
          </Text>
          <Box paddingBlockStart="150">
            <ul style={{ margin: 0, paddingLeft: "20px" }}>
              {recommendations.slice(0, 3).map((rec, idx) => (
                <li
                  key={idx}
                  style={{
                    color: "#666",
                    fontSize: "13px",
                    marginBottom: "4px",
                  }}
                >
                  {rec}
                </li>
              ))}
            </ul>
          </Box>
        </Box>
      )}
    </Box>
  );
}

function CustomerPersonaAnalysis() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);
        const response = await api.get(
          "/analytics/customer/analytics/persona-analysis/"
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

    fetchData();
    return () => {
      cancelled = true;
    };
  }, []);

  const personas = data?.personas || [];
  const personaCount = personas.length;
  const hasPersonas = personaCount > 0;

  const personaCounts = useMemo(() => {
    const counts = {};
    personas.forEach((p) => {
      const code = p.persona || "other";
      counts[code] = (counts[code] || 0) + 1;
    });
    return counts;
  }, [personas]);

  const personaChartData = useMemo(
    () =>
      personas.map((persona) => {
        const code = persona.persona || "unknown";
        const label = persona.label || personaLabel(code);
        const characteristics = persona.characteristics || {};
        const avgOrders = characteristics.avg_orders || 0;
        const avgSpent =
          characteristics.avg_spent !== undefined
            ? Number(characteristics.avg_spent)
            : 0;
        const avgAov =
          characteristics.avg_aov !== undefined
            ? Number(characteristics.avg_aov)
            : 0;

        return { code, name: label, avgOrders, avgSpent, avgAov };
      }),
    [personas]
  );

  const hasChartData =
    personaChartData.length > 0 &&
    personaChartData.some(
      (p) => p.avgOrders > 0 || p.avgSpent > 0 || p.avgAov > 0
    );

  return (
    <div
      style={{
        padding: "28px",
        borderRadius: "12px",
        background: THEME.surface,
        border: `1px solid ${THEME.accent}`,
        boxShadow: "0 4px 16px rgba(133, 14, 53, 0.06)",
      }}
    >
      {/* Header */}
      <InlineStack align="space-between" blockAlign="center">
        <Box>
          <Text as="h2" variant="headingMd" fontWeight="bold">
            <span style={{ color: THEME.primary }}>Customer Personas</span>
          </Text>
          <div style={{ marginTop: '6px' }}>
            <Text as="p" variant="bodySm" tone="subdued">
              Group customers by behavior and value to prioritize lifecycle
              strategy
            </Text>
          </div>
        </Box>
        <InlineStack gap="200" blockAlign="center">
          {hasPersonas ? (
            <Badge tone="info">{personaCount} personas detected</Badge>
          ) : (
            <Badge tone="attention">No personas yet</Badge>
          )}
        </InlineStack>
      </InlineStack>

      {/* Loading */}
      {loading && (
        <Box paddingBlockStart="400">
          <SkeletonBodyText lines={4} />
        </Box>
      )}

      {/* Error */}
      {!loading && error && (
        <Box paddingBlockStart="400">
          <Box
            padding="400"
            borderRadius="200"
            style={{
              background: `${THEME.danger}10`,
              border: `1px solid ${THEME.danger}30`,
            }}
          >
            <Text as="p" tone="critical">
              Couldn't load persona analysis. Please try again later.
            </Text>
          </Box>
        </Box>
      )}

      {/* Content */}
      {!loading && !error && (
        <>
          {/* Persona Coverage Chips */}
          {hasPersonas && (
            <Box paddingBlockStart="400">
              <Text as="h3" variant="headingSm" fontWeight="semibold">
                <span style={{ color: THEME.primary }}>Persona Coverage</span>
              </Text>
              <Text as="p" variant="bodySm" tone="subdued">
                Quick overview of persona distribution
              </Text>
              <Box paddingBlockStart="300">
                <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
                  {["new", "loyal", "vip", "churn_risk", "inactive"].map(
                    (code) => {
                      const count = personaCounts[code] || 0;
                      if (!count) return null;
                      return (
                        <PersonaChip key={code} code={code} count={count} />
                      );
                    }
                  )}
                </div>
              </Box>
            </Box>
          )}

          {!hasPersonas && (
            <Box paddingBlockStart="400">
              <Box
                padding="400"
                borderRadius="200"
                style={{ background: THEME.background }}
              >
                <Text as="p" variant="bodySm" tone="subdued">
                  No customer personas identified yet. As more order and
                  behavior data accumulates, personas like "New", "Loyal", and
                  "Churn Risk" will appear here.
                </Text>
              </Box>
            </Box>
          )}

          {/* Behavior Comparison Chart */}
          {hasPersonas && (
            <Box paddingBlockStart="500">
              <Text as="h3" variant="headingSm" fontWeight="semibold">
                <span style={{ color: THEME.primary }}>
                  Persona Behavior Comparison
                </span>
              </Text>
              <Text as="p" variant="bodySm" tone="subdued">
                Compare avg orders, spend, and order value across personas
              </Text>
              <Box paddingBlockStart="300" style={{ height: "320px" }}>
                {!hasChartData ? (
                  <Box
                    padding="400"
                    borderRadius="200"
                    style={{ background: THEME.background }}
                  >
                    <Text as="p" variant="bodySm" tone="subdued">
                      Not enough data yet for meaningful comparison.
                    </Text>
                  </Box>
                ) : (
                  <ResponsiveContainer>
                    <BarChart
                      data={personaChartData}
                      margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        stroke={THEME.accent}
                        strokeDasharray="3 3"
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: "#666" }}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#666" }}
                        allowDecimals={false}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Bar
                        dataKey="avgOrders"
                        name="Avg. orders"
                        fill={THEME.primary}
                        radius={[4, 4, 0, 0]}
                        barSize={20}
                      />
                      <Bar
                        dataKey="avgSpent"
                        name="Avg. spent"
                        fill={THEME.success}
                        radius={[4, 4, 0, 0]}
                        barSize={20}
                      />
                      <Bar
                        dataKey="avgAov"
                        name="Avg. order value"
                        fill={THEME.info}
                        radius={[4, 4, 0, 0]}
                        barSize={20}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </Box>
            </Box>
          )}

          {/* Persona Cards */}
          {hasPersonas && (
            <Box paddingBlockStart="500">
              <Text as="h3" variant="headingSm" fontWeight="semibold">
                <span style={{ color: THEME.primary }}>
                  Persona Details & Playbooks
                </span>
              </Text>
              <Text as="p" variant="bodySm" tone="subdued">
                Detailed view of each persona with recommendations
              </Text>
              <Box paddingBlockStart="300">
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                  }}
                >
                  {personas.map((persona, index) => (
                    <PersonaCard
                      key={persona.persona + "-" + index}
                      persona={persona}
                      index={index}
                    />
                  ))}
                </div>
              </Box>
            </Box>
          )}

          {/* Insight Box */}
          <Box paddingBlockStart="400">
            <Box
              padding="400"
              borderRadius="200"
              style={{
                background: `linear-gradient(135deg, ${THEME.background} 0%, ${THEME.accent}30 100%)`,
                borderLeft: `4px solid ${THEME.secondary}`,
                padding: 14,
                borderRadius: 14,
              }}
            >
              <Text as="p" variant="bodySm">
                <span style={{ color: THEME.primary, fontWeight: "500" }}>
                  💡 Use persona insights to create targeted campaigns. VIP
                  personas deserve exclusive offers, while churn-risk personas
                  need win-back flows.
                </span>
              </Text>
            </Box>
          </Box>
        </>
      )}
    </div>
  );
}

function personaLabel(code) {
  switch (code) {
    case "new":
      return "New Customer";
    case "loyal":
      return "Loyal Customer";
    case "vip":
      return "VIP Customer";
    case "churn_risk":
      return "Churn Risk";
    case "inactive":
      return "Inactive";
    default:
      return code || "Unknown";
  }
}

function personaBgTone(code) {
  switch (code) {
    case "vip":
      return "success";
    case "loyal":
      return "new";
    case "new":
      return "info";
    case "churn_risk":
      return "attention";
    case "inactive":
      return "critical";
    default:
      return "info";
  }
}

function personaBadgeLabel(code) {
  switch (code) {
    case "vip":
      return "High Value";
    case "loyal":
      return "Engaged";
    case "new":
      return "Recent";
    case "churn_risk":
      return "At Risk";
    case "inactive":
      return "Dormant";
    default:
      return "Active";
  }
}

export default CustomerPersonaAnalysis;
