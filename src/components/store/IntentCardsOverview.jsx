// src/components/store/IntentCardsOverview.jsx
// Renders "Arka Insight Pulse" — historical signals from sales, products, and inventory.
// Data comes from GET /api/analytics/store/dashboard/overview/?days=N (intent_cards field).
// No session, pixel, funnel, ROAS, or customer-event data is used.

import React, { useState } from "react";
import "../../styles/global.css";

// ── Severity palette ──────────────────────────────────────────────────────────
const SEVERITY = {
  positive: {
    bg: "#f0fdf4",
    border: "#bbf7d0",
    accent: "#16a34a",
    badge: "#dcfce7",
    badgeText: "#15803d",
    label: "Positive",
  },
  warning: {
    bg: "#fffbeb",
    border: "#fde68a",
    accent: "#d97706",
    badge: "#fef3c7",
    badgeText: "#92400e",
    label: "Warning",
  },
  critical: {
    bg: "#fff1f2",
    border: "#fecdd3",
    accent: "#e11d48",
    badge: "#ffe4e6",
    badgeText: "#be123c",
    label: "Critical",
  },
  neutral: {
    bg: "#f8fafc",
    border: "#e2e8f0",
    accent: "#475569",
    badge: "#f1f5f9",
    badgeText: "#334155",
    label: "Insight",
  },
};

const CONFIDENCE_LABELS = {
  high: "High confidence",
  medium: "Medium confidence",
  low: "Low confidence",
};

// ── Evidence label map ────────────────────────────────────────────────────────
function formatEvidenceKey(key) {
  const MAP = {
    current_revenue:            "Current revenue",
    previous_revenue:           "Previous revenue",
    revenue_change_percent:     "Revenue change",
    current_orders:             "Current orders",
    previous_orders:            "Previous orders",
    period_days:                "Period",
    current_aov:                "Current AOV",
    previous_aov:               "Previous AOV",
    aov_change_percent:         "AOV change",
    sold_product_count:         "Products sold",
    top_product_count:          "Top products",
    top_revenue_share_percent:  "Top revenue share",
    total_product_revenue:      "Total product revenue",
    top_products:               "Top products",
    active_product_count:       "Active products",
    eligible_active_product_count: "Eligible active products",
    inactive_product_count:     "Inactive products",
    inactive_ratio_percent:     "Inactive ratio",
    sample_inactive_products:   "Sample inactive products",
    low_stock_threshold:        "Low-stock threshold",
    low_stock_product_count:    "Low-stock products",
    products_missing_snapshot:  "Missing snapshots",
    sample_low_stock_products:  "Sample low-stock products",
  };
  return MAP[key] || key.replace(/_/g, " ");
}

function formatEvidenceValue(key, value) {
  if (value === null || value === undefined) return "—";
  if (key.endsWith("_percent")) return `${Number(value).toFixed(1)}%`;
  if (key === "period_days") return `${value} days`;
  if (key === "low_stock_threshold") return `< ${value} units`;
  if (key.includes("revenue") || key.includes("aov")) {
    const num = Number(value);
    if (isNaN(num)) return String(value);
    return "$" + num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return "none";
    // Array of objects with title/handle
    if (typeof value[0] === "object") {
      return value.map((v) => v.title || v.handle || JSON.stringify(v)).join(", ");
    }
    return value.join(", ");
  }
  if (typeof value === "number") return value.toLocaleString("en-US");
  return String(value);
}

// ── Single evidence table ─────────────────────────────────────────────────────
function EvidenceTable({ evidence }) {
  if (!evidence || typeof evidence !== "object") return null;
  const entries = Object.entries(evidence).filter(
    ([, v]) => v !== null && v !== undefined
  );
  if (entries.length === 0) return null;
  return (
    <div className="arka-evidence-table">
      {entries.map(([k, v]) => (
        <div key={k} className="arka-evidence-row">
          <span className="arka-evidence-label">{formatEvidenceKey(k)}</span>
          <span className="arka-evidence-value">{formatEvidenceValue(k, v)}</span>
        </div>
      ))}
    </div>
  );
}

