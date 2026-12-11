// บิลของลูกค้า (รายคลินิก) — envyz/api (2026-10-12 ย้ายจาก linecrmapi receipt/:id ที่ hardcode id)
//  แท็บ "ค้างชำระ" = GET /profile/invoices?status=unpaid (แสดงเฉพาะ balance > 0)
//  แท็บ "ใบเสร็จ"   = GET /profile/receipts · รายละเอียด = GET /profile/receipts/:id
// ไม่มีเส้นชำระใบแจ้งหนี้ของคลินิกออนไลน์ → แสดง "ชำระที่คลินิก" (ห้ามทำปุ่มจ่ายหลอก)
import React, { useEffect, useMemo, useState } from "react";
import Sidetabs from "@/components/common/Ui/sideTab";
import BillCard from "./billCard";
import PopupBill from "./popupbill";
import { ReceiptText, CheckCircle, Info } from "lucide-react";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import {
  useSelectedClinic,
  ClinicSelect,
  ClinicGate,
  LoadingBlock,
  ErrorBlock,
  Pager,
  formatDate,
  money,
  paymentTypeLabel,
  receiptTypeLabel,
  isReceiptOutstanding,
} from "../records/recordsShared";
import { ProfilePage, SearchInput, useUrlTab } from "../profileShared";
import { EmptyState } from "@/components/ui";

const PER_PAGE = 10;

