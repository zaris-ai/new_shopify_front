// src/lib/featureFlags.js
//
// Feature flags for the Shopify app submission build.
//
// REVIEWER_MODE = true  →  all customer-PCD and pixel surfaces are disabled.
//                           Any component that gates on this flag will render
//                           a safe "feature disabled" view instead of calling
//                           unsupported backend endpoints.
//
// Set to false only in a development build where customer / pixel endpoints
// are available and have been authorised for testing.

export const REVIEWER_MODE = true;
