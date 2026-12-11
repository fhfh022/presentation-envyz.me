// ENVYZ Member — ระดับสมาชิกจริงจาก GET /profile/membership + ชื่อจาก GET /profile (2026-10-12 แทน mock)
import React, { useEffect, useState } from "react";
import { Check, ChevronDown, Info } from "lucide-react";
import { useTranslation } from "react-i18next";
import ENVYZMemberRewardCard from "@/components/common/Ui/ENVYZMemberRewardCard";
import api from "@/lib/api";
import { LoadingBlock, ErrorBlock, money, Pager, paginateItems } from "../records/recordsShared";
import { levelName, levelProgress } from "../records/membership";
import { ProfileModal, ProfilePage, tierOf } from "../profileShared";
import { Card, Badge, cx } from "@/components/ui";
import { loadMyProfile } from "@/components/common/Header/useAuthState";
import { loadMyMembership } from "@/components/feature/profile/profileShared";

const TIER_BENEFITS = {
  silver: [
    ["mb_silver_1", "สะสมแต้มเมื่อใช้บริการที่คลินิกในเครือ"],
    ["mb_silver_2", "รับข่าวสารและโปรโมชันจากคลินิกพันธมิตร"],
  ],
  gold: [
    ["mb_gold_1", "สิทธิประโยชน์ทั้งหมดของระดับ Silver"],
    ["mb_gold_2", "สิทธิ์รับโปรโมชันและดีลพิเศษสำหรับสมาชิก"],
  ],
  platinum: [
    ["mb_platinum_1", "สิทธิประโยชน์ทั้งหมดของระดับ Gold"],
    ["mb_platinum_2", "สิทธิ์เข้าร่วมแคมเปญเฉพาะสมาชิกระดับสูง"],
  ],
  diamond: [
    ["mb_diamond_1", "สิทธิประโยชน์ทั้งหมดของระดับ Platinum"],
    ["mb_diamond_2", "สิทธิพิเศษสูงสุดจากคลินิกพันธมิตรที่ร่วมรายการ"],
  ],
};

