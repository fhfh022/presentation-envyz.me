// การ์ดระดับสมาชิกย่อ (ใช้ใน sidebar โปรไฟล์) — ข้อมูลจริงจาก GET /profile/membership
// (redesign 2026-10-12: เดิม hardcode Diamond + ยอด 8,410 บาท — ข้อมูลปลอม ลบออกแล้ว)
// props: level/points ส่งมาเองได้ ไม่ส่ง = โหลดจาก API
import React from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";
import { useMembership, tierOf } from "@/components/feature/profile/profileShared";
import { Skeleton, cx } from "@/components/ui";

const MemberCard = ({ level: levelProp, points: pointsProp, className }) => {
  const { t } = useTranslation();
  const { membership, loading } = useMembership();
  const level = levelProp || membership?.level;
  const points = pointsProp ?? membership?.total_points;
  const tier = tierOf(level);

  if (loading && !levelProp) return <Skeleton className={cx("h-14 w-full rounded-2xl", className)} />;

  return (
    <a
      href="/profile/envyzmember"
      className={cx(
        "group flex items-center gap-3 rounded-2xl bg-slate-50 p-2.5 ring-1 ring-inset transition-colors hover:bg-brand-50",
        tier.ring,
        className
      )}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-xs">
        <img src={tier.img} alt={t("member_badge_alt", { defaultValue: "ตราสมาชิกระดับ {{level}}", level: tier.name })} className="h-7 w-7 object-contain" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-ink-900">{tier.name} Member</span>
        <span className="block text-xs text-ink-500">
          {t("pnav_points", "แต้มสะสม")}{" "}
          <span className="font-medium tabular-nums text-brand-700">{(Number(points) || 0).toLocaleString("th-TH")}</span>
        </span>
      </span>
      <ChevronRight className="h-4 w-4 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" aria-hidden="true" />
    </a>
  );
};

export default MemberCard;
