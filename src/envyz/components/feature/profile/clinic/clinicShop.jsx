// clinicShop.jsx — คลินิกของฉัน (GET /profile/clinics ผ่าน useClinicStore) · redesign 2026-10-12
// กดคลินิก → ตั้งเป็นคลินิกที่เลือก แล้วไปหน้ารายละเอียดคลินิก · ไม่มีคลินิก = ยังไม่ยืนยันตัวตนด้วยเลขบัตรประชาชน
import React, { useEffect } from "react";
import { Building2, Star, Coins, ChevronRight, CheckCircle2, Package, FlaskConical, ReceiptText } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import { useSelectedClinic, ClinicGate, money } from "../records/recordsShared";
import { ProfilePage } from "../profileShared";
import { Card, Badge, cx } from "@/components/ui";

function ClinicShop() {
  const { t } = useTranslation();
  const clinic = useSelectedClinic();
  const { clinicItems, selectClinic, setSelectClinic } = clinic;

  useEffect(() => {
    if (!isLoggedIn()) redirectToLogin();
  }, []);

  const go = (item, href) => {
    setSelectClinic(item);
    window.location.href = href;
  };

  const gateBlocks = clinic.isLoading || clinicItems.length === 0;

  return (
    <ProfilePage
      title={t("pnav_clinics", "คลินิกที่ใช้บริการ")}
      subtitle={t("clinic_mine_subtitle", "คลินิกที่คุณเป็นลูกค้า พร้อมแต้มสะสมและวงเงินคลินิก")}
    >
      {gateBlocks ? (
        <ClinicGate clinic={clinic} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {clinicItems.map((item) => {
            const active = selectClinic?.shop_id === item.shop_id;
            return (
              <Card key={item.shop_id} className={cx("p-4 sm:p-5", active && "ring-2 ring-brand-500")}>
                <button type="button" onClick={() => go(item, `/clinicdetail/${item.shop_id}`)} className="group flex w-full items-center gap-3 text-left">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                    <Building2 className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-semibold text-ink-900">{item.shop_name}</span>
                      {active && (
                        <Badge tone="brand">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          {t("clinic_selected", "กำลังดู")}
                        </Badge>
                      )}
                    </span>
                    <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-500">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-4 w-4 text-amber-500" aria-hidden="true" />
                        {(Number(item.point) || 0).toLocaleString()} {t("profile2_point_unit", "แต้ม")}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Coins className="h-4 w-4 text-brand-500" aria-hidden="true" />
                        {t("pdash_clinic_credit", "วงเงินคลินิก")} ฿{money(item.coin)}
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </button>
                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
                  {[
                    ["/profile/remaining", Package, t("pnav_remaining", "คอร์สคงเหลือ")],
                    ["/profile/labresult", FlaskConical, t("pnav_lab", "ผลแล็บ")],
                    ["/profile/bill", ReceiptText, t("profile2_bill_tab_receipts", "ใบเสร็จ")],
                  ].map(([href, Icon, label]) => (
                    <button
                      key={href}
                      type="button"
                      onClick={() => go(item, href)}
                      className="flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-700 sm:text-sm"
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {label}
                    </button>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </ProfilePage>
  );
}

export default ClinicShop;
