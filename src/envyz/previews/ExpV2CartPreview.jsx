import React from "react";
import "@/i18n/config";
import { SandboxGuard } from "./sandboxBootstrap";
import RealHeaderBar from "./RealHeaderBar";
import ShoppingCart from "@/components/feature/cart/shoppingCart";

export default function ExpV2CartPreview() {
  return (
    <SandboxGuard label="v2 Prototype Shopping Cart" includeToast>
      <div className="min-h-screen bg-surface pb-16">
        <RealHeaderBar currentPath="/cart" />
        <ShoppingCart />
      </div>
    </SandboxGuard>
  );
}
