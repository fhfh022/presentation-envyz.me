// orderDetail.jsx — หน้า /profile/orders/<refno> รายละเอียดคำสั่งซื้อ envyz (2026-10-13)
//
// แหล่งข้อมูล (envyz/api ยังไม่มี endpoint รายละเอียดเต็มตัวเดียว จึงประกอบจาก 4 เส้น):
//   GET /orders/:refno      → status, failure_reason, order_type, amount, clinic_shop_id, created_at,
//                              booking_failed, appointment_id, pay_seconds_left (ตอนนี้ส่งเฉพาะเติมเงิน)  [ต้องได้]
//   GET /profile/bookings   → แถวของ refno นี้: shop_name, service_name, datetime, doctor_name, ap_status_id, ap_confirm
//   GET /reviews/eligible   → refno นี้รีวิวได้ไหม (+ product_online_id)
//   GET /wallet             → ส่วนที่จ่ายด้วยกระเป๋า (txn_type=payment) และเงินคืน (refund/overpaid) ของ refno นี้
// ฟิลด์ที่ API ยังไม่ส่ง แต่หน้านี้รองรับไว้ถ้าเพิ่มทีหลัง: items[{name_snapshot, qty, price_snapshot}],
//   payment_method, fulfillment_method (pickup|delivery), shipping_address_snapshot, service_id (catalog id ใช้ปุ่มสั่งใหม่)
// ?review=1 → เลื่อนไปที่กล่องรีวิวและไฮไลต์
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  ChevronLeft,
  CreditCard,
  ExternalLink,
  MapPin,
  MessageSquareWarning,
  RefreshCw,
  ShoppingBag,
  Star,
  Stethoscope,
  Timer,
  Truck,
  Wallet,
  XCircle,
} from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import { toast } from "@/lib/toast";
import confirmDialog from "@/components/common/Ui/confirmDialog";
import { formatDate, money, InfoRow, LoadingBlock, ErrorBlock, parseApiDate } from "../records/recordsShared";
import { ProfileModal, ProfilePage } from "../profileShared";
import { ORDER_STATUS_TONE, orderStatusLabel, appointmentLabel, appointmentStage } from "../orderStatus";
import { Badge, Button, Card, EmptyState, cx } from "@/components/ui";

const FINAL_FAILED = ["failed", "expired", "refunded", "cancelled"];

