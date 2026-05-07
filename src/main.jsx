import React, { useState, useEffect, useRef } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, useLocation } from "react-router-dom";

import { AppProvider as PolarisAppProvider } from "@shopify/polaris";
import { Spinner, Frame, Page, Layout, Text, Box, Button } from "@shopify/polaris";
import enTranslations from "@shopify/polaris/locales/en.json";
import "@shopify/polaris/build/esm/styles.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App.jsx";
import {
  initAuth,
  getAuthStatus,
  redirectToInstall,
  setDevelopmentMode,
  onShopSwitch,
  clearShopState,
  getShopDomain,
} from "./lib/apiClient.js";
import { SessionTokenProvider } from "./components/SessionTokenProvider.jsx";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Do not cache results indefinitely — re-fetch after 5 minutes of inactivity.
      staleTime: 5 * 60 * 1000,
      // Retry failed requests at most twice.
      retry: 2,
    },
  },
});

// Register the QueryClient cache flush as a shop-switch handler so that
// whenever the active shop changes, stale data from the previous shop is
// immediately removed.
onShopSwitch(() => {
  queryClient.clear();
  console.log("🗑️  QueryClient cache cleared due to shop switch.");
});

/**
 * Authentication wrapper that handles token fetching on app startup.
 * Also detects shop switches (URL ?shop= param changes) and flushes
 * stale cache state so data from a previous shop is never shown.
 */
