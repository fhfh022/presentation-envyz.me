// catalogUi.jsx — ชิ้นส่วน UI เล็ก ๆ ที่หน้า catalog ใช้ร่วมกัน (ดาว / ยศคลินิก / ป้ายประเภท) — 2026-10-12
import React from "react";
import { useTranslation } from "react-i18next";
import { Star, Shield, Medal, Trophy } from "lucide-react";
import { cx } from "@/components/ui";

export const TYPE_FALLBACK = {
  checking: "ตรวจ",
  lab: "ตรวจแล็บ",
  "x-ray": "เอกซเรย์",
  course: "คอร์ส",
  product: "สินค้า",
};

const TIER_FALLBACK = { gold: "คลินิกระดับทอง", silver: "คลินิกระดับเงิน", bronze: "คลินิกระดับทองแดง" };

export function useTypeLabel() {
  const { t } = useTranslation();
  return (key) => (key ? t(`catalog_type_${key.replace("-", "")}`, TYPE_FALLBACK[key] || "") : "");
}

/** ดาว 5 ดวง (เต็ม/ว่าง ตามค่าปัดเศษ) */
export function RatingStars({ rating = 0, className = "h-4 w-4" }) {
  const r = Math.round(Number(rating) || 0);
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} className={cx(className, i < r ? "fill-amber-400 text-amber-400" : "text-ink-300")} />
      ))}
    </span>
  );
}

/** คะแนนแบบย่อ ★ 4.8 (12) — ไม่แสดงเมื่อยังไม่มีรีวิว */
export function RatingInline({ rating, count, className }) {
  if (!count) return null;
  return (
    <span className={cx("inline-flex items-center gap-1 text-sm text-ink-700", className)}>
      <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
      <span className="font-medium">{Number(rating || 0).toFixed(1)}</span>
      <span className="text-ink-500">({count})</span>
    </span>
  );
}

// ---------- ยศคลินิก (2026-10-12 ออกแบบใหม่ · แสดงครบ 3 ระดับ) ----------
// เดิมซ่อนทองแดง (ร้านส่วนใหญ่เป็นทองแดง → ลูกค้าแทบไม่เห็นป้ายเลย) — ตอนนี้แสดงทุกระดับ เกณฑ์ดู tierCriteria.jsx
export const TIER_LOOK = {
  bronze: {
    icon: Shield,
    short: "ทองแดง",
    pill: "bg-linear-to-r from-orange-200 via-amber-100 to-orange-100 text-orange-900 ring-orange-300/70",
    ribbon: "from-orange-500/90 to-amber-500/90",
    iconCls: "text-orange-700",
  },
  silver: {
    icon: Medal,
    short: "เงิน",
    pill: "bg-linear-to-r from-slate-200 via-white to-slate-200 text-slate-800 ring-slate-300",
    ribbon: "from-slate-500/90 to-slate-400/90",
    iconCls: "text-slate-600",
  },
  gold: {
    icon: Trophy,
    short: "ทอง",
    pill: "bg-linear-to-r from-amber-300 via-yellow-200 to-amber-200 text-amber-950 ring-amber-400/70 shadow-sm shadow-amber-300/40",
    ribbon: "from-amber-500/95 to-yellow-400/95",
    iconCls: "text-amber-700",
  },
};
const tierKey = (tier) => (TIER_LOOK[tier] ? tier : "bronze");

/** ป้ายยศคลินิก (ทองแดง/เงิน/ทอง) — short = ชื่อยศสั้น ๆ สำหรับการ์ด · ไม่ส่ง tier = ทองแดง */
export function TierBadge({ tier, className, short }) {
  const { t } = useTranslation();
  const key = tierKey(tier);
  const look = TIER_LOOK[key];
  const Icon = look.icon;
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        look.pill,
        className
      )}
      title={t(`catalog_tierBadge_${key}`, TIER_FALLBACK[key])}
    >
      <Icon className={cx("h-3.5 w-3.5", look.iconCls)} aria-hidden="true" />
      {short ? t(`catalog_tier_${key}`, look.short) : t(`catalog_tierBadge_${key}`, TIER_FALLBACK[key])}
    </span>
  );
}

/** ป้ายยศทับบนรูปปก — แสดงแค่ไอคอน+สีของยศ (ไม่มีข้อความ · มติผู้ใช้ 2026-10-12) ชื่อยศอยู่ใน title/aria-label
 *  ใส่ใน container ที่เป็น relative · position: "top-left" | "top-right" | "bottom-left" | "bottom-right" · size: "md" | "lg" */
export function TierRibbon({ tier, position = "bottom-left", size = "md", className }) {
  const { t } = useTranslation();
  const key = tierKey(tier);
  const look = TIER_LOOK[key];
  const Icon = look.icon;
  const pos = {
    "top-left": "left-3 top-3",
    "top-right": "right-3 top-3",
    "bottom-left": "bottom-3 left-3",
    "bottom-right": "bottom-3 right-3",
  }[position];
  const big = size === "lg";
  const label = t(`catalog_tierBadge_${key}`, TIER_FALLBACK[key]);
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cx(
        "absolute z-1 flex items-center justify-center rounded-full bg-linear-to-br text-white shadow-lg ring-2 ring-white/70",
        look.ribbon,
        big ? "h-11 w-11" : "h-8 w-8",
        pos,
        className
      )}
    >
      <Icon className={big ? "h-5.5 w-5.5" : "h-4 w-4"} aria-hidden="true" />
    </span>
  );
}
