// ประวัติคำสั่งซื้อผ่าน envyz (จอง/ตะกร้า) — GET /profile/bookings ของ envyz/api · redesign 2026-10-12
// ข้อมูลจริงมีแค่คำสั่งซื้อ (booking/cart) + สถานะชำระ — ไม่มี Refund/Repayment/Installment ในระบบ
import React, { useEffect, useMemo, useState } from "react";
import { ShoppingBag, Calendar } from "lucide-react";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import TransactionCrad from "./transactionCrad";
import { OrderDetailModal } from "../orders/orderDetail";
import { LoadingBlock, ErrorBlock, Pager, paginateItems } from "../records/recordsShared";
import { ProfilePage, PillTabs, SearchInput, useUrlTab } from "../profileShared";
import { Button, EmptyState, SelectField } from "@/components/ui";

const PER_PAGE = 10;
const monthKey = (s) => (/^\d{4}-\d{2}/.test(s || "") ? String(s).slice(0, 7) : "");

function formatMonthLabel(key, monthLabels, isEn) {
  const y = Number(key.slice(0, 4));
  const m = Number(key.slice(5, 7));
  const mLabel = monthLabels[m - 1] || key.slice(5, 7);
  const yearLabel = Number.isFinite(y) ? (isEn ? y : y + 543) : key.slice(0, 4);
  return `${mLabel} ${yearLabel}`;
}

function TransactionPage() {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith("en");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useUrlTab("");
  const [month, setMonth] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [status, month, search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .getMyBookings()
      .then((data) => !cancelled && setOrders(Array.isArray(data) ? data : []))
      .catch((err) => !cancelled && setError(err?.message || ""))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const monthLabels = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) =>
        new Date(2000, i, 1).toLocaleString(isEn ? "en-US" : "th-TH", { month: "long" })
      ),
    [isEn]
  );

  const statusCounts = useMemo(() => {
    const counts = { all: orders.length, paid: 0, pending_payment: 0, failed: 0, expired: 0, refunded: 0 };
    orders.forEach((o) => {
      if (o?.order_status && counts[o.order_status] != null) counts[o.order_status] += 1;
    });
    return counts;
  }, [orders]);

  const monthOptions = useMemo(() => {
    const set = new Set();
    let hasNodate = false;
    orders.forEach((o) => {
      const k = monthKey(o.datetime);
      if (k) set.add(k);
      else hasNodate = true;
    });
    const sorted = Array.from(set).sort((a, b) => b.localeCompare(a));
    return { months: sorted, hasNodate };
  }, [orders]);

  const statusItems = useMemo(() => {
    const list = [
      { id: "", label: t("profile2_all", "ทั้งหมด"), count: statusCounts.all },
      { id: "paid", label: t("profile2_tx_paid", "ชำระแล้ว"), count: statusCounts.paid },
      { id: "pending_payment", label: t("profile2_tx_pending", "รอชำระเงิน"), count: statusCounts.pending_payment },
      { id: "failed", label: t("profile2_tx_failed", "ชำระไม่สำเร็จ"), count: statusCounts.failed },
      { id: "expired", label: t("profile2_tx_expired", "หมดเวลาชำระ"), count: statusCounts.expired },
    ];
    if (statusCounts.refunded > 0) {
      list.push({ id: "refunded", label: t("profile2_tx_refunded", "คืนเงินแล้ว"), count: statusCounts.refunded });
    }
    return list;
  }, [t, statusCounts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (status && o.order_status !== status) return false;
      if (month === "nodate") {
        if (monthKey(o.datetime)) return false;
      } else if (month && monthKey(o.datetime) !== month) {
        return false;
      }
      if (q) {
        const hay = `${o.service_name || ""} ${o.shop_name || ""} ${o.refno || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, status, month, search]);

  const paged = useMemo(() => paginateItems(filtered, page, PER_PAGE), [filtered, page]);

  const grouped = useMemo(() => {
    return paged.items.reduce((acc, o) => {
      const key = monthKey(o.datetime) || "nodate";
      (acc[key] = acc[key] || []).push(o);
      return acc;
    }, {});
  }, [paged.items]);

  const hasRows = filtered.length > 0;
  const filtering = !!status || !!month || !!search.trim();
  const clearFilters = () => {
    setStatus("");
    setMonth("");
    setSearch("");
  };

  return (
    <ProfilePage title={t("pnav_transactions", "ประวัติคำสั่งซื้อ")} subtitle={t("profile2_tx_subtitle", "การจองและการซื้อบริการผ่าน envyz พร้อมสถานะการชำระเงิน")}>
      <div className="space-y-3">
        <PillTabs items={statusItems} value={status} onChange={setStatus} ariaLabel={t("profile2_tx_status", "สถานะการชำระ")} />
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <SearchInput
            className="flex-1"
            value={search}
            onChange={setSearch}
            placeholder={t("profile2_tx_search", "ค้นหาชื่อบริการ คลินิก หรือเลขที่คำสั่งซื้อ")}
          />
          <div className="relative w-full shrink-0 sm:w-56">
            <label className="sr-only" htmlFor="tx-month">
              {t("profile2_tx_pick_month", "เลือกเดือน")}
            </label>
            <Calendar className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-500" aria-hidden="true" />
            <SelectField
              id="tx-month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="pl-10"
            >
              <option value="">{t("profile2_tx_all_period", "ทุกช่วงเวลา")}</option>
              {monthOptions.months.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m, monthLabels, isEn)}
                </option>
              ))}
              {monthOptions.hasNodate && monthOptions.months.length > 0 ? (
                <option value="nodate">{t("profile2_tx_purchase", "สั่งซื้อสินค้า/บริการ (ไม่มีวันนัด)")}</option>
              ) : null}
            </SelectField>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : !hasRows ? (
        <EmptyState
          icon={ShoppingBag}
          title={filtering ? t("profile2_no_match", "ไม่พบรายการที่ตรงกับเงื่อนไข") : t("profile2_tx_empty", "ยังไม่มีคำสั่งซื้อ")}
          description={
            filtering
              ? t("profile2_no_match_desc", "ลองเปลี่ยนคำค้นหาหรือตัวกรอง")
              : t("profile2_tx_empty_desc2", "เมื่อคุณจองหรือซื้อบริการผ่าน envyz รายการจะแสดงที่นี่")
          }
          action={
            filtering ? (
              <Button variant="outline" onClick={clearFilters}>
                {t("profile2_tx_reset", "ล้าง")}
              </Button>
            ) : (
              <Button href="/service">{t("course_browse", "ดูบริการและคอร์ส")}</Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          <TransactionCrad data={grouped} monthLabels={monthLabels} onSelect={setSelectedOrder} />
          <Pager page={paged.page} total={paged.total} perPage={PER_PAGE} onChange={setPage} />
        </div>
      )}

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onOrderUpdated={() => setReloadKey((k) => k + 1)}
      />
    </ProfilePage>
  );
}

export default TransactionPage;
