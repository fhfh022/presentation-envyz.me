// profileShared — ของใช้ร่วมของโซนบัญชีผู้ใช้ (/profile/**) · redesign 2026-10-12
// - PROFILE_NAV: เมนูจัดกลุ่ม (ทุกลิงก์มีหน้าอยู่จริงใน src/pages/profile/**) ใช้ทั้ง sidebar และหน้าภาพรวม
// - useMembership: GET /profile/membership โหลดครั้งเดียวต่อหน้า (sidebar + เนื้อหาเรียกพร้อมกันได้)
// - TIER: รูป/สีของระดับสมาชิก · Avatar: ตัวอักษรย่อจากชื่อ (API ไม่มีรูปโปรไฟล์)
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import React, { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  UserRound,
  ShieldCheck,
  Building2,
  CalendarCheck,
  Package,
  History,
  Wallet,
  Gem,
  CreditCard,
  FlaskConical,
  ScanLine,
  FileBadge,
  ReceiptText,
  Heart,
  Star,
  Bell,
  Megaphone,
  MessageSquareWarning,
  Search,
  X,
} from "lucide-react";
import api from "@/lib/api";
import { getToken } from "@/lib/auth";
import { hasValidToken } from "@/components/common/Header/useAuthState";
import { cx, fieldClass, FormField } from "@/components/ui";

export const PROFILE_NAV = [
  {
    id: "account",
    label: ["pnav_group_account", "บัญชีของฉัน"],
    items: [
      { href: "/profile", icon: LayoutDashboard, label: ["pnav_overview", "ภาพรวมบัญชี"], exact: true },
      { href: "/profile/account", icon: UserRound, label: ["pnav_account", "ข้อมูลส่วนตัว"], exact: true },
      { href: "/profile/account/security", icon: ShieldCheck, label: ["pnav_security", "รหัสผ่านและความปลอดภัย"] },
      { href: "/profile/clinic", icon: Building2, label: ["pnav_clinics", "คลินิกที่ใช้บริการ"] },
    ],
  },
  {
    id: "orders",
    label: ["pnav_group_orders", "การจองและคำสั่งซื้อ"],
    items: [
      { href: "/profile/appointment", icon: CalendarCheck, label: ["pnav_appointments", "นัดหมาย"] },
      { href: "/profile/remaining", icon: Package, label: ["pnav_remaining", "คอร์สคงเหลือ"] },
      { href: "/profile/transaction", icon: History, label: ["pnav_transactions", "ประวัติคำสั่งซื้อ"], aliases: ["/profile/orders"] },
    ],
  },
  {
    id: "wallet",
    label: ["pnav_group_wallet", "กระเป๋าเงิน & แต้ม"],
    items: [
      { href: "/profile/envyzpay/topup", icon: Wallet, label: ["pnav_wallet", "กระเป๋าเงิน envyz"] },
      { href: "/profile/envyzmember", icon: Gem, label: ["pnav_member_tier", "ระดับสมาชิกและแต้มสะสม"], aliases: ["/profile/member"] },
      { href: "/profile/credit", icon: CreditCard, label: ["pnav_cards", "บัตรที่บันทึกไว้"] },
    ],
  },
  {
    id: "affiliate",
    label: ["pnav_group_affiliate", "แนะนำและรับค่าคอม"],
    items: [{ href: "/profile/affiliate", icon: Megaphone, label: ["pnav_affiliate", "นักแนะนำบริการ"] }],
  },
  {
    id: "medical",
    label: ["pnav_group_medical", "ประวัติการรักษา"],
    items: [
      { href: "/profile/labresult", icon: FlaskConical, label: ["pnav_lab", "ผลแล็บ"] },
      { href: "/profile/xrayresult", icon: ScanLine, label: ["pnav_xray", "ผลเอกซเรย์"] },
      { href: "/profile/medicalcertificate", icon: FileBadge, label: ["pnav_medcert", "ใบรับรองแพทย์"] },
      { href: "/profile/bill", icon: ReceiptText, label: ["pnav_bill", "ใบเสร็จและใบแจ้งหนี้"] },
    ],
  },
  {
    id: "other",
    label: ["pnav_group_other", "อื่น ๆ"],
    items: [
      { href: "/profile/favorites", icon: Heart, label: ["pnav_favorites", "รายการโปรด"] },
      { href: "/profile/myreview", icon: Star, label: ["pnav_reviews", "รีวิวของฉัน"] },
      { href: "/profile/notifications", icon: Bell, label: ["pnav_notifications", "การแจ้งเตือน"] },
      { href: "/profile/complaints", icon: MessageSquareWarning, label: ["pnav_complaints", "แจ้งปัญหา / ร้องเรียน"] },
    ],
  },
];

