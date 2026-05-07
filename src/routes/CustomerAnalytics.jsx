import React from "react";
import { Page, Layout, Text, Button } from "@shopify/polaris";
import { Link } from "react-router-dom";

// Customer analytics disabled for this submission scope (PCD-free).
export default function CustomerAnalytics() {
  return (
    <Page title="Customer analytics disabled">
      <Layout>
        <Layout.Section>
          <div style={{ padding: 24, background: "white", borderRadius: 12, border: "1px solid #eee" }}>
            <Text as="p">
              Customer analytics and customer-specific endpoints have been disabled for this scoped submission.
              These features are not available in the reviewer-facing build to avoid collecting or displaying
              protected customer data.
            </Text>
            <div style={{ marginTop: 16 }}>
              <Link to="/">
                <Button primary>Return to Store Dashboard</Button>
              </Link>
            </div>
          </div>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
