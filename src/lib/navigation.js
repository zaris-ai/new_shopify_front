/**
 * Navigation utilities for preserving Shopify context across routes
 */

/**
 * Get the current shop and host parameters from URL
 * @returns {Object} Object with shop and host parameters
 */
export function getShopifyParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    shop: params.get('shop'),
    host: params.get('host'),
  };
}

/**
 * Build a URL with preserved Shopify parameters
 * @param {string} path - The route path (e.g., '/customers')
 * @returns {string} Full URL with shop and host parameters
 */
export function buildShopifyUrl(path) {
  const { shop, host } = getShopifyParams();
  const params = new URLSearchParams();
  
  if (shop) params.set('shop', shop);
  if (host) params.set('host', host);
  
  const queryString = params.toString();
  return queryString ? `${path}?${queryString}` : path;
}

/**
 * Navigate to a route while preserving Shopify parameters
 * @param {Function} navigate - React Router's navigate function
 * @param {string} path - The route path
 */
export function navigateWithShopify(navigate, path) {
  const url = buildShopifyUrl(path);
  navigate(url);
}

/**
 * Create a navigate function wrapper that preserves Shopify params
 * @param {Function} navigate - React Router's navigate function
 * @returns {Function} Wrapped navigate function
 */
export function useShopifyNavigate(navigate) {
  return (path) => navigateWithShopify(navigate, path);
}
