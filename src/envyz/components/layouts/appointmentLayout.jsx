// appointmentLayout — กรอบหน้า /profile/appointment (2026-10-12)
// นัดหมายมาจาก GET /profile/bookings ซึ่งรวมทุกคลินิกอยู่แล้ว จึงไม่มีตัวเลือกคลินิกที่หัวหน้า
import React from "react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import { CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui";

function AppointmentLayout({ children }) {
  const { t } = useTranslation();
  const openAdd = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("envyz:open-add-appointment"));
    }
  };
  return (
    <div className="min-h-[60vh]">
      <header className="mb-4 sm:mb-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-semibold tracking-tight text-ink-900 sm:text-3xl">
            {t("appt_layout_title", "นัดหมายของฉัน")}
          </h1>
          <Button size="sm" onClick={openAdd} className="shrink-0">
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            {t("Add an appointment", "เพิ่มนัดหมาย")}
          </Button>
        </div>
        <p className="mt-1 text-xs text-ink-500 sm:text-base">
          {t("appt_layout_desc", "ดูสถานะนัดหมายและคำสั่งซื้อจากทุกคลินิกในที่เดียว")}
        </p>
      </header>
      {children}
    </div>
  );
}

export default AppointmentLayout;