function AuthProvider({ children }) {
  const [authState, setAuthState] = useState({
    loading: true,
    authenticated: false,
    error: null,
    redirecting: false,
  });

  // Track the last known shop domain so we can detect switches.
  const prevShopRef = useRef(null);

  // On every render, check whether the ?shop= param changed.
  useEffect(() => {
    const params   = new URLSearchParams(window.location.search);
    const shopNow  = params.get("shop") || getShopDomain();
    const shopPrev = prevShopRef.current;

    if (shopPrev && shopNow && shopPrev !== shopNow) {
      console.warn(`🔄 Shop switch detected: ${shopPrev} → ${shopNow}`);
      clearShopState(shopNow);
    }

    prevShopRef.current = shopNow;
  });

  useEffect(() => {
    async function authenticate() {
      try {
        // Check for development mode
        const devMode = import.meta.env.VITE_DEVELOPMENT_MODE;
        const isDevEnvironment = import.meta.env.DEV;
        const isDevelopment = devMode === 'true' || devMode === true || isDevEnvironment === true;
        
        // Set development mode in apiClient
        setDevelopmentMode(isDevelopment);
        
        console.log('🔍 Auth Check:', {
          VITE_DEVELOPMENT_MODE: devMode,
          DEV: isDevEnvironment,
          isDevelopment: isDevelopment,
          url: window.location.href
        });
        
        if (isDevelopment) {
          console.log('✅ Development mode: Authentication bypassed');
          await initAuth(); // Still init to set up shop domain
          setAuthState({
            loading: false,
            authenticated: true,
            error: null,
            redirecting: false,
          });
          return;
        }
        
        console.log('⚠️ Production mode: Running session token authentication');

        // Check if we're embedded in Shopify Admin
        const params = new URLSearchParams(window.location.search);
        const host = params.get("host");
        const shopFromUrl = params.get("shop");
        
        if (host && shopFromUrl) {
          // We're embedded in Shopify with proper context
          console.log('✅ Embedded in Shopify Admin - checking if shop is installed...');
          
          // CRITICAL: Check if shop exists in database (OAuth completed)
          // This handles first-time installation where Shopify sends us here
          // but OAuth hasn't been completed yet
          // NOTE: We use mode: 'cors' and no credentials to bypass App Bridge's fetch interceptor
          try {
            const checkUrl = `${import.meta.env.VITE_API_BASE_URL || 'https://api.arkaanalyzer.com/api/'}store/check-install?shop=${encodeURIComponent(shopFromUrl)}`;
            console.log('🔍 Checking installation at:', checkUrl);
            
            const verifyResponse = await fetch(checkUrl, { 
              method: 'GET', 
              headers: { 'Content-Type': 'application/json' },
              // Don't include credentials - this is a public endpoint
              credentials: 'omit',
              mode: 'cors',
            });
            
            console.log('🔍 Check-install response status:', verifyResponse.status);
            
            if (verifyResponse.status === 404) {
              // Shop not installed - redirect to OAuth flow
              // CRITICAL: For embedded apps, we must break out of iframe for OAuth
              console.log('🔄 Shop not installed yet, redirecting to OAuth...');
              setAuthState({
                loading: false,
                authenticated: false,
                error: null,
                redirecting: true,
              });
              
              // Use App Bridge to redirect properly from embedded context
              const installUrl = `${import.meta.env.VITE_BACKEND_URL || 'https://api.arkaanalyzer.com'}/api/store/install?shop=${encodeURIComponent(shopFromUrl)}`;
              
              if (window.shopify && window.shopify.ready) {
                // Use App Bridge redirect for proper embedded app OAuth
                console.log('🔄 Using App Bridge redirect to:', installUrl);
                await window.shopify.ready;
                // App Bridge's Redirect action opens URL in top-level window
                window.open(installUrl, '_top');
              } else {
                // Fallback: break out of iframe manually
                console.log('🔄 Using top-level redirect to:', installUrl);
                window.top.location.href = installUrl;
              }
              return;
            }
            
            console.log('✅ Shop is installed, proceeding with session tokens');
          } catch (verifyError) {
            // If verification fails, try OAuth flow
            console.warn('⚠️ Could not verify shop installation:', verifyError.message);
            console.log('🔄 Redirecting to OAuth as fallback...');
            setAuthState({
              loading: false,
              authenticated: false,
              error: null,
              redirecting: true,
            });
            
            // Use top-level redirect for OAuth (breaks out of iframe)
            const installUrl = `${import.meta.env.VITE_BACKEND_URL || 'https://api.arkaanalyzer.com'}/api/store/install?shop=${encodeURIComponent(shopFromUrl)}`;
            console.log('🔄 Fallback redirect to:', installUrl);
            window.top.location.href = installUrl;
            return;
          }
          
          // Shop is installed - proceed with session tokens
          await initAuth(true); // Skip verification, just set shop domain
          
          // Wait a bit for App Bridge to initialize before marking as authenticated
          // This prevents components from making API calls before App Bridge is ready
          await new Promise(resolve => setTimeout(resolve, 500));
          
          setAuthState({
            loading: false,
            authenticated: true, // Let session tokens handle actual auth
            error: null,
            redirecting: false,
          });
          return;
        }
        
        // Not embedded - either standalone access or missing parameters
        if (shopFromUrl && !host) {
          // We have a shop but no host - redirect to install/OAuth
          // This handles the case where merchant visits the URL directly
          console.log('⚠️ Not embedded (no host param), redirecting to Shopify OAuth...');
          setAuthState({
            loading: false,
            authenticated: false,
            error: null,
            redirecting: true,
          });
          redirectToInstall(shopFromUrl);
          return;
        }
        
        // No shop parameter at all - show error
        setAuthState({
          loading: false,
          authenticated: false,
          error: "No shop context. Please access this app from your Shopify Admin.",
          redirecting: false,
        });
      } catch (error) {
        console.error("Authentication error:", error);
        setAuthState({
          loading: false,
          authenticated: false,
          error: "Authentication failed. Please try again.",
          redirecting: false,
        });
      }
    }

    authenticate();
  }, []);

  // Show loading spinner while authenticating
  if (authState.loading) {
    return (
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        flexDirection: "column",
        gap: "16px",
      }}>
        <Spinner size="large" />
        <Text as="p" variant="bodyMd" tone="subdued">
          Loading...
        </Text>
      </div>
    );
  }

  // Show redirecting message when going to OAuth
  if (authState.redirecting) {
    return (
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        flexDirection: "column",
        gap: "16px",
      }}>
        <Spinner size="large" />
        <Text as="p" variant="bodyMd" tone="subdued">
          Redirecting to Shopify for authorization...
        </Text>
      </div>
    );
  }

  // Show error if authentication failed
  if (authState.error && !authState.authenticated) {
    const params = new URLSearchParams(window.location.search);
    const shopFromUrl = params.get("shop");
    
    // In development mode, skip the shop context check
    const isDevelopment = import.meta.env.DEV || import.meta.env.VITE_DEVELOPMENT_MODE === 'true';
    
    // No shop context at all - user accessed directly without shop param
    if (!isDevelopment && !shopFromUrl && !localStorage.getItem("shopify_shop_domain")) {
      return (
        <Page>
          <Layout>
            <Layout.Section>
              <Box padding="800" background="bg-surface-warning" borderRadius="200">
                <Text as="h2" variant="headingMd">
                  No Shop Context
                </Text>
                <Box paddingBlockStart="200">
                  <Text as="p" variant="bodyMd" tone="subdued">
                    This app must be accessed from your Shopify Admin. 
                    Please open it from your Shopify dashboard or provide a shop parameter.
                  </Text>
                </Box>
              </Box>
            </Layout.Section>
          </Layout>
        </Page>
      );
    }
    
    return (
      <Page>
        <Layout>
          <Layout.Section>
            <Box padding="800" background="bg-surface-critical" borderRadius="200">
              <Text as="p" variant="bodyMd" tone="critical">
                {authState.error}
              </Text>
              {shopFromUrl && (
                <Box paddingBlockStart="400">
                  <Button 
                    variant="primary"
                    onClick={() => redirectToInstall(shopFromUrl)}
                  >
                    Install App
                  </Button>
                </Box>
              )}
            </Box>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  return children;
}

function AppRoot() {
  const location = useLocation();

  return (
    <PolarisAppProvider i18n={enTranslations}>
      <QueryClientProvider client={queryClient}>
        {/* SessionTokenProvider configures apiClient with App Bridge token fetcher */}
        <SessionTokenProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </SessionTokenProvider>
      </QueryClientProvider>
    </PolarisAppProvider>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppRoot />
    </BrowserRouter>
  </React.StrictMode>
);