const norm = (p) => (p || "").replace(/\/+$/, "") || "/";

/** หาเมนูที่ตรงกับ path ที่สุด (prefix ยาวสุด) → { group, item } */
export function findActiveNav(pathname) {
  const path = norm(pathname);
  let best = null;
  for (const group of PROFILE_NAV) {
    for (const item of group.items) {
      const href = norm(item.href);
      // aliases — path อื่นที่นับเป็นเมนูนี้ (เช่น /profile/orders/<refno> → ประวัติคำสั่งซื้อ · 2026-10-13)
      const hit =
        (item.exact ? path === href : path === href || path.startsWith(href + "/")) ||
        (item.aliases || []).some((a) => path === norm(a) || path.startsWith(norm(a) + "/"));
      if (hit && (!best || href.length > norm(best.item.href).length)) best = { group, item };
    }
  }
  return best;
}

// ---------- ระดับสมาชิก ----------
// นิยามระดับสมาชิกชุดเดียวของทั้งเว็บ (2026-10-12 รวมกับ LEVEL_CONFIG ของ ENVYZMemberRewardCard)
// img = ตรา · bg = ลายพื้นการ์ด · ring/chip = ป้ายเล็ก · card/text/bar = บัตรสมาชิกใหญ่
export const TIER = {
  silver: {
    name: "Silver", img: "/images/ENVYZMember/ENVYZSilverMember.webp", bg: "/images/ENVYZMember/ENVYZSilverMemberBG.webp",
    ring: "ring-slate-200", chip: "bg-slate-100 text-slate-700",
    card: "from-slate-200 via-slate-100 to-white", text: "text-ink-900", bar: "bg-slate-500",
  },
  gold: {
    name: "Gold", img: "/images/ENVYZMember/ENVYZGoldMember.webp", bg: "/images/ENVYZMember/ENVYZGoldMemberBg.webp",
    ring: "ring-amber-200", chip: "bg-amber-50 text-amber-700",
    card: "from-amber-200 via-amber-100 to-yellow-50", text: "text-amber-950", bar: "bg-amber-500",
  },
  platinum: {
    name: "Platinum", img: "/images/ENVYZMember/ENVYZPlatinumMember.webp", bg: "/images/ENVYZMember/ENVYZPlatinumMemberBG.webp",
    ring: "ring-slate-300", chip: "bg-slate-100 text-slate-700",
    card: "from-slate-300 via-slate-200 to-slate-50", text: "text-ink-900", bar: "bg-slate-600",
  },
  diamond: {
    name: "Diamond", img: "/images/ENVYZMember/ENVYZDiamondMember.webp", bg: "/images/ENVYZMember/ENVYZDiamondMemberBG.webp",
    ring: "ring-sky-200", chip: "bg-sky-50 text-sky-700",
    card: "from-sky-200 via-cyan-100 to-white", text: "text-sky-950", bar: "bg-sky-500",
  },
};
export const tierOf = (level) => TIER[String(level || "").toLowerCase()] || TIER.silver;

let membershipPromise = null;
let membershipToken = null;
/** loadMyMembership — โหลดสมาชิกครั้งเดียวต่อหน้า ผูกกับ token (สลับบัญชี/ออกจากระบบ = โหลดใหม่เสมอ) · force = โหลดใหม่ */
export function loadMyMembership(force = false) {
  if (!hasValidToken()) {
    membershipPromise = null;
    membershipToken = null;
    return Promise.resolve(null);
  }
  const token = getToken();
  if (!membershipPromise || force || membershipToken !== token) {
    membershipToken = token;
    membershipPromise = api.getMyMembership().catch((err) => {
      membershipPromise = null;
      throw err;
    });
  }
  return membershipPromise;
}
/** ระดับสมาชิก/แต้มรวม/วงเงินรวม — null ระหว่างโหลดหรือโหลดไม่ได้ */
export function useMembership() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    const refresh = () => {
      if (!hasValidToken()) {
        if (alive) {
          setData(null);
          setLoading(false);
        }
        return;
      }
      setLoading(true);
      loadMyMembership()
        .catch(() => null)
        .then((m) => {
          if (!alive) return;
          setData(m);
          setLoading(false);
        });
    };
    refresh();
    const refreshForce = () => {
      if (!hasValidToken()) return;
      loadMyMembership(true)
        .catch(() => null)
        .then((m) => {
          if (alive) setData(m);
        });
    };
    window.addEventListener("envyz:auth", refresh);
    window.addEventListener("envyz:points-updated", refreshForce);
    return () => {
      alive = false;
      window.removeEventListener("envyz:auth", refresh);
      window.removeEventListener("envyz:points-updated", refreshForce);
    };
  }, []);
  return { membership: data, loading };
}

