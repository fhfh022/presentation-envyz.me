// shoppingCart.jsx — หน้า /cart (2026-10-12) ต่อ envyz/api: GET/PUT/DELETE /cart + POST /cart/:id/checkout
// ตะกร้าแยก 1 ใบต่อคลินิก และต้องชำระทีละคลินิก (API บังคับ) — ตะกร้าที่มีสินค้าจริง (pdo_type_id 3)
// ต้องจัดส่งเสมอ (2026-10-13 ตัดตัวเลือก "รับที่คลินิก") → ต้องเลือกที่อยู่จัดส่งก่อนกดชำระ
// ส่ง fulfillment_method: "delivery" + shipping_address_id ทุกครั้ง · server ตอบ code shipping_required ถ้าไม่ครบ
import React, { useState, useEffect, useRef } from "react";
import useCartStore from "@/store/cartStore";
import api from "@/lib/api";
import { showToast } from "@/lib/toast";
import { withAffiliateRef } from "@/lib/affiliateRef";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import ModernAlertDialog from "@/components/common/Ui/modernAlertDialog";
import { goToPayment, saveOrderSession, baht } from "./orderSession";
import CartAppointmentModal from "./CartAppointmentModal";
import {
  useWallet,
  PayMethodPicker,
  notifyWalletChanged,
  ClinicPointsRedeemBox,
  calcPointsRedemption,
} from "@/components/feature/profile/envyzpay/walletShared";
import { recordClinicPointsUsage, POINTS_EVENT } from "@/lib/clinicPointsOverrides";
import { catalogToService } from "@/lib/catalogAdapter";
import {
  webPushConfigured,
  webPushSupported,
  webPushPermission,
  webPushEnabledHere,
  enableWebPush,
} from "@/lib/webPush";
import { isCartPushBannerDismissed, dismissCartPushBanner } from "@/lib/cartRecovery";

import {
  Plus,
  Minus,
  Trash2,
  ShoppingBasket,
  ArrowRight,
  Loader2,
  Store,
  Truck,
  MapPin,
  ImageOff,
  ShieldCheck,
  LogIn,
  Calendar,
  CalendarCheck,
  Clock,
  Stethoscope,
  User,
  Users,
  Sparkles,
  Bell,
  Ticket,
  X,
} from "lucide-react";
import { Container, PageHeader, Button, Card, EmptyState, Skeleton, Price, cx } from "@/components/ui";
import { isQaMockEnabled, getMockCoupons, validateMockCoupon } from "@/lib/qaMock";

const hasPhysicalProduct = (cart) => (cart.items || []).some((it) => it.pdo_type_id === 3);
const cartTotal = (cart) => (cart.items || []).reduce((sum, it) => sum + it.price_snapshot * it.qty, 0);

