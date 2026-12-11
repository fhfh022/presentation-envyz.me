// กรอบหน้า /profile/account และ /profile/account/security — หัวเรื่อง (h1) ตาม path · redesign 2026-10-12
// เนื้อหา (ProfileDetail / SecurityDetail) เป็น island แยก ส่งมาเป็น children
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { ProfilePage } from "../feature/profile/profileShared";

function ProfileLayout({ children }) {
  const { t } = useTranslation();
  const [isSecurity, setIsSecurity] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") setIsSecurity(/\/profile\/account\/security\/?$/.test(window.location.pathname));
  }, []);

  return (
    <ProfilePage
      title={isSecurity ? t("pnav_security", "รหัสผ่านและความปลอดภัย") : t("pnav_account", "ข้อมูลส่วนตัว")}
      subtitle={
        isSecurity
          ? t("acc_security_subtitle", "เปลี่ยนรหัสผ่านและจัดการวิธีเข้าสู่ระบบ")
          : t("acc_subtitle", "จัดการข้อมูลส่วนตัว การยืนยันตัวตน ที่อยู่จัดส่ง และสมาชิกครอบครัว")
      }
    >
      {children}
    </ProfilePage>
  );
}

export default ProfileLayout;
