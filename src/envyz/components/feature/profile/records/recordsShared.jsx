// recordsShared — ของใช้ร่วมของหน้าประวัติการรักษา/การเงินในโปรไฟล์ (ผลแล็บ · ผลเอกซเรย์ · ใบรับรองแพทย์ ·
// ใบเสร็จ/ใบแจ้งหนี้ · วงเงินคลินิกและแต้มสะสม) — ข้อมูลทุกตัวเป็นรายคลินิก ต้องเลือกคลินิกก่อน
// (useClinicStore.selectClinic) · redesign 2026-10-12: ใช้ design system (@/components/ui)
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Building2, IdCard, AlertCircle, ChevronDown } from "lucide-react";
import { useClinicStore } from "@/store/clinicStore";
import { Button, EmptyState, Skeleton, Card, fieldClass, cx } from "@/components/ui";
import { parseApiDate, formatDate, formatNumber } from "@/lib/format";
import Pagination from "@/components/common/Ui/pagination";

// ---------- คลินิกที่เลือก ----------
export function useSelectedClinic() {
  const clinicItems = useClinicStore((s) => s.clinicItems);
  const selectClinic = useClinicStore((s) => s.selectClinic);
  const isLoading = useClinicStore((s) => s.isLoading);
  const loaded = useClinicStore((s) => s.loaded);
  const error = useClinicStore((s) => s.error);
  const fetchClinics = useClinicStore((s) => s.fetchClinics);
  const setSelectClinic = useClinicStore((s) => s.setSelectClinic);

  useEffect(() => {
    fetchClinics();
  }, [fetchClinics]);

  return {
    clinicItems,
    selectClinic,
    shopId: selectClinic?.shop_id || null,
    isLoading: isLoading || !loaded,
    error,
    setSelectClinic,
    reload: () => fetchClinics(true),
  };
}

/** ช่องเลือกคลินิก (ใช้เป็น action ของ PageHeader) — ไม่มีคลินิก = ไม่แสดง */
export function ClinicSelect({ clinic, className = "" }) {
  const { t } = useTranslation();
  const { clinicItems, selectClinic, setSelectClinic } = clinic;
  if (!clinicItems || clinicItems.length === 0) return null;
  return (
    <label className={cx("relative flex w-full items-center sm:w-72", className)}>
      <span className="sr-only">{t("profile2_select_clinic", "เลือกคลินิก")}</span>
      <Building2 className="pointer-events-none absolute left-3.5 h-4 w-4 text-brand-600" aria-hidden="true" />
      <select
        aria-label={t("profile2_select_clinic", "เลือกคลินิก")}
        value={selectClinic?.shop_id || ""}
        onChange={(e) => {
          const next = clinicItems.find((c) => String(c.shop_id) === e.target.value);
          if (next) setSelectClinic(next);
        }}
        className={fieldClass({ className: "appearance-none truncate pl-10 pr-10 font-medium" })}
      >
        {clinicItems.map((c) => (
          <option key={c.shop_id} value={c.shop_id}>
            {c.shop_name}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3.5 h-4 w-4 text-ink-500" aria-hidden="true" />
    </label>
  );
}

// สถานะก่อนมีคลินิก: กำลังโหลด / โหลดไม่สำเร็จ / ยังไม่มีคลินิก (ต้องยืนยันบัตรประชาชน) — คืน null = พร้อม
export function ClinicGate({ clinic }) {
  const { t } = useTranslation();
  if (clinic.isLoading) return <LoadingBlock />;
  if (clinic.error && clinic.clinicItems.length === 0) {
    return <ErrorBlock message={clinic.error} onRetry={clinic.reload} />;
  }
  if (clinic.clinicItems.length === 0) {
    return (
      <EmptyState
        icon={IdCard}
        title={t("profile2_no_clinic_title", "ยังไม่พบข้อมูลของคุณในคลินิก")}
        description={t(
          "profile2_no_clinic_desc",
          "ยืนยันตัวตนด้วยเลขบัตรประชาชน เพื่อเชื่อมข้อมูลกับคลินิกที่คุณเคยใช้บริการ ข้อมูลการรักษาจะแสดงที่นี่"
        )}
        action={
          <Button href="/profile/account?tab=kyc">{t("profile2_verify_citizen", "ยืนยันตัวตนด้วยเลขบัตรประชาชน")}</Button>
        }
      />
    );
  }
  return null;
}

/** โครงกระดูกระหว่างโหลด — rows = จำนวนแถว */
export function LoadingBlock({ rows = 4 }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-3" role="status" aria-live="polite">
      <span className="sr-only">{t("profile2_loading", "กำลังโหลดข้อมูล...")}</span>
      {Array.from({ length: rows }).map((_, i) => (
        <Card key={i} className="flex items-center gap-4 p-4">
          <Skeleton className="h-12 w-12 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="hidden h-6 w-20 rounded-full sm:block" />
        </Card>
      ))}
    </div>
  );
}

export function ErrorBlock({ message, onRetry }) {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={AlertCircle}
      title={t("profile2_load_failed", "โหลดข้อมูลไม่สำเร็จ")}
      description={message && message !== t("profile2_load_failed", "โหลดข้อมูลไม่สำเร็จ") ? message : undefined}
      action={
        onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            {t("profile2_retry", "ลองใหม่")}
          </Button>
        )
      }
    />
  );
}