function fmtCountdown(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function Section({ icon: Icon, title, children, className, sectionRef }) {
  return (
    <div ref={sectionRef} className="scroll-mt-28">
      <Card className={cx("p-4 sm:p-5", className)}>
        <h2 className="mb-2 flex items-center gap-2 text-base font-semibold text-ink-900">
          {Icon ? <Icon className="h-4.5 w-4.5 text-brand-600" aria-hidden="true" /> : null}
          {title}
        </h2>
        {children}
      </Card>
    </div>
  );
}

function useOrderDetailData({ refno = "", initialBooking = null, enabled = true, onOrderUpdated }) {
  const { t } = useTranslation();
  const [state, setState] = useState({
    loading: Boolean(enabled && refno),
    error: "",
    order: null,
    booking: initialBooking || null,
    eligible: null,
    walletTxs: [],
  });
  const [reloadKey, setReloadKey] = useState(0);
  const [payLeft, setPayLeft] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!enabled) return undefined;
    if (!refno) {
      setState({ loading: false, error: "notfound", order: null, booking: null, eligible: null, walletTxs: [] });
      return undefined;
    }
    if (!isLoggedIn()) {
      redirectToLogin();
      return undefined;
    }
    let alive = true;
    setState({ loading: true, error: "", order: null, booking: initialBooking || null, eligible: null, walletTxs: [] });
    Promise.all([
      api.getOrderStatus(refno),
      initialBooking ? Promise.resolve(null) : api.getMyBookings().catch(() => []),
      api.getEligibleReviews().catch(() => null),
      api.getWallet().catch(() => null),
    ])
      .then(([order, bookings, eligible, wallet]) => {
        if (!alive) return;
        const booking = initialBooking || (Array.isArray(bookings) ? bookings : []).find((b) => b.refno === refno) || null;
        const walletTxs = (wallet?.transactions || []).filter((tx) => tx.refno === refno);
        setState({ loading: false, error: "", order, booking, eligible: Array.isArray(eligible) ? eligible : null, walletTxs });
        setPayLeft(typeof order?.pay_seconds_left === "number" ? order.pay_seconds_left : null);
      })
      .catch((err) => alive && setState((s) => ({ ...s, loading: false, error: err?.message || "notfound" })));
    return () => {
      alive = false;
    };
  }, [refno, enabled, reloadKey, initialBooking]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  // นับถอยหลังเวลาชำระ (ค่าตั้งต้นจาก API) — หมดเวลาแล้วโหลดสถานะใหม่
  useEffect(() => {
    if (!enabled || payLeft == null || state.order?.status !== "pending_payment") return undefined;
    if (payLeft <= 0) {
      const id = setTimeout(reload, 1500);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setPayLeft((s) => (s == null ? s : s - 1)), 1000);
    return () => clearTimeout(id);
  }, [enabled, payLeft, state.order?.status, reload]);

  const { order, booking, eligible } = state;

  // รวมเป็นแถวเดียวในรูปแบบ ObjMyBooking (ใช้ตัวกลาง orderStatus.js ได้ตรง ๆ)
  const o = useMemo(() => {
    if (!order) return null;
    return {
      ...(booking || {}),
      ...order,
      refno: order.refno || refno,
      order_type: order.order_type || booking?.order_type || "booking",
      order_status: order.status,
      shop_id: order.clinic_shop_id || booking?.shop_id || 0,
      amount: Number(order.amount ?? booking?.amount ?? 0),
      created_at: order.created_at || booking?.created_at || "",
      appointment_id: order.appointment_id ?? booking?.appointment_id ?? null,
    };
  }, [order, booking, refno]);

  const eligibleRow = useMemo(() => (eligible || []).find((e) => e.refno === refno) || null, [eligible, refno]);

  const onCancel = useCallback(async () => {
    if (!o?.refno) return;
    if (!(await confirmDialog({ message: t("payment_cancel_confirm", "ต้องการยกเลิกคำสั่งซื้อนี้ใช่หรือไม่") }))) return;
    setCancelling(true);
    try {
      await api.cancelOrder(o.refno);
      toast.success(t("order_detail_cancel_success", "ยกเลิกคำสั่งซื้อแล้ว"));
      reload();
      onOrderUpdated?.();
    } catch (err) {
      toast.error(err?.message || t("order_detail_failed_title", "คำสั่งซื้อไม่สำเร็จ"));
    } finally {
      setCancelling(false);
    }
  }, [o?.refno, reload, onOrderUpdated, t]);

  return { state, o, eligibleRow, payLeft, cancelling, onCancel, reload };
}

