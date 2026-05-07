// src/lib/apiClient.js

/**
 * API Client with Shopify App Bridge Session Token Authentication
 * 
 * This implements the REQUIRED authentication method for embedded Shopify apps.
 * Session tokens are JWTs provided by App Bridge that authenticate API requests.
 * 
 * Reference: https://shopify.dev/docs/apps/auth/session-tokens
 */

import axios from "axios";

/**
 * Storage keys for shop domain persistence.
 */
const SHOP_DOMAIN_KEY = "shopify_shop_domain";

/**
 * API base URL
 */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "https://api.arkaanalyzer.com/api/";

/**
 * Backend URL for OAuth redirects (without /api/ suffix)
 */
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "https://api.arkaanalyzer.com";

/**
 * Session token fetcher function - will be set by components using useAppBridge
 */
let sessionTokenFetcher = null;

/**
 * Development mode flag
 */
let isDevelopmentMode = false;

/**
 * Set the session token fetcher function.
 * This should be called from a component that has access to the useAppBridge hook.
 * 
 * @param {Function} fetcher - Async function that returns a session token
 */
export function setSessionTokenFetcher(fetcher) {
  sessionTokenFetcher = fetcher;
  console.log("✅ Session token fetcher configured");
}

/**
 * Set development mode flag
 * @param {boolean} isDev - Whether app is in development mode
 */
export function setDevelopmentMode(isDev) {
  isDevelopmentMode = isDev;
  console.log("Development mode: " + isDev);
}

/**
 * Get a fresh session token from App Bridge.
 * Session tokens are short-lived JWTs that authenticate the embedded app.
 * 
 * @returns {Promise<string|null>} Session token or null if not available
 */
async function getSessionToken() {
  if (!sessionTokenFetcher) {
    console.warn("⚠️ Session token fetcher not configured");
    return null;
  }
  
  try {
    console.log("🔑 Requesting session token...");
    const token = await sessionTokenFetcher();
    
    if (token && typeof token === 'string' && token.length > 0) {
      // Validate it looks like a JWT (3 base64 parts separated by dots)
      const parts = token.split('.');
      if (parts.length === 3) {
        console.log("✅ Session token retrieved successfully");
        return token;
      } else {
        console.warn("⚠️ Token doesn't look like a valid JWT");
        return null;
      }
    } else {
      console.warn("⚠️ Session token is empty or invalid");
      return null;
    }
  } catch (error) {
    console.error("❌ Failed to get session token:", error);
    return null;
  }
}

/**
 * Axios instance configured for Shopify API calls.
 */
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

/**
 * Request interceptor - adds session token to all requests.
 * This is the REQUIRED authentication method for embedded Shopify apps.
 */
apiClient.interceptors.request.use(
  async (config) => {
    // Get shop domain from storage
    const shopDomain = localStorage.getItem(SHOP_DOMAIN_KEY);
    if (shopDomain) {
      config.headers["X-Shopify-Shop-Domain"] = shopDomain;
      console.log("📤 API Request:", config.method?.toUpperCase(), config.url, "| Shop:", shopDomain);
    } else {
      console.warn("⚠️ No shop domain in storage for request:", config.url);
    }
    
    // In development mode, skip session token auth
    if (isDevelopmentMode) {
      console.log("🔧 Dev mode: Skipping session token auth");
      return config;
    }
    
    // Get session token from App Bridge
    const sessionToken = await getSessionToken();
    
    if (sessionToken) {
      // Send session token as Bearer token
      config.headers["Authorization"] = "Bearer " + sessionToken;
      console.log("✅ Session token added to request");
    } else {
      console.warn("⚠️ No session token available for request:", config.url);
      console.warn("   App Bridge status:", {
        hasSessionTokenFetcher: !!sessionTokenFetcher,
        shopDomain: shopDomain
      });
    }
    
    return config;
  },
  (error) => {
    console.error("❌ Request interceptor error:", error);
    return Promise.reject(error);
  }
);

/**
 * Response interceptor for error handling.
 */
apiClient.interceptors.response.use(
  (response) => {
    console.log("✅ API Response:", response.config.method?.toUpperCase(), response.config.url, "| Status:", response.status);
    return response;
  },
  (error) => {
    // Log detailed error information
    if (error.response) {
      console.error("❌ API Error Response:", {
        url: error.config?.url,
        method: error.config?.method?.toUpperCase(),
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data
      });
    } else if (error.request) {
      console.error("❌ API No Response:", {
        url: error.config?.url,
        message: "No response received from server"
      });
    } else {
      console.error("❌ API Request Error:", error.message);
    }
    
    // Handle authentication errors
    if (error.response && error.response.status === 401) {
      console.error("🔒 Authentication failed - session may have expired");
      console.error("   Session token fetcher available:", !!sessionTokenFetcher);
      console.error("   Shop domain:", localStorage.getItem(SHOP_DOMAIN_KEY));
      
      // In production, this typically means the session token expired
      if (!isDevelopmentMode) {
        console.log("💡 Tip: Try refreshing the app from Shopify Admin");
      }
    }
    
    // Handle Shopify-specific errors
    if (error.response && error.response.status === 403) {
      console.error("🚫 Access denied - check app permissions/scopes");
    }
    
    return Promise.reject(error);
  }
);

/**
 * Get the current shop domain from storage.
 * @returns {string|null} Shop domain or null
 */
export function getShopDomain() {
  return localStorage.getItem(SHOP_DOMAIN_KEY);
}

/**
 * Set the shop domain in storage.
 * @param {string} domain - Shop domain (e.g., "mystore.myshopify.com")
 */
