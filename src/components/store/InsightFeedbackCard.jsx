// src/components/store/InsightFeedbackCard.jsx
// Local-only inline feedback card shown after a user insight value moment.
//
// Trigger rules (all must pass):
//   1. At least one non-neutral intent card exists
//   2. User has had a value moment (expand/click OR 20-second dwell)
//   3. User has not already submitted feedback
//   4. User has not dismissed in the last 30 days
//
// No backend calls are made. All state is kept in localStorage, scoped by shop.

import React, { useState, useEffect } from "react";
import "../../styles/global.css";

const DISMISS_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function storageKey(scope, suffix) {
  return `arka_insight_feedback_${suffix}:${scope}`;
}

function safeLocalGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function safeLocalSet(key, value) {
  try { localStorage.setItem(key, value); } catch { /* ignore */ }
}

/**
 * Check whether the feedback should be shown.
 *
 * @param {string} storageScope  – scoped identifier (shopDomain or "default-shop")
 * @returns {boolean}
 */
export function shouldShowFeedback(storageScope) {
  const scope = storageScope || "default-shop";

  // Already submitted?
  const state = safeLocalGet(storageKey(scope, "state"));
  if (state === "submitted") return false;

  // Dismissed recently?
  const dismissedAt = safeLocalGet(storageKey(scope, "dismissed_at"));
  if (dismissedAt) {
    const elapsed = Date.now() - Number(dismissedAt);
    if (elapsed < DISMISS_TTL_MS) return false;
  }

  return true;
}

/**
 * InsightFeedbackCard
 *
 * Props:
 *   shopDomain  {string}   – used to scope localStorage keys
 *   onDismiss   {Function} – called when user clicks "Later"
 */
export default function InsightFeedbackCard({ shopDomain, onDismiss }) {
  const storageScope = shopDomain || "default-shop";
  const [phase, setPhase] = useState("question"); // "question" | "detail" | "done"
  const [sentiment, setSentiment] = useState(null); // "helpful" | "not_useful"
  const [detail, setDetail] = useState("");

  // Persist helpful/not_useful immediately on selection
  function handleSentiment(value) {
    if (value === "helpful") {
      safeLocalSet(storageKey(storageScope, "state"), "submitted");
      safeLocalSet(
        storageKey(storageScope, "detail"),
        JSON.stringify({ sentiment: "helpful", at: Date.now() })
      );
      setPhase("done");
    } else {
      // Ask for optional detail text
      setSentiment("not_useful");
      setPhase("detail");
    }
  }

  function handleDetailSubmit() {
    safeLocalSet(storageKey(storageScope, "state"), "submitted");
    safeLocalSet(
      storageKey(storageScope, "detail"),
      JSON.stringify({ sentiment: "not_useful", detail, at: Date.now() })
    );
    setPhase("done");
  }

  function handleLater() {
    safeLocalSet(storageKey(storageScope, "dismissed_at"), String(Date.now()));
    if (onDismiss) onDismiss();
  }

  if (phase === "done") {
    return (
      <div className="arka-feedback-card arka-feedback-card--done">
        <span className="arka-feedback-thankyou-icon">✓</span>
        <p className="arka-feedback-thankyou">Thanks for your feedback!</p>
      </div>
    );
  }

  return (
    <div className="arka-feedback-card">
      {phase === "question" && (
        <>
          <div className="arka-feedback-header">
            <p className="arka-feedback-question">Was this insight useful?</p>
            <p className="arka-feedback-subtitle">
              Help Arka tune future recommendations for this store.
            </p>
          </div>
          <div className="arka-feedback-actions">
            <button
              className="arka-feedback-btn arka-feedback-btn--helpful"
              onClick={() => handleSentiment("helpful")}
            >
              Helpful
            </button>
            <button
              className="arka-feedback-btn arka-feedback-btn--not-useful"
              onClick={() => handleSentiment("not_useful")}
            >
              Not useful
            </button>
            <button
              className="arka-feedback-btn arka-feedback-btn--later"
              onClick={handleLater}
            >
              Later
            </button>
          </div>
        </>
      )}

      {phase === "detail" && (
        <>
          <div className="arka-feedback-header">
            <p className="arka-feedback-question">What could be better?</p>
            <p className="arka-feedback-subtitle">Optional — your response stays local.</p>
          </div>
          <textarea
            className="arka-feedback-textarea"
            placeholder="Tell us what didn't work for you…"
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            rows={3}
          />
          <div className="arka-feedback-actions">
            <button
              className="arka-feedback-btn arka-feedback-btn--helpful"
              onClick={handleDetailSubmit}
            >
              Submit
            </button>
            <button
              className="arka-feedback-btn arka-feedback-btn--later"
              onClick={handleLater}
            >
              Skip
            </button>
          </div>
        </>
      )}
    </div>
  );
}
