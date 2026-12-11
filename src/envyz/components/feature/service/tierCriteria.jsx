// tierCriteria.jsx — เกณฑ์ยศคลินิกบน envyz (2026-10-12)
// ยศคิดจากยอดขายสะสมที่ลูกค้าชำระสำเร็จผ่าน envyz (envyz/api คำนวณทุกวัน 02:00 · migration #014)
// เกณฑ์มาจาก GET /envyz/tier-thresholds (แอดมินแก้ได้ที่ admin → เกณฑ์ยศร้าน) — โหลดครั้งเดียวต่อหน้า
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Award, Shield, Medal, Trophy, Info, Check } from "lucide-react";
import api from "@/lib/api";
import { cx } from "@/components/ui";
import { formatBaht } from "@/lib/format";
import { ProfileModal } from "@/components/feature/profile/profileShared";

let thresholdsPromise = null;
export function loadTierThresholds() {
  if (!thresholdsPromise) {
    thresholdsPromise = api.getTierThresholds().catch((err) => {
      thresholdsPromise = null;
      throw err;
    });
  }
  return thresholdsPromise;
}

const TIERS = [
  {
    key: "bronze",
    icon: Shield,
    th: "ทองแดง",
    en: "Bronze",
    card: "from-orange-50 via-amber-50 to-white",
    ring: "ring-orange-200",
    iconWrap: "bg-orange-100 text-orange-700",
    text: "text-orange-800",
    perks: [
      ["tier_perk_bronze_1", "คลินิกที่เปิดขายบน envyz ทุกแห่งเริ่มที่ระดับนี้"],
      ["tier_perk_bronze_2", "ลูกค้าจองและชำระเงินออนไลน์ได้ทันที"],
    ],
  },
  {
    key: "silver",
    icon: Medal,
    th: "เงิน",
    en: "Silver",
    card: "from-slate-100 via-slate-50 to-white",
    ring: "ring-slate-300",
    iconWrap: "bg-slate-200 text-slate-700",
    text: "text-slate-800",
    perks: [
      ["tier_perk_silver_1", "ป้าย “คลินิกระดับเงิน” บนบริการและหน้าคลินิก"],
      ["tier_perk_silver_2", "ถูกแนะนำให้ลูกค้าเห็นบ่อยขึ้น"],
    ],
  },
  {
    key: "gold",
    icon: Trophy,
    th: "ทอง",
    en: "Gold",
    card: "from-amber-100 via-yellow-50 to-white",
    ring: "ring-amber-300",
    iconWrap: "bg-amber-200 text-amber-800",
    text: "text-amber-900",
    perks: [
      ["tier_perk_gold_1", "ป้าย “คลินิกระดับทอง” บนบริการและหน้าคลินิก"],
      ["tier_perk_gold_2", "ได้รับการแนะนำก่อนในหน้าบริการแนะนำ"],
    ],
  },
];

/** ตารางเกณฑ์ยศคลินิก 3 ระดับ — highlight = ยศปัจจุบันของคลินิกที่กำลังดู (ไม่ส่ง = ไม่เน้น) */
export function TierCriteria({ highlight, className }) {
  const { t, i18n } = useTranslation();
  const isEn = (i18n.language || "th").startsWith("en");
  const [thresholds, setThresholds] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    loadTierThresholds()
      .then((d) => alive && setThresholds(d || {}))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, []);

  const current = highlight || null;
  return (
    <div className={className}>
      <ol className="grid gap-3 sm:grid-cols-3">
        {TIERS.map((tier, idx) => {
          const Icon = tier.icon;
          const min = thresholds?.[tier.key];
          const active = current === tier.key;
          return (
            <li
              key={tier.key}
              className={cx(
                "relative flex flex-col rounded-2xl bg-linear-to-br p-4 ring-1 transition",
                tier.card,
                tier.ring,
                active && "shadow-lg ring-2 ring-brand-400"
              )}
            >
              {active && (
                <span className="absolute -top-2.5 right-3 rounded-full bg-brand-500 px-2.5 py-0.5 text-[11px] font-medium text-white shadow">
                  {t("tier_current_badge", "ระดับของคลินิกนี้")}
                </span>
              )}
              <div className="flex items-center gap-3">
                <span className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", tier.iconWrap)}>
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-ink-500">{t("tier_level_n", { defaultValue: "ระดับ {{n}}", n: idx + 1 })}</p>
                  <p className={cx("text-lg font-semibold leading-tight", tier.text)}>
                    {t(`tier_name_${tier.key}`, isEn ? tier.en : tier.th)}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-white/70 px-3 py-2.5">
                <p className="text-xs text-ink-500">{t("tier_min_sales", "ยอดขายสะสมผ่าน envyz")}</p>
                <p className="text-base font-semibold text-ink-900">
                  {error ? (
                    "-"
                  ) : min === undefined ? (
                    <span className="inline-block h-5 w-24 animate-pulse rounded bg-slate-200 align-middle" />
                  ) : min > 0 ? (
                    t("tier_from_amount", { defaultValue: "ตั้งแต่ {{amount}} บาท", amount: formatBaht(min) })
                  ) : (
                    t("tier_starting", "เริ่มต้น")
                  )}
                </p>
              </div>

              <ul className="mt-3 space-y-1.5 text-sm text-ink-700">
                {tier.perks.map(([key, th]) => (
                  <li key={key} className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                    <span>{t(key, th)}</span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 flex items-start gap-1.5 text-xs text-ink-500">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {t(
          "tier_note",
          "ยศคำนวณจากยอดขายที่ลูกค้าชำระเงินสำเร็จผ่าน envyz อัปเดตทุกวัน ไม่ขึ้นกับการโฆษณาหรือการจ่ายเงินเพื่อเลื่อนยศ"
        )}
      </p>
    </div>
  );
}

/** ปุ่ม (i) "ยศคลินิกคืออะไร" — Desktop มี Tooltip ตอน hover · คลิกเปิดหน้าต่างเกณฑ์ (ใช้นอก <a> เท่านั้น) */
export function TierInfoButton({ tier, className }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const label = t("tier_what_is", "ยศคลินิกคืออะไร");
  return (
    <>
      <span className={cx("group relative inline-flex items-center", className)}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={label}
          aria-haspopup="dialog"
          className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-ink-500 ring-1 ring-inset ring-slate-200/80 transition hover:bg-brand-50 hover:text-brand-700 hover:ring-brand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 active:scale-95"
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        {/* Tooltip เฉพาะ Desktop (sm+) ตอน hover / focus */}
        <span
          role="tooltip"
          className="pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-2 hidden w-56 -translate-x-1/2 rounded-xl bg-ink-900/95 px-3 py-2 text-center text-[11px] font-normal leading-snug text-white opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 sm:block"
        >
          <span className="block font-semibold text-brand-300">{label}</span>
          <span className="mt-0.5 block text-white/85">
            {t("tier_tooltip_hint", "คำนวณจากยอดขายจริงผ่าน envyz · คลิกดูเกณฑ์")}
          </span>
        </span>
      </span>
      <ProfileModal
        open={open}
        onClose={() => setOpen(false)}
        title={t("tier_modal_title", "ยศคลินิกบน envyz")}
        subtitle={t("tier_modal_subtitle", "คลินิกได้ยศจากยอดขายจริงที่ลูกค้าชำระผ่าน envyz")}
        size="lg"
      >
        <TierCriteria className="py-2" highlight={tier || "bronze"} />
      </ProfileModal>
    </>
  );
}
