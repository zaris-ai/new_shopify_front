// src/components/SessionTokenProvider.jsx
import { useEffect, useState } from "react";
import { setSessionTokenFetcher } from "../lib/apiClient";

/**
 * Component that initializes App Bridge (via CDN) and configures session token fetching.
 * The CDN script (https://cdn.shopify.com/shopifycloud/app-bridge.js) creates a global
 * `shopify` object when the app is embedded in Shopify Admin.
 */
export function SessionTokenProvider({ children }) {
  const [isReady, setIsReady] = useState(false);
  const [debugInfo, setDebugInfo] = useState({});

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const host = params.get("host");
    const shop = params.get("shop");
    const embedded = params.get("embedded");
    const session = params.get("session");
    const locale = params.get("locale");

    // Detailed environment check
    const envCheck = {
      hasHost: !!host,
      hasShop: !!shop,
      hasEmbedded: !!embedded,
      hasSession: !!session,
      isInIframe: window.self !== window.top,
      currentUrl: window.location.href,
      referrer: document.referrer,
      ancestorOrigins: window.location.ancestorOrigins ? Array.from(window.location.ancestorOrigins) : [],
    };

    console.log("🔍 ENVIRONMENT CHECK:", envCheck);
    setDebugInfo(prev => ({ ...prev, envCheck }));

    // Check if we're actually embedded in Shopify
    if (!envCheck.isInIframe) {
      console.warn("⚠️ App is NOT running in an iframe - session tokens won't work!");
      console.warn("⚠️ Make sure to access your app through Shopify Admin, not directly via URL");
    }

    // Only initialize App Bridge if we're embedded (have host parameter)
    if (!host) {
      console.log("ℹ️ Not embedded in Shopify - skipping App Bridge initialization");
      console.log("ℹ️ To test session tokens, install the app and open it from Shopify Admin");
      setIsReady(true);
      return;
    }

    console.log("🔧 Initializing App Bridge via CDN...", { shop, host, embedded, locale });

    const initializeAppBridge = async () => {
      try {
        // Wait for the CDN script to create the global shopify object
        let attempts = 0;
        const maxAttempts = 50; // 5 seconds max
        
        while (!window.shopify && attempts < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, 100));
          attempts++;
        }
        
        if (!window.shopify) {
          throw new Error("App Bridge CDN script did not load");
        }

        const shopifyMethods = Object.keys(window.shopify);
        console.log("✅ App Bridge CDN loaded, available methods:", shopifyMethods);
        setDebugInfo(prev => ({ ...prev, shopifyMethods }));
        
        // Check if API key meta tag is set
        const apiKeyMeta = document.querySelector('meta[name="shopify-api-key"]');
        const apiKey = apiKeyMeta ? apiKeyMeta.getAttribute('content') : null;
        console.log("📝 API Key meta tag:", apiKey || "NOT FOUND");
        
        if (!apiKey || apiKey.includes('%')) {
          console.error("❌ API Key meta tag is missing or not replaced!");
        }

        // Check App Bridge config if available
        if (window.shopify.config) {
          try {
            const config = await window.shopify.config;
            console.log("📋 App Bridge config:", config);
            setDebugInfo(prev => ({ ...prev, appBridgeConfig: config }));
          } catch (e) {
            console.log("📋 Could not get App Bridge config:", e.message);
          }
        }

        // CRITICAL: Wait for App Bridge to be ready before using idToken
        if (window.shopify.ready) {
          console.log("⏳ Waiting for shopify.ready...");
          const readyStart = Date.now();
          await window.shopify.ready;
          const readyTime = Date.now() - readyStart;
          console.log(`✅ App Bridge is ready! (took ${readyTime}ms)`);
          setDebugInfo(prev => ({ ...prev, readyTime }));
        }

        // Test idToken immediately to see if it works
        console.log("🧪 Testing idToken() immediately...");
        const testStart = Date.now();
        
        try {
          const testTokenPromise = window.shopify.idToken();
          const testTimeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error("Test idToken() timed out after 3s")), 3000)
          );
          
          const testToken = await Promise.race([testTokenPromise, testTimeoutPromise]);
          const testTime = Date.now() - testStart;
          
          if (testToken) {
            console.log(`✅ TEST SUCCESS! idToken() works! (took ${testTime}ms)`);
            console.log("🎫 Token preview:", testToken.substring(0, 50) + "...");
            
            // Decode and show token payload (without verification)
            try {
              const payload = JSON.parse(atob(testToken.split('.')[1]));
              console.log("📦 Token payload:", payload);
              setDebugInfo(prev => ({ ...prev, tokenPayload: payload, tokenWorks: true }));
            } catch (e) {
              console.log("Could not decode token payload");
            }
          } else {
            console.warn("⚠️ TEST: idToken() returned empty/null");
            setDebugInfo(prev => ({ ...prev, tokenWorks: false, tokenError: "empty" }));
          }
        } catch (testErr) {
          const testTime = Date.now() - testStart;
          console.error(`❌ TEST FAILED: idToken() error after ${testTime}ms:`, testErr.message);
          setDebugInfo(prev => ({ ...prev, tokenWorks: false, tokenError: testErr.message }));
          
          // Additional diagnostics on failure
          console.log("🔍 Additional diagnostics:");
          console.log("  - window.shopify exists:", !!window.shopify);
          console.log("  - idToken is function:", typeof window.shopify.idToken === 'function');
          console.log("  - In iframe:", window.self !== window.top);
          console.log("  - Host param:", host);
          console.log("  - Shop param:", shop);
        }

        // Set up the session token fetcher for apiClient
        setSessionTokenFetcher(async () => {
          console.log("🔑 Fetching session token via CDN App Bridge...");
          
          if (typeof window.shopify.idToken !== 'function') {
            console.error("❌ shopify.idToken is not available");
            return null;
          }
          
          try {
            // Add timeout to prevent infinite hang
            const fetchStart = Date.now();
            const tokenPromise = window.shopify.idToken();
            const timeoutPromise = new Promise((_, reject) => 
              setTimeout(() => reject(new Error("idToken() timed out after 5s")), 5000)
            );
            
            const token = await Promise.race([tokenPromise, timeoutPromise]);
            const fetchTime = Date.now() - fetchStart;
            
            if (!token) {
              console.warn(`⚠️ idToken() returned empty after ${fetchTime}ms`);
              return null;
            }
            
            console.log(`✅ Token received! (${fetchTime}ms, length: ${token.length})`);
            return token;
          } catch (err) {
            console.error("❌ idToken() error:", err.message);
            // Return null instead of throwing - let request proceed without token
            // Backend has TEMPORARY BYPASS enabled
            return null;
          }
        });

        console.log("✅ Session token fetcher configured successfully");
        setIsReady(true);
      } catch (error) {
        console.error("❌ Failed to initialize App Bridge:", error);
        setDebugInfo(prev => ({ ...prev, initError: error.message }));
        setIsReady(true); // Still render children even if setup fails
      }
    };

    initializeAppBridge();
  }, []);

  // Wait for App Bridge to be ready before rendering children
  if (!isReady) {
    return (
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        flexDirection: "column",
        gap: "10px",
      }}>
        <div>Initializing App Bridge...</div>
        <div style={{ fontSize: "12px", color: "#666" }}>Check console for detailed logs</div>
      </div>
    );
  }

  // Show debug panel in development or when there are issues
  const showDebugPanel = debugInfo.tokenWorks === false || debugInfo.initError;

  return (
    <>
      {showDebugPanel && (
        <div style={{
          position: "fixed",
          bottom: "10px",
          right: "10px",
          background: "#fff3cd",
          border: "1px solid #ffc107",
          borderRadius: "8px",
          padding: "12px",
          maxWidth: "400px",
          fontSize: "12px",
          zIndex: 9999,
          boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
        }}>
          <div style={{ fontWeight: "bold", marginBottom: "8px", color: "#856404" }}>
            ⚠️ Session Token Debug Info
          </div>
          {debugInfo.tokenError && (
            <div style={{ color: "#721c24", marginBottom: "4px" }}>
              Error: {debugInfo.tokenError}
            </div>
          )}
          {debugInfo.envCheck && (
            <div style={{ marginBottom: "4px" }}>
              <div>In iframe: {debugInfo.envCheck.isInIframe ? "✅ Yes" : "❌ No"}</div>
              <div>Has host: {debugInfo.envCheck.hasHost ? "✅ Yes" : "❌ No"}</div>
              <div>Has shop: {debugInfo.envCheck.hasShop ? "✅ Yes" : "❌ No"}</div>
            </div>
          )}
          <div style={{ marginTop: "8px", color: "#666" }}>
            {!debugInfo.envCheck?.isInIframe && (
              <div>💡 Tip: Access app through Shopify Admin, not directly via URL</div>
            )}
            {debugInfo.tokenError?.includes("timeout") && (
              <div>💡 Tip: Try disabling ad blockers and browser extensions</div>
            )}
          </div>
          <button 
            onClick={() => setDebugInfo(prev => ({ ...prev, tokenWorks: true }))}
            style={{
              marginTop: "8px",
              padding: "4px 8px",
              fontSize: "11px",
              cursor: "pointer",
            }}
          >
            Dismiss
          </button>
        </div>
      )}
      {children}
    </>
  );
}
