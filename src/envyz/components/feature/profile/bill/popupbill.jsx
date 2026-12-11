// รายละเอียดใบเสร็จ — GET /profile/receipts/:id?shop_id= ของ envyz/api (2026-10-12)
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import {
  LoadingBlock,
  ErrorBlock,
  formatDate,
  money,
  paymentTypeLabel,
  receiptTypeLabel,
  isReceiptOutstanding,
  InfoRow,
} from "../records/recordsShared";
import { ProfileModal } from "../profileShared";
import { Badge, cx } from "@/components/ui";

// recd_type_id: 1 ตรวจ 2 คอร์ส 3 สินค้า 4 วงเงิน
function itemTypeLabel(t, id) {
  const map = {
    1: t("profile2_item_check", "ตรวจ"),
    2: t("profile2_item_course", "คอร์ส"),
    3: t("profile2_item_product", "สินค้า"),
    4: t("profile2_item_credit2", "วงเงินคลินิก"),
  };
  return map[id] || "";
}

function PopupBill({ isOpen, onClose, shopId, receipt }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [bill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!isOpen || !receipt?.id || !shopId) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .getMyReceiptDetail(shopId, receipt.id)
      .then((data) => !cancelled && setBill(data))
      .catch((err) => !cancelled && setError(err?.message || ""))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [isOpen, shopId, receipt?.id, reloadKey]);

  if (!isOpen || !receipt) return null;
  const items = bill?.items || [];
  const outstanding = bill ? isReceiptOutstanding(bill) : false;

  return (
    <ProfileModal
      open={isOpen}
      onClose={onClose}
      title={t("profile2_receipt_detail", "รายละเอียดใบเสร็จ")}
      subtitle={<span className="font-mono">{receipt.rec_code || ""}</span>}
      footer={
        bill ? (
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-ink-700">{t("profile2_bill_paid_this", "ยอดชำระในใบนี้")}</span>
            <span className="text-xl font-semibold tabular-nums text-brand-700">฿{money(bill.rec_pay)}</span>
          </div>
        ) : null
      }
    >
      {loading ? (
        <LoadingBlock rows={3} />
      ) : error ? (
        <ErrorBlock message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : bill ? (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-base font-semibold text-ink-900">{bill.shop_name || "-"}</p>
              <p className="mt-1 text-sm text-ink-500">
                {receiptTypeLabel(t, bill)} · {paymentTypeLabel(t, bill.rec_payment_type)}
              </p>
              <div className="mt-2">
                {outstanding ? (
                  <Badge tone="red">
                    {t("profile2_bill_status_unpaid", "ค้างชำระ")} ฿{money(bill.rec_balance)} · {t("profile2_bill_pay_at_clinic", "ชำระที่คลินิก")}
                  </Badge>
                ) : (
                  <Badge tone="green">{t("profile2_bill_status_paid", "ชำระแล้ว")}</Badge>
                )}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 px-4 py-2">
              <InfoRow label={t("profile2_doc_no", "เลขที่เอกสาร")}>
                <span className="font-mono">{bill.rec_code || "-"}</span>
              </InfoRow>
              <InfoRow label={t("profile2_bill_pay_date", "วันที่ชำระ")}>{formatDate(bill.rec_pay_datetime || bill.rec_create, lang, true)}</InfoRow>
              <InfoRow label={t("profile2_doc_date", "วันที่ออกเอกสาร")}>{formatDate(bill.rec_create, lang, true)}</InfoRow>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-ink-700">
              {t("profile2_bill_items", "รายการ")} ({items.length})
            </p>
            {items.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-ink-500">{t("profile2_bill_no_items", "ไม่มีรายการ")}</p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
                {items.map((item) => {
                  const child = Number(item.recd_id_set) > 0;
                  return (
                    <li key={item.id} className={cx("flex items-start justify-between gap-3 px-4 py-3", child && "bg-slate-50/60 pl-8")}>
                      <div className="min-w-0">
                        <p className={cx("text-ink-900", child ? "text-sm" : "text-sm font-medium")}>
                          {child ? "• " : ""}
                          {item.recd_name}
                        </p>
                        <p className="text-xs text-ink-500">
                          {itemTypeLabel(t, item.recd_type_id)}
                          {item.recd_code ? ` · ${item.recd_code}` : ""} · {item.recd_qty} {item.recd_unit || ""} × ฿{money(item.recd_price)}
                          {Number(item.recd_discount) > 0 && <span className="text-red-600"> · {t("profile2_discount", "ส่วนลด")} ฿{money(item.recd_discount)}</span>}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-medium tabular-nums text-ink-900">฿{money(item.recd_total)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="rounded-2xl bg-slate-50 px-4 py-2">
            {Number(bill.rec_discount) > 0 && (
              <InfoRow label={t("profile2_discount", "ส่วนลด")}>
                <span className="text-red-600">-฿{money(bill.rec_discount)}</span>
              </InfoRow>
            )}
            {Number(bill.rec_vat) > 0 && <InfoRow label={t("profile2_vat", "ภาษีมูลค่าเพิ่ม")}>฿{money(bill.rec_vat)}</InfoRow>}
            <InfoRow label={t("profile2_bill_total", "ยอดรวม")}>฿{money(bill.rec_total)}</InfoRow>
            {outstanding && (
              <InfoRow label={t("profile2_bill_balance", "คงค้าง")}>
                <span className="text-red-600">฿{money(bill.rec_balance)}</span>
              </InfoRow>
            )}
          </div>
        </div>
      ) : null}
    </ProfileModal>
  );
}

export default PopupBill;