/** วงกลมตัวอักษรย่อของชื่อ */
export function Avatar({ name, size = "md", className }) {
  const initials =
    String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => Array.from(w)[0])
      .join("")
      .toUpperCase() || "E";
  const sizes = { sm: "h-10 w-10 text-sm", md: "h-14 w-14 text-lg", lg: "h-20 w-20 text-2xl" };
  return (
    <span
      className={cx(
        "flex shrink-0 items-center justify-center rounded-full bg-linear-to-br from-brand-400 to-brand-600 font-semibold text-white ring-4 ring-white",
        sizes[size],
        className
      )}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

/** ป้ายระดับสมาชิกเล็ก ๆ (รูป + ชื่อ) */
export function TierChip({ level, className }) {
  const { t } = useTranslation();
  const tier = tierOf(level);
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium", tier.chip, className)}>
      <img src={tier.img} alt={t("member_badge_alt", { defaultValue: "ตราสมาชิกระดับ {{level}}", level: tier.name })} className="h-4 w-4 object-contain" />
      {tier.name} Member
    </span>
  );
}

/** กรอบเนื้อหามาตรฐานของหน้าในโปรไฟล์: หัวเรื่อง + เนื้อหา */
export function ProfilePage({ title, subtitle, action, children, className }) {
  return (
    <div className={cx("space-y-4 sm:space-y-5", className)}>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-ink-900 sm:text-[1.75rem]">{title}</h1>
          {subtitle && <p className="mt-0.5 text-xs text-ink-500 sm:mt-1 sm:text-base">{subtitle}</p>}
        </div>
        {action && <div className="w-full shrink-0 sm:w-auto">{action}</div>}
      </div>
      {children}
    </div>
  );
}

