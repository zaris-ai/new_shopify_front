import { Button } from "@shopify/polaris";
import { RefreshIcon } from "@shopify/polaris-icons";
import React, { useState } from "react";
import { api } from "../../lib/apiClient";

/**
 * DashboardHeader - A prominent header for dashboard pages
 *
 * @param {string} title - Main heading
 * @param {string} subtitle - Description text
 * @param {React.ReactNode} actions - Optional action buttons
 * @param {React.ReactNode} icon - Optional icon
 */
export default function DashboardHeader({ title, subtitle, actions, icon }) {
  const headerStyle = {
    background:
      "linear-gradient(135deg, var(--color-primary) 0%, var(--color-primary-light) 50%, var(--color-secondary) 100%)",
    color: "var(--color-text-on-primary)",
    padding: "var(--space-8) var(--space-6)",
    borderRadius: "var(--radius-lg)",
    marginBottom: "var(--space-6)",
    position: "relative",
    overflow: "hidden",
    width : '100%'
  };

  const decorativeStyle = {
    position: "absolute",
    top: "-50%",
    right: "-10%",
    width: "50%",
    height: "200%",
    background:
      "radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)",
    pointerEvents: "none",
  };

  const decorative2Style = {
    position: "absolute",
    bottom: "-30%",
    left: "10%",
    width: "30%",
    height: "150%",
    background:
      "radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 60%)",
    pointerEvents: "none",
  };

  const contentStyle = {
    position: "relative",
    zIndex: 1,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    flexWrap: "wrap",
    gap: "var(--space-4)",
  };

  const textContainerStyle = {
    flex: "1 1 auto",
  };

  const titleContainerStyle = {
    display: "flex",
    alignItems: "center",
    gap: "var(--space-3)",
    marginBottom: "var(--space-2)",
  };

  const iconStyle = {
    width: "40px",
    height: "40px",
    background: "rgba(255, 255, 255, 0.2)",
    borderRadius: "var(--radius-md)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  };

  const titleStyle = {
    fontSize: "var(--font-size-2xl)",
    fontWeight: 700,
    margin: 0,
    letterSpacing: "-0.5px",
  };

  const subtitleStyle = {
    fontSize: "var(--font-size-md)",
    opacity: 0.9,
    margin: 0,
    maxWidth: "600px",
    lineHeight: 1.5,
  };

  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState(null);

  const handleSync = async () => {
    try {
      setSyncing(true);
      setSyncMessage(null);

      await api.post("/store/sync/");

      setSyncMessage({
        type: "success",
        text: "Sync started successfully! Data will be updated shortly.",
      });

      // Clear message after 5 seconds
      setTimeout(() => setSyncMessage(null), 5000);
    } catch (err) {
      console.error("Failed to trigger sync:", err);
      setSyncMessage({
        type: "error",
        text: "Failed to start sync. Please try again.",
      });
      setTimeout(() => setSyncMessage(null), 5000);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div style={headerStyle}>
      <div className="">
        <div style={decorativeStyle} />
        <div style={decorative2Style} />
        <div style={contentStyle}>
          <div style={textContainerStyle}>
            <div style={titleContainerStyle}>
              {icon && <div style={iconStyle}>{icon}</div>}
              <h1 style={titleStyle}>{title}</h1>
            </div>
            {subtitle && <p style={subtitleStyle}>{subtitle}</p>}
          </div>
          {actions && <div>{actions}</div>}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: "8px",
        }}
      >
        <Button
          icon={RefreshIcon}
          onClick={handleSync}
          loading={syncing}
          disabled={syncing}
          variant="primary"
        >
          {syncing ? "Syncing..." : "Sync Data"}
        </Button>

        {syncMessage && (
          <div
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              fontSize: "13px",
              background:
                syncMessage.type === "success" ? "#10B98120" : "#EF444420",
              color: syncMessage.type === "success" ? "#628141" : "#F4F4F4",
              border: `1px solid ${
                syncMessage.type === "success" ? "#628141" : "#F4F4F4"
              }`,
            }}
          >
            {syncMessage.text}
          </div>
        )}
      </div>
    </div>
  );
}
