// การ์ดผู้ใช้หัว sidebar โซนบัญชี — ชื่อ/อีเมลจาก GET /profile · ระดับสมาชิก/แต้มจาก GET /profile/membership
// (redesign 2026-10-12: ตัดรูปตัวอย่าง user-1.jpg และการ์ดสมาชิกที่เป็นข้อมูลปลอมออก)
import React from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import MemberCard from "@/components/common/Ui/memberCard";
import useAuthState from "@/components/common/Header/useAuthState";
import { Avatar } from "@/components/feature/profile/profileShared";
import { Skeleton } from "@/components/ui";

export default function ProfileCard() {
  const { t } = useTranslation();
  const { loggedIn, profile, loading, displayName } = useAuthState();
  const name = loggedIn ? displayName || t("pnav_my_account", "บัญชีของฉัน") : t("auth_guest", "ผู้เยี่ยมชม");

  return (
    <div className="card overflow-hidden">
      <div className="h-16 bg-linear-to-r from-brand-500 to-brand-400" aria-hidden="true" />
      <div className="-mt-8 px-4 pb-4">
        <Avatar name={displayName} size="md" />
        <div className="mt-2 min-w-0">
          {loading && !profile ? (
            <div className="space-y-2 pt-1">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-40" />
            </div>
          ) : (
            <>
              <p className="truncate text-base font-semibold text-ink-900">{name}</p>
              <p className="truncate text-sm text-ink-500">{profile?.co_email || profile?.co_tel || ""}</p>
            </>
          )}
        </div>
        {loggedIn && <MemberCard className="mt-3" />}
      </div>
    </div>
  );
}
