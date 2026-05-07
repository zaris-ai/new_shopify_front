import React from "react";
import { Icon } from "@shopify/polaris";
import { ChartVerticalFilledIcon } from "@shopify/polaris-icons";
import DashboardHeader from "../shared/DashboardHeader";

function Heading() {
  return (
    <DashboardHeader
      title="Store Analytics"
      subtitle="Track sales performance and revenue trends across your entire Shopify store. Gain actionable insights to optimize your business."
      icon={
        <Icon source={ChartVerticalFilledIcon} tone="inherit" />
      }
    />
  );
}

export default Heading;