function OrderDetailBody({ o, payLeft, cancelling, onCancel, eligible, eligibleRow, walletTxs, wantReview = false, reviewRef = null, isModal = false }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;

  const isCart = o.order_type === "cart";
  const isTopup = o.order_type === "topup";
  const isBooking = !isCart && !isTopup;
  const status = o.order_status;
  const bookingFailed = !!o.booking_failed || (isBooking && appointmentStage(o) === "failed");
  const apDate = parseApiDate(o.datetime);
  const apPast = !!apDate && apDate.getTime() < Date.now();

  const pointsUsed = Number(o.points_used) || 0;
  const pointsDiscount = Number(o.points_discount) || 0;
  const origAmount = Number(o.original_amount ?? (pointsDiscount > 0 ? Number(o.amount || 0) + pointsDiscount : o.amount)) || 0;

  // ---------- รายการ ----------
  const items = Array.isArray(o.items) && o.items.length > 0
    ? o.items.map((it) => ({
        name: it.name_snapshot || it.name || "-",
        qty: Number(it.qty) || 1,
        price: Number(it.price_snapshot ?? it.price ?? 0),
      }))
    : [
        {
          name: isTopup ? t("order_detail_topup_item", "เติมเงินกระเป๋า envyz") : o.service_name || o.item_name_snapshot || "-",
          qty: isCart ? null : 1,
          price: origAmount,
        },
      ];

  // ---------- การชำระเงิน ----------
  const walletPaid = walletTxs.filter((tx) => tx.txn_type === "payment").reduce((s, tx) => s + Math.abs(Number(tx.amount) || 0), 0);
  const refunds = walletTxs.filter((tx) => tx.txn_type === "refund" || tx.txn_type === "overpaid");
  const otherPaid = Math.max(0, o.amount - walletPaid);
  let methodLabel = "-";
  if (o.payment_method === "points" || (pointsUsed > 0 && Number(o.amount) <= 0)) {
    methodLabel = t("order_detail_pm_points", "ใช้แต้มสะสมเป็นส่วนลดเต็มจำนวน");
  } else if (o.payment_method === "wallet" || (walletPaid > 0 && otherPaid < 0.01)) {
    methodLabel = t("order_detail_pm_wallet", "กระเป๋าเงิน envyz");
  } else if (walletPaid > 0) {
    methodLabel = t("order_detail_pm_mixed", "กระเป๋าเงิน envyz + ชำระออนไลน์");
  } else if (status === "paid" || status === "refunded" || o.payment_method === "payso") {
    methodLabel = t("order_detail_pm_online", "ชำระออนไลน์ (QR พร้อมเพย์/บัตร)");
  }

  // ---------- เหตุผลที่ไม่สำเร็จ ----------
  const showFailure = FINAL_FAILED.includes(status) || bookingFailed;
  const failureText = String(o.failure_reason || "").replace(/^booking_failed[:\s-]*/i, "").trim();

  // ---------- สั่งใหม่ ----------
  const reorderHref = isTopup
    ? "/profile/envyzpay/topup"
    : o.service_id
      ? `/productdetail/${o.service_id}`
      : o.shop_id
        ? `/clinicdetail/${o.shop_id}`
        : "/service";

  const typeLabel = isCart
    ? t("profile2_tx_type_cart", "ซื้อสินค้า/บริการ")
    : isTopup
      ? t("order_detail_type_topup", "เติมเงิน")
      : t("profile2_tx_type_booking", "จองบริการ");

  const canReviewFallback = eligible === null && status === "paid" && isBooking && apPast && appointmentStage(o) === "done";
  const showReviewBox = !!eligibleRow || canReviewFallback || wantReview;

  return (
    <>
      <div className={cx("flex flex-wrap items-center gap-2", isModal ? "sm:justify-end" : "justify-between")}>
        {!isModal ? (
          <a href="/profile/transaction" className="inline-flex h-9 items-center gap-1 text-sm font-medium text-ink-500 hover:text-brand-700">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {t("order_detail_back", "กลับไปประวัติคำสั่งซื้อ")}
          </a>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          {/* แจ้งปัญหาคำสั่งซื้อนี้ → ฟอร์มร้องเรียน (เติมเลขคำสั่งซื้อให้) · 2026-10-13 */}
          <a
            href={`/profile/complaints?new=1&refno=${encodeURIComponent(o.refno)}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700 sm:h-9 sm:px-3.5 sm:text-sm"
          >
            <MessageSquareWarning className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            {t("order_detail_report_problem", "แจ้งปัญหาคำสั่งซื้อนี้")}
          </a>
          {isModal ? (
            <a
              href={`/profile/orders/${encodeURIComponent(o.refno)}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700 sm:h-9 sm:px-3.5 sm:text-sm"
            >
              <ExternalLink className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              {t("order_detail_open_full", "เปิดหน้าเต็ม")}
            </a>
          ) : null}
        </div>
      </div>

      {/* รอชำระ */}
      {status === "pending_payment" && (
        <Card className="flex flex-col gap-2.5 border border-amber-200 bg-amber-50/60 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:p-5">
          <div className="flex items-start gap-2.5 sm:gap-3">
            <Timer className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-600 sm:h-5 sm:w-5" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-amber-900 sm:text-base">{t("order_detail_pending_title", "คำสั่งซื้อนี้รอการชำระเงิน")}</p>
              {payLeft != null ? (
                <p className="text-xs text-amber-800 sm:text-sm">
                  {t("order_detail_pay_within", "กรุณาชำระภายใน")} <span className="font-semibold tabular-nums">{fmtCountdown(payLeft)}</span>
                </p>
              ) : (
                <p className="text-xs text-amber-800 sm:text-sm">{t("order_detail_pending_desc", "ชำระเงินให้เสร็จเพื่อยืนยันคำสั่งซื้อ")}</p>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center justify-end gap-2">
            <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" loading={cancelling} onClick={onCancel}>
              {t("appt_cancel", "ยกเลิก")}
            </Button>
            <Button size="sm" href={`/cart/payment?refno=${encodeURIComponent(o.refno)}`}>
              <CreditCard className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              {t("order_detail_pay", "ชำระเงิน")}
            </Button>
          </div>
        </Card>
      )}

      {/* ไม่สำเร็จ / จ่ายแล้วแต่จองไม่ได้ */}
      {showFailure && (
        <Card className="flex items-center justify-between gap-2.5 border border-red-200 bg-red-50/60 p-3.5 sm:gap-3 sm:p-5">
          <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
            <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-red-600 sm:h-5 sm:w-5" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-red-900 sm:text-base">
                {bookingFailed
                  ? t("appt_paid_not_booked", "ชำระเงินแล้วแต่จองไม่สำเร็จ กรุณาติดต่อคลินิกเพื่อนัดเวลาใหม่หรือขอคืนเงิน")
                  : status === "refunded"
                    ? t("order_detail_refunded_title", "คืนเงินเข้ากระเป๋าเงิน envyz แล้ว")
                    : status === "expired"
                      ? t("order_detail_expired_title", "หมดเวลาชำระเงิน")
                      : t("order_detail_failed_title", "คำสั่งซื้อไม่สำเร็จ")}
              </p>
              {failureText ? (
                <p className="mt-0.5 break-words text-xs text-red-800 sm:text-sm">
                  {t("order_detail_reason", "สาเหตุ")}: {failureText}
                </p>
              ) : null}
            </div>
          </div>
          {!bookingFailed && (
            <Button variant="outline" size="sm" href={reorderHref} className="shrink-0 bg-white">
              <RefreshCw className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              {t("order_detail_reorder", "สั่งใหม่")}
            </Button>
          )}
        </Card>
      )}

      {/* รายการ + ยอดรวม */}
      <Section icon={ShoppingBag} title={t("order_detail_items", "รายการ")}>
        <p className="mb-2 text-xs text-ink-500">{typeLabel}</p>
        <ul className="divide-y divide-slate-100">
          {items.map((it, i) => (
            <li key={i} className="flex items-start justify-between gap-4 py-2.5 text-sm">
              <span className="min-w-0">
                <span className="block font-medium text-ink-900">{it.name}</span>
                {it.qty != null ? (
                  <span className="text-xs text-ink-500">
                    {t("order_detail_qty", "จำนวน")} {it.qty} × ฿{money(it.price)}
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 font-medium tabular-nums text-ink-900">฿{money(it.qty != null ? it.qty * it.price : it.price)}</span>
            </li>
          ))}
        </ul>
        {pointsDiscount > 0 ? (
          <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2.5 text-sm">
            <div className="flex items-center justify-between text-ink-500">
              <span>{t("payment_subtotal_before_discount", "ยอดรวมก่อนหักส่วนลด")}</span>
              <span className="tabular-nums text-ink-700">฿{money(origAmount)}</span>
            </div>
            <div className="flex items-center justify-between font-medium text-brand-700">
              <span>
                {t("wallet_points_discount_summary", "ส่วนลดจากแต้มสะสม ({{points}} แต้ม)", {
                  points: pointsUsed.toLocaleString(),
                })}
              </span>
              <span className="tabular-nums">−฿{money(pointsDiscount)}</span>
            </div>
          </div>
        ) : null}
        <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-3">
          <span className="font-medium text-ink-700">{t("order_detail_total", "ยอดรวม")}</span>
          <span className="text-xl font-semibold tabular-nums text-brand-700">฿{money(o.amount)}</span>
        </div>
      </Section>

      {/* การชำระเงิน */}
      <Section icon={Wallet} title={t("order_detail_payment", "การชำระเงิน")}>
        <div className="divide-y divide-slate-100">
          <InfoRow label={t("profile2_tx_status", "สถานะการชำระ")}>
            <Badge tone={ORDER_STATUS_TONE[status] || "gray"}>{orderStatusLabel(t, status)}</Badge>
          </InfoRow>
          <InfoRow label={t("order_detail_method", "ช่องทางชำระ")}>{methodLabel}</InfoRow>
          {walletPaid > 0 && (
            <InfoRow label={t("order_detail_paid_wallet", "จ่ายด้วยกระเป๋าเงิน envyz")}>฿{money(walletPaid)}</InfoRow>
          )}
          {walletPaid > 0 && otherPaid >= 0.01 && (
            <InfoRow label={t("order_detail_paid_online", "จ่ายออนไลน์")}>฿{money(otherPaid)}</InfoRow>
          )}
          {refunds.map((r) => (
            <InfoRow key={r.id} label={t("order_detail_refund", "คืนเข้ากระเป๋าเงิน")}>
              <span className="text-emerald-700">+฿{money(Math.abs(Number(r.amount) || 0))}</span>
              {r.created_at ? <span className="block text-xs font-normal text-ink-500">{formatDate(r.created_at, lang, true)}</span> : null}
            </InfoRow>
          ))}
        </div>
      </Section>

      {/* การจอง */}
      {isBooking && (
        <Section icon={CalendarClock} title={t("order_detail_booking", "ข้อมูลการจอง")}>
          <div className="divide-y divide-slate-100">
            <InfoRow label={t("profile2_clinic", "คลินิก")}>
              {o.shop_id ? (
                <a href={`/clinicdetail/${o.shop_id}`} className="inline-flex items-center gap-1 text-brand-700 hover:underline">
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                  {o.shop_name || o.shop_name_snapshot || "-"}
                </a>
              ) : (
                o.shop_name || "-"
              )}
            </InfoRow>
            <InfoRow label={t("profile2_tx_service", "รายการ")}>{o.service_name || o.item_name_snapshot || "-"}</InfoRow>
            <InfoRow label={t("profile2_doctor", "แพทย์")}>
              <span className="inline-flex items-center gap-1">
                <Stethoscope className="h-4 w-4 text-ink-300" aria-hidden="true" />
                {o.doctor_name || t("order_detail_doctor_any", "คลินิกเป็นผู้เลือกแพทย์")}
              </span>
            </InfoRow>
            <InfoRow label={t("profile2_tx_appointment_at", "วันเวลานัด")}>{o.datetime ? formatDate(o.datetime, lang, true) : "-"}</InfoRow>
            {appointmentLabel(t, o) ? <InfoRow label={t("profile2_tx_ap_status", "สถานะนัดหมาย")}>{appointmentLabel(t, o)}</InfoRow> : null}
          </div>
        </Section>
      )}

      {/* การจัดส่ง (ตะกร้าที่มีสินค้าจริง) */}
      {isCart && (o.fulfillment_method || o.shipping_address_snapshot) && (
        <Section icon={o.fulfillment_method === "delivery" ? Truck : MapPin} title={t("order_detail_delivery", "การรับสินค้า")}>
          <div className="divide-y divide-slate-100">
            <InfoRow label={t("order_detail_delivery_method", "วิธีรับสินค้า")}>
              {o.fulfillment_method === "delivery"
                ? t("order_detail_delivery_ship", "จัดส่งตามที่อยู่")
                : o.fulfillment_method === "pickup"
                  ? t("order_detail_delivery_pickup", "รับที่คลินิก")
                  : "-"}
            </InfoRow>
            {o.shipping_address_snapshot ? (
              <InfoRow label={t("order_detail_address", "ที่อยู่จัดส่ง")}>
                <span className="whitespace-pre-line font-normal">{o.shipping_address_snapshot}</span>
              </InfoRow>
            ) : null}
          </div>
        </Section>
      )}

      {/* รีวิว */}
      {showReviewBox && (
        <Section
          icon={Star}
          title={t("order_detail_review", "รีวิวบริการ")}
          sectionRef={reviewRef}
          className={cx(wantReview && "ring-2 ring-brand-400 ring-offset-2")}
        >
          {eligibleRow || canReviewFallback ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-ink-500">{t("order_detail_review_desc", "ใช้บริการแล้ว ช่วยให้คะแนนเพื่อเป็นข้อมูลให้ผู้ใช้คนอื่น")}</p>
              <Button href={`/profile/myreview?refno=${encodeURIComponent(o.refno)}`} className="shrink-0">
                <Star className="h-4 w-4" aria-hidden="true" />
                {t("order_detail_review_btn", "รีวิว")}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-sm text-ink-500">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {t("order_detail_review_unavailable", "คำสั่งซื้อนี้ยังรีวิวไม่ได้ หรือรีวิวไปแล้ว")}
              </p>
              <Button variant="outline" href="/profile/myreview" className="shrink-0">
                {t("pnav_reviews", "รีวิวของฉัน")}
              </Button>
            </div>
          )}
        </Section>
      )}
    </>
  );
}

export default function OrderDetail({ refno = "" }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [wantReview, setWantReview] = useState(false);
  const reviewRef = useRef(null);

  const { state, o, eligibleRow, payLeft, cancelling, onCancel, reload } = useOrderDetailData({ refno, enabled: true });

  useEffect(() => {
    setWantReview(new URLSearchParams(window.location.search).get("review") === "1");
  }, []);

  useEffect(() => {
    if (!wantReview || state.loading || !reviewRef.current) return;
    reviewRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [wantReview, state.loading]);

  if (state.loading) return <LoadingBlock rows={3} />;
  if (state.error || !o) {
    return (
      <ProfilePage title={t("profile2_tx_detail", "รายละเอียดคำสั่งซื้อ")}>
        {state.error === "notfound" ? (
          <EmptyState
            icon={ShoppingBag}
            title={t("order_detail_notfound", "ไม่พบคำสั่งซื้อนี้")}
            description={t("order_detail_notfound_desc", "คำสั่งซื้ออาจไม่ใช่ของบัญชีนี้ หรือเลขที่ไม่ถูกต้อง")}
            action={<Button href="/profile/transaction">{t("order_detail_back", "กลับไปประวัติคำสั่งซื้อ")}</Button>}
          />
        ) : (
          <ErrorBlock message={state.error} onRetry={reload} />
        )}
      </ProfilePage>
    );
  }

  return (
    <ProfilePage
      title={t("profile2_tx_detail", "รายละเอียดคำสั่งซื้อ")}
      subtitle={
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-mono text-ink-700">{o.refno}</span>
          {o.created_at ? <span>· {t("order_detail_created", "สั่งเมื่อ")} {formatDate(o.created_at, lang, true)}</span> : null}
        </span>
      }
      action={
        <div className="flex items-center gap-2 sm:justify-end">
          <Badge tone={ORDER_STATUS_TONE[o.order_status] || "gray"} className="text-sm">
            {orderStatusLabel(t, o.order_status)}
          </Badge>
        </div>
      }
    >
      <OrderDetailBody
        o={o}
        payLeft={payLeft}
        cancelling={cancelling}
        onCancel={onCancel}
        eligible={state.eligible}
        eligibleRow={eligibleRow}
        walletTxs={state.walletTxs}
        wantReview={wantReview}
        reviewRef={reviewRef}
      />
    </ProfilePage>
  );
}

export function OrderDetailModal({ order: initialOrder, onClose, onOrderUpdated }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const open = Boolean(initialOrder);
  const lastOrderRef = useRef(null);
  if (initialOrder) lastOrderRef.current = initialOrder;
  const activeOrder = initialOrder || lastOrderRef.current;
  const activeRefno = activeOrder?.refno || "";

  const { state, o, eligibleRow, payLeft, cancelling, onCancel, reload } = useOrderDetailData({
    refno: activeRefno,
    initialBooking: activeOrder,
    enabled: open,
    onOrderUpdated,
  });

  const displayCreatedAt = o?.created_at || activeOrder?.created_at || "";
  const displayStatus = o?.order_status || activeOrder?.order_status || "";

  return (
    <ProfileModal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <span className="flex flex-wrap items-center gap-2">
          <span>{t("profile2_tx_detail", "รายละเอียดคำสั่งซื้อ")}</span>
          {displayStatus ? (
            <Badge tone={ORDER_STATUS_TONE[displayStatus] || "gray"} className="text-xs">
              {orderStatusLabel(t, displayStatus)}
            </Badge>
          ) : null}
        </span>
      }
      subtitle={
        activeRefno ? (
          <div className="space-y-0.5">
            <p className="truncate font-mono text-[11px] text-ink-500 sm:text-xs">{activeRefno}</p>
            {displayCreatedAt ? (
              <p className="text-[11px] text-ink-500 sm:text-xs">
                {t("order_detail_created", "สั่งเมื่อ")} {formatDate(displayCreatedAt, lang, true)}
              </p>
            ) : null}
          </div>
        ) : null
      }
    >
      {state.loading ? (
        <LoadingBlock rows={3} />
      ) : state.error || !o ? (
        state.error === "notfound" ? (
          <EmptyState
            icon={ShoppingBag}
            title={t("order_detail_notfound", "ไม่พบคำสั่งซื้อนี้")}
            description={t("order_detail_notfound_desc", "คำสั่งซื้ออาจไม่ใช่ของบัญชีนี้ หรือเลขที่ไม่ถูกต้อง")}
          />
        ) : (
          <ErrorBlock message={state.error} onRetry={reload} />
        )
      ) : (
        <div className="space-y-3 sm:space-y-4">
          <OrderDetailBody
            o={o}
            payLeft={payLeft}
            cancelling={cancelling}
            onCancel={onCancel}
            eligible={state.eligible}
            eligibleRow={eligibleRow}
            walletTxs={state.walletTxs}
            isModal
          />
        </div>
      )}
    </ProfileModal>
  );
}