// ── Single card ───────────────────────────────────────────────────────────────
function InsightCard({ card, hero = false, onValueMoment }) {
  const [expanded, setExpanded] = useState(false);
  const sev = SEVERITY[card.severity] || SEVERITY.neutral;
  const confLabel = CONFIDENCE_LABELS[card.confidence] || card.confidence;

  return (
    <div
      className={`arka-card ${hero ? "arka-card--hero" : "arka-card--supporting"}`}
      style={{
        background: sev.bg,
        border: `1px solid ${sev.border}`,
        borderLeft: `4px solid ${sev.accent}`,
      }}
    >
      {/* Card header */}
      <div className="arka-card-header">
        <div className="arka-card-badges">
          <span
            className="arka-badge"
            style={{ background: sev.badge, color: sev.badgeText }}
          >
            {sev.label}
          </span>
          <span className="arka-badge arka-badge--confidence">
            {confLabel}
          </span>
        </div>
        <h3 className="arka-card-title" style={{ color: sev.accent }}>
          {card.title}
        </h3>
        <p className="arka-card-summary">{card.summary}</p>
      </div>

      {/* Action */}
      {card.action && (
        <div className="arka-card-action">
          <span className="arka-action-label">Recommended next move</span>
          <p className="arka-action-text">{card.action}</p>
        </div>
      )}

      {/* Evidence toggle */}
      {card.evidence && Object.keys(card.evidence).length > 0 && (
        <div className="arka-card-evidence-toggle">
          <button
            className="arka-toggle-btn"
            onClick={() => {
              const next = !expanded;
              setExpanded(next);
              if (next && onValueMoment) onValueMoment();
            }}
            style={{ color: sev.accent }}
          >
            {expanded ? "Hide details ▲" : "Show details ▼"}
          </button>
          {expanded && <EvidenceTable evidence={card.evidence} />}
        </div>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function IntentCardsOverview({ cards = [], selectedDays = 30, onValueMoment }) {
  const [showAll, setShowAll] = useState(false);

  if (!Array.isArray(cards) || cards.length === 0) return null;

  const hero = cards[0];
  const supporting = cards.slice(1, 3);
  const overflow = cards.slice(3);
  const hasMore = overflow.length > 0;

  return (
    <div className="arka-insight-pulse">
      {/* Section header */}
      <div className="arka-pulse-header">
        <div className="arka-pulse-title-group">
          <span className="arka-pulse-icon">◈</span>
          <div>
            <h2 className="arka-pulse-title">Arka Insight Pulse</h2>
            <p className="arka-pulse-subtitle">
              Historical signals from your sales, products, and inventory —{" "}
              last {selectedDays} days.
            </p>
          </div>
        </div>
        <span className="arka-pulse-count">
          {cards.length} insight{cards.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Hero card */}
      <InsightCard card={hero} hero onValueMoment={onValueMoment} />

      {/* Supporting cards */}
      {supporting.length > 0 && (
        <div className="arka-supporting-grid">
          {supporting.map((c) => (
            <InsightCard key={c.id} card={c} onValueMoment={onValueMoment} />
          ))}
        </div>
      )}

      {/* Show more */}
      {hasMore && (
        <>
          {showAll && (
            <div className="arka-supporting-grid">
              {overflow.map((c) => (
                <InsightCard key={c.id} card={c} onValueMoment={onValueMoment} />
              ))}
            </div>
          )}
          <button
            className="arka-show-more-btn"
            onClick={() => setShowAll((v) => !v)}
          >
            {showAll
              ? "Show less ▲"
              : `Show ${overflow.length} more insight${overflow.length !== 1 ? "s" : ""} ▼`}
          </button>
        </>
      )}
    </div>
  );
}
