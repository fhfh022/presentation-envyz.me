// Global Floating Toast / Snackbar Host — mount ครั้งเดียวใน Layout.astro
// มือถือลอยเหนือ BottomNav (หรือ Sticky Bar) · จอใหญ่ลอยมุมขวาล่าง
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X, ChevronRight } from "lucide-react";
import { cx } from "@/components/ui";
import { TOAST_EVENT, TOAST_DISMISS_EVENT } from "@/lib/toast";

const TONE_STYLE = {
  success: {
    wrap: "bg-brand-600/95 text-white ring-1 ring-white/20 shadow-[0_14px_34px_-10px_rgba(0,140,122,0.55)]",
    iconWrap: "bg-white/20 text-white",
    Icon: CheckCircle2,
    action: "bg-white text-brand-700 hover:bg-brand-50 shadow-xs",
    close: "text-white/75 hover:bg-white/15 hover:text-white",
  },
  info: {
    wrap: "border border-brand-200/80 bg-white/95 text-ink-900 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.2)]",
    iconWrap: "bg-brand-50 text-brand-700",
    Icon: Info,
    action: "bg-brand-600 text-white hover:bg-brand-700",
    close: "text-ink-500 hover:bg-slate-100 hover:text-ink-700",
  },
  warning: {
    wrap: "bg-amber-500/95 text-white ring-1 ring-white/20 shadow-[0_14px_34px_-10px_rgba(217,119,6,0.45)]",
    iconWrap: "bg-white/20 text-white",
    Icon: AlertTriangle,
    action: "bg-white text-amber-800 hover:bg-amber-50",
    close: "text-white/80 hover:bg-white/15 hover:text-white",
  },
  error: {
    wrap: "bg-red-600/95 text-white ring-1 ring-white/15 shadow-[0_14px_34px_-10px_rgba(220,38,38,0.45)]",
    iconWrap: "bg-white/20 text-white",
    Icon: AlertCircle,
    action: "bg-white text-red-700 hover:bg-red-50",
    close: "text-white/75 hover:bg-white/15 hover:text-white",
  },
};

const ToastItem = ({ item, onDismiss }) => {
  const [visible, setVisible] = useState(false);
  const elRef = useRef(null);
  const style = TONE_STYLE[item.tone] || TONE_STYLE.success;
  const Icon = style.Icon;

  useEffect(() => {
    elRef.current?.getBoundingClientRect();
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleClose = () => {
    setVisible(false);
    setTimeout(() => onDismiss(item.id), 200);
  };

  useEffect(() => {
    if (!item.duration || item.duration <= 0) return;
    const t = setTimeout(handleClose, item.duration);
    return () => clearTimeout(t);
  }, [item.id, item.duration]);

  const isLeaving = item.leaving || !visible;

  return (
    <div
      ref={elRef}
      role={item.tone === "error" ? "alert" : "status"}
      aria-live={item.tone === "error" ? "assertive" : "polite"}
      className={cx(
        "pointer-events-auto flex w-full max-w-md items-center gap-2.5 rounded-2xl px-3.5 py-2.5 backdrop-blur-md transition-all duration-200 ease-out will-change-transform",
        style.wrap,
        isLeaving ? "translate-y-3 scale-[0.97] opacity-0" : "translate-y-0 scale-100 opacity-100"
      )}
    >
      <span className={cx("flex h-7 w-7 shrink-0 items-center justify-center rounded-full", style.iconWrap)}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>

      <p className="min-w-0 flex-1 text-[13px] font-medium leading-snug sm:text-sm">
        {item.message}
      </p>

      {item.action?.label && (
        item.action.href ? (
          <a
            href={item.action.href}
            onClick={handleClose}
            className={cx(
              "inline-flex shrink-0 items-center gap-0.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95",
              style.action
            )}
          >
            {item.action.label}
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : (
          <button
            type="button"
            onClick={() => {
              item.action.onClick?.();
              handleClose();
            }}
            className={cx(
              "inline-flex shrink-0 items-center gap-0.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95",
              style.action
            )}
          >
            {item.action.label}
          </button>
        )
      )}

      <button
        type="button"
        onClick={handleClose}
        aria-label="ปิดการแจ้งเตือน"
        className={cx("flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition", style.close)}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};

export default function ToastHost() {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);

  useEffect(() => {
    const pushItem = (detail) => {
      if (!detail?.message) return;
      setItems((prev) => {
        // จำกัดแสดงพร้อมกันไม่เกิน 2 อัน และแทนที่ข้อความซ้ำกันเพื่อไม่ให้รก
        const filtered = prev.filter((x) => x.id !== detail.id && x.message !== detail.message);
        return [...filtered.slice(-1), detail];
      });
    };

    const onShow = (e) => pushItem(e?.detail);

    // รองรับ event ถูกใจเดิม (envyz:fav-toast) จาก useFavorite / FavoriteDropdown ทุกหน้า
    const onFavToast = (e) => {
      const added = !!e?.detail?.added;
      pushItem({
        id: `fav-${Date.now()}`,
        tone: added ? "success" : "info",
        duration: 3000,
        message: added
          ? t("fav_toast_added", "เพิ่มในรายการที่ถูกใจแล้ว")
          : t("fav_toast_removed", "นำออกจากรายการที่ถูกใจแล้ว"),
        action: added
          ? { label: t("header_view_favorites_short", "ดูรายการโปรด"), href: "/profile/favorites" }
          : undefined,
      });
    };

    const onDismiss = (e) => {
      const id = e?.detail?.id;
      if (!id) {
        setItems([]);
        return;
      }
      setItems((prev) => prev.filter((x) => x.id !== id));
    };

    window.addEventListener(TOAST_EVENT, onShow);
    window.addEventListener("envyz:fav-toast", onFavToast);
    window.addEventListener(TOAST_DISMISS_EVENT, onDismiss);
    return () => {
      window.removeEventListener(TOAST_EVENT, onShow);
      window.removeEventListener("envyz:fav-toast", onFavToast);
      window.removeEventListener(TOAST_DISMISS_EVENT, onDismiss);
    };
  }, [t]);

  if (items.length === 0) return null;

  const isStickyPage =
    typeof window !== "undefined" && /^\/(productdetail|cart|booking)\b/.test(window.location.pathname);
  const hasStickyOffset = isStickyPage || items.some((x) => x.offset === "sticky");

  return (
    <div
      className={cx(
        "pointer-events-none fixed inset-x-0 z-70 flex flex-col items-center gap-2 px-3 sm:px-4 md:inset-x-auto md:top-[calc(var(--header-height)+0.75rem)] md:right-6 md:bottom-auto md:w-auto md:items-end md:px-0",
        hasStickyOffset
          ? "bottom-[calc(9.25rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(4.75rem+env(safe-area-inset-bottom))]"
      )}
    >
      {items.map((item) => (
        <ToastItem
          key={item.id}
          item={item}
          onDismiss={(id) => setItems((prev) => prev.filter((x) => x.id !== id))}
        />
      ))}
    </div>
  );
}