export function EmptyBlock({ icon, title, desc, action }) {
  return <EmptyState icon={icon} title={title} description={desc} action={action} />;
}

/** แบ่งหน้ารายการฝั่ง client พร้อม clamp เลขหน้าไม่ให้หลุดช่วง */
export function paginateItems(items, page = 1, perPage = 10) {
  const list = Array.isArray(items) ? items : [];
  const size = Math.max(1, Number(perPage) || 10);
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const start = (safePage - 1) * size;
  return {
    items: list.slice(start, start + size),
    page: safePage,
    total,
    totalPages,
  };
}

/** Pager — ตัวแบ่งหน้ามาตรฐานของหน้าโปรไฟล์ (แสดงช่วงรายการ + เลขหน้า + เลื่อนกลับขึ้นบนอัตโนมัติ) */
export function Pager({ page = 1, total = 0, perPage = 10, onChange, scrollTop = true, className }) {
  const { t } = useTranslation();
  const safePerPage = Math.max(1, Number(perPage) || 10);
  const totalCount = Math.max(0, Number(total) || 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / safePerPage));
  if (totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const from = (safePage - 1) * safePerPage + 1;
  const to = Math.min(safePage * safePerPage, totalCount);

  const handlePageChange = (next) => {
    if (next === safePage) return;
    onChange?.(next);
    if (scrollTop && typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className={cx("flex flex-col items-center justify-between gap-3 pt-3 sm:flex-row", className)}>
      <p className="text-xs font-medium tabular-nums text-ink-500">
        {t("profile2_page_summary", "แสดง {{from}}–{{to}} จาก {{total}} รายการ", {
          from: from.toLocaleString(),
          to: to.toLocaleString(),
          total: totalCount.toLocaleString(),
        })}
      </p>
      <Pagination variant="numbers" currentPage={safePage} totalPages={totalPages} onPageChange={handlePageChange} className="mt-0" />
    </div>
  );
}

/** แถวข้อมูล label : value ในการ์ด */
export function InfoRow({ label, children, className }) {
  return (
    <div className={cx("flex items-start justify-between gap-4 py-2 text-sm", className)}>
      <span className="shrink-0 text-ink-500">{label}</span>
      <span className="min-w-0 text-right font-medium text-ink-900">{children}</span>
    </div>
  );
}

// ---------- รูปแบบข้อมูล ----------
// API ส่งวันที่เป็น "YYYY-MM-DD HH:mm:ss" (เวลาไทย) หรือ "YYYY-MM-DD"
// ย้ายไป lib/format.js (2026-10-12) — re-export ไว้ให้ไฟล์ที่ import จากที่นี่ใช้ต่อได้
export { parseApiDate, formatDate };
export const money = (n) => formatNumber(n, 2);

export const isPdf = (url) => /\.pdf($|\?)/i.test(url || "");

// rec_payment_type: 1 เงินสด 2 โอน 3 บัตร 4 ออนไลน์ 5 วงเงิน 6 แต้ม
export function paymentTypeLabel(t, id) {
  const map = {
    1: t("profile2_pay_cash", "เงินสด"),
    2: t("profile2_pay_transfer", "โอนเงิน"),
    3: t("profile2_pay_card", "บัตรเครดิต/เดบิต"),
    4: t("profile2_pay_online", "ชำระออนไลน์"),
    5: t("profile2_pay_credit", "วงเงินคลินิก"),
    6: t("profile2_pay_point", "แต้มสะสม"),
  };
  return map[id] || "-";
}

// rec_type_id: 1 ชำระเต็ม 2 วางมัดจำ 3 ผ่อนชำระ (งวดที่ rec_period)
export function receiptTypeLabel(t, rec) {
  if (rec?.rec_type_id === 2) return t("profile2_rec_deposit", "วางมัดจำ");
  if (rec?.rec_type_id === 3) {
    return `${t("profile2_rec_installment", "ผ่อนชำระ งวดที่")} ${rec.rec_period || "-"}`;
  }
  return t("profile2_rec_full", "ชำระเต็มจำนวน");
}

// rec_is_active ใช้บอกสถานะไม่ได้ (ใบที่จ่ายครบแล้วหลายใบยังเป็น 1) → ดูจาก rec_balance เท่านั้น
export const isReceiptOutstanding = (rec) => (Number(rec?.rec_balance) || 0) > 0;
