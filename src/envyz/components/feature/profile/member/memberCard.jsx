// สิทธิประโยชน์สมาชิก (/profile/member) — redesign 2026-10-12
// ระดับสมาชิกได้จากยอดซื้อสะสมผ่าน envyz (GET /profile/membership) → แสดงเกณฑ์จริง + ไฮไลต์ระดับของผู้ใช้
// ข้อความสิทธิประโยชน์เป็นคำอธิบายทั่วไป (ไม่ระบุตัวเลขส่วนลด/มูลค่าที่ยังไม่มีระบบรองรับ) — เงื่อนไขจริงขึ้นกับคลินิก
import React, { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { LoadingBlock, ErrorBlock, money } from "../records/recordsShared";
import { levelName } from "../records/membership";
import { ProfilePage, tierOf } from "../profileShared";
import { Card, Badge, cx } from "@/components/ui";
import { loadMyMembership } from "@/components/feature/profile/profileShared";

const LEVELS = ["silver", "gold", "platinum", "diamond"];

const BENEFITS = {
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

const MemberCards = () => {
  const { t } = useTranslation();
  const [membership, setMembership] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    loadMyMembership()
      .then((m) => !cancelled && setMembership(m))
      .catch((err) => !cancelled && setError(err?.message || ""))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const minPaidOf = (id) => (membership?.levels || []).find((l) => l.level === id)?.min_paid;
  // แสดงเฉพาะระดับที่ backend มีจริง (ถ้ายังโหลดไม่ได้ก็แสดงทั้งหมดตามลำดับ)
  const levels = membership?.levels?.length ? LEVELS.filter((id) => minPaidOf(id) !== undefined) : LEVELS;

  return (
    <ProfilePage
      title={t("pnav_member_benefits", "สิทธิประโยชน์สมาชิก")}
      subtitle={t("profile2_levels_subtitle", "ระดับสมาชิกเลื่อนขึ้นอัตโนมัติตามยอดซื้อสะสมผ่าน envyz")}
    >
      {loading ? (
        <LoadingBlock rows={2} />
      ) : (
        <>
          {error ? (
            <ErrorBlock message={error} onRetry={() => setReloadKey((k) => k + 1)} />
          ) : (
            membership && (
              <Card className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <p className="text-sm text-ink-700">
                  {t("profile2_levels_yours", "ระดับของคุณตอนนี้")}: <span className="font-semibold text-brand-700">{levelName(membership.level)}</span>
                </p>
                <p className="text-sm text-ink-500">
                  {t("profile2_member_paid_total", "ยอดซื้อผ่าน envyz")} ฿{money(membership.paid_total)}
                  {membership.next_level &&
                    ` · ${t("profile2_member_to_next", "ซื้ออีก")} ฿${money(membership.to_next_level)} ${t("profile2_member_to_reach", "เพื่อเป็น")} ${levelName(membership.next_level)}`}
                </p>
              </Card>
            )
          )}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {levels.map((id) => {
              const tier = tierOf(id);
              const current = membership?.level === id;
              const minPaid = minPaidOf(id);
              return (
                <Card key={id} className={cx("flex flex-col p-5", current && "ring-2 ring-brand-500")}>
                  <div className="flex items-center gap-3">
                    <img src={tier.img} alt={t("member_badge_alt", { defaultValue: "ตราสมาชิกระดับ {{level}}", level: tier.name })} className="h-12 w-12 object-contain" />
                    <div>
                      <h2 className="text-lg font-semibold text-ink-900">{tier.name}</h2>
                      {minPaid !== undefined && (
                        <p className="text-xs text-ink-500">
                          {Number(minPaid) > 0 ? `${t("profile2_member_min_paid", "ยอดซื้อสะสมตั้งแต่")} ฿${money(minPaid)}` : t("profile2_levels_start2", "ระดับเริ่มต้นเมื่อสมัครสมาชิก")}
                        </p>
                      )}
                    </div>
                  </div>
                  {current && (
                    <Badge tone="brand" className="mt-3 self-start">
                      {t("profile2_member_you", "ระดับของคุณ")}
                    </Badge>
                  )}
                  <ul className="mt-4 space-y-2.5">
                    {(BENEFITS[id] || []).map(([key, text]) => (
                      <li key={key} className="flex items-start gap-2 text-sm text-ink-700">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                        <span>{t(key, text)}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })}
          </div>
          <p className="text-xs text-ink-500">{t("profile2_levels_note", "สิทธิประโยชน์เป็นไปตามเงื่อนไขของคลินิกที่ร่วมรายการ")}</p>
        </>
      )}
    </ProfilePage>
  );
};

export default MemberCards;
