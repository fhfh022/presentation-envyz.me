// ไอคอนใน header desktop (ภาษา/แจ้งเตือน/รายการที่ถูกใจ/ตะกร้า/ผู้ใช้) — แต่ละตัวเช็คสถานะล็อกอินเอง guest ไม่ยิง API ที่ต้องใช้ token
import React, { useState, useEffect } from "react";

import SwitchLang from "@/components/common/Header/menulistIcon/SwitchLang";
import NotificationDropdown from "@/components/common/Header/menulistIcon/NotificationDropdown";
import FavoriteDropdown from "@/components/common/Header/menulistIcon/FavoriteDropdown";
import CartDropdown from "@/components/common/Header/menulistIcon/CartDropdown";
import UserDropDown from "@/components/common/Header/menulistIcon/UserDropDown";

export default function Items() {
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted) {
    return (
      <div className="flex items-center gap-1" aria-hidden="true">
        <div className="h-10 w-16 animate-pulse rounded-full bg-slate-100" />
        <div className="h-10 w-10 animate-pulse rounded-full bg-slate-100" />
        <div className="h-10 w-10 animate-pulse rounded-full bg-slate-100" />
        <div className="h-10 w-10 animate-pulse rounded-full bg-slate-100" />
        <div className="h-10 w-10 animate-pulse rounded-full bg-slate-100 lg:w-24" />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <SwitchLang />
      <NotificationDropdown />
      <FavoriteDropdown showToast={true} />
      <CartDropdown />
      <UserDropDown />
    </div>
  );
}
