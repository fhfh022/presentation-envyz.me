// กระเป๋าเงิน envyz (envyz pay) — layout ของ /profile/envyzpay/topup และ /history · redesign 2026-10-12
// การ์ดยอดเงิน (hero) แสดงยอดจริงจาก GET /wallet + แท็บ เติมเงิน / ประวัติรายการ
// หน้าลูกแจ้งเปลี่ยนยอดผ่าน window event (WALLET_EVENT) → การ์ดนี้โหลดยอดใหม่เอง
import React, { useEffect, useState } from "react";
import { Wallet, History, Plus, RefreshCw } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import { useWallet, bahtFull } from "../feature/profile/envyzpay/walletShared";
import TopupSystem from "../feature/profile/envyzpay/topUp";
import TopupHistorySystem from "../feature/profile/envyzpay/topUpHistory";
import { ProfilePage } from "../feature/profile/profileShared";
import { Skeleton, cx } from "@/components/ui";

const tabFromPath = (p) => (/\/history\/?$/.test(p || "") ? "history" : "topup");

function TopupLayout({ initialTab = "topup", children }) {
  const { t } = useTranslation();
  const { balance, loading, error, reload } = useWallet();
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const sync = () => setActiveTab(tabFromPath(window.location.pathname));
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const switchTab = (nextId) => {
    if (nextId === activeTab) return;
    setActiveTab(nextId);
    if (typeof window === "undefined") return;
    if (window.location.pathname.startsWith("/profile/")) {
      const nextHref = nextId === "history" ? "/profile/envyzpay/topup/history" : "/profile/envyzpay/topup";
      window.history.pushState(null, "", nextHref);
    }
  };

  const tabs = [
    { id: "topup", href: "/profile/envyzpay/topup", label: t("wallet_tab_topup2", "เติมเงิน"), icon: Plus },
    { id: "history", href: "/profile/envyzpay/topup/history", label: t("wallet_tab_history", "ประวัติรายการ"), icon: History },
  ];

  return (
    <ProfilePage title={t("wallet_title", "กระเป๋าเงิน envyz")} subtitle={t("wallet_subtitle", "เติมเงินไว้จ่ายค่าจองและสินค้าบน envyz")}>
      {/* การ์ดยอดเงิน */}
      <div className="relative overflow-hidden rounded-card bg-linear-to-br from-brand-500 via-brand-600 to-brand-700 p-4 text-white shadow-lg shadow-brand-600/20 sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-16 right-16 h-40 w-40 rounded-full bg-white/5" aria-hidden="true" />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-sm text-white/80">
              <Wallet className="h-4 w-4" aria-hidden="true" />
              {t("wallet_balance", "ยอดเงินคงเหลือ")}
            </p>
            {loading && balance === null ? (
              <Skeleton className="mt-2 h-9 w-40 bg-white/20" />
            ) : error && balance === null ? (
              <p className="mt-2 text-sm text-white/90">{t("profile2_load_failed", "โหลดข้อมูลไม่สำเร็จ")}</p>
            ) : (
              <p className="mt-0.5 text-[1.75rem] font-semibold tabular-nums sm:mt-1 sm:text-4xl">{balance === null ? "-" : bahtFull(balance)}</p>
            )}
          </div>
          <button
            type="button"
            onClick={reload}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/25 sm:h-10 sm:w-10"
            aria-label={t("wallet_refresh", "รีเฟรชยอดเงิน")}
          >
            <RefreshCw className={cx("h-4 w-4", loading && "animate-spin")} aria-hidden="true" />
          </button>
        </div>
        <p className="relative mt-2.5 text-xs text-white/80 sm:mt-4">{t("wallet_balance_note", "ใช้จ่ายค่าจองและสินค้าบน envyz ได้ทุกคลินิก")}</p>
      </div>

      {/* แท็บ */}
      <nav
        className="grid w-full grid-cols-2 rounded-full border border-slate-200 bg-white p-1 sm:flex sm:w-auto sm:gap-2 sm:border-0 sm:bg-transparent sm:p-0"
        aria-label={t("wallet_title", "กระเป๋าเงิน envyz")}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <a
              key={tab.href}
              href={tab.href}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                switchTab(tab.id);
              }}
              aria-current={isActive ? "page" : undefined}
              className={cx(
                "inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors sm:h-10 sm:gap-2 sm:px-4 sm:text-sm",
                isActive
                  ? "bg-brand-500 text-white shadow-sm shadow-brand-500/30"
                  : "text-ink-700 hover:text-brand-700 sm:border sm:border-slate-200 sm:bg-white sm:hover:border-brand-300"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
            </a>
          );
        })}
      </nav>

      <div>
        {children ??
          (activeTab === "history" ? (
            <TopupHistorySystem onGoTopup={() => switchTab("topup")} />
          ) : (
            <TopupSystem onGoHistory={() => switchTab("history")} />
          ))}
      </div>
    </ProfilePage>
  );
}

export default TopupLayout;
