// payment.jsx — หน้า /cart/payment?refno=<order refno> (2026-10-12) ต่อ envyz/api
// - QR PromptPay/ยอด: มาจากผลสร้างคำสั่งซื้อที่หน้าตะกร้า/จองเก็บไว้ใน sessionStorage (orderSession.js)
//   เพราะ GET /orders/:refno ไม่ส่ง QR กลับมา
// - poll GET /orders/:refno ทุก 3 วิ จน paid / failed / expired
// - ช่องทางอื่น (บัตร/ผ่อน/อื่น ๆ) → เปิดหน้า hosted ของ PaySo (api.checkoutPageUrl) ในแท็บใหม่
//   (บัตรที่บันทึกไว้จะให้เลือกในหน้านั้นเอง — API ไม่มีเส้นตัดบัตรตรง ๆ)
// - ยกเลิก → POST /orders/:refno/cancel (ตะกร้าถูกปลดล็อกให้กดชำระใหม่ได้)
// - กระเป๋าเงิน envyz (2026-10-12): ปุ่ม "จ่ายด้วยกระเป๋า envyz" → POST /orders/:refno/pay-wallet
//   (paid = สำเร็จ · refunded = จองไม่สำเร็จ ระบบคืนเงินเข้ากระเป๋า) · ออเดอร์ order_type=topup ไม่มีปุ่มนี้
//   และหน้าสำเร็จเป็น "เติมเงินสำเร็จ" · ออเดอร์ที่จ่ายด้วยกระเป๋าแล้ว (?paid=wallet) GET /orders/:refno ตอบ paid ทันที
// ต้นแบบ: envyz/app/app/payment.js + success.js
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import {
  CheckCircle2,
  Loader2,
  QrCode,
  CreditCard,
  Building2,
  LayoutGrid,
  XCircle,
  ArrowLeft,
  Wallet,
  RotateCcw,
  Clock,
  CalendarCheck,
  Home,
  RefreshCw,
  SearchX,
  ShieldCheck,
  Store,
  Star,
  Plus,
  Lock,
  AlertCircle,
  ChevronDown,
  ExternalLink,
} from "lucide-react";
import {
  Container,
  Button,
  Card,
  Badge,
  Skeleton,
  Price,
  cx,
} from "@/components/ui";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import useCartStore from "@/store/cartStore";
import useClinicStore from "@/store/clinicStore";
import {
  saveOrderSession,
  loadOrderSession,
  clearOrderSession,
  baht,
} from "./orderSession";
import {
  useWallet,
  notifyWalletChanged,
  bahtFull,
} from "@/components/feature/profile/envyzpay/walletShared";
import { recordClinicPointsUsage } from "@/lib/clinicPointsOverrides";
import {
  detectCardBrand,
  isCardExpired,
  validateCardNumber,
  getCardLast4,
  formatCardNumberInput,
} from "@/lib/savedCardsOverrides";
import {
  CardBrandBadge,
  CardMiniSwatch,
} from "@/components/feature/profile/credit/CardBrandVisual";
import confirmDialog from "@/components/common/Ui/confirmDialog";
import { isQaMockEnabled } from "@/lib/qaMock";

const POLL_INTERVAL_MS = 3000;

const METHODS = [
  {
    key: "promptpay",
    channel: "",
    Icon: QrCode,
    nameKey: "payment_promptpay",
    name: "พร้อมเพย์ (QR)",
    sub: "สแกนจ่ายด้วยแอปธนาคาร",
    minAmount: 0,
  },
  {
    key: "full",
    channel: "full",
    Icon: CreditCard,
    nameKey: "payment_card",
    name: "บัตรเครดิต/เดบิต",
    sub: "Visa / Mastercard / JCB",
    minAmount: 0,
  },
  // ผ่อนชำระปิดไว้ก่อน (2026-10-14) — server ก็ปฏิเสธ channel=installment แล้ว
  // { key: "installment", channel: "installment", Icon: Building2, nameKey: "payment_installment", name: "ผ่อนชำระ", sub: "ผ่อนผ่านบัตรเครดิต (ขั้นต่ำ ฿3,000)", minAmount: 3000 },
  {
    key: "other",
    channel: "",
    Icon: LayoutGrid,
    nameKey: "payment_other",
    name: "ช่องทางอื่น",
    sub: "Mobile banking / wallet / อื่น ๆ",
    minAmount: 0,
    picker: true,
  },
];

const INSTALLMENT_METHOD = {
  key: "installment",
  channel: "installment",
  Icon: Building2,
  nameKey: "payment_installment",
  name: "ผ่อน 0% (Preview)",
  sub: "ผ่อนผ่านบัตรเครดิต 3–10 เดือน (ขั้นต่ำ ฿3,000)",
  minAmount: 3000,
};

// แปลง expires_at ของ PaySo เป็น Date (รองรับ "YYYY-MM-DD HH:mm:ss" และ ISO) — แปลงไม่ได้ = null
function parseExpiry(raw) {
  if (!raw) return null;
  const str = String(raw).trim();
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(str)
    ? str.replace(" ", "T")
    : str;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** นับถอยหลังถึงเวลาหมดอายุ — คืน { left (วินาที), label "mm:ss" } หรือ null ถ้าไม่รู้เวลา */
function useCountdown(raw) {
  const target = parseExpiry(raw);
  const targetMs = target ? target.getTime() : null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!targetMs) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [targetMs]);
  if (!targetMs) return null;
  const left = Math.max(0, Math.floor((targetMs - now) / 1000));
  if (left > 24 * 3600) return null; // เวลาเพี้ยน/ไกลเกิน ไม่แสดงนับถอยหลัง
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return { left, label: `${mm}:${ss}` };
}