const BillComponents = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const clinic = useSelectedClinic();
  const { shopId } = clinic;

  const [activeTab, setActiveTab] = useUrlTab("unpaid");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [shopId, activeTab]);

  useEffect(() => {
    if (!shopId) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    const req =
      activeTab === "unpaid"
        ? api.getMyInvoices(shopId, "unpaid", page, PER_PAGE)
        : api.getMyReceipts(shopId, page, PER_PAGE);
    req
      .then((data) => {
        if (cancelled) return;
        setRows(data?.items || []);
        setTotal(data?.total || 0);
      })
      .catch((err) => {
        if (cancelled) return;
        setRows([]);
        setTotal(0);
        setError(err?.message || "");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [shopId, activeTab, page, reloadKey]);

  const dataToRender = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rows.filter((row) => {
      if (activeTab === "unpaid" && !((Number(row.balance) || 0) > 0)) return false;
      const code = activeTab === "unpaid" ? row.inv_code : row.rec_code;
      return !q || String(code || "").toLowerCase().includes(q);
    });
  }, [rows, activeTab, searchTerm]);

  const tabs = [
    { label: t("profile2_bill_tab_unpaid2", "ใบแจ้งหนี้ค้างชำระ"), value: "unpaid" },
    { label: t("profile2_bill_tab_receipts", "ใบเสร็จ"), value: "receipts" },
  ];

  const gateBlocks = clinic.isLoading || clinic.clinicItems.length === 0;

  return (
    <ProfilePage
      title={t("profile2_bill_title2", "ใบเสร็จและใบแจ้งหนี้")}
      subtitle={t("profile2_bill_subtitle", "ยอดค้างชำระและใบเสร็จจากคลินิกของคุณ")}
      action={<ClinicSelect clinic={clinic} />}
    >
      {gateBlocks ? (
        <ClinicGate clinic={clinic} />
      ) : (
        <>
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="md:max-w-md md:flex-1">
              <Sidetabs tabs={tabs} activeTab={activeTab} setActiveTab={setActiveTab} />
            </div>
            <SearchInput
              className="md:max-w-xs"
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder={t("profile2_bill_search", "ค้นหาเลขที่เอกสาร")}
            />
          </div>

          {activeTab === "unpaid" && (
            <p className="flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {t("profile2_bill_pay_at_clinic_note", "ยอดค้างชำระของคลินิกชำระได้ที่คลินิกเท่านั้น")}
            </p>
          )}

          {loading ? (
            <LoadingBlock />
          ) : error ? (
            <ErrorBlock message={error} onRetry={() => setReloadKey((k) => k + 1)} />
          ) : dataToRender.length === 0 ? (
            <EmptyState
              icon={activeTab === "unpaid" ? CheckCircle : ReceiptText}
              title={
                searchTerm
                  ? t("profile2_no_match", "ไม่พบรายการที่ตรงกับเงื่อนไข")
                  : activeTab === "unpaid"
                    ? t("profile2_bill_no_unpaid", "ไม่มียอดค้างชำระ")
                    : t("profile2_bill_no_receipt2", "ยังไม่มีใบเสร็จ")
              }
              description={
                searchTerm
                  ? t("profile2_no_match_desc", "ลองเปลี่ยนคำค้นหาหรือตัวกรอง")
                  : activeTab === "unpaid"
                    ? t("profile2_bill_no_unpaid_desc", "คุณไม่มีใบแจ้งหนี้ค้างชำระกับคลินิกนี้")
                    : t("profile2_bill_empty_desc2", "ใบเสร็จจากการชำระเงินที่คลินิกนี้จะแสดงที่นี่")
              }
            />
          ) : activeTab === "unpaid" ? (
            <div className="space-y-3">
              {dataToRender.map((inv) => (
                <BillCard
                  key={inv.id}
                  title={inv.inv_code || "-"}
                  tone="unpaid"
                  statusLabel={t("profile2_bill_status_unpaid", "ค้างชำระ")}
                  clinicName={inv.shop_name}
                  dateLabel={`${t("profile2_bill_inv_date", "วันที่ออกใบแจ้งหนี้")} ${formatDate(inv.inv_datetime, lang)}`}
                  amount={money(inv.balance)}
                  amountLabel={t("profile2_bill_balance", "คงค้าง")}
                  extra={
                    <p className="text-sm text-ink-500">
                      {t("profile2_bill_total", "ยอดรวม")} ฿{money(inv.inv_total)} · {t("profile2_bill_paid", "ชำระแล้ว")} ฿{money(inv.paid_total)}
                      {inv.receipt_count > 0 && ` (${inv.receipt_count} ${t("profile2_bill_receipt_unit", "ใบเสร็จ")})`}
                      <span className="ml-1 font-medium text-red-600">· {t("profile2_bill_pay_at_clinic", "ชำระที่คลินิก")}</span>
                    </p>
                  }
                />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {dataToRender.map((rec) => {
                const outstanding = isReceiptOutstanding(rec);
                return (
                  <BillCard
                    key={rec.id}
                    title={rec.rec_code || "-"}
                    tone={outstanding ? "unpaid" : "paid"}
                    statusLabel={outstanding ? t("profile2_bill_status_unpaid", "ค้างชำระ") : t("profile2_bill_status_paid", "ชำระแล้ว")}
                    clinicName={rec.shop_name}
                    dateLabel={`${t("profile2_bill_pay_date", "วันที่ชำระ")} ${formatDate(rec.rec_pay_datetime || rec.rec_create, lang)}`}
                    amount={money(rec.rec_pay)}
                    amountLabel={t("profile2_bill_paid_this", "ยอดชำระในใบนี้")}
                    extra={
                      <p className="text-sm text-ink-500">
                        {receiptTypeLabel(t, rec)} · {paymentTypeLabel(t, rec.rec_payment_type)}
                        {outstanding && (
                          <span className="text-red-600">
                            {" "}
                            · {t("profile2_bill_balance", "คงค้าง")} ฿{money(rec.rec_balance)}
                          </span>
                        )}
                      </p>
                    }
                    actionLabel={t("profile2_view_receipt", "ดูใบเสร็จ")}
                    onViewDetails={() => setSelectedReceipt(rec)}
                  />
                );
              })}
            </div>
          )}
          {!loading && !error && <Pager page={page} total={total} perPage={PER_PAGE} onChange={setPage} />}
        </>
      )}

      {selectedReceipt && (
        <PopupBill isOpen={!!selectedReceipt} onClose={() => setSelectedReceipt(null)} shopId={shopId} receipt={selectedReceipt} />
      )}
    </ProfilePage>
  );
};

export default BillComponents;
