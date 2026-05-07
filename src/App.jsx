// src/App.jsx
import React from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { Frame, Navigation, Page, Layout } from "@shopify/polaris";

import StoreAnalytics from "./routes/StoreAnalytics.jsx";
import ProductAnalytics from "./routes/ProductAnalytics.jsx";
// AbandonedProductsDetail disabled — session/pixel scope not approved for submission.
// import AbandonedProductsDetail from "./routes/AbandonedProductsDetail.jsx";

function App() {
  const location = useLocation();

  const navigationMarkup = (
    <Navigation location={location.pathname}>
      <Navigation.Section
        items={
          [
            // {
            //   url: "/",
            //   label: "Store analytics",
            // },
            // {
            //   url: "/customers",
            //   label: "Customer analytics",
            // },
            // {
            //   url: "/products",
            //   label: "Product analytics",
            // },
          ]
        }
      />
    </Navigation>
  );

  return (
    // <Frame navigation={navigationMarkup}>
    <Routes>
      <Route
        path="/"
        element={
          <Page title="">
            <Layout>
              <Layout.Section>
                <StoreAnalytics />
              </Layout.Section>
            </Layout>
          </Page>
        }
      />
      <Route
        path="/products"
        element={
          <Page title="">
            <Layout>
              <Layout.Section>
                <ProductAnalytics />
              </Layout.Section>
            </Layout>
          </Page>
        }
      />
      {/* /store/abandoned-products route disabled — session/pixel scope not approved for submission. */}
      {/* Disabled customer and pixel routes for narrow submission scope. */}
    </Routes>
    // </Frame>
  );
}

export default App;
