// CartRecoveryPrompt.jsx — แจ้งเตือนลอยมุมจอเมื่อผู้ใช้ทิ้งรายการไว้ในตะกร้าเกินเวลาที่กำหนด (In-App Abandoned Cart Recovery)
import React, { useEffect, useState, useCallback } from "react";
import { ShoppingBag, ArrowRight, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import useCartStore from "@/store/cartStore";
import { formatBaht } from "@/lib/format";
import { shouldShowCartReminder, dismissCartReminder } from "@/lib/cartRecovery";

const CHECK_INTERVAL_MS = 60 * 1000;

export default function CartRecoveryPrompt() {
  const { t } = useTranslation();
  const count = useCartStore((s) => s.count);
  const items = useCartStore((s) => s.items);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  const evaluate = useCallback(() => {
    if (typeof window === "undefined") return;
    setVisible(shouldShowCartReminder({ count, pathname: window.location.pathname }));
  }, [count]);

  useEffect(() => {
    setMounted(true);
    evaluate();
    const timer = window.setInterval(evaluate, CHECK_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") evaluate();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [evaluate]);

  if (!mounted || !visible || count <= 0 || !items.length) return null;

  const firstItem = items[0];
  const totalAmount = items.reduce((sum, it) => sum + (Number(it.price_snapshot) || 0) * (Number(it.qty) || 1), 0);
  const formattedTotal = formatBaht(totalAmount, { style: "symbol" });

  const handleDismiss = () => {
    dismissCartReminder();
    setVisible(false);
  };

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label={t("cart_recovery_aria", "แจ้งเตือนสินค้าในตะกร้า")}
      className="fixed inset-x-3 top-[calc(var(--header-height)+0.5rem)] z-40 mx-auto max-w-md rounded-2xl border border-brand-200/80 bg-white/95 px-3 py-2.5 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)] backdrop-blur md:inset-x-auto md:top-auto md:bottom-20 md:right-5 md:mx-0 md:w-96 md:max-w-none md:p-4"
    >
      {/* Mobile: แถบกะทัดรัดใต้ Header ไม่ชน Bottom Nav และ Sticky Bar */}
      <div className="flex items-center gap-2.5 md:hidden">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-ink-900">
            {t("cart_recovery_title", "คุณมี {{count}} รายการรออยู่ในตะกร้า", { count })}
          </p>
          <p className="truncate text-[11px] text-ink-500">
            <span className="font-semibold text-brand-700">{formattedTotal}</span>
            {firstItem?.name_snapshot ? ` · ${firstItem.name_snapshot}` : ""}
          </p>
        </div>
        <a
          href="/cart"
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-brand-600 px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-700"
        >
          {t("cart_recovery_cta", "ไปที่ตะกร้า")}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t("cart_recovery_close", "ปิดแจ้งเตือน")}
          className="-mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-400 transition hover:bg-slate-100 hover:text-ink-700"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Desktop: การ์ดลอยมุมขวาล่าง */}
      <div className="hidden items-start gap-3 md:flex">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-ink-900">
              {t("cart_recovery_title", "คุณมี {{count}} รายการรออยู่ในตะกร้า", { count })}
            </p>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={t("cart_recovery_close", "ปิดแจ้งเตือน")}
              className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-400 transition hover:bg-slate-100 hover:text-ink-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-0.5 truncate text-xs text-ink-500" title={firstItem?.name_snapshot}>
            {firstItem?.name_snapshot}
            {items.length > 1 ? ` ${t("cart_recovery_more", "และอีก {{more}} รายการ", { more: items.length - 1 })}` : ""}
          </p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-brand-700">
              {t("cart_recovery_total", "รวม {{total}}", { total: formattedTotal })}
            </span>
            <a
              href="/cart"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-700"
            >
              {t("cart_recovery_cta", "ไปที่ตะกร้า")}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </aside>
  );
}