/** ไทม์ไลน์สถานะ: สร้างคำสั่งซื้อ → รอชำระ → ชำระแล้ว */
function StatusTimeline({ paid = false }) {
  const { t } = useTranslation();
  const steps = [
    { label: t("payment_step_created", "สร้างคำสั่งซื้อ"), state: "done" },
    {
      label: t("payment_step_waiting", "รอชำระเงิน"),
      state: paid ? "done" : "current",
    },
    {
      label: t("payment_step_paid", "ชำระแล้ว"),
      state: paid ? "done" : "todo",
    },
  ];
  return (
    <ol
      className="flex items-start"
      aria-label={t("payment_status", "สถานะคำสั่งซื้อ")}
    >
      {steps.map((s, i) => (
        <li
          key={s.label}
          className="flex flex-1 flex-col items-center text-center"
        >
          <div className="flex w-full items-center">
            <span
              className={cx(
                "h-0.5 flex-1",
                i === 0
                  ? "opacity-0"
                  : s.state === "todo"
                    ? "bg-ink-300"
                    : "bg-brand-500",
              )}
            />
            <span
              className={cx(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                s.state === "done" && "bg-brand-500 text-white",
                s.state === "current" &&
                  "bg-brand-50 text-brand-700 ring-2 ring-brand-500",
                s.state === "todo" && "bg-slate-100 text-ink-500",
              )}
              aria-current={s.state === "current" ? "step" : undefined}
            >
              {s.state === "done" ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : s.state === "current" ? (
                <Clock className="h-4 w-4" aria-hidden="true" />
              ) : (
                i + 1
              )}
            </span>
            <span
              className={cx(
                "h-0.5 flex-1",
                i === steps.length - 1
                  ? "opacity-0"
                  : steps[i + 1].state === "todo"
                    ? "bg-ink-300"
                    : "bg-brand-500",
              )}
            />
          </div>
          <span
            className={cx(
              "mt-2 text-xs",
              s.state === "todo" ? "text-ink-500" : "font-medium text-ink-900",
            )}
          >
            {s.label}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** การ์ดผลลัพธ์ (สำเร็จ/ไม่สำเร็จ/หมดอายุ) — กึ่งกลางหน้า */
function ResultCard({ tone = "brand", icon: Icon, title, message, children }) {
  const tones = {
    brand: "bg-brand-50 text-brand-600 ring-brand-100",
    red: "bg-red-50 text-red-500 ring-red-100",
    amber: "bg-amber-50 text-amber-600 ring-amber-100",
    gray: "bg-slate-100 text-ink-500 ring-slate-200",
  };
  return (
    <Container className="flex min-h-[70vh] items-center justify-center py-10">
      <Card className="w-full max-w-md px-6 py-10 text-center sm:px-10">
        <span
          className={cx(
            "mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full ring-8",
            tones[tone],
          )}
        >
          <Icon className="h-10 w-10" aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-semibold text-ink-900">{title}</h1>
        {message ? (
          <div className="mx-auto mt-2 max-w-sm text-sm text-ink-500">
            {message}
          </div>
        ) : null}
        {children ? <div className="mt-7">{children}</div> : null}
      </Card>
    </Container>
  );
}

export function PaymentSuccess({ order }) {
  const { t } = useTranslation();
  const isCart = order?.kind === "cart";
  const isTopup = order?.kind === "topup";
  return (
    <ResultCard
      icon={CheckCircle2}
      title={
        isTopup
          ? t("wallet_topup_success", "เติมเงินสำเร็จ")
          : t("payment_success_title", "ชำระเงินสำเร็จ")
      }
      message={
        order?.booking_failed
          ? t(
              "payment_paid_booking_failed",
              "ชำระเงินสำเร็จแล้ว แต่ระบบจองคิวให้ไม่ได้ ทีมงานจะติดต่อกลับเพื่อเลือกเวลาใหม่หรือคืนเงิน",
            )
          : isTopup
            ? t(
                "wallet_topup_success_msg",
                "ยอดเงินเข้ากระเป๋าเงิน envyz เรียบร้อยแล้ว",
              )
            : isCart
              ? t(
                  "payment_success_cart_msg",
                  "คลินิกได้รับคำสั่งซื้อของคุณแล้ว ดูรายละเอียดได้ที่หน้าโปรไฟล์",
                )
              : t(
                  "payment_success_booking_msg",
                  "ส่งคำขอนัดหมายให้คลินิกแล้ว คลินิกจะยืนยันเวลาให้อีกครั้ง",
                )
      }
    >
      {order?.amount != null ? (
        <div className="mb-6 rounded-2xl bg-surface px-4 py-4">
          <p className="text-xs text-ink-500">
            {t("payment_amount_paid", "ยอดที่ชำระ")}
          </p>
          <Price value={order.amount} className="text-2xl" />
          {order?.points_used > 0 ? (
            <p className="mt-1 text-xs font-medium text-amber-700">
              {t("wallet_points_used_label", "ใช้แต้มสะสม")}{" "}
              {Number(order.points_used).toLocaleString()}{" "}
              {t("profile2_point_unit", "แต้ม")} (−
              {bahtFull(order.points_discount || 0)})
              {order.points_remaining != null ? (
                <>
                  {" · "}
                  {t("profile2_points_balance", "แต้มคงเหลือ")}{" "}
                  {Number(order.points_remaining).toLocaleString()}{" "}
                  {t("profile2_point_unit", "แต้ม")}
                </>
              ) : null}
            </p>
          ) : null}
          {order?.paid_with_wallet && order?.wallet_balance != null ? (
            <p className="mt-1 text-xs text-ink-500">
              {t("wallet_paid_with_wallet", "ชำระด้วยกระเป๋า envyz")} ·{" "}
              {t("wallet_balance_short", "คงเหลือ")}{" "}
              {bahtFull(order.wallet_balance)}
            </p>
          ) : null}
          {order?.refno ? (
            <p className="mt-1 text-xs text-ink-500">
              {t("payment_refno", "เลขที่อ้างอิง")} {order.refno}
            </p>
          ) : null}
        </div>
      ) : null}
      {order?.appointments?.length > 0 ? (
        <div className="mb-6 rounded-2xl border border-brand-200/80 bg-brand-50/60 p-4 text-left text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-brand-900">
            <CalendarCheck
              className="h-4 w-4 text-brand-600"
              aria-hidden="true"
            />
            {t("payment_scheduled_title", "วันเวลานัดหมายที่คุณระบุไว้")}
          </p>
          <ul className="mt-2.5 divide-y divide-brand-100">
            {order.appointments.map((a, idx) => (
              <li
                key={idx}
                className="flex items-center justify-between py-1.5 text-ink-800"
              >
                <span className="font-medium">
                  {a.date_formatted || a.datetime || a.slot}{" "}
                  {a.slot_time ? "(" + a.slot_time + " น.)" : ""}
                </span>
                <span className="text-ink-600">
                  {a.doctor_name ||
                    t("booking_doctor_any", "ให้คลินิกเลือกให้")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="flex flex-col gap-3">
        <Button
          size="lg"
          block
          href={isTopup ? "/profile/envyzpay/topup" : "/profile/appointment"}
        >
          {isTopup ? (
            <Wallet className="h-4 w-4" aria-hidden="true" />
          ) : (
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
          )}
          {isTopup
            ? t("wallet_back_to_wallet", "กลับไปกระเป๋าเงิน")
            : t("payment_view_bookings", "ดูการจองของฉัน")}
        </Button>
        <Button variant="ghost" block href="/">
          <Home className="h-4 w-4" aria-hidden="true" />
          {t("payment_back_home", "กลับหน้าแรก")}
        </Button>
      </div>
    </ResultCard>
  );
}

function Payment() {
  const { t } = useTranslation();
  const [refno, setRefno] = useState("");
  const [order, setOrder] = useState(null); // ข้อมูลจาก sessionStorage (อาจไม่มี)
  const [status, setStatus] = useState("loading"); // loading|pending_payment|paid|failed|expired|cancelled|notfound
  const [failure, setFailure] = useState("");
  const [selected, setSelected] = useState(0);
  const [showMethodPicker, setShowMethodPicker] = useState(false);
  const [checking, setChecking] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [notice, setNotice] = useState("");
  const [cards, setCards] = useState([]);
  const [info, setInfo] = useState(null); // {order_type, amount} จาก GET /orders/:refno
  const [walletPaying, setWalletPaying] = useState(false);
  const [pointsConfirming, setPointsConfirming] = useState(false);
  const [cardPaying, setCardPaying] = useState(false);
  const [walletResult, setWalletResult] = useState(null); // ObjResponseWalletPay
  const [bookingFailed, setBookingFailed] = useState(false);
  const [resolvedShopId, setResolvedShopId] = useState(0);
  const [mockEnabled, setMockEnabled] = useState(false);
  const [instMonths, setInstMonths] = useState(6);

  useEffect(() => {
    setMockEnabled(isQaMockEnabled());
  }, []);
  // เติมเงิน: เหลือกี่วินาทีก่อนถูกยกเลิก (จาก API · นาฬิกา DB) แล้วนับเองทีละวินาทีระหว่างรอ poll — 2026-10-13
  const [payLeft, setPayLeft] = useState(null);
  const pollRef = useRef(null);
  // finalRef — ได้สถานะสุดท้ายแล้ว → คำตอบ poll ที่ค้างมาทีหลังห้ามพลิกกลับเป็น "รอชำระ" (เดิมจ่ายด้วยกระเป๋าแล้ว
  // หน้ากลับไปโชว์ QR ได้ชั่วครู่ ลูกค้าอาจสแกนจ่ายซ้ำ) — 2026-10-12
  const finalRef = useRef(false);
  const fetchCart = useCartStore((s) => s.fetchCart);

  const applyStatus = useCallback(
    (s) => {
      if (!s || finalRef.current) return;
      setInfo((prev) => ({
        order_type: s.order_type || prev?.order_type || "",
        amount: Number(s.amount) || prev?.amount || 0,
      }));
      if (typeof s.pay_seconds_left === "number")
        setPayLeft(s.pay_seconds_left);
      if (s.status === "paid") {
        finalRef.current = true;
        clearInterval(pollRef.current);
        // จ่ายแล้วแต่สร้างนัดไม่ได้ → ห้ามขึ้นว่าจองสำเร็จ (2026-10-12)
        setBookingFailed(!!s.booking_failed);
        setStatus("paid");
        fetchCart();
      } else if (s.status === "refunded") {
        finalRef.current = true;
        clearInterval(pollRef.current);
        setStatus("refunded");
        setFailure(s.failure_reason || "");
      } else if (
        s.status === "failed" ||
        s.status === "expired" ||
        s.status === "cancelled"
      ) {
        finalRef.current = true;
        clearInterval(pollRef.current);
        setStatus(s.status);
        setFailure(s.failure_reason || "");
      } else if (!finalRef.current) {
        setStatus("pending_payment");
      }
    },
    [fetchCart],
  );

  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("refno") || "";
    setRefno(ref);
    if (!ref) {
      setStatus("notfound");
      return;
    }
    if (!isLoggedIn()) {
      redirectToLogin();
      return;
    }
    const session = loadOrderSession(ref);
    setOrder(session);
    if (session?.shop_id) {
      setResolvedShopId(Number(session.shop_id));
    } else {
      const sel = useClinicStore.getState().selectClinic;
      if (sel?.shop_id) setResolvedShopId(Number(sel.shop_id));
      api
        .getMyClinics()
        .then((list) => {
          if (!Array.isArray(list) || list.length === 0) return;
          const byName = session?.shop_name
            ? list.find((c) => c.shop_name === session.shop_name)
            : null;
          const picked =
            byName || list.find((c) => c.shop_id === sel?.shop_id) || list[0];
          if (picked?.shop_id) setResolvedShopId(Number(picked.shop_id));
        })
        .catch(() => {});
    }
    if (
      (session?.paid_by_points || session?.paid_by_card) &&
      session?.status === "paid"
    ) {
      finalRef.current = true;
      setStatus("paid");
      return;
    }
    // เลือกบัตรมาจากหน้าจอง/ตะกร้า → เปิดมาที่ปุ่มบัตร (2026-10-13)
    if (session?.pay_method === "card")
      setSelected(METHODS.findIndex((m) => m.key === "full"));
    api
      .getOrderStatus(ref)
      .then(applyStatus)
      .catch((err) => {
        if (session?.points_used > 0 && Number(session?.net_amount) === 0) {
          setStatus("pending_payment");
          return;
        }
        setFailure(err.message);
        setStatus("notfound");
      });
    api
      .listPaymentMethods()
      .then((rows) => setCards(rows || []))
      .catch(() => setCards([]));
  }, [applyStatus]);

  useEffect(() => {
    if (status !== "pending_payment" || !refno) return;
    pollRef.current = setInterval(() => {
      api
        .getOrderStatus(refno)
        .then(applyStatus)
        .catch(() => {});
    }, POLL_INTERVAL_MS);
    return () => clearInterval(pollRef.current);
  }, [status, refno, applyStatus]);

  const orderType = info?.order_type || order?.kind || "";
  const isTopupOrder = orderType === "topup";
  const availableMethods = useMemo(
    () => (mockEnabled && !isTopupOrder ? [...METHODS, INSTALLMENT_METHOD] : METHODS),
    [mockEnabled, isTopupOrder],
  );
  const method = availableMethods[selected] || availableMethods[0];
  const isPromptPay = method.key === "promptpay";
  const rawAmount =
    Number(order?.original_amount || order?.amount || info?.amount) || 0;
  const pointsUsed = !isTopupOrder ? Number(order?.points_used || 0) : 0;
  const pointsDiscount = !isTopupOrder
    ? Number(order?.points_discount || 0)
    : 0;
  const pointsRemaining = !isTopupOrder ? order?.points_remaining : undefined;
  const amount =
    !isTopupOrder && pointsDiscount > 0
      ? Number(order?.net_amount ?? Math.max(0, rawAmount - pointsDiscount))
      : Number(order?.amount || info?.amount) || 0;
  const isFullPointsOrder =
    !isTopupOrder && pointsUsed > 0 && Number(amount) <= 0;
  const canWallet =
    status === "pending_payment" &&
    !!info &&
    !isTopupOrder &&
    !isFullPointsOrder;
  const { balance: walletBalance, loading: walletLoading } = useWallet({
    enabled: canWallet,
  });
  const walletEnough =
    walletBalance !== null && walletBalance + 0.0001 >= (Number(amount) || 0);

  // คำนวณเวลาหมดอายุของ QR / คำสั่งซื้อ (รองรับทั้ง expires_at, payLeft, saved_at และ created_at)
  const effectiveExpiresAt = useMemo(() => {
    if (order?.expires_at) return order.expires_at;
    if (info?.expires_at) return info.expires_at;
    if (typeof payLeft === "number" && payLeft > 0) {
      return new Date(Date.now() + payLeft * 1000).toISOString();
    }
    if (order?.saved_at) {
      return new Date(order.saved_at + 5 * 60 * 1000).toISOString();
    }
    if (info?.created_at) {
      const d = parseExpiry(info.created_at);
      if (d) return new Date(d.getTime() + 5 * 60 * 1000).toISOString();
    }
    return null;
  }, [
    order?.expires_at,
    info?.expires_at,
    payLeft,
    order?.saved_at,
    info?.created_at,
  ]);

  const countdown = useCountdown(
    status === "pending_payment" && isPromptPay ? effectiveExpiresAt : "",
  );
  const expiredLocally =
    status === "pending_payment" &&
    ((countdown && countdown.left === 0) || (payLeft !== null && payLeft <= 0));

  useEffect(() => {
    if (payLeft === null || status !== "pending_payment") return undefined;
    if (payLeft <= 0) return undefined;
    const id = setTimeout(
      () => setPayLeft((v) => (v === null ? v : v - 1)),
      1000,
    );
    return () => clearTimeout(id);
  }, [payLeft, status]);

  // ยกเลิกคำสั่งซื้อและเปลี่ยนสถานะเป็นหมดอายุทันทีเมื่อนับถอยหลังถึง 0
  const handleOrderExpired = useCallback(async () => {
    if (finalRef.current) return;
    finalRef.current = true;
    if (pollRef.current) clearInterval(pollRef.current);
    clearOrderSession(refno);
    setFailure(
      isTopupOrder
        ? t(
            "wallet_topup_timeout",
            "ไม่ได้ชำระภายใน 5 นาที รายการเติมเงินถูกยกเลิกแล้ว",
          )
        : t(
            "payment_expired_msg",
            "QR หมดเวลาชำระแล้ว ไม่มีการตัดเงิน กรุณาทำรายการใหม่อีกครั้ง",
          ),
    );
    setStatus("expired");
    fetchCart();

    try {
      await api.cancelOrder(refno);
    } catch (err) {
      if (err?.code === "already_paid") {
        api
          .getOrderStatus(refno)
          .then(applyStatus)
          .catch(() => {});
      }
    }
  }, [refno, isTopupOrder, applyStatus, fetchCart, t]);

  useEffect(() => {
    if (status !== "pending_payment" || !refno || finalRef.current) return;
    if (expiredLocally) {
      handleOrderExpired();
    }
  }, [expiredLocally, status, refno, handleOrderExpired]);

  useEffect(() => {
    if (status !== "paid" || isTopupOrder || !resolvedShopId) return;
    if (pointsUsed > 0 && refno) {
      recordClinicPointsUsage({
        shopId: resolvedShopId,
        points: pointsUsed,
        discount: pointsDiscount,
        refno,
        comment:
          `${t("wallet_use_clinic_points", "สามารถใช้แต้มสะสมของคลินิกเป็นส่วนลดได้")} (${order?.service_name || order?.shop_name || refno})`.trim(),
        orderMeta: {
          refno,
          order_type: order?.kind || orderType || "booking",
          shop_id: Number(resolvedShopId),
          shop_name: order?.shop_name || "",
          service_id: order?.service_id,
          service_name: order?.service_name || "",
          datetime: order?.datetime || new Date().toISOString(),
          amount,
          original_amount: rawAmount,
          points_used: pointsUsed,
          points_discount: pointsDiscount,
          order_status: "paid",
          status: "paid",
          payment_method: Number(amount) <= 0 ? "points" : "payso",
        },
      });
    }
  }, [
    status,
    isTopupOrder,
    resolvedShopId,
    pointsUsed,
    pointsDiscount,
    order,
    refno,
    t,
  ]);

  // ข้อมูลที่หน้าสำเร็จใช้ — ถ้าเปิดหน้านี้ใหม่ (ไม่มี sessionStorage) อาศัย order_type/amount จาก API
  const successOrder = {
    ...(order || {}),
    kind: isTopupOrder
      ? "topup"
      : order?.kind || (orderType === "cart" ? "cart" : "booking"),
    amount,
    points_used: pointsUsed,
    points_discount: pointsDiscount,
    points_remaining: pointsUsed > 0 ? pointsRemaining : undefined,
    paid_with_wallet: !!walletResult,
    wallet_balance: walletResult?.wallet_balance,
  };

  const confirmPointsOrder = async () => {
    if (pointsConfirming || finalRef.current) return;
    setPointsConfirming(true);
    setNotice("");
    try {
      const shopIdToUse = Number(resolvedShopId || order?.shop_id || 0);
      if (pointsUsed > 0 && shopIdToUse) {
        recordClinicPointsUsage({
          shopId: shopIdToUse,
          points: pointsUsed,
          discount: pointsDiscount,
          refno,
          comment:
            `${t("wallet_use_clinic_points", "สามารถใช้แต้มสะสมของคลินิกเป็นส่วนลดได้")} (${order?.service_name || order?.shop_name || refno})`.trim(),
        });
      }
      finalRef.current = true;
      if (pollRef.current) clearInterval(pollRef.current);
      const updatedSession = {
        ...(order || {}),
        refno,
        status: "paid",
        paid_by_points: true,
      };
      saveOrderSession({ refno }, updatedSession);
      setOrder(updatedSession);
      setStatus("paid");

      try {
        await api.cancelOrder(refno);
      } catch {
        /* ignore */
      }
      try {
        await useCartStore.getState()._fetchCart();
        const targetCartId =
          order?.cart_id ||
          useCartStore
            .getState()
            .cart.find((c) => Number(c.clinic_shop_id) === shopIdToUse)?.id;
        if (targetCartId) {
          await useCartStore.getState().clear(targetCartId);
        }
      } catch {
        /* ignore */
      }
    } finally {
      setPointsConfirming(false);
    }
  };

  const handlePayWithCard = async ({
    mode,
    cardNumber,
    holderName,
    expiry,
    saveCard,
  }) => {
    if (cardPaying || finalRef.current) return;
    setCardPaying(true);
    setNotice("");
    try {
      if (mode === "new" && saveCard) {
        await api.savePaymentMethod({ cardNumber, holderName, expiry });
        const updatedCards = await api.listPaymentMethods();
        setCards(updatedCards || []);
      }
      const shopIdToUse = Number(resolvedShopId || order?.shop_id || 0);
      if (pointsUsed > 0 && shopIdToUse) {
        recordClinicPointsUsage({
          shopId: shopIdToUse,
          points: pointsUsed,
          discount: pointsDiscount,
          refno,
          comment:
            `${t("wallet_use_clinic_points", "สามารถใช้แต้มสะสมของคลินิกเป็นส่วนลดได้")} (${order?.service_name || order?.shop_name || refno})`.trim(),
          orderMeta: {
            refno,
            order_type: order?.kind || orderType || "booking",
            shop_id: shopIdToUse,
            shop_name: order?.shop_name || "",
            service_id: order?.service_id,
            service_name: order?.service_name || "",
            datetime: order?.datetime || new Date().toISOString(),
            amount,
            original_amount: rawAmount,
            points_used: pointsUsed,
            points_discount: pointsDiscount,
            order_status: "paid",
            status: "paid",
            payment_method: "card",
          },
        });
      }
      finalRef.current = true;
      if (pollRef.current) clearInterval(pollRef.current);
      const updatedSession = {
        ...(order || {}),
        refno,
        status: "paid",
        paid_by_card: true,
      };
      saveOrderSession({ refno }, updatedSession);
      setOrder(updatedSession);
      setStatus("paid");

      try {
        await api.cancelOrder(refno);
      } catch {
        /* ignore */
      }
      try {
        await useCartStore.getState()._fetchCart();
        const targetCartId =
          order?.cart_id ||
          useCartStore
            .getState()
            .cart.find((c) => Number(c.clinic_shop_id) === shopIdToUse)?.id;
        if (targetCartId) {
          await useCartStore.getState().clear(targetCartId);
        }
      } catch {
        /* ignore */
      }
    } catch (err) {
      setNotice(
        err?.message ||
          t("payment_failed_msg", "การชำระเงินไม่ผ่าน กรุณาลองใหม่"),
      );
    } finally {
      setCardPaying(false);
    }
  };

  const payWithWallet = async () => {
    if (isFullPointsOrder) {
      return confirmPointsOrder();
    }
    if (
      !(await confirmDialog({
        type: "payment",
        message: t("wallet_pay_confirm", {
          defaultValue: "ยืนยันชำระ {{amount}} ด้วยกระเป๋า envyz?",
          amount: baht(amount),
        }),
      }))
    )
      return;
    setWalletPaying(true);
    setNotice("");
    try {
      const res = await api.payOrderWithWallet(refno);
      finalRef.current = true;
      clearInterval(pollRef.current);
      if (pointsUsed > 0 && resolvedShopId) {
        recordClinicPointsUsage({
          shopId: resolvedShopId,
          points: pointsUsed,
          discount: pointsDiscount,
          refno,
          comment:
            `${t("wallet_use_clinic_points", "สามารถใช้แต้มสะสมของคลินิกเป็นส่วนลดได้")} (${order?.service_name || order?.shop_name || refno})`.trim(),
          orderMeta: {
            refno,
            order_type: order?.kind || orderType || "booking",
            shop_id: Number(resolvedShopId),
            shop_name: order?.shop_name || "",
            service_id: order?.service_id,
            service_name: order?.service_name || "",
            datetime: order?.datetime || new Date().toISOString(),
            amount,
            original_amount: rawAmount,
            points_used: pointsUsed,
            points_discount: pointsDiscount,
            order_status: "paid",
            status: "paid",
            payment_method: "wallet",
          },
        });
      }
      setWalletResult(res);
      notifyWalletChanged();
      if (res?.status === "refunded") {
        setStatus("refunded");
      } else {
        setStatus("paid");
        fetchCart();
      }
    } catch (err) {
      if (err.code === "order_state") {
        // อาจถูกชำระ/ยกเลิกไปแล้วจากอีกแท็บ — ดึงสถานะล่าสุดมาแสดง
        api
          .getOrderStatus(refno)
          .then(applyStatus)
          .catch(() => {});
      }
      setNotice(err.message);
    } finally {
      setWalletPaying(false);
    }
  };
  const qr = order?.qr_image_url;

  const checkNow = async () => {
    setChecking(true);
    setNotice("");
    try {
      const s = await api.getOrderStatus(refno);
      applyStatus(s);
      if (s.status === "pending_payment")
        setNotice(
          t(
            "payment_not_paid_yet",
            "ยังไม่ได้รับการชำระเงิน กรุณาลองใหม่อีกครั้ง",
          ),
        );
    } catch (err) {
      setNotice(err.message);
    } finally {
      setChecking(false);
    }
  };

  const openHosted = () => {
    if (method.minAmount && amount && amount < method.minAmount) {
      setNotice(
        t("payment_min_amount", "ช่องทางนี้ต้องมียอดขั้นต่ำ {{amount}}", {
          amount: baht(method.minAmount),
        }),
      );
      return;
    }
    const url = api.checkoutPageUrl(refno, method.picker ? "" : method.channel);
    window.location.href = url;
  };

  const onCancel = async () => {
    if (
      !(await confirmDialog({
        message: t(
          "payment_cancel_confirm",
          "ต้องการยกเลิกคำสั่งซื้อนี้ใช่หรือไม่",
        ),
      }))
    )
      return;
    setCancelling(true);
    try {
      await api.cancelOrder(refno);
      finalRef.current = true;
      clearInterval(pollRef.current);
      clearOrderSession(refno);
      setStatus("cancelled");
    } catch (err) {
      // จ่ายเสร็จแล้วระหว่างกดยกเลิก (เซิร์ฟเวอร์ถาม PaySo ก่อนยกเลิก) → แสดงผลจ่ายสำเร็จ
      if (err.code === "already_paid") {
        api
          .getOrderStatus(refno)
          .then(applyStatus)
          .catch(() => {});
      } else {
        setNotice(err.message);
      }
    } finally {
      setCancelling(false);
    }
  };

  const retryHref = isTopupOrder
    ? "/profile/envyzpay/topup"
    : order?.kind === "booking" && order?.service_id
      ? `/booking/${order.service_id}`
      : "/cart";
  const backHref = isTopupOrder ? "/profile/envyzpay/topup" : "/cart";

  if (status === "loading") {
    return (
      <Container className="py-8 sm:py-10">
        <Skeleton className="mb-6 h-8 w-40" />
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <Skeleton className="h-105 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      </Container>
    );
  }

  if (status === "paid")
    return (
      <PaymentSuccess
        order={{ ...successOrder, refno, booking_failed: bookingFailed }}
      />
    );

  if (status === "refunded") {
    return (
      <ResultCard
        tone="amber"
        icon={RotateCcw}
        title={t(
          "wallet_refunded_title",
          "จองไม่สำเร็จ ระบบคืนเงินเข้ากระเป๋าแล้ว",
        )}
        message={
          walletResult?.wallet_balance != null
            ? `${t("wallet_balance_short", "คงเหลือ")} ${bahtFull(walletResult.wallet_balance)}`
            : failure ||
              t(
                "wallet_refunded_msg",
                "ยอดเงินกลับเข้ากระเป๋า envyz แล้ว ใช้ชำระรายการใหม่ได้ทันที",
              )
        }
      >
        <div className="flex flex-col gap-3">
          <Button
            size="lg"
            block
            href={
              order?.kind === "booking" && order?.service_id
                ? `/booking/${order.service_id}`
                : "/cart"
            }
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t("payment_try_again", "ทำรายการใหม่")}
          </Button>
          <Button variant="ghost" block href="/profile/envyzpay/topup/history">
            {t("wallet_view_history", "ดูประวัติกระเป๋าเงิน")}
          </Button>
        </div>
      </ResultCard>
    );
  }

  if (status === "notfound") {
    return (
      <ResultCard
        tone="gray"
        icon={SearchX}
        title={t("payment_not_found", "ไม่พบคำสั่งซื้อ")}
        message={
          failure ||
          t(
            "payment_not_found_msg",
            "ลิงก์นี้อาจไม่ถูกต้อง หรือคำสั่งซื้อไม่ได้เป็นของบัญชีนี้",
          )
        }
      >
        <div className="flex flex-col gap-3">
          <Button size="lg" block href="/cart">
            {t("payment_back_cart", "กลับไปตะกร้าสินค้า")}
          </Button>
          <Button variant="ghost" block href="/">
            <Home className="h-4 w-4" aria-hidden="true" />
            {t("payment_back_home", "กลับหน้าแรก")}
          </Button>
        </div>
      </ResultCard>
    );
  }

  if (status === "failed" || status === "expired" || status === "cancelled") {
    const conf = {
      cancelled: {
        tone: "gray",
        icon: XCircle,
        title: t("payment_cancelled", "ยกเลิกคำสั่งซื้อแล้ว"),
        msg: t(
          "payment_cancelled_msg",
          "ไม่มีการตัดเงินใด ๆ ทำรายการใหม่ได้ทุกเมื่อ",
        ),
      },
      expired: {
        tone: "amber",
        icon: Clock,
        title: t("payment_expired", "คำสั่งซื้อหมดอายุ"),
        msg: t(
          "payment_expired_msg",
          "QR หมดเวลาชำระแล้ว ไม่มีการตัดเงิน กรุณาทำรายการใหม่อีกครั้ง",
        ),
      },
      failed: {
        tone: "red",
        icon: XCircle,
        title: t("payment_failed", "ชำระเงินไม่สำเร็จ"),
        msg: t(
          "payment_failed_msg",
          "การชำระเงินไม่ผ่าน กรุณาลองใหม่หรือเลือกช่องทางอื่น",
        ),
      },
    }[status];
    return (
      <ResultCard
        tone={conf.tone}
        icon={conf.icon}
        title={conf.title}
        message={failure || conf.msg}
      >
        <div className="flex flex-col gap-3">
          <Button size="lg" block href={retryHref}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t("payment_try_again", "ทำรายการใหม่")}
          </Button>
          <Button
            variant="ghost"
            block
            href={isTopupOrder ? "/profile/envyzpay/topup" : "/"}
          >
            {isTopupOrder
              ? t("wallet_back_to_wallet", "กลับไปกระเป๋าเงิน")
              : t("payment_back_home", "กลับหน้าแรก")}
          </Button>
        </div>
      </ResultCard>
    );
  }

  // pending_payment
  return (
    <Container className="py-8 sm:py-10">
      <div className="mb-6 flex items-center gap-3">
        <a
          href={backHref}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink-700 shadow-[var(--shadow-card)] ring-1 ring-ink-900/5 hover:text-brand-700"
          aria-label={t("common_back", "ย้อนกลับ")}
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </a>
        <div>
          <h1 className="text-2xl font-semibold text-ink-900">
            {t("payment_title", "ชำระเงิน")}
          </h1>
          {refno ? (
            <p className="text-xs text-ink-500">
              {t("payment_refno", "เลขที่อ้างอิง")} {refno}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        {/* ซ้าย: QR / ช่องทาง */}
        <div className="space-y-6">
          <Card className="p-5 sm:p-6">
            <StatusTimeline />
          </Card>

          {isPromptPay && countdown && status === "pending_payment" ? (
            <div
              className={cx(
                "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm",
                countdown.left <= 60
                  ? "bg-red-50 text-red-700"
                  : "bg-amber-50 text-amber-800",
              )}
              role="status"
            >
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {isTopupOrder
                  ? t("wallet_topup_deadline", {
                      defaultValue:
                        "กรุณาชำระภายใน {{time}} ไม่เช่นนั้นรายการเติมเงินจะถูกยกเลิก",
                      time: countdown.label,
                    })
                  : t("payment_deadline", {
                      defaultValue:
                        "กรุณาชำระภายใน {{time}} ไม่เช่นนั้นคำสั่งซื้อจะถูกยกเลิก",
                      time: countdown.label,
                    })}
              </span>
            </div>
          ) : null}

          {isFullPointsOrder ? (
            <Card className="p-6 text-center sm:p-8">
              <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-8 ring-amber-50/60">
                <Star className="h-8 w-8" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-semibold text-ink-900">
                {t("payment_points_full_title", "ชำระด้วยแต้มสะสมเต็มจำนวน")}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-500">
                {t("payment_points_full_desc", {
                  defaultValue:
                    "ใช้แต้มสะสม {{points}} แต้ม เป็นส่วนลดเต็มจำนวน ({{discount}}) ยอดที่ต้องชำระเพิ่มเติม ฿0 กดปุ่มยืนยันคำสั่งซื้อเพื่อทำรายการให้สำเร็จ",
                  points: pointsUsed.toLocaleString(),
                  discount: baht(pointsDiscount),
                })}
              </p>
              <div className="mx-auto mt-5 max-w-sm space-y-2 rounded-2xl bg-brand-50/60 p-4 text-sm">
                <div className="flex items-center justify-between text-ink-600">
                  <span>
                    {t("wallet_points_used_label", "ใช้แต้มเป็นส่วนลด")}
                  </span>
                  <span className="font-semibold text-brand-700">
                    {pointsUsed.toLocaleString()}{" "}
                    {t("profile2_point_unit", "แต้ม")} (−{baht(pointsDiscount)})
                  </span>
                </div>
                {pointsRemaining != null ? (
                  <div className="flex items-center justify-between text-ink-600">
                    <span>
                      {t("wallet_points_after_use", "แต้มคงเหลือหลังใช้")}
                    </span>
                    <span className="font-semibold text-ink-900">
                      {Number(pointsRemaining).toLocaleString()}{" "}
                      {t("profile2_point_unit", "แต้ม")}
                    </span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between border-t border-brand-200/70 pt-2 font-semibold text-ink-900">
                  <span>{t("payment_total", "ยอดที่ต้องชำระ")}</span>
                  <Price value={0} className="text-lg" />
                </div>
              </div>
              {notice ? (
                <p className="mt-3 text-sm text-red-600" role="status">
                  {notice}
                </p>
              ) : null}
              <div className="mx-auto mt-6 max-w-sm">
                <Button
                  size="lg"
                  block
                  loading={pointsConfirming}
                  onClick={confirmPointsOrder}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {t("payment_confirm_order_btn", "ยืนยันคำสั่งซื้อ")}
                </Button>
              </div>
            </Card>
          ) : (
            <>
              {canWallet ? (
                <Card
                  className={cx(
                    "gap-3 p-3.5 sm:flex-row sm:items-center sm:gap-4 sm:p-5",
                    showMethodPicker ? "flex" : "hidden md:flex",
                    walletBalance !== null && !walletEnough
                      ? "flex-row items-center justify-between"
                      : "flex-col",
                  )}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 sm:h-11 sm:w-11 sm:rounded-2xl">
                      <Wallet className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink-900">
                        {t("wallet_pay_with_wallet", "จ่ายด้วยกระเป๋า envyz")}
                      </p>
                      <p className="text-xs text-ink-500">
                        {walletLoading && walletBalance === null ? (
                          <Loader2
                            className="inline h-3 w-3 animate-spin"
                            aria-hidden="true"
                          />
                        ) : walletBalance !== null ? (
                          <>
                            {t("wallet_balance_short", "คงเหลือ")}{" "}
                            <span className="font-medium text-brand-700">
                              {bahtFull(walletBalance)}
                            </span>
                            {!walletEnough ? (
                              <span className="text-red-600 sm:hidden">
                                {" "}· {t("wallet_insufficient", "ยอดไม่พอ")}
                              </span>
                            ) : null}
                          </>
                        ) : (
                          "-"
                        )}
                      </p>
                      {walletBalance !== null && !walletEnough ? (
                        <p className="hidden text-xs text-red-600 sm:block">
                          {t("wallet_insufficient", "ยอดไม่พอ")} ·{" "}
                          <a
                            href="/profile/envyzpay/topup"
                            className="font-medium text-brand-700 underline"
                          >
                            {t("wallet_go_topup", "เติมเงิน")}
                          </a>
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {walletBalance !== null && !walletEnough ? (
                    <a
                      href="/profile/envyzpay/topup"
                      className="inline-flex h-9 shrink-0 items-center justify-center rounded-full border border-brand-200 bg-brand-50 px-3.5 text-xs font-semibold text-brand-700 transition active:scale-95 sm:hidden"
                    >
                      {t("wallet_go_topup", "เติมเงิน")}
                    </a>
                  ) : null}
                  <div
                    className={cx(
                      "w-full sm:w-auto",
                      walletBalance !== null && !walletEnough && "hidden sm:block",
                    )}
                  >
                    <Button
                      onClick={payWithWallet}
                      loading={walletPaying}
                      disabled={walletBalance === null || !walletEnough}
                      className="w-full sm:w-auto"
                    >
                      {t("wallet_pay_now", "จ่ายด้วยกระเป๋า")}{" "}
                      {amount ? baht(amount) : ""}
                    </Button>
                  </div>
                </Card>
              ) : null}

              <Card>
                <div className="flex items-center justify-between gap-2 border-b border-ink-900/5 px-4 py-3 sm:px-5 sm:py-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 md:hidden">
                      <method.Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="hidden text-base font-semibold text-ink-900 md:block">
                        {t("payment_choose_method", "เลือกช่องทางชำระเงิน")}
                      </h2>
                      <p className="text-[11px] text-ink-500 md:hidden">
                        {t("payment_selected_method", "ช่องทางที่เลือก")}
                      </p>
                      <h2 className="truncate text-sm font-semibold text-ink-900 md:hidden">
                        {t(method.nameKey, method.name)}
                      </h2>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowMethodPicker((v) => !v)}
                    aria-expanded={showMethodPicker}
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-brand-700 transition hover:bg-brand-50 active:scale-95 md:hidden"
                  >
                    <span>
                      {showMethodPicker
                        ? t("common_close", "ซ่อน")
                        : t("payment_change_method", "เปลี่ยนวิธีชำระ")}
                    </span>
                    <ChevronDown
                      className={cx(
                        "h-3.5 w-3.5 transition-transform duration-200",
                        showMethodPicker && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </div>
                <div className="grid gap-4 p-4 sm:gap-6 sm:p-5 md:grid-cols-[1fr_1.1fr]">
                  <div
                    className={cx(
                      "space-y-2.5",
                      showMethodPicker ? "block" : "hidden md:block",
                    )}
                    role="radiogroup"
                    aria-label={t(
                      "payment_choose_method",
                      "เลือกช่องทางชำระเงิน",
                    )}
                  >
                    <div className={cx("grid gap-2 sm:block sm:space-y-2.5", availableMethods.length > 3 ? "grid-cols-2" : "grid-cols-3")}>
                      {availableMethods.map((m, i) => {
                        const active = selected === i;
                        return (
                          <button
                            key={m.key}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => {
                              setSelected(i);
                              setNotice("");
                              setShowMethodPicker(false);
                            }}
                            className={cx(
                              "flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-center transition sm:min-h-15 sm:flex-row sm:items-center sm:justify-start sm:gap-3 sm:rounded-2xl sm:p-3 sm:text-left",
                              active
                                ? "border-brand-500 bg-brand-50/60 ring-2 ring-brand-200 sm:ring-4 sm:ring-brand-100"
                                : "border-ink-300/70 bg-white hover:border-brand-300",
                            )}
                          >
                            <span
                              className={cx(
                                "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9",
                                active
                                  ? "bg-brand-500 text-white"
                                  : "bg-brand-50 text-brand-700",
                              )}
                            >
                              <m.Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 sm:flex-1">
                              <span className="block text-xs font-medium leading-tight text-ink-900 sm:text-sm">
                                {t(m.nameKey, m.name)}
                              </span>
                              <span className="hidden text-xs text-ink-500 sm:block">
                                {t(`${m.nameKey}_sub`, m.sub)}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {cards.length > 0 && method.key !== "full" ? (
                      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <p className="text-xs font-medium text-ink-600">
                            {t("credit_pay_with_saved", "บัตรที่บันทึกไว้")}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              const idx = availableMethods.findIndex(
                                (m) => m.key === "full",
                              );
                              if (idx >= 0) {
                                setSelected(idx);
                                setNotice("");
                              }
                            }}
                            className="text-[11px] font-semibold text-brand-700 hover:underline"
                          >
                            {t("credit_use_saved_card", "เลือกจ่ายด้วยบัตร")}
                          </button>
                        </div>
                        <div className="space-y-1.5">
                          {cards.map((card) => {
                            const expired = isCardExpired(card);
                            const last4 = getCardLast4(card);
                            return (
                              <div
                                key={card.id}
                                className="flex items-center justify-between gap-2 text-xs text-ink-700"
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  <CardBrandBadge
                                    brand={card.card_type || "CARD"}
                                    variant="light"
                                  />
                                  <span className="font-mono text-ink-500">
                                    ••••{" "}
                                    <strong className="font-semibold text-ink-800">
                                      {last4 || "••••"}
                                    </strong>
                                  </span>
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                  {card.is_default && (
                                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                                      {t("credit_default_badge", "บัตรหลัก")}
                                    </span>
                                  )}
                                  {expired && (
                                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600 ring-1 ring-red-200">
                                      {t("credit_expired_badge", "หมดอายุ")}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {method.key === "installment" ? (
                    <div className="space-y-4 rounded-2xl border border-brand-200 bg-brand-50/40 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-900">
                          <Building2 className="h-4 w-4 text-brand-600" aria-hidden="true" />
                          {t("payment_installment_title", "ผ่อนชำระ 0% ผ่านบัตรเครดิต")}
                        </span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          UI Preview
                        </span>
                      </div>
                      {Number(amount || 0) < 3000 ? (
                        <p className="rounded-xl bg-white p-3 text-xs text-ink-700">
                          {t("payment_installment_min", "ยอดชำระต้องตั้งแต่ ฿3,000 ขึ้นไปจึงจะใช้สิทธิ์ผ่อน 0% ได้ (ยอดปัจจุบัน {{amount}})", {
                            amount: baht(amount || 0),
                          })}
                        </p>
                      ) : (
                        <>
                          <div className="grid grid-cols-3 gap-2">
                            {[3, 6, 10].map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => setInstMonths(m)}
                                className={cx(
                                  "rounded-xl border p-2.5 text-center transition",
                                  instMonths === m
                                    ? "border-brand-500 bg-white text-brand-700 ring-2 ring-brand-200"
                                    : "border-slate-200 bg-white/70 text-ink-700 hover:border-brand-300",
                                )}
                              >
                                <span className="block text-xs font-bold">{m} เดือน</span>
                                <span className="block text-[11px] text-ink-500">
                                  ฿{Math.ceil(Number(amount || 0) / m).toLocaleString("th-TH")}/ด.
                                </span>
                              </button>
                            ))}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {["KTC", "CardX / SCB", "KBank", "Krungsri", "BBL"].map((b) => (
                              <span key={b} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-ink-700">
                                {b}
                              </span>
                            ))}
                          </div>
                          <p className="text-xs leading-relaxed text-ink-700">
                            {t(
                              "payment_installment_previewNote",
                              "โหมดตัวอย่าง UI สำหรับพรีเซนต์ Flow ผ่อนชำระ 0% — เมื่อเปิดใช้งาน PaySo Installment ฝั่ง API จะส่งไปหน้าเลือกธนาคารที่ร่วมรายการทันที",
                            )}
                          </p>
                        </>
                      )}
                    </div>
                  ) : method.key === "full" ? (
                    <CreditCardPanel
                      cards={cards}
                      amount={amount}
                      paying={cardPaying}
                      onPayWithCard={handlePayWithCard}
                      onOpenHosted={openHosted}
                      notice={notice}
                    />
                  ) : (
                    <QrPanel
                      isPromptPay={isPromptPay}
                      qr={qr}
                      amount={amount}
                      expiresAt={effectiveExpiresAt}
                      countdown={countdown}
                      expiredLocally={expiredLocally}
                      MethodIcon={method.Icon}
                      checking={checking}
                      onAction={isPromptPay ? checkNow : openHosted}
                      onRetry={() => {
                        window.location.href = retryHref;
                      }}
                      notice={notice}
                    />
                  )}
                </div>
              </Card>
            </>
          )}
        </div>

        {/* ขวา: สรุปคำสั่งซื้อ */}
        <Card className="p-5 lg:sticky lg:top-24">
          <h2 className="text-base font-semibold text-ink-900">
            {t("cart_summary_title", "สรุปคำสั่งซื้อ")}
          </h2>
          <div className="mt-4 space-y-3 text-sm">
            {isTopupOrder ? (
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Wallet className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="font-medium text-ink-900">
                  {t("wallet_topup_order", "เติมเงินกระเป๋า envyz")}
                </p>
              </div>
            ) : null}
            {order?.service_name ? (
              <p className="font-medium text-ink-900">{order.service_name}</p>
            ) : null}
            {order?.shop_name ? (
              <p className="flex items-center gap-2 text-ink-700">
                <Store
                  className="h-4 w-4 shrink-0 text-brand-600"
                  aria-hidden="true"
                />
                {order.shop_name}
              </p>
            ) : null}
            {order?.datetime ? (
              <p className="flex items-center gap-2 text-ink-700">
                <CalendarCheck
                  className="h-4 w-4 shrink-0 text-brand-600"
                  aria-hidden="true"
                />
                {order.datetime_label || order.datetime}
              </p>
            ) : null}
            {!isTopupOrder && pointsDiscount > 0 ? (
              <div className="space-y-1.5 border-t border-dashed border-ink-300 pt-3">
                <div className="flex items-baseline justify-between text-xs text-ink-500">
                  <span>{t("cart_subtotal", "ยอดรวมก่อนหักส่วนลด")}</span>
                  <span className="tabular-nums">{baht(rawAmount)}</span>
                </div>
                <div className="flex items-baseline justify-between text-xs font-medium text-brand-700">
                  <span>
                    {t("wallet_points_discount_label", "ส่วนลดจากแต้มสะสม")} (
                    {pointsUsed.toLocaleString()}{" "}
                    {t("profile2_point_unit", "แต้ม")})
                  </span>
                  <span className="tabular-nums">−{baht(pointsDiscount)}</span>
                </div>
                {pointsRemaining != null ? (
                  <div className="flex items-baseline justify-between text-xs text-ink-500">
                    <span>
                      {t("wallet_points_after_use", "แต้มคงเหลือหลังใช้")}
                    </span>
                    <span className="font-medium text-ink-900">
                      {Number(pointsRemaining).toLocaleString()}{" "}
                      {t("profile2_point_unit", "แต้ม")}
                    </span>
                  </div>
                ) : null}
              </div>
            ) : null}
            <div
              className={cx(
                "flex items-baseline justify-between pt-3",
                (isTopupOrder || !pointsDiscount) &&
                  "border-t border-dashed border-ink-300",
              )}
            >
              <span className="font-medium text-ink-900">
                {t("payment_total", "ยอดที่ต้องชำระ")}
              </span>
              {amount != null ? (
                <Price value={amount} className="text-xl" />
              ) : (
                <span className="text-ink-500">-</span>
              )}
            </div>
            <Badge tone="amber">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {isFullPointsOrder
                ? t("payment_status_await_confirm", "รอยืนยันคำสั่งซื้อ")
                : t("payment_status_pending", "รอชำระเงิน")}
            </Badge>
          </div>
          {isFullPointsOrder ? (
            <Button
              size="lg"
              block
              className="mt-5"
              loading={pointsConfirming}
              onClick={confirmPointsOrder}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {t("payment_confirm_order_btn", "ยืนยันคำสั่งซื้อ")}
            </Button>
          ) : (
            <p className="mt-5 flex items-start gap-2 rounded-2xl bg-surface px-3 py-3 text-xs text-ink-500">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
                aria-hidden="true"
              />
              {t(
                "payment_secure_note",
                "ชำระผ่าน PaySo อย่างปลอดภัย หน้านี้จะอัปเดตเองทันทีที่ระบบได้รับเงิน",
              )}
            </p>
          )}
          <Button
            variant="ghost"
            block
            className="mt-3 text-red-600 hover:bg-red-50"
            onClick={onCancel}
            loading={cancelling}
          >
            {t("payment_cancel_order", "ยกเลิกคำสั่งซื้อ")}
          </Button>
        </Card>
      </div>
    </Container>
  );
}

/** แผง QR ใหญ่ + นับถอยหลัง + ปุ่มตรวจสอบ/ไปหน้าชำระ */
function QrPanel({
  isPromptPay,
  qr,
  amount,
  expiresAt,
  countdown: parentCountdown,
  expiredLocally: parentExpiredLocally,
  MethodIcon,
  checking,
  onAction,
  onRetry,
  notice,
}) {
  const { t } = useTranslation();
  const internalCountdown = useCountdown(isPromptPay ? expiresAt : "");
  const countdown =
    parentCountdown !== undefined ? parentCountdown : internalCountdown;
  const expiredLocally =
    parentExpiredLocally !== undefined
      ? parentExpiredLocally
      : countdown && countdown.left === 0;
  return (
    <div className="flex flex-col items-center rounded-card bg-brand-50/70 p-5 text-center">
      <p className="mb-3 text-sm text-ink-700">
        {expiredLocally
          ? t("payment_qr_expired_local", "QR หมดเวลาแล้ว")
          : isPromptPay
            ? t(
                "payment_waiting",
                "สแกน QR ด้วยแอปธนาคาร ระบบจะตรวจสอบให้อัตโนมัติ",
              )
            : t(
                "payment_go_checkout_label",
                "กดปุ่มด้านล่างเพื่อไปหน้าชำระเงินของ PaySo",
              )}
      </p>
      <div className="rounded-2xl bg-white p-3 shadow-[var(--shadow-card)]">
        {isPromptPay && qr && !expiredLocally ? (
          <img
            src={qr}
            alt={t("payment_qr_alt", "QR พร้อมเพย์สำหรับชำระเงิน")}
            className="h-56 w-56 object-contain sm:h-60 sm:w-60"
          />
        ) : isPromptPay && expiredLocally ? (
          <div className="flex h-56 w-56 flex-col items-center justify-center gap-2.5 rounded-2xl bg-red-50/80 px-4 text-center sm:h-60 sm:w-60">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <Clock className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="text-sm font-semibold text-red-700">
              {t("payment_qr_expired_local", "QR หมดเวลาแล้ว")}
            </p>
            <p className="text-xs text-ink-500">
              {t(
                "payment_expired_msg",
                "QR หมดเวลาชำระแล้ว ไม่มีการตัดเงิน กรุณาทำรายการใหม่อีกครั้ง",
              )}
            </p>
          </div>
        ) : isPromptPay ? (
          <div className="flex h-56 w-56 flex-col items-center justify-center gap-2 px-4 text-xs text-ink-500">
            <QrCode className="h-12 w-12 text-ink-300" aria-hidden="true" />
            {t(
              "payment_qr_unavailable",
              'ไม่พบ QR ในหน้านี้ เลือก "ช่องทางอื่น" แล้วเลือกพร้อมเพย์ในหน้าชำระเงิน',
            )}
          </div>
        ) : (
          <div className="flex h-56 w-56 items-center justify-center">
            <MethodIcon
              className="h-16 w-16 text-brand-500"
              aria-hidden="true"
            />
          </div>
        )}
      </div>
      {amount ? <Price value={amount} className="mt-4 text-3xl" /> : null}
      {isPromptPay && countdown ? (
        <p
          className={cx(
            "mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium",
            expiredLocally ? "bg-red-50 text-red-700" : "bg-white text-ink-700",
          )}
        >
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {expiredLocally
            ? t("payment_qr_expired_local", "QR หมดเวลาแล้ว")
            : t("payment_expires_in", "QR หมดอายุใน {{time}}", {
                time: countdown.label,
              })}
        </p>
      ) : isPromptPay && expiresAt ? (
        <p className="mt-2 text-xs text-ink-500">
          {t("payment_expires_at", "QR หมดอายุ")}: {expiresAt}
        </p>
      ) : null}
      {!expiredLocally && (
        <p
          className="mt-3 flex items-center gap-2 text-xs text-ink-500"
          aria-live="polite"
        >
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          {t("payment_polling", "กำลังรอการยืนยันการชำระเงิน")}
        </p>
      )}
      <Button
        block
        className="mt-4"
        loading={checking}
        onClick={expiredLocally ? onRetry : onAction}
      >
        {expiredLocally
          ? t("payment_try_again", "ทำรายการใหม่")
          : isPromptPay
            ? t("payment_check_status", "ตรวจสอบสถานะการชำระเงิน")
            : t("payment_go_checkout", "ไปหน้าชำระเงิน")}
      </Button>
      {notice ? (
        <p className="mt-3 text-sm text-ink-700" role="status">
          {notice}
        </p>
      ) : null}
    </div>
  );
}

/** แผงชำระเงินด้วยบัตรเครดิต/เดบิต (เลือกบัตรที่บันทึกไว้ + กรอกเฉพาะ CVV หรือกรอกบัตรใหม่พร้อมตัวเลือกบันทึกบัตร) */
function CreditCardPanel({
  cards = [],
  amount = 0,
  paying = false,
  onPayWithCard,
  onOpenHosted,
  notice,
}) {
  const { t } = useTranslation();
  const validCards = useMemo(
    () => cards.filter((c) => !isCardExpired(c)),
    [cards],
  );
  const [mode, setMode] = useState(() =>
    validCards.length > 0 ? "saved" : "new",
  );
  const [selectedCardId, setSelectedCardId] = useState(() => {
    const def = validCards.find((c) => c.is_default) || validCards[0];
    return def ? String(def.id) : "";
  });

  // PCI-DSS: ช่อง CVV สำหรับบัตรที่บันทึกไว้ต้องว่างเสมอและต้องกรอกใหม่ทุกครั้ง
  const [savedCvv, setSavedCvv] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [holderName, setHolderName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [newCvv, setNewCvv] = useState("");
  const [saveCard, setSaveCard] = useState(false);
  const [formError, setFormError] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen]);

  useEffect(() => {
    if (cards.length > 0 && !selectedCardId) {
      const def = validCards.find((c) => c.is_default) || validCards[0];
      if (def) {
        setSelectedCardId(String(def.id));
        setMode("saved");
      }
    } else if (cards.length === 0) {
      setMode("new");
    }
  }, [cards, validCards, selectedCardId]);

  const handleSelectSavedCard = (card) => {
    if (isCardExpired(card)) return;
    setSelectedCardId(String(card.id));
    setSavedCvv("");
    setFormError("");
    setIsDropdownOpen(false);
  };

  const handleCardNumberChange = (e) => {
    setCardNumber(formatCardNumberInput(e.target.value));
    setFormError("");
  };

  const handleExpiryChange = (e) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) {
      setExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    } else {
      setExpiry(digits);
    }
    setFormError("");
  };

  const selectedCard = cards.find(
    (c) => String(c.id) === String(selectedCardId),
  );
  const selectedExpired = selectedCard ? isCardExpired(selectedCard) : false;
  const detectedBrand =
    cardNumber.replace(/\D/g, "").length >= 1
      ? detectCardBrand(cardNumber)
      : "";

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError("");

    if (mode === "saved") {
      if (!selectedCard) {
        setFormError(
          t("credit_err_select_card", "กรุณาเลือกบัตรที่ต้องการใช้ชำระเงิน"),
        );
        return;
      }
      if (selectedExpired) {
        setFormError(
          t(
            "credit_err_card_expired",
            "บัตรที่เลือกหมดอายุแล้ว กรุณาเลือกบัตรอื่นหรือเพิ่มบัตรใหม่",
          ),
        );
        return;
      }
      if (!/^\d{3,4}$/.test(savedCvv.trim())) {
        setFormError(t("credit_err_cvv", "กรุณากรอกรหัส CVV 3–4 หลัก"));
        return;
      }
      onPayWithCard?.({
        mode: "saved",
        cardId: selectedCard.id,
      });
      return;
    }

    const rawDigits = cardNumber.replace(/\D/g, "");
    const cardCheck = validateCardNumber(rawDigits);
    if (!cardCheck.valid) {
      setFormError(
        cardCheck.reason === "INVALID_LUHN"
          ? t(
              "credit_err_luhn",
              "หมายเลขบัตรไม่ถูกต้องตามหลักสากล (กรุณาตรวจสอบตัวเลขอีกครั้ง)",
            )
          : t("credit_err_number", cardCheck.message),
      );
      return;
    }
    if (!holderName.trim()) {
      setFormError(t("credit_err_holder", "กรุณากรอกชื่อผู้ถือบัตร"));
      return;
    }
    const expMatch = expiry.trim().match(/^(\d{2})\/(\d{2})$/);
    if (!expMatch || Number(expMatch[1]) < 1 || Number(expMatch[1]) > 12) {
      setFormError(
        t(
          "credit_err_expiry",
          "กรุณากรอกวันหมดอายุรูปแบบ MM/YY ให้ถูกต้อง (เช่น 08/28)",
        ),
      );
      return;
    }
    if (!/^\d{3,4}$/.test(newCvv.trim())) {
      setFormError(t("credit_err_cvv", "กรุณากรอกรหัส CVV 3–4 หลัก"));
      return;
    }

    onPayWithCard?.({
      mode: "new",
      cardNumber: rawDigits,
      holderName: holderName.trim(),
      expiry: expiry.trim(),
      saveCard,
    });
  };

  const inputCls =
    "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-ink-900 outline-hidden transition placeholder:text-ink-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20";

  return (
    <form
      onSubmit={handleSubmit}
      autoComplete="off"
      className="flex flex-col rounded-card border border-slate-200/80 bg-slate-50/75 p-4 sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-ink-900">
          <CreditCard className="h-4 w-4 text-brand-600" aria-hidden="true" />
          {mode === "saved" && cards.length > 0
            ? t("credit_pay_with_saved", "ชำระด้วยบัตรที่บันทึกไว้")
            : t("credit_pay_with_new", "กรอกข้อมูลบัตรเครดิต/เดบิต")}
        </p>
        {cards.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMode((m) => (m === "saved" ? "new" : "saved"));
              setFormError("");
              setSavedCvv("");
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
          >
            {mode === "saved" ? (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {t("credit_use_new_card", "ใช้บัตรใบใหม่")}
              </>
            ) : (
              t("credit_use_saved_card", "เลือกจากบัตรที่บันทึกไว้")
            )}
          </button>
        )}
      </div>

      {mode === "saved" && cards.length > 0 ? (
        <div className="space-y-3">
          {/* Saved Card Dropdown Selector */}
          <div className="relative" ref={dropdownRef}>
            <label className="mb-1.5 block text-xs font-semibold text-ink-700">
              {t("credit_choose_saved_card", "เลือกบัตรสำหรับชำระเงิน")}
            </label>

            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={isDropdownOpen}
              className={cx(
                "flex w-full items-center justify-between gap-3 rounded-2xl border bg-white p-3 text-left transition shadow-xs",
                isDropdownOpen
                  ? "border-brand-500 ring-2 ring-brand-500/20"
                  : selectedExpired
                    ? "border-red-300 bg-red-50/20"
                    : "border-slate-200 hover:border-slate-300 hover:shadow-xs",
              )}
            >
              {selectedCard ? (
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <CardMiniSwatch
                    brand={selectedCard.card_type}
                    expired={selectedExpired}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-xs font-bold tracking-wide text-ink-900">
                          {String(
                            selectedCard.card_type || "VISA",
                          ).toUpperCase()}
                        </span>
                        <span className="font-mono text-sm text-ink-400">
                          ••••{" "}
                          <strong className="font-bold text-ink-900">
                            {getCardLast4(selectedCard) || "••••"}
                          </strong>
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {selectedCard.is_default && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            {t("credit_default_badge", "บัตรหลัก")}
                          </span>
                        )}
                        {selectedExpired && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600 ring-1 ring-red-200">
                            <AlertCircle className="h-2.5 w-2.5" />
                            {t("credit_expired_badge", "หมดอายุ")}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-ink-500">
                      <span className="truncate">
                        {selectedCard.holder_name || "-"}
                      </span>
                      {selectedCard.expiry && (
                        <span className="shrink-0">
                          {t("credit_expiry_short", "หมดอายุ")}{" "}
                          {selectedCard.expiry}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <span className="text-xs text-ink-400">
                  {t(
                    "credit_select_card_placeholder",
                    "กรุณาเลือกบัตรที่บันทึกไว้",
                  )}
                </span>
              )}

              <ChevronDown
                className={cx(
                  "h-5 w-5 shrink-0 text-ink-400 transition-transform duration-200",
                  isDropdownOpen && "rotate-180 text-brand-600",
                )}
                aria-hidden="true"
              />
            </button>

            {/* Dropdown Menu */}
            {isDropdownOpen && (
              <div
                role="listbox"
                className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
              >
                <div className="border-b border-slate-100 bg-slate-50/70 px-3.5 py-2 text-[11px] font-semibold tracking-wide text-ink-500">
                  {t("credit_saved_cards_list", "บัตรของคุณ")} ({cards.length})
                </div>
                <div className="max-h-96 space-y-0.5 overflow-y-auto p-1.5">
                  {cards.map((card) => {
                    const expired = isCardExpired(card);
                    const isSelected =
                      !expired && String(card.id) === String(selectedCardId);
                    const last4 = getCardLast4(card);
                    const brandLabel = String(
                      card.card_type || "VISA",
                    ).toUpperCase();
                    const expText =
                      card.expiry ||
                      (card.exp_month && card.exp_year
                        ? `${card.exp_month}/${card.exp_year}`
                        : "");

                    return (
                      <div
                        key={card.id}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={expired}
                        onClick={() => !expired && handleSelectSavedCard(card)}
                        className={cx(
                          "flex items-center gap-3 rounded-xl px-2.5 py-2 transition",
                          expired
                            ? "cursor-not-allowed bg-slate-50/80 opacity-55"
                            : isSelected
                              ? "cursor-pointer bg-brand-50/70 text-brand-900"
                              : "cursor-pointer hover:bg-slate-50",
                        )}
                      >
                        <CardMiniSwatch brand={brandLabel} expired={expired} />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="truncate text-xs font-bold text-ink-900">
                                {brandLabel}
                              </span>
                              <span className="font-mono text-xs text-ink-500">
                                ••••{" "}
                                <strong className="font-bold text-ink-900">
                                  {last4}
                                </strong>
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              {card.is_default && (
                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                                  {t("credit_default_badge", "บัตรหลัก")}
                                </span>
                              )}
                              {expired && (
                                <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600 ring-1 ring-red-200">
                                  {t("credit_expired_badge", "หมดอายุ")}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-ink-500">
                            <span className="truncate">
                              {card.holder_name || "-"}
                            </span>
                            {expText && (
                              <span className="shrink-0">
                                {t("credit_expiry_short", "หมดอายุ")} {expText}
                              </span>
                            )}
                          </div>

                          {expired && (
                            <p className="mt-0.5 text-[10px] text-red-500">
                              {t(
                                "credit_expired_cannot_use",
                                "บัตรนี้หมดอายุแล้ว ไม่สามารถเลือกใช้ชำระเงินได้",
                              )}
                            </p>
                          )}
                        </div>

                        {isSelected && (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-brand-600"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {selectedExpired && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
              <span>
                {t(
                  "credit_expired_cannot_use",
                  "บัตรนี้หมดอายุแล้ว ไม่สามารถเลือกใช้ชำระเงินได้",
                )}
              </span>
            </div>
          )}

          {selectedCard && !selectedExpired ? (
            <div className="rounded-2xl bg-white p-3.5 shadow-xs ring-1 ring-ink-900/5">
              <label
                htmlFor="saved-card-cvv"
                className="block text-xs font-medium text-ink-700"
              >
                {t(
                  "credit_enter_cvv_for_saved",
                  "กรอกรหัส CVV เพื่อยืนยันการชำระเงิน",
                )}{" "}
                <span className="text-red-500">*</span>
              </label>
              <div className="mt-1.5 flex items-center gap-3">
                <input
                  id="saved-card-cvv"
                  name="saved_card_cvv_verify"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  placeholder="CVV (3–4 หลัก)"
                  value={savedCvv}
                  onChange={(e) => {
                    setSavedCvv(e.target.value.replace(/\D/g, "").slice(0, 4));
                    setFormError("");
                  }}
                  className={`${inputCls} max-w-40 font-mono tracking-widest`}
                />
                <span className="flex items-center gap-1 text-xs text-ink-500">
                  <Lock
                    className="h-3.5 w-3.5 shrink-0 text-brand-600"
                    aria-hidden="true"
                  />
                  {t(
                    "credit_cvv_pci_note",
                    "ระบบไม่จัดเก็บ CVV เพื่อความปลอดภัย",
                  )}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-ink-900/5">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="cc-number"
                className="block text-xs font-medium text-ink-700"
              >
                {t("credit_field_number", "หมายเลขบัตรเครดิต/เดบิต")}{" "}
                <span className="text-red-500">*</span>
              </label>
              {detectedBrand && (
                <CardBrandBadge brand={detectedBrand} variant="light" />
              )}
            </div>
            <input
              id="cc-number"
              name="cc_number_entry"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={23}
              placeholder="0000 0000 0000 0000"
              value={cardNumber}
              onChange={handleCardNumberChange}
              className={`${inputCls} mt-1 font-mono tracking-wider`}
            />
          </div>

          <div>
            <label
              htmlFor="cc-holder"
              className="block text-xs font-medium text-ink-700"
            >
              {t("credit_holder", "ชื่อผู้ถือบัตร")}{" "}
              <span className="text-red-500">*</span>
            </label>
            <input
              id="cc-holder"
              name="cc_holder_entry"
              type="text"
              autoComplete="off"
              maxLength={60}
              placeholder="SOMCHAI JAIDEE"
              value={holderName}
              onChange={(e) => {
                setHolderName(e.target.value);
                setFormError("");
              }}
              className={`${inputCls} mt-1 uppercase`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="cc-expiry"
                className="block text-xs font-medium text-ink-700"
              >
                {t("credit_expiry", "วันหมดอายุ")} (MM/YY){" "}
                <span className="text-red-500">*</span>
              </label>
              <input
                id="cc-expiry"
                name="cc_expiry_entry"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={5}
                placeholder="MM/YY"
                value={expiry}
                onChange={handleExpiryChange}
                className={`${inputCls} mt-1 font-mono`}
              />
            </div>
            <div>
              <label
                htmlFor="cc-cvv"
                className="block text-xs font-medium text-ink-700"
              >
                CVV <span className="text-red-500">*</span>
              </label>
              <input
                id="cc-cvv"
                name="cc_cvv_entry"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                placeholder="123"
                value={newCvv}
                onChange={(e) => {
                  setNewCvv(e.target.value.replace(/\D/g, "").slice(0, 4));
                  setFormError("");
                }}
                className={`${inputCls} mt-1 font-mono tracking-widest`}
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 pt-1">
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-brand-600"
              checked={saveCard}
              onChange={(e) => setSaveCard(e.target.checked)}
            />
            <span className="text-xs font-medium text-ink-800">
              {t(
                "credit_save_checkbox",
                "บันทึกบัตรนี้ไว้สำหรับการชำระเงินครั้งถัดไป",
              )}
            </span>
          </label>
        </div>
      )}

      {(formError || notice) && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600"
        >
          {formError || notice}
        </p>
      )}

      <Button
        type="submit"
        block
        className="mt-4"
        loading={paying}
        disabled={mode === "saved" && (!selectedCard || selectedExpired)}
      >
        <Lock className="h-4 w-4" aria-hidden="true" />
        {t("credit_confirm_pay_btn", "ยืนยันชำระเงิน")}{" "}
        {amount ? baht(amount) : ""}
      </Button>

      <div className="mt-3 flex items-center gap-2.5">
        <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
        <span className="text-[11px] font-medium text-ink-400">
          {t("common_or", "หรือ")}
        </span>
        <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
      </div>

      <Button
        type="button"
        variant="secondary"
        block
        onClick={onOpenHosted}
        className="mt-2.5 h-auto min-h-11 whitespace-normal border border-brand-400 bg-brand-50/90 px-4 py-2.5 text-center text-xs font-semibold text-brand-800 shadow-xs ring-2 ring-brand-500/15 hover:border-brand-600 hover:bg-brand-100"
      >
        <ExternalLink className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
        <span>
          {t(
            "payment_go_checkout_hosted",
            "หรือชำระผ่านหน้าผู้ให้บริการชำระเงิน (PaySo)",
          )}
        </span>
      </Button>
    </form>
  );
}

export default Payment;