function CartPushOptInBanner() {
  const { t } = useTranslation();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!webPushConfigured() || isCartPushBannerDismissed()) return;
    if (webPushPermission() !== "default" || webPushEnabledHere()) return;
    let alive = true;
    webPushSupported().then((ok) => {
      if (alive && ok) setShow(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!show) return null;

  const handleEnable = async () => {
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await enableWebPush();
      if (res === "granted") {
        setShow(false);
      } else if (res === "denied") {
        setErrorMsg(
          t(
            "webpush_denied",
            "เบราว์เซอร์บล็อกการแจ้งเตือนของเว็บนี้ไว้ เปิดได้ที่ไอคอนแม่กุญแจหน้าที่อยู่เว็บ → การแจ้งเตือน → อนุญาต"
          )
        );
      } else {
        setErrorMsg(t("webpush_error", "เปิดการแจ้งเตือนไม่สำเร็จ กรุณาลองใหม่"));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDismiss = () => {
    dismissCartPushBanner();
    setShow(false);
  };

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-brand-200/80 bg-brand-50/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
          <Bell className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink-900">
            {t("cart_push_optin_title", "เปิดรับแจ้งเตือนบนเบราว์เซอร์ เพื่อไม่พลาดคิวและรายการในตะกร้า")}
          </p>
          <p className="mt-0.5 text-xs text-ink-600">
            {t("cart_push_optin_desc", "ระบบจะช่วยเตือนเมื่อมีรายการค้างชำระ สถานะคำสั่งซื้อ และคิวนัดหมายสำคัญ")}
          </p>
          {errorMsg ? <p className="mt-1 text-xs text-red-600">{errorMsg}</p> : null}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
        <button
          type="button"
          onClick={handleEnable}
          disabled={busy}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-600 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
          {t("cart_push_optin_btn", "เปิดแจ้งเตือน")}
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t("cart_recovery_close", "ปิดแจ้งเตือน")}
          className="flex h-8 w-8 items-center justify-center rounded-full text-ink-400 transition hover:bg-white/80 hover:text-ink-700"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function ClinicAddOnSuggestions({ items, busyItemId, onAdd, t }) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-ink-900">
            {t("cart_addon_title", "บริการและสินค้าแนะนำจากคลินิกนี้")}
          </h3>
          <p className="text-xs text-ink-500">
            {t("cart_addon_subtitle", "เพิ่มลงตะกร้าเพื่อชำระพร้อมกันได้เลย")}
          </p>
        </div>
      </div>

      <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
        {items.map((svc) => {
          const busy = busyItemId === `addon-${svc.productOnlineId}`;
          const detailHref = svc.id ? `/productdetail/${svc.id}` : `/productdetail/${svc.productOnlineId}`;
          return (
            <div
              key={svc.productOnlineId}
              className="flex items-center gap-3 rounded-2xl border border-ink-900/10 bg-surface/50 p-2.5 transition hover:border-brand-200 hover:bg-white"
            >
              <a
                href={detailHref}
                className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-ink-900/5"
              >
                {svc.photoUrl ? (
                  <img
                    src={svc.photoUrl}
                    alt={svc.name || ""}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-300">
                    <ImageOff className="h-5 w-5" aria-hidden="true" />
                  </div>
                )}
              </a>
              <div className="min-w-0 flex-1">
                <a
                  href={detailHref}
                  className="line-clamp-1 text-xs font-medium text-ink-900 hover:text-brand-700 sm:text-sm"
                >
                  {svc.name}
                </a>
                <div className="mt-0.5 flex flex-wrap items-baseline gap-1 text-xs tabular-nums">
                  <span className={cx("font-semibold", Number(svc.originalPrice) > Number(svc.price) || Number(svc.discountPercent) > 0 ? "text-coral-500" : "text-brand-700")}>
                    {baht(svc.price)}
                  </span>
                  {Number(svc.originalPrice) > Number(svc.price) ? (
                    <span className="text-[11px] text-ink-500 line-through">{baht(svc.originalPrice)}</span>
                  ) : null}
                  {Number(svc.discountPercent) > 0 ? (
                    <span className="rounded-full bg-coral-500 px-1.5 py-0.25 text-[10px] font-semibold text-white">
                      -{Math.round(Number(svc.discountPercent))}%
                    </span>
                  ) : null}
                  {svc.unit ? <span className="font-normal text-ink-500"> / {svc.unit}</span> : null}
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => onAdd(svc)}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-brand-200 bg-white px-3 text-xs font-semibold text-brand-700 shadow-xs transition hover:border-brand-600 hover:bg-brand-600 hover:text-white disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{t("cart_addon_btn", "เพิ่ม")}</span>
              </button>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

const APPOINTMENTS_STORAGE_KEY = "envyz:cart_item_appointments";
const BOOK_LATER_STORAGE_KEY = "envyz:cart_item_book_later";

function isSlotPast(datetime, nowMs = Date.now()) {
  if (!datetime) return false;
  const ts = new Date(String(datetime).replace(" ", "T")).getTime();
  return Number.isFinite(ts) && ts <= nowMs;
}

function loadSessionMap(storageKey) {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveSessionMap(storageKey, data) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

const ShoppingCartSystem = () => {
  const { t } = useTranslation();
  const cart = useCartStore((s) => s.cart);
  const shopNames = useCartStore((s) => s.shopNames);
  const loading = useCartStore((s) => s.loading);
  const storeError = useCartStore((s) => s.error);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const addItem = useCartStore((s) => s.addItem);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const clear = useCartStore((s) => s.clear);

  const [mounted, setMounted] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [busyItemId, setBusyItemId] = useState(null);
  const [checkingOut, setCheckingOut] = useState(null); // cartId
  const [errors, setErrors] = useState({}); // { [cartId]: message }
  const [fulfillment, setFulfillment] = useState({}); // { [cartId]: { addressId } } — สินค้าจัดส่งเสมอ
  const [addressesByShop, setAddressesByShop] = useState({});
  const [loadingAddresses, setLoadingAddresses] = useState({});
  const [payMethods, setPayMethods] = useState({}); // { [cartId]: "promptpay" | "wallet" }
  const [pointsByShop, setPointsByShop] = useState({}); // { [shopId]: pointsData }
  const [loadingPoints, setLoadingPoints] = useState({});
  const [redeemState, setRedeemState] = useState({}); // { [cartId]: { enabled: bool, customPoints: number|null } }
  const [suggestionsByShop, setSuggestionsByShop] = useState({}); // { [shopId]: Service[] }
  const { balance: walletBalance, loading: walletLoading, reload: reloadWallet } = useWallet();
  const [alert, setAlert] = useState({ isOpen: false, action: null, payload: null, title: "", message: "" });
  const [itemAppointments, setItemAppointments] = useState(() => loadSessionMap(APPOINTMENTS_STORAGE_KEY));
  const [bookLaterItems, setBookLaterItems] = useState(() => loadSessionMap(BOOK_LATER_STORAGE_KEY));
  const [bookingModalTarget, setBookingModalTarget] = useState(null);
  const [mockCouponsOn, setMockCouponsOn] = useState(false);
  const [couponInputs, setCouponInputs] = useState({}); // { [cartId]: string }
  const [appliedCoupons, setAppliedCoupons] = useState({}); // { [cartId]: { coupon, discount } }
  const [couponErrors, setCouponErrors] = useState({}); // { [cartId]: string }

  useEffect(() => {
    setMockCouponsOn(isQaMockEnabled());
  }, []);

  const applyCartCoupon = (cartId, codeRaw, subtotal) => {
    const res = validateMockCoupon(codeRaw, subtotal);
    if (!res.ok) {
      setCouponErrors((e) => ({ ...e, [cartId]: res.message }));
      setAppliedCoupons((a) => {
        const next = { ...a };
        delete next[cartId];
        return next;
      });
      return;
    }
    setCouponErrors((e) => ({ ...e, [cartId]: "" }));
    setCouponInputs((p) => ({ ...p, [cartId]: res.coupon.code }));
    setAppliedCoupons((a) => ({ ...a, [cartId]: res }));
  };

  const clearCartCoupon = (cartId) => {
    setCouponInputs((p) => ({ ...p, [cartId]: "" }));
    setCouponErrors((e) => ({ ...e, [cartId]: "" }));
    setAppliedCoupons((a) => {
      const next = { ...a };
      delete next[cartId];
      return next;
    });
  };

  const setBookLater = (itemId, value) => {
    if (!itemId) return;
    setBookLaterItems((prev) => {
      const next = { ...prev };
      if (value) next[itemId] = true;
      else delete next[itemId];
      saveSessionMap(BOOK_LATER_STORAGE_KEY, next);
      return next;
    });
  };

  const updateAppointment = (appt) => {
    if (!appt?.itemId) return;
    setBookLater(appt.itemId, false);
    setItemAppointments((prev) => {
      const next = { ...prev, [appt.itemId]: appt };
      saveSessionMap(APPOINTMENTS_STORAGE_KEY, next);
      return next;
    });
  };

  const removeAppointment = (itemId) => {
    setItemAppointments((prev) => {
      const next = { ...prev };
      delete next[itemId];
      saveSessionMap(APPOINTMENTS_STORAGE_KEY, next);
      return next;
    });
    setBookLater(itemId, true);
  };

  const openBookingModal = (c, item) => {
    setBookingModalTarget({
      shopId: c.clinic_shop_id,
      shopName: shopName(c.clinic_shop_id),
      item,
      currentAppointment: itemAppointments[item.id] || null,
    });
  };

  useEffect(() => {
    setMounted(true);
    const logged = isLoggedIn();
    setLoggedIn(logged);
    fetchCart(); // ยังไม่ล็อกอิน = ตะกร้าในเครื่อง (2026-10-12)
  }, [fetchCart]);

  const shopName = (shopId) => shopNames[shopId] || `${t("cart_shop_fallback", "คลินิก")} #${shopId}`;

  const setCartFulfillment = (cartId, patch) =>
    setFulfillment((f) => ({ ...f, [cartId]: { ...f[cartId], ...patch } }));

  const setCartRedeem = (cartId, patch) =>
    setRedeemState((r) => ({ ...r, [cartId]: { ...(r[cartId] || {}), ...patch } }));

  const requestedPointsShops = useRef(new Set());
  const loadShopPoints = (shopId, force = false) => {
    if (!shopId || !isLoggedIn()) return;
    if (!force && requestedPointsShops.current.has(shopId)) return;
    requestedPointsShops.current.add(shopId);
    setLoadingPoints((s) => ({ ...s, [shopId]: true }));
    api
      .getMyPoints(shopId)
      .then((d) => setPointsByShop((s) => ({ ...s, [shopId]: d })))
      .catch(() => setPointsByShop((s) => ({ ...s, [shopId]: null })))
      .finally(() => setLoadingPoints((s) => ({ ...s, [shopId]: false })));
  };

  const requestedSuggestionShops = useRef(new Set());
  const loadShopSuggestions = (shopId) => {
    if (!shopId || requestedSuggestionShops.current.has(shopId)) return;
    requestedSuggestionShops.current.add(shopId);
    api
      .getShopServices(shopId, { per_page: 20 })
      .then((data) => {
        const list = (data?.result_data || [])
          .map(catalogToService)
          .filter((s) => s.productOnlineId);
        setSuggestionsByShop((s) => ({ ...s, [shopId]: list }));
      })
      .catch(() => {
        /* best-effort สำหรับสินค้าแนะนำเพิ่มเติม */
      });
  };

  // โหลดที่อยู่จัดส่งของลูกค้าในคลินิกนั้น แล้วเลือกที่อยู่หลักไว้ให้ (ที่อยู่เป็นของลูกค้าต่อคลินิก)
  const requestedShops = useRef(new Set());
  const loadAddresses = (c, force = false) => {
    const shopId = c.clinic_shop_id;
    if (!force && requestedShops.current.has(shopId)) return;
    requestedShops.current.add(shopId);
    setLoadingAddresses((s) => ({ ...s, [shopId]: true }));
    api
      .listMyAddresses(shopId)
      .then((rows) => {
        const list = rows || [];
        setAddressesByShop((s) => ({ ...s, [shopId]: list }));
        const def = list.find((a) => a.is_default === 1) || list[0];
        setFulfillment((f) => {
          const cur = f[c.id]?.addressId;
          const keep = cur && list.some((a) => a.id === cur);
          return { ...f, [c.id]: { ...f[c.id], addressId: keep ? cur : def?.id } };
        });
      })
      .catch(() => setAddressesByShop((s) => ({ ...s, [shopId]: [] })))
      .finally(() => setLoadingAddresses((s) => ({ ...s, [shopId]: false })));
  };

  const run = async (itemId, fn) => {
    setBusyItemId(itemId);
    try {
      await fn();
    } catch {
      /* store.error แสดงให้แล้ว */
    } finally {
      setBusyItemId(null);
    }
  };

  const onChangeQty = (item, delta) => {
    const qty = item.qty + delta;
    if (qty <= 0) return askRemove(item);
    run(item.id, () => updateQty(item.id, qty));
  };

  const askRemove = (item) =>
    setAlert({
      isOpen: true,
      action: "remove",
      payload: item,
      title: t("cart_remove_title", "ลบรายการ"),
      message: t("cart_remove_msg", "คุณต้องการลบรายการนี้ออกจากตะกร้าใช่หรือไม่"),
    });

  const askClear = (c) =>
    setAlert({
      isOpen: true,
      action: "clear",
      payload: c,
      title: t("cart_clear_title", "ล้างตะกร้า"),
      message: t("cart_clear_msg", "คุณต้องการลบรายการทั้งหมดของคลินิกนี้ใช่หรือไม่"),
    });

  const onConfirmAction = () => {
    const { action, payload } = alert;
    setAlert((a) => ({ ...a, isOpen: false }));
    if (action === "remove") run(payload.id, () => removeItem(payload.id));
    if (action === "clear") run(`cart-${payload.id}`, () => clear(payload.id));
  };

  const onCheckout = async (c) => {
    // ตะกร้าในเครื่อง → ล็อกอินก่อน แล้วระบบรวมเข้าบัญชีให้เอง (cartStore)
    if (c.guest || !isLoggedIn()) {
      redirectToLogin("/cart");
      return;
    }
    setErrors((e) => ({ ...e, [c.id]: null }));
    const expiredItem = (c.items || []).find((it) => {
      const appt = itemAppointments[it.id];
      return it.pdo_type_id !== 3 && appt?.slot && isSlotPast(appt.slot, Date.now());
    });
    if (expiredItem) {
      setErrors((e) => ({
        ...e,
        [c.id]: t(
          "cart_slot_past_error",
          "มีรายการที่วันเวลานัดหมายผ่านไปแล้ว กรุณาเลือกเวลานัดหมายใหม่หรือกดเลือกภายหลัง"
        ),
      }));
      return;
    }
    const payload = {};
    if (hasPhysicalProduct(c)) {
      // สินค้าต้องจัดส่งเสมอ — ไม่มีตัวเลือกรับที่คลินิก
      const addressId = fulfillment[c.id]?.addressId;
      if (!addressId) {
        setErrors((e) => ({ ...e, [c.id]: t("cart_choose_address", "กรุณาเลือกที่อยู่จัดส่ง") }));
        return;
      }
      payload.fulfillment_method = "delivery";
      payload.shipping_address_id = addressId;
    }
    setCheckingOut(c.id);
    try {
      const total = cartTotal(c);
      const rState = redeemState[c.id] || {};
      const pInfo = calcPointsRedemption(pointsByShop[c.clinic_shop_id], total, !!rState.enabled, rState.customPoints);
      if (pInfo.pointsToUse > 0) {
        payload.use_points = pInfo.pointsToUse;
        payload.points_discount = pInfo.discountBaht;
      }
      const paidFullyByPoints = !!rState.enabled && pInfo.pointsToUse > 0 && pInfo.netAmount === 0;
      const useWalletPay = !paidFullyByPoints && payMethods[c.id] === "wallet";
      if (useWalletPay) payload.payment_method = "wallet";
      const order = await api.checkoutCart(c.id, withAffiliateRef(payload)); // ref นักแนะนำ (2026-10-13)
      const extra = {
        kind: "cart",
        cart_id: c.id,
        shop_id: c.clinic_shop_id,
        shop_name: shopName(c.clinic_shop_id),
        original_amount: total,
        points_used: pInfo.pointsToUse,
        points_discount: pInfo.discountBaht,
        points_remaining: pInfo.remainingPoints,
        net_amount: pInfo.netAmount,
        paid_by_points: paidFullyByPoints,
      };
      if (useWalletPay || paidFullyByPoints) {
        if (pInfo.pointsToUse > 0) {
          const firstAppt = (c.items || []).map((it) => itemAppointments[it.id]).find(Boolean);
          const itemNames = (c.items || []).map((it) => it.name_snapshot).filter(Boolean).join(", ");
          recordClinicPointsUsage({
            shopId: c.clinic_shop_id,
            points: pInfo.pointsToUse,
            discount: pInfo.discountBaht,
            refno: order.refno,
            comment: `${t("wallet_use_clinic_points", "สามารถใช้แต้มสะสมของคลินิกเป็นส่วนลดได้")} (${itemNames || shopName(c.clinic_shop_id)})`,
            orderMeta: {
              refno: order.refno,
              order_type: firstAppt?.slot ? "booking" : "cart",
              shop_id: Number(c.clinic_shop_id),
              shop_name: shopName(c.clinic_shop_id),
              service_name: itemNames || shopName(c.clinic_shop_id),
              items: (c.items || []).map((it) => ({
                name_snapshot: it.name_snapshot,
                qty: it.qty,
                price_snapshot: it.price_snapshot,
              })),
              datetime: firstAppt?.slot || new Date().toISOString(),
              doctor_name: firstAppt?.doctorName || "",
              amount: pInfo.netAmount,
              original_amount: total,
              points_used: pInfo.pointsToUse,
              points_discount: pInfo.discountBaht,
              order_status: "paid",
              status: "paid",
              payment_method: paidFullyByPoints ? "points" : "wallet",
              appointment_id: firstAppt?.slot ? order.refno : null,
              ap_status_id: firstAppt?.slot ? 2 : 0,
              ap_confirm: 0,
              created_at: new Date().toISOString(),
            },
          });
        }
        // จ่ายแล้ว (wallet หรือ แต้มเต็มจำนวน) — ตะกร้าถูกปิด ดึงตะกร้าใหม่ แล้วไปหน้าแสดงผล
        if (useWalletPay) notifyWalletChanged();
        await useCartStore.getState()._fetchCart();
        const sessionOrder = paidFullyByPoints ? { ...order, status: "paid", amount: 0 } : order;
        const sessionExtra = paidFullyByPoints ? { ...extra, status: "paid" } : extra;
        saveOrderSession(sessionOrder, sessionExtra);
        window.location.href = `/cart/payment?refno=${encodeURIComponent(order.refno)}${useWalletPay ? "&paid=wallet" : ""}`;
      } else {
        goToPayment(order, { ...extra, pay_method: payMethods[c.id] });
      }
    } catch (err) {
      if (err.code === "no_token") {
        redirectToLogin("/cart");
        return;
      }
      const msg =
        err.code === "shipping_required"
          ? err.message || t("cart_shipping_required", "สินค้าต้องจัดส่ง กรุณาเลือกที่อยู่จัดส่ง")
          : err.message;
      setErrors((e) => ({ ...e, [c.id]: msg }));
      if (err.code === "shipping_required") loadAddresses(c, true);
      if (err.code === "insufficient_balance") reloadWallet();
      setCheckingOut(null);
    }
  };

  const carts = (cart || []).filter((c) => c.items && c.items.length > 0);
  const totalItems = carts.reduce((sum, c) => sum + c.items.length, 0);
  const grandTotal = carts.reduce((sum, c) => sum + cartTotal(c), 0);

  // ตะกร้าที่มีสินค้า (ล็อกอินแล้ว) → โหลดที่อยู่จัดส่งทันที ไม่ต้องรอให้ลูกค้ากดเลือกวิธีรับ
  const physicalKey = carts
    .filter((c) => !c.guest && hasPhysicalProduct(c))
    .map((c) => `${c.id}:${c.clinic_shop_id}`)
    .join(",");
  useEffect(() => {
    if (!physicalKey || !isLoggedIn()) return;
    carts.filter((c) => !c.guest && hasPhysicalProduct(c)).forEach((c) => loadAddresses(c));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [physicalKey]);

  const shopsKey = carts
    .filter((c) => !c.guest && c.clinic_shop_id)
    .map((c) => c.clinic_shop_id)
    .join(",");
  useEffect(() => {
    if (!shopsKey || !isLoggedIn()) return;
    carts.filter((c) => !c.guest && c.clinic_shop_id).forEach((c) => loadShopPoints(c.clinic_shop_id));
    const onPoints = () => {
      carts.filter((c) => !c.guest && c.clinic_shop_id).forEach((c) => loadShopPoints(c.clinic_shop_id, true));
    };
    window.addEventListener(POINTS_EVENT, onPoints);
    return () => window.removeEventListener(POINTS_EVENT, onPoints);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shopsKey]);

  const allShopsKey = carts
    .filter((c) => c.clinic_shop_id)
    .map((c) => c.clinic_shop_id)
    .join(",");
  useEffect(() => {
    if (!allShopsKey) return;
    carts.filter((c) => c.clinic_shop_id).forEach((c) => loadShopSuggestions(c.clinic_shop_id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allShopsKey]);

  if (!mounted || (loading && carts.length === 0)) {
    return (
      <Container className="py-8 sm:py-10">
        <Skeleton className="mb-3 h-8 w-48" />
        <Skeleton className="mb-8 h-4 w-72" />
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <Card className="space-y-5 p-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex gap-4">
                <Skeleton className="h-20 w-20 shrink-0 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              </div>
            ))}
          </Card>
          <Skeleton className="h-64 rounded-card" />
        </div>
      </Container>
    );
  }

  if (carts.length === 0) {
    return (
      <Container className="py-8 sm:py-10">
        <PageHeader title={t("cart_title", "ตะกร้าสินค้า")} />
        <EmptyState
          icon={ShoppingBasket}
          title={t("cart_empty_title", "ตะกร้ายังว่างอยู่")}
          description={storeError || t("cart_empty_msg", "เลือกคอร์สหรือบริการจากคลินิกที่คุณสนใจ แล้วเพิ่มลงตะกร้าเพื่อชำระทีเดียว")}
          action={
            <Button size="lg" href="/service">
              {t("cart_start_shopping", "ดูบริการทั้งหมด")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          }
        />
      </Container>
    );
  }

  return (
    <Container className="py-4 pb-24 sm:py-10 sm:pb-10">
      <PageHeader
        title={t("cart_title", "ตะกร้าสินค้า")}
        subtitle={
          carts.length > 1
            ? t("cart_multi_clinic_hint", "มีรายการจาก {{count}} คลินิก ระบบจะให้ชำระแยกทีละคลินิก", { count: carts.length })
            : t("cart_per_clinic_note", "ตรวจสอบรายการ เลือกวิธีชำระ แล้วกดชำระเงินได้เลย")
        }
        action={
          <div className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-2xl bg-white px-3.5 py-2 text-xs shadow-[var(--shadow-card)] ring-1 ring-ink-900/5 sm:w-auto sm:justify-start sm:px-4 sm:py-2.5 sm:text-sm">
            <span className="text-ink-500">
              {t("cart_items_count", "{{count}} รายการ", { count: totalItems })}
            </span>
            <span className="h-4 w-px bg-ink-300" aria-hidden="true" />
            <span className="text-ink-500">{t("cart_grand_total", "ยอดรวมทั้งหมด")}</span>
            <Price value={grandTotal} className="text-sm sm:text-base" />
          </div>
        }
      />
      {storeError ? (
        <p role="alert" className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">
          {storeError}
        </p>
      ) : null}
      {loggedIn ? <CartPushOptInBanner /> : null}

      <div className="space-y-10">
        {carts.map((c) => {
          const total = cartTotal(c);
          const choice = fulfillment[c.id] || {};
          const addresses = addressesByShop[c.clinic_shop_id];
          const physical = !c.guest && hasPhysicalProduct(c);
          const rState = redeemState[c.id] || {};
          const pInfo = calcPointsRedemption(pointsByShop[c.clinic_shop_id], total, !c.guest && !!rState.enabled, rState.customPoints);
          const couponApplied = mockCouponsOn ? appliedCoupons[c.id] : null;
          const couponDiscount = couponApplied ? Math.min(Number(couponApplied.discount || 0), pInfo.netAmount) : 0;
          const netTotal = pInfo.netAmount;
          const previewNetTotal = Math.max(0, netTotal - couponDiscount);
          const paidFullyByPoints = !c.guest && !!rState.enabled && pInfo.pointsToUse > 0 && netTotal === 0;
          const inCartPids = new Set((c.items || []).map((it) => Number(it.product_online_id)));
          const suggestions = (suggestionsByShop[c.clinic_shop_id] || [])
            .filter((s) => !inCartPids.has(Number(s.productOnlineId)))
            .slice(0, 4);
          return (
            <section key={c.id} aria-label={shopName(c.clinic_shop_id)} className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
              {/* รายการของคลินิกนี้ + สินค้าแนะนำเพิ่ม */}
              <div className="min-w-0 space-y-4">
              <Card className="overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b border-ink-900/5 px-5 py-4">
                  <a
                    href={`/clinicdetail/${c.clinic_shop_id}`}
                    className="flex min-w-0 flex-1 items-center gap-3 font-semibold text-ink-900 hover:text-brand-700"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <Store className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="truncate">{shopName(c.clinic_shop_id)}</span>
                  </a>
                  <button
                    type="button"
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm text-ink-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    disabled={busyItemId === `cart-${c.id}`}
                    onClick={() => askClear(c)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    {t("cart_clear_action", "ล้างตะกร้า")}
                  </button>
                </div>

                <ul className="divide-y divide-ink-900/5">
                  {c.items.map((item) => {
                    const busy = busyItemId === item.id;
                    const isService = item.pdo_type_id !== 3;
                    const appt = itemAppointments[item.id];
                    const isBookLater = !appt && !!bookLaterItems[item.id];
                    const itemOriginal = Number(item.original_price_snapshot || 0);
                    const itemPrice = Number(item.price_snapshot || 0);
                    const itemHasOriginal = itemOriginal > itemPrice && itemPrice > 0;
                    const itemDiscountPct = Number(item.discount_percent || 0);
                    const itemHasDiscount = itemHasOriginal || itemDiscountPct > 0;
                    return (
                      <li key={item.id} className="px-5 py-4">
                        <div className="flex gap-4">
                          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-surface sm:h-24 sm:w-24">
                            {item.image_snapshot ? (
                              <img
                                src={item.image_snapshot}
                                alt={item.name_snapshot || ""}
                                className="h-full w-full object-cover"
                                loading="lazy"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-ink-300">
                                <ImageOff className="h-7 w-7" aria-hidden="true" />
                              </div>
                            )}
                          </div>
                          <div className="flex min-w-0 flex-1 flex-col">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="line-clamp-2 text-sm font-medium text-ink-900 sm:text-base">{item.name_snapshot}</h3>
                              <button
                                type="button"
                                disabled={busy}
                                className="-mr-2 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                onClick={() => askRemove(item)}
                                aria-label={t("cart_remove_title", "ลบรายการ")}
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-sm">
                              <span className={cx("tabular-nums", itemHasDiscount ? "font-semibold text-coral-500" : "text-ink-500")}>
                                {baht(itemPrice)}
                              </span>
                              {itemHasOriginal ? (
                                <span className="text-xs tabular-nums text-ink-400 line-through">{baht(itemOriginal)}</span>
                              ) : null}
                              {itemDiscountPct > 0 ? (
                                <span className="rounded-full bg-coral-500 px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums text-white">
                                  -{itemDiscountPct}%
                                </span>
                              ) : null}
                              {item.unit_snapshot ? <span className="text-ink-500">/ {item.unit_snapshot}</span> : null}
                            </div>
                            <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                              <div className="inline-flex items-center rounded-full border border-ink-300/80 bg-white p-0.5">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => onChangeQty(item, -1)}
                                  className="flex h-9 w-9 items-center justify-center rounded-full text-ink-700 transition hover:bg-brand-50 hover:text-brand-700 disabled:opacity-50"
                                  aria-label={t("cart_decrease", "ลดจำนวน")}
                                >
                                  <Minus className="h-4 w-4" aria-hidden="true" />
                                </button>
                                <span className="min-w-9 text-center text-sm font-medium text-ink-900" aria-live="polite">
                                  {busy ? <Loader2 className="mx-auto h-4 w-4 animate-spin text-brand-600" /> : item.qty}
                                </span>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => onChangeQty(item, 1)}
                                  className="flex h-9 w-9 items-center justify-center rounded-full text-ink-700 transition hover:bg-brand-50 hover:text-brand-700 disabled:opacity-50"
                                  aria-label={t("cart_increase", "เพิ่มจำนวน")}
                                >
                                  <Plus className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                              <div className="flex flex-wrap items-baseline justify-end gap-1.5">
                                {itemHasOriginal ? (
                                  <span className="text-xs tabular-nums text-ink-400 line-through">
                                    {baht(itemOriginal * item.qty)}
                                  </span>
                                ) : null}
                                <Price value={itemPrice * item.qty} className={cx("text-base", itemHasDiscount && "text-coral-500")} />
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* นัดหมายล่วงหน้า (เฉพาะบริการและคอร์ส - pdo_type_id !== 3) */}
                        {isService ? (
                          <div className="mt-3.5 pt-3 border-t border-ink-900/5">
                            {appt ? (
                              <div className="rounded-2xl border border-brand-200/90 bg-gradient-to-r from-brand-50/70 to-emerald-50/30 p-3 sm:p-3.5 text-xs shadow-xs">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white shadow-xs">
                                      <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                    </span>
                                    <span className="font-semibold text-ink-900">
                                      {item.qty > 1
                                        ? t("cart_first_visit_scheduled", "นัดหมายเข้ารับบริการครั้งแรก")
                                        : t("cart_scheduled_appointment", "นัดหมายเข้ารับบริการ")}
                                    </span>
                                    <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-semibold text-brand-800">
                                      {t("cart_scheduled_badge", "ระบุแล้ว")}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openBookingModal(c, item)}
                                      className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-brand-700 shadow-xs ring-1 ring-ink-900/5 hover:bg-brand-50 hover:text-brand-800 transition"
                                    >
                                      {t("cart_edit_btn", "แก้ไข")}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeAppointment(item.id)}
                                      className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-ink-500 shadow-xs ring-1 ring-ink-900/5 hover:bg-red-50 hover:text-red-600 transition"
                                      title={t("cart_clear_appointment_tip", "ยกเลิกการนัดหมายเพื่อไปเลือกภายหลัง")}
                                    >
                                      {t("cart_book_later_btn", "เลือกภายหลัง")}
                                    </button>
                                  </div>
                                </div>

                                <div className="mt-2.5 grid grid-cols-1 gap-2 pt-2 border-t border-brand-100/60 sm:grid-cols-2 lg:grid-cols-4">
                                  <div className="flex items-center gap-1.5 text-ink-700 min-w-0">
                                    <User className="h-3.5 w-3.5 text-brand-600 shrink-0" aria-hidden="true" />
                                    <span className="truncate font-medium text-ink-900" title={appt.forLabel || t("booking_for_self", "ตัวเอง")}>
                                      {appt.forLabel || t("booking_for_self", "ตัวเอง")}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-ink-700">
                                    <Calendar className="h-3.5 w-3.5 text-brand-600 shrink-0" aria-hidden="true" />
                                    <span className="font-medium text-ink-900">{appt.dateFormatted || appt.dateIso}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-ink-700">
                                    <Clock className="h-3.5 w-3.5 text-brand-600 shrink-0" aria-hidden="true" />
                                    <span className="font-medium text-ink-900">{appt.slotTime || (appt.slot ? appt.slot.slice(11, 16) : "")} น.</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-ink-700 min-w-0">
                                    <Stethoscope className="h-3.5 w-3.5 text-brand-600 shrink-0" aria-hidden="true" />
                                    <span className="truncate font-medium text-ink-900" title={appt.doctorName}>
                                      {appt.doctorName || t("booking_doctor_any", "ให้คลินิกเลือกให้")}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ) : isBookLater ? (
                              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-ink-900/10 bg-surface/80 px-3.5 py-2.5">
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-200/80 text-ink-600">
                                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                  </span>
                                  <div className="min-w-0 leading-tight">
                                    <p className="text-xs font-medium text-ink-800">
                                      {t("cart_book_later_confirmed", "เลือกวันทีหลังแล้ว")}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-ink-500">
                                      {t("cart_book_later_confirmed_sub", "สามารถนัดหมายวันเวลาภายหลังชำระเงินได้")}
                                    </p>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openBookingModal(c, item)}
                                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-ink-300/80 bg-white px-3 py-1.5 text-xs font-medium text-ink-700 transition hover:border-brand-400 hover:bg-brand-50/40 hover:text-brand-700 active:scale-95"
                                >
                                  <Calendar className="h-3.5 w-3.5 text-ink-500" aria-hidden="true" />
                                  <span>{t("cart_book_appointment_btn", "ระบุวันเวลานัดหมาย")}</span>
                                </button>
                              </div>
                            ) : (
                              <div className="flex flex-col gap-2 rounded-2xl border border-amber-200/90 bg-amber-50/85 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-2.5 sm:px-3.5 sm:py-2.5">
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 ring-1 ring-amber-200/80">
                                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                  </span>
                                  <div className="min-w-0 leading-tight">
                                    <p className="text-xs font-semibold text-amber-900">
                                      {t("cart_book_unscheduled_title", "ยังไม่ระบุวันเวลานัดหมาย")}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-amber-800/90">
                                      {t("cart_book_optional_sub", "คุณสามารถเลือกวันจองทีหลังได้")}
                                    </p>
                                  </div>
                                </div>
                                <div className="grid w-full grid-cols-2 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setBookLater(item.id, true)}
                                    className="inline-flex shrink-0 items-center justify-center gap-1 rounded-full border border-amber-300/90 bg-white px-2.5 py-1.5 text-[11px] font-medium text-amber-900 transition hover:bg-amber-100/70 active:scale-95 sm:gap-1.5 sm:px-3 sm:text-xs"
                                  >
                                    <Clock className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
                                    <span className="truncate">{t("cart_book_later_action", "เลือกวันทีหลัง")}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openBookingModal(c, item)}
                                    className="inline-flex shrink-0 items-center justify-center gap-1 rounded-full border border-ink-300/80 bg-white px-2.5 py-1.5 text-[11px] font-medium text-ink-700 transition hover:border-brand-400 hover:bg-brand-50/40 hover:text-brand-700 active:scale-95 sm:gap-1.5 sm:px-3 sm:text-xs"
                                  >
                                    <Calendar className="h-3.5 w-3.5 shrink-0 text-ink-500" aria-hidden="true" />
                                    <span className="truncate">{t("cart_book_appointment_btn", "ระบุวันเวลานัดหมาย")}</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </Card>
              <ClinicAddOnSuggestions
                items={suggestions}
                busyItemId={busyItemId}
                onAdd={(svc) =>
                  run(`addon-${svc.productOnlineId}`, async () => {
                    await addItem(svc.productOnlineId, 1);
                    showToast({ message: t("catalog_addedToCart", "เพิ่มลงตะกร้าแล้ว"), tone: "success" });
                  })
                }
                t={t}
              />
              </div>

              {/* สรุป + ชำระเงินคลินิกนี้ */}
              <Card id={`cart-summary-${c.id}`} className="scroll-mt-24 p-4 sm:p-5 lg:sticky lg:top-24">
                <h2 className="text-base font-semibold text-ink-900">{t("cart_summary_title", "สรุปคำสั่งซื้อ")}</h2>
                <p className="mt-0.5 truncate text-sm text-ink-500">{shopName(c.clinic_shop_id)}</p>

                <dl className="mt-4 space-y-2 text-sm">
                  {c.items.map((item) => {
                    const isService = item.pdo_type_id !== 3;
                    const appt = itemAppointments[item.id];
                    const isBookLater = !appt && !!bookLaterItems[item.id];
                    const sumOriginal = Number(item.original_price_snapshot || 0);
                    const sumPrice = Number(item.price_snapshot || 0);
                    const sumHasOriginal = sumOriginal > sumPrice && sumPrice > 0;
                    const sumDiscountPct = Number(item.discount_percent || 0);
                    const sumHasDiscount = sumHasOriginal || sumDiscountPct > 0;
                    return (
                      <div key={item.id} className="flex justify-between gap-3">
                        <dt className="min-w-0 truncate text-ink-700">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate">{item.name_snapshot}</span>
                            <span className="text-ink-500">× {item.qty}</span>
                            {sumDiscountPct > 0 ? (
                              <span className="rounded-full bg-coral-500 px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums text-white">
                                -{sumDiscountPct}%
                              </span>
                            ) : null}
                          </div>
                          {appt ? (
                            <span className="mt-0.5 flex flex-wrap items-center gap-1 text-xs font-medium text-brand-700">
                              <span>👤 {appt.forLabel || t("booking_for_self", "ตัวเอง")}</span>
                              <span>·</span>
                              <span>📅 {appt.dateFormatted || appt.dateIso}</span>
                              <span>·</span>
                              <span>⏰ {appt.slotTime} น.</span>
                            </span>
                          ) : isService && isBookLater ? (
                            <span className="mt-1 inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-ink-600">
                              {t("cart_book_later_action", "เลือกวันทีหลัง")}
                            </span>
                          ) : isService ? (
                            <span className="mt-1 inline-flex items-center rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200/80">
                              {t("cart_summary_book_later", "ยังไม่ระบุวันนัด · เลือกวันจองทีหลังได้")}
                            </span>
                          ) : null}
                        </dt>
                        <dd className="shrink-0 text-right tabular-nums">
                          <span className={cx(sumHasDiscount ? "font-semibold text-coral-500" : "text-ink-900")}>
                            {baht(sumPrice * item.qty)}
                          </span>
                          {sumHasOriginal ? (
                            <span className="block text-xs text-ink-400 line-through">{baht(sumOriginal * item.qty)}</span>
                          ) : null}
                        </dd>
                      </div>
                    );
                  })}
                  {pInfo.discountBaht > 0 ? (
                    <div className="flex justify-between gap-3 border-t border-dashed border-ink-300 pt-2 text-xs font-medium text-brand-700">
                      <dt>
                        {t("wallet_points_discount_label", "ส่วนลดจากแต้มสะสม")} ({pInfo.pointsToUse.toLocaleString()} {t("profile2_point_unit", "แต้ม")})
                      </dt>
                      <dd className="shrink-0 tabular-nums">−{baht(pInfo.discountBaht)}</dd>
                    </div>
                  ) : null}
                  <div className={cx("flex items-baseline justify-between pt-3", !pInfo.discountBaht && "border-t border-dashed border-ink-300")}>
                    <dt className="font-medium text-ink-900">{t("cart_shop_total", "ยอดชำระคลินิกนี้")}</dt>
                    <dd>
                      <Price value={netTotal} className="text-xl" />
                    </dd>
                  </div>
                </dl>

                {/* วิธีรับสินค้า (เฉพาะตะกร้าที่มีสินค้าจริง) — จัดส่งเสมอ ต้องเลือกที่อยู่ (2026-10-13) */}
                {physical ? (
                  <fieldset className="mt-5">
                    <legend className="mb-2 text-sm font-medium text-ink-700">
                      {t("cart_fulfillment_title", "วิธีรับสินค้า")}
                    </legend>
                    <div className="flex items-center gap-2 rounded-2xl border border-brand-500 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800">
                      <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {t("cart_fulfillment_ship", "จัดส่งตามที่อยู่")}
                    </div>
                    <p className="mt-1.5 text-xs text-ink-500">
                      {t("cart_ship_only_note", "สินค้าจัดส่งตามที่อยู่เท่านั้น ไม่มีบริการรับที่คลินิก")}
                    </p>
                    <p className="mb-2 mt-4 text-sm font-medium text-ink-700">
                      {t("cart_shipping_address", "ที่อยู่จัดส่ง")} <span className="text-red-600">*</span>
                    </p>
                    {loadingAddresses[c.clinic_shop_id] || addresses === undefined ? (
                      <Skeleton className="h-16 rounded-2xl" />
                    ) : !addresses.length ? (
                      <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50 px-4 py-4 text-sm">
                        <p className="flex items-start gap-2 text-amber-900">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          {t("cart_no_address_prompt", "คุณยังไม่มีที่อยู่จัดส่งสำหรับคลินิกนี้ กรุณาเพิ่มที่อยู่ก่อนชำระเงิน")}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <Button size="sm" href="/profile/account?tab=addresses">
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            {t("cart_add_address_btn", "เพิ่มที่อยู่จัดส่ง")}
                          </Button>
                          <button
                            type="button"
                            onClick={() => loadAddresses(c, true)}
                            className="h-9 rounded-full px-3 text-sm font-medium text-brand-700 hover:bg-brand-50"
                          >
                            {t("cart_reload_address", "โหลดที่อยู่อีกครั้ง")}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2" role="radiogroup" aria-label={t("cart_shipping_address", "ที่อยู่จัดส่ง")}>
                        {addresses.map((addr) => {
                          const active = choice.addressId === addr.id;
                          return (
                            <label
                              key={addr.id}
                              className={cx(
                                "flex cursor-pointer items-start gap-3 rounded-2xl border p-3 text-sm transition",
                                active ? "border-brand-500 bg-brand-50/60" : "border-ink-300/70 hover:border-brand-300"
                              )}
                            >
                              <input
                                type="radio"
                                name={`addr-${c.id}`}
                                className="mt-1 accent-brand-600"
                                checked={active}
                                onChange={() => setCartFulfillment(c.id, { addressId: addr.id })}
                              />
                              <span className="min-w-0 text-ink-700">
                                <span className="font-medium text-ink-900">{addr.receiver_name}</span>
                                {addr.receiver_tel ? ` · ${addr.receiver_tel}` : ""}
                                <span className="mt-0.5 block text-ink-500">
                                  {[addr.address, addr.district, addr.amphoe, addr.province, addr.zipcode]
                                    .filter(Boolean)
                                    .join(" ")}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                        <a href="/profile/account?tab=addresses" className="inline-block pt-1 text-sm font-medium text-brand-700 hover:underline">
                          {t("cart_manage_address", "จัดการที่อยู่จัดส่ง")}
                        </a>
                      </div>
                    )}
                  </fieldset>
                ) : null}

                {c.guest ? (
                  <p className="mt-5 flex items-start gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800">
                    <LogIn className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    {t("cart_guest_note", "รายการนี้เก็บไว้ในเครื่องของคุณ เข้าสู่ระบบเพื่อชำระเงิน ระบบจะย้ายรายการเข้าบัญชีให้อัตโนมัติ")}
                  </p>
                ) : (
                  <>
                    {mockCouponsOn && (
                      <div className="mt-5 rounded-2xl border border-dashed border-coral-500/40 bg-brand-50/40 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-900">
                            <Ticket className="h-3.5 w-3.5 text-coral-500" aria-hidden="true" />
                            {t("cart_promoCodeTitle", "โค้ดส่วนลด (Preview)")}
                          </span>
                          {couponApplied && (
                            <button
                              type="button"
                              onClick={() => clearCartCoupon(c.id)}
                              className="text-[11px] font-medium text-red-600 hover:underline"
                            >
                              {t("cart_removeCoupon", "ยกเลิกโค้ด")}
                            </button>
                          )}
                        </div>
                        <div className="mt-2 flex gap-2">
                          <input
                            type="text"
                            value={couponInputs[c.id] || ""}
                            onChange={(e) => setCouponInputs((p) => ({ ...p, [c.id]: e.target.value.toUpperCase() }))}
                            placeholder="ENVYZ200 / WELCOME10"
                            className="h-9 min-w-0 flex-1 rounded-full border border-slate-200 bg-white px-3 text-xs font-mono text-ink-900 outline-none focus:border-brand-400"
                          />
                          <button
                            type="button"
                            onClick={() => applyCartCoupon(c.id, couponInputs[c.id] || "", total)}
                            className="h-9 shrink-0 rounded-full bg-ink-900 px-3.5 text-xs font-semibold text-white hover:bg-black"
                          >
                            {t("cart_applyCoupon", "ใช้โค้ด")}
                          </button>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {getMockCoupons().map((cp) => (
                            <button
                              key={cp.code}
                              type="button"
                              onClick={() => applyCartCoupon(c.id, cp.code, total)}
                              className="rounded-full border border-coral-500/30 bg-white px-2 py-0.5 text-[10px] font-semibold text-coral-500 hover:bg-coral-500 hover:text-white"
                            >
                              {cp.code} ({cp.badge})
                            </button>
                          ))}
                        </div>
                        {couponErrors[c.id] && <p className="mt-1.5 text-[11px] text-red-600">{couponErrors[c.id]}</p>}
                        {couponApplied && (
                          <div className="mt-2 flex items-center justify-between border-t border-coral-500/20 pt-2 text-xs font-semibold text-emerald-700">
                            <span>ส่วนลดคูปอง {couponApplied.coupon.code} (Preview)</span>
                            <span>−{baht(couponDiscount)} (เหลือ {baht(previewNetTotal)})</span>
                          </div>
                        )}
                      </div>
                    )}
                    <ClinicPointsRedeemBox
                      className="mt-5"
                      pointsData={pointsByShop[c.clinic_shop_id]}
                      loading={!!loadingPoints[c.clinic_shop_id]}
                      baseAmount={total}
                      enabled={!!rState.enabled}
                      onToggle={(enabled) => setCartRedeem(c.id, { enabled })}
                      customPoints={rState.customPoints ?? null}
                      onChangePoints={(customPoints) => setCartRedeem(c.id, { customPoints })}
                    />
                    {!paidFullyByPoints ? (
                      <PayMethodPicker
                        className="mt-5"
                        value={payMethods[c.id] || "promptpay"}
                        onChange={(m) => setPayMethods((p) => ({ ...p, [c.id]: m }))}
                        amount={netTotal}
                        balance={walletBalance}
                        loading={walletLoading}
                      />
                    ) : null}
                  </>
                )}

                {errors[c.id] ? (
                  <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">
                    {errors[c.id]}
                  </p>
                ) : null}

                <div className="mt-5 flex justify-center">
                  <Button
                    size="lg"
                    block
                    className="sm:max-w-sm lg:max-w-none"
                    disabled={
                      (checkingOut !== null && checkingOut !== c.id) || busyItemId !== null || (physical && !choice.addressId)
                    }
                    loading={checkingOut === c.id}
                    onClick={() => onCheckout(c)}
                  >
                    {c.guest ? (
                      t("cart_guest_login_checkout", "เข้าสู่ระบบเพื่อชำระเงิน")
                    ) : paidFullyByPoints ? (
                      <span className="inline-flex flex-wrap items-center justify-center gap-x-1.5">
                        <span className="whitespace-nowrap">{t("wallet_confirm_pay_points", "ยืนยันชำระด้วยแต้ม")}</span>
                        <span className="whitespace-nowrap">
                          ({pInfo.pointsToUse.toLocaleString()} {t("profile2_point_unit", "แต้ม")})
                        </span>
                      </span>
                    ) : payMethods[c.id] === "wallet" ? (
                      t("cart_checkout_wallet", "ชำระด้วยกระเป๋า envyz {{amount}}", { amount: baht(netTotal) })
                    ) : (
                      t("cart_checkout_action", "ชำระเงิน {{amount}}", { amount: baht(netTotal) })
                    )}
                  </Button>
                </div>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                  {t("cart_secure_note", "ชำระเงินอย่างปลอดภัยผ่าน PaySo")}
                </p>
              </Card>
            </section>
          );
        })}
      </div>

      <ModernAlertDialog
        isOpen={alert.isOpen}
        type="delete"
        title={alert.title}
        message={alert.message}
        onClose={() => setAlert((a) => ({ ...a, isOpen: false }))}
        onConfirm={onConfirmAction}
      />
          <CartAppointmentModal
        isOpen={!!bookingModalTarget}
        target={bookingModalTarget}
        onClose={() => setBookingModalTarget(null)}
        onSave={updateAppointment}
        onClear={removeAppointment}
        onDefer={(itemId) => setBookLater(itemId, true)}
      />

      {/* Sticky Checkout Bar เฉพาะมือถือ (< sm) — อยู่เหนือ BottomNav ให้กดไปชำระเงินได้ทันที */}
      {carts.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-slate-200 bg-white/95 px-4 py-2.5 shadow-[0_-8px_24px_-16px_rgba(17,28,45,0.25)] backdrop-blur sm:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-ink-500">
                {t("cart_grand_total", "ยอดรวมทั้งหมด")} · {t("cart_items_count", "{{count}} รายการ", { count: totalItems })}
              </p>
              <Price value={grandTotal} className="text-lg" />
            </div>
            <Button
              onClick={() => {
                const target = document.getElementById(`cart-summary-${carts[0].id}`);
                target?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              {t("cart_go_checkout", "ไปชำระเงิน")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </Container>
  );
};

export default ShoppingCartSystem;
