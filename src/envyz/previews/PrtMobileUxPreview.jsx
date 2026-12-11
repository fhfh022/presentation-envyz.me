import React, { useEffect, useState } from "react";
import "@/i18n/config";
import { SandboxGuard } from "./sandboxBootstrap";
import RealHeaderBar from "./RealHeaderBar";
import BottomNav from "@/components/common/Mobile/BottomNav";
import ProfileDetail from "@/components/feature/profile/account/ProfileDetail";
import TopupLayout from "@/components/layouts/topupLayout";
import Notifications from "@/components/feature/profile/notifications/notifications";

const MOBILE_NAV = [
  { href: "/", label: "หน้าแรก", labelKey: "nav_home", icon: "home" },
  { href: "/service", label: "บริการ", labelKey: "Service", icon: "service" },
  { href: "/cart", label: "ตะกร้า", labelKey: "cart_title", icon: "cart" },
  { href: "/profile/favorites", label: "ถูกใจ", labelKey: "Favorite", icon: "favorites" },
  { href: "/profile/account", label: "บัญชี", labelKey: "Profile", icon: "profile" },
];

export default function PrtMobileUxPreview() {
  const [tab, setTab] = useState("profile"); // "profile" | "wallet" | "notifications"

  useEffect(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("screen");
      if (p && ["profile", "wallet", "notifications"].includes(p)) {
        setTab(p);
      }
    }
  }, []);

  return (
    <SandboxGuard label="PRT Mobile <sm UX" includeToast>
      <div className="min-h-screen bg-surface pb-24">
        <RealHeaderBar currentPath="/profile/account" />

        {/* Mini mode bar inside mobile frame */}
        <div className="sticky top-0 z-20 flex items-center gap-1.5 border-b border-slate-200 bg-white/95 px-3 py-2 backdrop-blur">
          {[
            { id: "profile", label: "ข้อมูลส่วนตัว & เปลี่ยนเบอร์" },
            { id: "wallet", label: "Wallet & แต้ม" },
            { id: "notifications", label: "แจ้งเตือน 2 ภาษา" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 truncate rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                tab === item.id ? "bg-brand-500 text-white" : "bg-slate-100 text-ink-700"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="px-2 pt-3">
          {tab === "profile" && <ProfileDetail />}
          {tab === "wallet" && <TopupLayout initialTab="topup" />}
          {tab === "notifications" && <Notifications />}
        </div>

        <BottomNav navItems={MOBILE_NAV} />
      </div>
    </SandboxGuard>
  );
}
