import React from "react";
import PrtHeaderHomePreview from "./PrtHeaderHomePreview";
import PrtPromotionFilterPreview from "./PrtPromotionFilterPreview";
import PrtMobileUxPreview from "./PrtMobileUxPreview";
import V2DiscoveryPreview from "./V2DiscoveryPreview";
import V2ConversionCarePreview from "./V2ConversionCarePreview";
import ExpQaMockPreview from "./ExpQaMockPreview";
import ExpV2CartPreview from "./ExpV2CartPreview";
import PrtExtraPreview from "./PrtExtraPreview";

const MAP = {
  "prt-home": PrtHeaderHomePreview,
  "prt-promo": PrtPromotionFilterPreview,
  "prt-mobile": PrtMobileUxPreview,
  "prt-extra": PrtExtraPreview,
  "v2-discovery": V2DiscoveryPreview,
  "v2-conversion": V2ConversionCarePreview,
  "exp-qamock": ExpQaMockPreview,
  "exp-cart": ExpV2CartPreview,
};

export default function PreviewRouter({ slug }) {
  const Comp = MAP[slug] || PrtHeaderHomePreview;
  return <Comp />;
}
