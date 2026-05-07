import React from "react";
import { Box, Text } from "@shopify/polaris";

function MetricChip({ label, value }) {
  return (
    <Box
      padding="200"
      background="bg-fill"
      borderRadius="200"
      borderWidth="1"
      borderColor="border-subdued"
      minWidth="150px"
      maxWidth="200px"
    >
      <Text as="p" variant="bodyExtraSmall" tone="subdued">
        {label}
      </Text>
      <Text as="p" variant="bodySm">
        {value}
      </Text>
    </Box>
  );
}

export default MetricChip;