function ENVYZMember() {
  const { t } = useTranslation();
  const [membership, setMembership] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [clinicPage, setClinicPage] = useState(1);
  const [expandedLevel, setExpandedLevel] = useState(null);
  const [showBenefitsModal, setShowBenefitsModal] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    Promise.all([loadMyMembership(reloadKey > 0), loadMyProfile().catch(() => null)])
      .then(([m, p]) => {
        if (cancelled) return;
        setMembership(m);
        setProfile(p);
      })
      .catch((err) => !cancelled && setError(err?.message || ""))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    const onMock = () => setReloadKey((k) => k + 1);
    window.addEventListener("envyz:qa-mock-changed", onMock);
    return () => window.removeEventListener("envyz:qa-mock-changed", onMock);
  }, []);

  const fullName = profile ? [profile.co_prefix, profile.co_fname, profile.co_lname].filter(Boolean).join(" ") : "";
  const note = membership
    ? membership.next_level
      ? `${t("profile2_member_to_next", "ซื้ออีก")} ฿${money(membership.to_next_level)} ${t(
          "profile2_member_to_reach",
          "เพื่อเป็น"
        )} ${levelName(membership.next_level)}`
      : t("profile2_member_top_level", "คุณอยู่ระดับสูงสุดแล้ว")
    : "";

  return (
    <ProfilePage
      title={t("pnav_member_tier", "ระดับสมาชิกและแต้มสะสม")}
      subtitle={t("profile2_levels_subtitle", "ระดับสมาชิกเลื่อนขึ้นอัตโนมัติตามยอดซื้อสะสมผ่าน envyz")}
    >
      {loading ? (
        <LoadingBlock rows={3} />
      ) : error ? (
        <ErrorBlock message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : membership ? (
        <>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <ENVYZMemberRewardCard
              level={levelName(membership.level)}
              cardHolderName={fullName}
              point={membership.total_points}
              progress={levelProgress(membership)}
              note={note}
            />
            <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-1">
              {[
                [t("profile2_member_paid_total", "ยอดซื้อผ่าน envyz"), `฿${money(membership.paid_total)}`],
                [t("profile2_member_paid_count", "คำสั่งซื้อที่ชำระแล้ว"), (membership.paid_count || 0).toLocaleString()],
                [t("profile2_member_total_coins", "วงเงินคลินิกรวม"), `฿${money(membership.total_coins)}`],
              ].map(([label, value]) => (
                <Card key={label} className="flex min-w-0 flex-col justify-center p-2.5 sm:p-4">
                  <p className="truncate text-[11px] text-ink-500 sm:text-sm">{label}</p>
                  <p className="truncate text-sm font-semibold tabular-nums text-ink-900 sm:text-xl">{value}</p>
                </Card>
              ))}
            </div>
          </div>

          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-ink-900">{t("profile2_member_levels", "เกณฑ์ระดับสมาชิก")}</h2>
              <button
                type="button"
                onClick={() => setShowBenefitsModal(true)}
                className="shrink-0 text-xs font-medium text-brand-600 hover:underline sm:text-sm"
              >
                {t("profile2_member_see_benefits", "ดูสิทธิประโยชน์แต่ละระดับ")}
              </button>
            </div>
            <ul className="space-y-2">
              {(membership.levels || []).map((lv) => {
                const mine = lv.level === membership.level;
                const tier = tierOf(lv.level);
                const key = String(lv.level || "").toLowerCase();
                const benefits = TIER_BENEFITS[key] || [];
                const expanded = expandedLevel === lv.level;
                return (
                  <li
                    key={lv.level}
                    className={cx("group relative rounded-2xl transition-colors", mine ? "bg-brand-50 ring-1 ring-brand-200" : "bg-slate-50")}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedLevel((prev) => (prev === lv.level ? null : lv.level))}
                      aria-expanded={expanded}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left sm:cursor-default sm:gap-3 sm:px-4 sm:py-3"
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
                        <img src={tier.img} alt={t("member_badge_alt", { defaultValue: "ตราสมาชิกระดับ {{level}}", level: levelName(lv.level) })} className="h-7 w-7 shrink-0 object-contain" />
                        <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 sm:gap-x-2">
                          <span className={cx("text-sm", mine ? "font-semibold text-brand-700" : "font-medium text-ink-900")}>{levelName(lv.level)}</span>
                          {mine && (
                            <Badge tone="brand" className="shrink-0 whitespace-nowrap px-2 py-0.5 text-[11px] sm:px-2.5 sm:text-xs">
                              {t("profile2_member_you", "ระดับของคุณ")}
                            </Badge>
                          )}
                          {benefits.length > 0 ? (
                            <Info className="hidden h-3.5 w-3.5 shrink-0 text-ink-300 transition-colors group-hover:text-brand-600 sm:inline-block" aria-hidden="true" />
                          ) : null}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className="shrink-0 whitespace-nowrap text-xs tabular-nums text-ink-500 sm:text-sm">
                          {Number(lv.min_paid) > 0 ? `${t("profile2_member_from", "ตั้งแต่")} ฿${money(lv.min_paid)}` : t("profile2_levels_start", "ระดับเริ่มต้น")}
                        </span>
                        {benefits.length > 0 ? (
                          <ChevronDown className={cx("h-4 w-4 text-ink-500 transition-transform sm:hidden", expanded && "rotate-180")} aria-hidden="true" />
                        ) : null}
                      </span>
                    </button>

                    {/* Tooltip บน Desktop เมื่อ hover/focus */}
                    {benefits.length > 0 ? (
                      <div className="pointer-events-none absolute bottom-full left-4 z-20 mb-2 hidden w-80 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-lg sm:group-hover:block sm:group-focus-within:block">
                        <p className="text-xs font-semibold text-ink-900">{levelName(lv.level)}</p>
                        <ul className="mt-1.5 space-y-1">
                          {benefits.map(([k, text]) => (
                            <li key={k} className="flex items-start gap-1.5 text-xs text-ink-700">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
                              <span>{t(k, text)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {/* Accordion บนมือถือเมื่อแตะแถวระดับ */}
                    {expanded && benefits.length > 0 ? (
                      <div className="border-t border-slate-200/70 px-3 pt-2.5 pb-3 sm:hidden">
                        <ul className="space-y-1.5">
                          {benefits.map(([k, text]) => (
                            <li key={k} className="flex items-start gap-2 text-xs text-ink-700">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
                              <span>{t(k, text)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </Card>

          <ProfileModal
            open={showBenefitsModal}
            onClose={() => setShowBenefitsModal(false)}
            size="lg"
            title={t("pnav_member_benefits", "สิทธิประโยชน์สมาชิก")}
            subtitle={t("profile2_levels_subtitle", "ระดับสมาชิกเลื่อนขึ้นอัตโนมัติตามยอดซื้อสะสมผ่าน envyz")}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {(membership.levels || []).map((lv) => {
                const mine = lv.level === membership.level;
                const tier = tierOf(lv.level);
                const key = String(lv.level || "").toLowerCase();
                const benefits = TIER_BENEFITS[key] || [];
                return (
                  <div
                    key={lv.level}
                    className={cx("rounded-2xl border p-4", mine ? "border-brand-500 bg-brand-50/40 ring-1 ring-brand-500" : "border-slate-200 bg-white")}
                  >
                    <div className="flex items-center gap-3">
                      <img src={tier.img} alt={t("member_badge_alt", { defaultValue: "ตราสมาชิกระดับ {{level}}", level: levelName(lv.level) })} className="h-10 w-10 shrink-0 object-contain" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-ink-900">{levelName(lv.level)}</h3>
                          {mine ? <Badge tone="brand">{t("profile2_member_you", "ระดับของคุณ")}</Badge> : null}
                        </div>
                        <p className="text-xs text-ink-500">
                          {Number(lv.min_paid) > 0
                            ? `${t("profile2_member_min_paid", "ยอดซื้อสะสมตั้งแต่")} ฿${money(lv.min_paid)}`
                            : t("profile2_levels_start2", "ระดับเริ่มต้นเมื่อสมัครสมาชิก")}
                        </p>
                      </div>
                    </div>
                    <ul className="mt-3 space-y-1.5">
                      {benefits.map(([k, text]) => (
                        <li key={k} className="flex items-start gap-2 text-xs text-ink-700 sm:text-sm">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                          <span>{t(k, text)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-ink-500">{t("profile2_levels_note", "สิทธิประโยชน์เป็นไปตามเงื่อนไขของคลินิกที่ร่วมรายการ")}</p>
          </ProfileModal>

          {(membership.clinics || []).length > 0 && (() => {
            const pagedClinics = paginateItems(membership.clinics, clinicPage, 10);
            return (
              <Card className="p-4 sm:p-5">
                <h2 className="mb-3 text-base font-semibold text-ink-900">{t("profile2_member_clinic_points", "แต้มสะสมและวงเงินคลินิกแยกตามคลินิก")}</h2>
                <ul className="divide-y divide-slate-100">
                  {pagedClinics.items.map((c) => (
                    <li key={c.shop_id} className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                      <span className="font-medium text-ink-900">{c.shop_name}</span>
                      <span className="tabular-nums text-ink-500">
                        {(Number(c.point) || 0).toLocaleString()} {t("profile2_point_unit", "แต้ม")} · ฿{money(c.coin)}
                      </span>
                    </li>
                  ))}
                </ul>
                <Pager page={pagedClinics.page} total={pagedClinics.total} perPage={10} onChange={setClinicPage} scrollTop={false} />
              </Card>
            );
          })()}
        </>
      ) : null}
    </ProfilePage>
  );
}

export default ENVYZMember;
