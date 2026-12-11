// notificationsLayout.jsx — หน้าแจ้งเตือน (ตัวกรอง ทั้งหมด/ยังไม่อ่าน/อ่านแล้ว) · redesign 2026-10-12
// รายการจริงอยู่ใน Notifications (GET /notifications) — render ข้างในนี้เลย (ไม่รับ children จาก Astro
// เพราะ children ที่ส่งผ่าน slot ของ island จะเป็น HTML นิ่ง กดอ่านแล้ว/ตัวกรองไม่ทำงาน)
import React, { useCallback, useState } from "react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import Notifications from "@/components/feature/profile/notifications/notifications";
import { ProfilePage, PillTabs } from "@/components/feature/profile/profileShared";

function NotificationLayout() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("all");
  const [unread, setUnread] = useState(0);
  const onUnreadChange = useCallback((n) => setUnread(n), []);

  const tabs = [
    { id: "all", label: t("profile2_all", "ทั้งหมด") },
    { id: "unread", label: t("noti_unread", "ยังไม่อ่าน"), count: unread || null },
    { id: "read", label: t("noti_read", "อ่านแล้ว") },
  ];

  return (
    <ProfilePage title={t("pnav_notifications", "การแจ้งเตือน")} subtitle={t("noti_subtitle", "อัปเดตเกี่ยวกับคำสั่งซื้อ นัดหมาย และคลินิกของคุณ")}>
      <PillTabs items={tabs} value={activeTab} onChange={setActiveTab} ariaLabel={t("pnav_notifications", "การแจ้งเตือน")} />
      <Notifications filter={activeTab} onUnreadChange={onUnreadChange} />
    </ProfilePage>
  );
}

export default NotificationLayout;