/** ซิงก์สถานะแท็บกับ query string (?tab=...) เพื่อให้กด F5 แล้วอยู่แท็บเดิมเสมอ */
export function useUrlTab(defaultTab, validTabs = null, param = "tab") {
  const validKey = Array.isArray(validTabs) ? validTabs.join("|") : "";
  const read = () => {
    if (typeof window === "undefined") return defaultTab;
    const raw = new URLSearchParams(window.location.search).get(param);
    if (!raw) return defaultTab;
    if (Array.isArray(validTabs) && !validTabs.includes(raw)) return defaultTab;
    return raw;
  };
  const [tab, setTabState] = useState(defaultTab);

  useEffect(() => {
    setTabState(read());
    const onPop = () => setTabState(read());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [param, defaultTab, validKey]);

  const setTab = (next) => {
    setTabState(next);
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (next == null || next === "" || next === defaultTab) url.searchParams.delete(param);
    else url.searchParams.set(param, String(next));
    window.history.replaceState(window.history.state, "", url);
  };

  return [tab, setTab];
}

/** แท็บแบบเม็ดยา (เลื่อนแนวนอนได้บนมือถือ) — items: [{id,label,count?}] */
export function PillTabs({ items, value, onChange, className, ariaLabel }) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cx("-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 no-scrollbar sm:gap-2", className)}
    >
      {items.map((it) => {
        const active = it.id === value;
        return (
          <button
            key={it.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(it.id)}
            className={cx(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors sm:h-10 sm:gap-2 sm:px-4 sm:text-sm",
              active ? "bg-brand-500 text-white shadow-sm shadow-brand-500/30" : "border border-slate-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-700"
            )}
          >
            {it.icon ? <it.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" /> : null}
            {it.label}
            {it.count != null && it.count !== "" ? (
              <span className={cx("rounded-full px-1.5 text-[11px] tabular-nums sm:text-xs", active ? "bg-white/20" : "bg-slate-100 text-ink-500")}>{it.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** ช่องกรอกมาตรฐาน: label + input + helper/error + counter ชิดขวา */
export function Field({ label, htmlFor, helper, hint, error, required, counter, children, className }) {
  return (
    <FormField
      label={label}
      htmlFor={htmlFor}
      helper={helper}
      hint={hint}
      error={error}
      required={required}
      counter={counter}
      className={className}
    >
      {children}
    </FormField>
  );
}

export const inputCls = fieldClass();
export const getInputCls = (error = false, opts = {}) => fieldClass({ error: Boolean(error), ...opts });

/** หน้าต่างลอย (bottom sheet บนมือถือ · กลางจอบน desktop) + ล็อก scroll ของ body + ลากขึ้น–ลงเพื่อปิดได้บนมือถือ */
export function ProfileModal({ open, onClose, title, subtitle, children, footer, size = "lg" }) {
  const { t } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const panelRef = useRef(null);
  const dragStartRef = useRef({ y: 0, time: 0 });

  useEffect(() => {
    if (open) {
      setDragY(0);
      setDragging(false);
      setMounted(true);
    } else {
      setVisible(false);
      const timer = setTimeout(() => {
        setMounted(false);
        setDragY(0);
        setDragging(false);
      }, 220);
      return () => clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    if (!mounted || !open) return undefined;
    panelRef.current?.getBoundingClientRect();
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, [mounted, open]);

  useEffect(() => {
    if (!mounted) return undefined;
    const scrollY = window.scrollY;
    const html = document.documentElement;
    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = prevHtmlOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      window.scrollTo(0, scrollY);
      window.removeEventListener("keydown", onKey);
    };
  }, [mounted, onClose]);

  const onDragStart = (e) => {
    if (window.innerWidth >= 640) return;
    const y = e.touches?.[0]?.clientY;
    if (y == null) return;
    dragStartRef.current = { y, time: Date.now() };
    setDragging(true);
  };

  const onDragMove = (e) => {
    if (!dragging) return;
    const y = e.touches?.[0]?.clientY;
    if (y == null) return;
    const dy = y - dragStartRef.current.y;
    // ล็อกไม่ให้ลากขึ้นเกินขอบล่าง (ไม่เกิดช่องว่างใต้ sheet) · ลากลงเพื่อปิดตามนิ้ว 1:1
    setDragY(Math.max(0, dy));
  };

  const onDragEnd = () => {
    if (!dragging) return;
    const elapsed = Math.max(1, Date.now() - dragStartRef.current.time);
    const velocity = dragY / elapsed;
    setDragging(false);
    if (dragY > 90 || (dragY > 40 && velocity > 0.5)) {
      setDragY(0);
      onClose?.();
    } else {
      setDragY(0);
    }
  };

  if (!mounted) return null;
  const widths = { md: "sm:max-w-lg", lg: "sm:max-w-3xl", xl: "sm:max-w-5xl" };
  return (
    <div
      className={cx(
        "fixed inset-0 z-60 flex items-end justify-center bg-ink-900/40 backdrop-blur-xs transition-opacity duration-200 sm:items-center sm:p-4",
        visible ? "opacity-100" : "opacity-0"
      )}
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
        onClick={(e) => e.stopPropagation()}
        style={dragging || dragY !== 0 ? { transform: `translateY(${dragY}px)` } : undefined}
        className={cx(
          "flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl will-change-transform sm:rounded-card",
          dragging ? "transition-none" : "transition-transform duration-200 ease-out",
          !dragging && dragY === 0 && (visible ? "translate-y-0 sm:scale-100" : "translate-y-full sm:translate-y-2 sm:scale-[0.98]"),
          widths[size]
        )}
      >
        <div
          className="touch-none select-none sm:touch-auto"
          onTouchStart={onDragStart}
          onTouchMove={onDragMove}
          onTouchEnd={onDragEnd}
          onTouchCancel={onDragEnd}
        >
          <div className="flex justify-center pt-3 pb-1 sm:hidden" aria-hidden="true">
            <span className="h-1.5 w-11 rounded-full bg-slate-300" />
          </div>
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-4 py-3 sm:px-5 sm:py-4">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-ink-900 sm:text-lg">{title}</h2>
              {subtitle && <div className="mt-0.5 text-xs text-ink-500 sm:text-sm">{subtitle}</div>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-slate-100 hover:text-ink-900 sm:h-10 sm:w-10"
              aria-label={t("Close", "ปิด")}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">{children}</div>
        {footer && (
          <div className="border-t border-slate-100 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-5 sm:pb-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/** ช่องค้นหามีไอคอนและปุ่มล้างคำค้นหามาตรฐานทุกเบราว์เซอร์ */
export function SearchInput({ value, onChange, placeholder, className }) {
  const { t } = useTranslation();
  return (
    <div className={cx("relative w-full", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cx(
          inputCls,
          "pl-10 [&::-webkit-search-cancel-button]:hidden",
          value ? "pr-10" : "pr-4"
        )}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={t("clear_search", "ล้างคำค้นหา")}
          className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-slate-100 hover:text-ink-900"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

/** แถวรายละเอียดเล็ก (ไอคอน + label + ค่า) ในการ์ดรายการ */
export function MetaItem({ icon: Icon, children }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-sm text-ink-500">
      {Icon && <Icon className="h-4 w-4 shrink-0 text-ink-300" aria-hidden="true" />}
      <span className="truncate">{children}</span>
    </span>
  );
}
