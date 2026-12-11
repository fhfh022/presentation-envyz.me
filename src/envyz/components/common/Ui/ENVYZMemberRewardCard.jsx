// บัตรระดับสมาชิก envyz — ข้อมูลจริงจาก GET /profile/membership (envyzmember.jsx เป็นคนส่ง props)
// level: Silver|Gold|Platinum|Diamond · progress: 0-100 (% ไปยังระดับถัดไป) · note: ข้อความใต้แถบความคืบหน้า
// redesign 2026-10-12: การ์ดเต็มความกว้าง (responsive) แทนขนาดตายตัว 420px
import React from "react";
import { useTranslation } from "react-i18next";
import { tierOf } from "@/components/feature/profile/profileShared";


function ENVYZMemberRewardCard({ point = 0, level = "Silver", progress = 0, note = "", cardHolderName = "" }) {
  const { t } = useTranslation();
  const config = tierOf(level); // ไม่สนตัวพิมพ์เล็ก/ใหญ่ · ไม่รู้จัก = Silver
  const pct = Math.max(0, Math.min(Number(progress) || 0, 100));
  return (
    <div className={`relative w-full overflow-hidden rounded-card bg-linear-to-br ${config.card} p-5 shadow-lg sm:p-6 ${config.text}`}>
      <img src={config.bg} alt={t("member_card_bg_alt", { defaultValue: "ลายพื้นหลังบัตรสมาชิก {{level}}", level: config.name })} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40" />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <span className="inline-flex rounded-full bg-white/70 px-3 py-1 text-xs font-medium">{t("profile2_member_current_level", "ระดับปัจจุบัน")}</span>
          <p className="mt-2 text-xl font-semibold">{config.name} Member</p>
          <p className="truncate text-sm opacity-80">{cardHolderName || "-"}</p>
        </div>
        <img src={config.img} alt={t("member_badge_alt", { defaultValue: "ตราสมาชิกระดับ {{level}}", level: config.name })} className="h-16 w-16 shrink-0 object-contain drop-shadow-md sm:h-20 sm:w-20" />
      </div>
      <div className="relative mt-5">
        <p className="text-sm opacity-80">{t("profile2_member_points", "แต้มสะสม")}</p>
        <p className="text-3xl font-semibold tabular-nums">
          {(Number(point) || 0).toLocaleString()} <span className="text-base font-medium">{t("profile2_point_unit", "แต้ม")}</span>
        </p>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/80" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
          <div className={`h-full rounded-full ${config.bar} transition-all duration-700`} style={{ width: `${pct}%` }} />
        </div>
        {note && <p className="mt-2 text-xs opacity-80">{note}</p>}
      </div>
    </div>
  );
}

export default ENVYZMemberRewardCard;
