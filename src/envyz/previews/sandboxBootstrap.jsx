import React from "react";
import { QA_MOCK_SERVICES } from "@/lib/qaMockData";
import { toCompareSnapshot } from "@/store/compareStore";
import { showToast } from "@/lib/toast";
import ToastHost from "@/components/common/ToastHost";

const DUMMY_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEwMSwiZXhwIjoyMDk5OTk5OTk5LCJuYW1lIjoi4LiX4LiU4Liq4Lit4LiaIOC4muC4reC4quC4lOC4lyJ9.sandbox";

let bootstrapped = false;

export function ensureSandboxSeed() {
  if (typeof window === "undefined") return;
  try {
    if (!localStorage.getItem("token")) {
      localStorage.setItem("token", DUMMY_JWT);
    }
    if (localStorage.getItem("envyz_qa_mock") !== "1") {
      localStorage.setItem("envyz_qa_mock", "1");
    }
    if (!localStorage.getItem("envyz_qa_mock_tier")) {
      localStorage.setItem("envyz_qa_mock_tier", "gold");
    }
    const cmpRaw = localStorage.getItem("envyz_compare_v1");
    if (!cmpRaw || cmpRaw === "[]") {
      const defaults = QA_MOCK_SERVICES.slice(0, 3).map((s) =>
        toCompareSnapshot({
          id: s.product_online_id,
          productOnlineId: s.product_online_id,
          name: s.name,
          price: s.price,
          originalPrice: s.original_price,
          discountPercent: s.discount_percent,
          unit: s.unit,
          photoUrl: s.image,
          clinicName: s.shop_name,
          clinicLogoUrl: s.shop_image,
          clinicTier: s.clinic_tier || "gold",
          clinicDistrict: s.shop_district,
          clinicProvince: s.shop_province,
          avgRating: s.avg_rating,
          reviewCount: s.review_count,
          typeId: s.pdo_type_id,
          groupName: s.group_name,
        })
      );
      localStorage.setItem("envyz_compare_v1", JSON.stringify(defaults.filter(Boolean)));
    }
    if (!bootstrapped) {
      bootstrapped = true;
      window.dispatchEvent(new Event("envyz:auth"));
    }
  } catch {
    /* ignore private mode */
  }
}

class SandboxErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="m-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <div className="font-semibold">Component Preview Notice ({this.props.label || "Sandbox"})</div>
          <div className="mt-1 font-mono text-xs text-rose-700">{String(this.state.error?.message || this.state.error)}</div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function SandboxGuard({ children, label = "envyz Preview", includeToast = false }) {
  ensureSandboxSeed();

  const handleClick = (e) => {
    if (e.defaultPrevented) return;
    const anchor = e.target?.closest?.("a[href]");
    if (!anchor) return;
    const href = anchor.getAttribute("href");
    if (!href || href.startsWith("#")) return;
    e.preventDefault();
    e.stopPropagation();
    showToast({
      message: `Preview ลิงก์ปลายทาง: ${href}`,
      tone: "info",
      duration: 2400,
    });
  };

  return (
    <SandboxErrorBoundary label={label}>
      <div onClick={handleClick} className="relative">
        {children}
        {includeToast && <ToastHost />}
      </div>
    </SandboxErrorBoundary>
  );
}