export function setShopDomain(domain) {
  if (domain) {
    localStorage.setItem(SHOP_DOMAIN_KEY, domain);
  }
}

/**
 * Clear all authentication data.
 */
export function clearAuth() {
  localStorage.removeItem(SHOP_DOMAIN_KEY);
}

/**
 * Initialize authentication.
 * In production, this just sets up the shop domain from URL params.
 * Actual auth happens via session tokens on each request.
 * 
 * @param {boolean} skipVerification - Skip shop verification (used when embedded)
 * @returns {Promise<boolean>} True if shop is identified
 */
export async function initAuth(skipVerification = false) {
  try {
    // Get shop from URL params (Shopify adds this)
    const params = new URLSearchParams(window.location.search);
    const shopFromUrl = params.get("shop");
    const host = params.get("host");
    
    if (shopFromUrl) {
      setShopDomain(shopFromUrl);
      console.log("Shop domain set: " + shopFromUrl);
    }
    
    const currentShop = getShopDomain();
    if (!currentShop) {
      console.warn("No shop domain available");
      return false;
    }
    
    // If we're embedded (have host param) or verification is skipped, don't verify
    // App Bridge session tokens will handle authentication
    if (skipVerification || host) {
      console.log("Skipping shop verification - will use session tokens");
      return true;
    }
    
    // Only verify shop installation if not embedded (standalone access)
    try {
      const response = await apiClient.get("/store/token?shop=" + encodeURIComponent(currentShop));
      if (response.data && response.data.success) {
        console.log("Shop installation verified");
        return true;
      }
    } catch (err) {
      if (err.response && err.response.status === 404) {
        console.log("Shop not installed, redirecting...");
        redirectToInstall(currentShop);
        return false;
      }
      console.warn("Shop verification failed, proceeding anyway:", err.message);
    }
    
    return true;
  } catch (error) {
    console.error("Auth initialization failed:", error);
    return false;
  }
}

/**
 * Get authentication status.
 * @returns {Object} Auth status
 */
export function getAuthStatus() {
  const shop = getShopDomain();
  return {
    isAuthenticated: !!shop && !!sessionTokenFetcher,
    shopDomain: shop,
    hasSessionTokenFetcher: !!sessionTokenFetcher,
  };
}

/**
 * Redirect to Shopify OAuth install flow.
 * @param {string} shop - Shop domain
 */
export function redirectToInstall(shop) {
  const installUrl = BACKEND_URL + "/api/store/install?shop=" + encodeURIComponent(shop);
  console.log("Redirecting to install: " + installUrl);
  window.location.href = installUrl;
}

/**
 * Check if app has valid shop context.
 * @returns {boolean}
 */
export function hasShopContext() {
  const params = new URLSearchParams(window.location.search);
  return !!(params.get("shop") || getShopDomain());
}

// ---------------------------------------------------------------------------
// Date-range helpers — shared across all components.
//
// IMPORTANT: We use local calendar date arithmetic (not toISOString / UTC)
// so that stores in UTC-behind timezones (e.g. UTC-5) get the correct local
// date when building `start_date` / `end_date` query parameters.
// Using `new Date().toISOString().slice(0,10)` would return yesterday's date
// for any store whose system clock is still on the previous UTC day.
// ---------------------------------------------------------------------------

/**
 * Return a YYYY-MM-DD string for the given Date using the local calendar.
 * @param {Date} date
 * @returns {string}
 */
export function localDateStr(date) {
  const y  = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, "0");
  const d  = String(date.getDate()).padStart(2, "0");
  return `${y}-${mo}-${d}`;
}

/**
 * Build a { start_date, end_date } pair for a trailing N-day window ending
 * today (inclusive).  days=30 → 30 real calendar days (today − 29 … today).
 * @param {number} days
 * @returns {{ start_date: string, end_date: string }}
 */
export function buildDateRange(days) {
  const end   = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (days - 1));
  return { start_date: localDateStr(start), end_date: localDateStr(end) };
}

// ---------------------------------------------------------------------------
// Shop-switch state management.
//
// When a merchant switches shops (or the shop param changes) the app must
// clear any cached API responses so stale data from the previous shop is
// never displayed.  Components call clearShopState() in their shop-change
// effect; the QueryClient cache is flushed in main.jsx via the exported ref.
// ---------------------------------------------------------------------------

/** Registered callbacks to flush on shop switch. */
const shopSwitchCallbacks = new Set();

/**
 * Register a callback to run when the active shop changes.
 * Returns an unregister function.
 * @param {Function} cb
 * @returns {Function} unregister
 */
export function onShopSwitch(cb) {
  shopSwitchCallbacks.add(cb);
  return () => shopSwitchCallbacks.delete(cb);
}

/**
 * Call this when the active shop changes.  Clears local storage auth data
 * and notifies all registered callbacks (e.g. QueryClient.clear()).
 * @param {string} [newShopDomain]
 */
export function clearShopState(newShopDomain) {
  // Replace stored shop domain with the new one (or clear if undefined).
  if (newShopDomain) {
    localStorage.setItem(SHOP_DOMAIN_KEY, newShopDomain);
  } else {
    localStorage.removeItem(SHOP_DOMAIN_KEY);
  }
  // Notify all registered listeners (e.g. React Query flush).
  shopSwitchCallbacks.forEach((cb) => {
    try { cb(newShopDomain); } catch (_) { /* ignore */ }
  });
  console.log("🔄 Shop state cleared for shop switch →", newShopDomain ?? "(none)");
}

export default apiClient;

// Named export for backward compatibility
export const api = apiClient;
