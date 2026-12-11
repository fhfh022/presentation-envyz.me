// ไอคอนใน header มือถือ (< md 768px: แจ้งเตือน/รายการที่ถูกใจบน sm/ผู้ใช้) — จอ < md ตะกร้าอยู่ที่แถบเมนูล่าง · ภาษาอยู่ใน sidebar
import React, { useState, useEffect } from "react";

import FavoriteDropdown from "@/components/common/Header/menulistIcon/FavoriteDropdown";
import NotificationDropdown from "@/components/common/Header/menulistIcon/NotificationDropdown";
import UserDropDown from "@/components/common/Header/menulistIcon/UserDropDown";

export default function ItemsMobile() {
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted) {
    return (
      <div className="flex items-center gap-0.5 sm:gap-1" aria-hidden="true">
        <div className="h-10 w-10 animate-pulse rounded-full bg-slate-100" />
        <div className="hidden h-10 w-10 animate-pulse rounded-full bg-slate-100 sm:block" />
        <div className="h-10 w-10 animate-pulse rounded-full bg-slate-100" />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-0.5 sm:gap-1">
      <NotificationDropdown />
      <div className="hidden sm:block">
        <FavoriteDropdown showToast={false} />
      </div>
      <UserDropDown compact />
    </div>
  );
}
