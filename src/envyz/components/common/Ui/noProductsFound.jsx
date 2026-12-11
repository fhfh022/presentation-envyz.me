// NoProductsFound — หน้าว่างของรายการ catalog (ห่อ EmptyState ของ design system) — 2026-10-12
// props เดิมยังใช้ได้: Refresh (ฟังก์ชันปุ่ม), btn (แสดงปุ่ม), title, descript
// เพิ่ม: icon (lucide), actionLabel, action (node แทนปุ่มเดิมทั้งก้อน)
import React from "react";
import { useTranslation } from "react-i18next";
import { SearchX, RefreshCw } from "lucide-react";
import { EmptyState, Button } from "@/components/ui";

export default function NoProductsFound({ Refresh, btn = true, title, descript, icon = SearchX, actionLabel, action, className }) {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={icon}
      className={className}
      title={title || t("catalog_noResults", "ไม่พบบริการที่ตรงกับเงื่อนไข")}
      description={descript ?? t("catalog_noResultsHint", "ลองปรับคำค้นหาหรือตัวกรองใหม่")}
      action={
        action ||
        (btn && Refresh ? (
          <Button variant="secondary" onClick={Refresh}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {actionLabel || t("catalog_tryAgain", "ลองใหม่อีกครั้ง")}
          </Button>
        ) : null)
      }
    />
  );
}
