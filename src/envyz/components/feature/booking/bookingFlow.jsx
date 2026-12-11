// bookingFlow.jsx — หน้า /booking/<catalog service id> (2026-10-12) ต่อ envyz/api
// ขั้นตอน: บริการ (GET /envyz/services/:id) → วัน/เวลา (GET /booking/availability) → จองให้ใคร
// (ตัวเอง/สมาชิกครอบครัวที่ยืนยันแล้ว) → จ่ายก่อนจอง POST /orders → /cart/payment?refno=
// โหมดใช้คอร์สที่ซื้อไว้แล้ว (ไม่ต้องจ่าย): POST /booking/confirm — เข้าได้ 2 ทาง
//   1) /booking/course?shop_id=&shop_name=&course_name=&course_unit=  (จากหน้าคอร์สคงเหลือ)
//   2) หน้า /booking/<id> ถ้าผู้ใช้มีคอร์สชื่อเดียวกันที่คลินิกนี้เหลืออยู่ จะมีตัวเลือก "ใช้คอร์สที่มี"
// ต้นแบบ: envyz/app/app/booking/[id].js + payment.js + course-booking.js
import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Clock,
  User,
  CheckCircle2,
  ShieldAlert,
  ShoppingBasket,
  Ticket,
  Store,
  Users,
  CreditCard,
  CalendarX,
  SearchX,
  Sun,
  Sunset,
  Moon,
  ArrowRight,
  Home,
  Stethoscope,
  Gift,
  HeartHandshake,
} from "lucide-react";
import { Container, Button, Card, Badge, EmptyState, Skeleton, Price, cx } from "@/components/ui";
import { isQaMockEnabled } from "@/lib/qaMock";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { withAffiliateRef } from "@/lib/affiliateRef";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import { catalogToService } from "@/components/feature/service/catalogShared";
import { recordInterest, trackBook } from "@/lib/interests";
import useCartStore from "@/store/cartStore";
import StepsItem from "@/components/common/Ui/stepsItem";
import { goToPayment, saveOrderSession, baht } from "@/components/feature/cart/orderSession";
import {
  useWallet,
  PayMethodPicker,
  notifyWalletChanged,
  ClinicPointsRedeemBox,
  calcPointsRedemption,
} from "@/components/feature/profile/envyzpay/walletShared";
import usePoints from "@/components/feature/profile/envyzpay/usePoints";
import { recordClinicPointsUsage } from "@/lib/clinicPointsOverrides";
import { loadMyProfile } from "@/components/common/Header/useAuthState";

const DAYS = 14;
const DAY_LABELS = { th: ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"], en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] };

const pad = (n) => String(n).padStart(2, "0");
const toIso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function buildDates(lang) {
  const labels = DAY_LABELS[lang] || DAY_LABELS.th;
  const today = new Date();
  return Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    return {
      iso: toIso(d),
      day: labels[d.getDay()],
      date: d.getDate(),
      month: d.getMonth(),
      monthLabel: d.toLocaleDateString(lang === "en" ? "en-GB" : "th-TH", { month: "short" }),
      isToday: i === 0,
      isWeekend: d.getDay() === 0 || d.getDay() === 6,
    };
  });
}

function formatSlotLabel(datetime, lang) {
  const d = new Date(datetime.replace(" ", "T"));
  if (isNaN(d)) return datetime;
  return d.toLocaleString(lang === "en" ? "en-GB" : "th-TH", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}


// จัดกลุ่มช่วงเวลา: เช้า (<12) · บ่าย (<17) · เย็น
function groupSlots(slots) {
  const groups = { morning: [], afternoon: [], evening: [] };
  slots.forEach((s) => {
    const h = Number((s.datetime || "").slice(11, 13));
    if (h < 12) groups.morning.push(s);
    else if (h < 17) groups.afternoon.push(s);
    else groups.evening.push(s);
  });
  return groups;
}

// ตรวจสอบว่าเวลาของ slot ผ่านเวลาปัจจุบันไปแล้วหรือยัง (เช่น วันนี้เวลา 16:55 ห้ามเลือก 08:00–16:30)
function isSlotPast(datetime, nowMs = Date.now()) {
  if (!datetime) return false;
  const ts = new Date(String(datetime).replace(" ", "T")).getTime();
  return Number.isFinite(ts) && ts <= nowMs;
}

function SectionCard({ id, icon: Icon, title, step, children, action }) {
  return (
    <Card id={id} className="min-w-0 scroll-mt-32 p-4 sm:p-6">
      <div className="mb-3.5 flex items-center justify-between gap-3 sm:mb-4">
        <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          {step ? <span className="text-ink-500">{step}.</span> : null}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </Card>
  );
}

// รูปแพทย์: URL เต็มเท่านั้น (ไม่มี/ไม่ใช่ URL = ตัวอักษรย่อ)
function DoctorAvatar({ doctor, size = "h-7 w-7" }) {
  const img = doctor?.user_image || "";
  if (/^https?:\/\//.test(img)) {
    return <img src={img} alt="" className={cx(size, "rounded-full object-cover")} loading="lazy" />;
  }
  const initial = (doctor?.user_fullname || "?").trim().charAt(0);
  return (
    <span className={cx(size, "inline-flex items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700")}>
      {initial}
    </span>
  );
}

function ChoicePill({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        "inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition",
        active ? "border-brand-500 bg-brand-50 text-brand-800 ring-4 ring-brand-100" : "border-ink-300/70 bg-white text-ink-700 hover:border-brand-300"
      )}
    >
      {children}
    </button>
  );
}

export default function BookingFlow({ id }) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language || "th").slice(0, 2);
  const courseMode = id === "course";

  const [service, setService] = useState(null);
  const [course, setCourse] = useState(null); // { shopId, shopName, name, unit }
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [profile, setProfile] = useState(null);
  const [family, setFamily] = useState([]);
  const [ownedCourses, setOwnedCourses] = useState([]);
  const [useCourse, setUseCourse] = useState(false);

  const dates = useMemo(() => buildDates(lang), [lang]);
  const [dateIso, setDateIso] = useState(dates[0].iso);
  const [availability, setAvailability] = useState(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [slot, setSlot] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  // แพทย์ (2026-10-12): เฉพาะแพทย์ที่คลินิกผูกกับบริการนี้ · 0 = ให้คลินิกเลือกให้
  const [doctorId, setDoctorId] = useState(0);
  const [doctors, setDoctors] = useState([]);
  const [forCitizenId, setForCitizenId] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [booked, setBooked] = useState(null); // ผลจอง (โหมดคอร์ส)
  const [cartMsg, setCartMsg] = useState("");
  const addItem = useCartStore((s) => s.addItem);

  const shopId = courseMode ? course?.shopId : service?.clinicShopId;
  const shopName = courseMode ? course?.shopName : service?.clinicName;
  const itemName = courseMode ? course?.name : service?.name;
  const isProduct = !courseMode && service?.typeId === 3;
  const payWithCourse = courseMode || useCourse;
  // วิธีชำระ (จองแบบจ่ายเงิน): promptpay = QR/บัตร ผ่าน PaySo · wallet = กระเป๋าเงิน envyz
  const [payMethod, setPayMethod] = useState("promptpay");
  const { balance: walletBalance, loading: walletLoading } = useWallet({ enabled: !courseMode });
  const { data: pointsData, loading: pointsLoading } = usePoints(!courseMode && shopId ? shopId : null);
  const [useClinicPoints, setUseClinicPoints] = useState(false);
  const [customPoints, setCustomPoints] = useState(null);
  const [mockPhase3, setMockPhase3] = useState(false);
  const [preselectedSlotTime, setPreselectedSlotTime] = useState("");
  const [groupCount, setGroupCount] = useState(1);
  const [isGift, setIsGift] = useState(false);
  const [giftRecipient, setGiftRecipient] = useState("");
  const [giftContact, setGiftContact] = useState("");
  const [giftMessage, setGiftMessage] = useState("");

  useEffect(() => {
    setMockPhase3(isQaMockEnabled());
    try {
      const sp = new URLSearchParams(window.location.search);
      const d = sp.get("date");
      const s = sp.get("slot");
      if (d && dates.some((item) => item.iso === d)) {
        setDateIso(d);
      }
      if (s) setPreselectedSlotTime(s);
    } catch {
      /* ignore */
    }
  }, [dates]);

  const basePrice = Number(service?.price) || 0;
  const pointsInfo = calcPointsRedemption(pointsData, basePrice, !payWithCourse && useClinicPoints, customPoints);
  const { pointsToUse, discountBaht, netAmount, remainingPoints } = pointsInfo;
  const paidFullyByPoints = !payWithCourse && useClinicPoints && pointsToUse > 0 && netAmount === 0;

  // โหลดข้อมูลตั้งต้น
  useEffect(() => {
    if (!isLoggedIn()) {
      redirectToLogin();
      return;
    }
    let cancelled = false;
    const loadItem = courseMode
      ? Promise.resolve().then(() => {
          const q = new URLSearchParams(window.location.search);
          const c = {
            shopId: Number(q.get("shop_id")) || 0,
            shopName: q.get("shop_name") || "",
            name: q.get("course_name") || "",
            unit: q.get("course_unit") || "",
          };
          if (!c.shopId || !c.name) throw new Error(t("booking_course_missing", "ข้อมูลคอร์สไม่ครบ กรุณาเลือกคอร์สจากหน้าคอร์สคงเหลืออีกครั้ง"));
          if (!cancelled) setCourse(c);
        })
      : api.getServiceDetail(id).then((row) => {
          if (!cancelled) setService(catalogToService(row));
        });

    Promise.all([
      loadItem,
      loadMyProfile().then((p) => !cancelled && setProfile(p)),
      api
        .listFamilyMembers()
        .then((rows) => !cancelled && setFamily((rows || []).filter((m) => m.is_verified === 1)))
        .catch(() => {}),
    ])
      .catch((err) => !cancelled && setLoadError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id, courseMode, t]);

  // คอร์สที่ผู้ใช้ถืออยู่ที่คลินิกนี้ และชื่อตรงกับบริการ (ไม่ใช่ลูกค้าคลินิกนี้ = API ปฏิเสธ → ไม่แสดง)
  useEffect(() => {
    if (courseMode || !service?.clinicShopId || !profile?.citizen_verified) return;
    api
      .getMyCourses(service.clinicShopId)
      .then((rows) => {
        const name = (service.name || "").trim();
        setOwnedCourses(
          (rows || []).filter((c) => c.is_active === 1 && c.ser_remaining > 0 && (c.ser_name || "").trim() === name)
        );
      })
      .catch(() => setOwnedCourses([]));
  }, [courseMode, service, profile]);

  // ช่วงเวลาว่าง — ของแพทย์ในบริการนี้เท่านั้น (เลือกแพทย์ = เฉพาะคนนั้น)
  const productOnlineId = courseMode ? 0 : Number(service?.productOnlineId) || 0;
  useEffect(() => {
    if (!shopId || isProduct) return;
    let cancelled = false;
    setSlotsLoading(true);
    setSlotsError("");
    setSlot(null);
    api
      .getBookingAvailability(shopId, dateIso, productOnlineId, doctorId)
      .then((data) => {
        if (cancelled) return;
        setAvailability(data);
        setDoctors(Array.isArray(data?.doctors) ? data.doctors : []);
        if (preselectedSlotTime && Array.isArray(data?.slots)) {
          const matched = data.slots.find(
            (s) => s.available && !isSlotPast(s.datetime, Date.now()) && String(s.datetime).includes(preselectedSlotTime)
          );
          if (matched) setSlot(matched.datetime);
        }
      })
      .catch((err) => !cancelled && setSlotsError(err.message))
      .finally(() => !cancelled && setSlotsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [shopId, dateIso, isProduct, productOnlineId, doctorId]);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [dateIso]);

  useEffect(() => {
    if (slot && isSlotPast(slot, nowMs)) {
      setSlot(null);
    }
  }, [slot, nowMs]);

  const onAddToCart = async () => {
    setCartMsg("");
    try {
      await addItem(service.productOnlineId, 1);
      recordInterest("cart", service);
      setCartMsg(t("booking_added_to_cart", "เพิ่มลงตะกร้าแล้ว"));
    } catch (err) {
      if (err.code === "no_token") return redirectToLogin();
      setCartMsg(err.message);
    }
  };

  const onSubmit = async () => {
    if (!slot) return;
    if (isSlotPast(slot, Date.now())) {
      setSlot(null);
      setNowMs(Date.now());
      setSubmitError(t("booking_slot_past_error", "ช่วงเวลาที่เลือกผ่านไปแล้ว กรุณาเลือกเวลาใหม่อีกครั้ง"));
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      if (payWithCourse) {
        const owned = ownedCourses[0];
        const res = await api.confirmBooking({
          shop_id: shopId,
          product_online_id: courseMode ? 0 : Number(service.productOnlineId) || 0,
          datetime: slot,
          doctor_user_id: doctorId || 0,
          item_name: courseMode ? course.name : owned?.ser_name || service.name,
          item_unit: courseMode ? course.unit : owned?.course_unit || service.unit || "",
          shop_name: shopName || "",
        });
        if (!courseMode) trackBook(service);
        setBooked(res || { datetime: slot });
      } else if (paidFullyByPoints) {
        const refno = `PT-${Date.now()}`;
        let res = null;
        try {
          res = await api.confirmBooking({
            shop_id: shopId,
            product_online_id: Number(service.productOnlineId) || 0,
            datetime: slot,
            doctor_user_id: doctorId || 0,
            item_name: service.name,
            item_unit: service.unit || "",
            shop_name: shopName || "",
          });
        } catch {
          res = { datetime: slot };
        }
        const docObj = doctors.find((d) => d.user_id === doctorId);
        const docLabel = docObj ? (lang === "en" && docObj.user_fullname_en ? docObj.user_fullname_en : docObj.user_fullname) : "";
        recordClinicPointsUsage({
          shopId,
          points: pointsToUse,
          discount: discountBaht,
          refno,
          comment: `${t("wallet_use_clinic_points", "สามารถใช้แต้มสะสมของคลินิกเป็นส่วนลดได้")} (${service.name || ""})`.trim(),
          orderMeta: {
            refno,
            order_type: "booking",
            shop_id: Number(shopId),
            shop_name: shopName || "",
            service_id: service.id,
            product_online_id: Number(service.productOnlineId) || 0,
            service_name: service.name || "",
            datetime: slot,
            doctor_name: docLabel,
            amount: 0,
            original_amount: basePrice,
            points_used: pointsToUse,
            points_discount: discountBaht,
            order_status: "paid",
            status: "paid",
            payment_method: "points",
            appointment_id: res?.appointment_id || refno,
            ap_status_id: res?.ap_status_id || 2,
            ap_confirm: res?.ap_confirm || 0,
            created_at: new Date().toISOString(),
          },
        });
        trackBook(service);
        setBooked({
          ...(res || {}),
          datetime: slot,
          paid_by_points: true,
          points_used: pointsToUse,
          points_discount: discountBaht,
          points_remaining: remainingPoints,
          net_amount: 0,
        });
      } else {
        const useWalletPay = payMethod === "wallet";
        // ref = โค้ดนักแนะนำที่จำไว้จากลิงก์แชร์ (2026-10-13)
        const order = await api.createOrder(withAffiliateRef({
          shop_id: shopId,
          product_online_id: service.productOnlineId,
          datetime: slot,
          member_citizen_id: forCitizenId,
          doctor_user_id: doctorId || 0,
          ...(pointsToUse > 0 ? { use_points: pointsToUse, points_discount: discountBaht } : {}),
          ...(useWalletPay ? { payment_method: "wallet" } : {}),
        }));
        trackBook(service);
        const extra = {
          kind: "booking",
          shop_id: shopId,
          service_id: service.id,
          service_name: service.name,
          shop_name: shopName,
          datetime: slot,
          datetime_label: formatSlotLabel(slot, lang),
          original_amount: basePrice,
          points_used: pointsToUse,
          points_discount: discountBaht,
          points_remaining: remainingPoints,
          net_amount: netAmount,
        };
        if (useWalletPay) {
          if (pointsToUse > 0) {
            const docObj = doctors.find((d) => d.user_id === doctorId);
            const docLabel = docObj ? (lang === "en" && docObj.user_fullname_en ? docObj.user_fullname_en : docObj.user_fullname) : "";
            recordClinicPointsUsage({
              shopId,
              points: pointsToUse,
              discount: discountBaht,
              refno: order.refno,
              comment: `${t("wallet_use_clinic_points", "สามารถใช้แต้มสะสมของคลินิกเป็นส่วนลดได้")} (${service.name || ""})`.trim(),
              orderMeta: {
                refno: order.refno,
                order_type: "booking",
                shop_id: Number(shopId),
                shop_name: shopName || "",
                service_id: service.id,
                product_online_id: Number(service.productOnlineId) || 0,
                service_name: service.name || "",
                datetime: slot,
                doctor_name: docLabel,
                amount: netAmount,
                original_amount: basePrice,
                points_used: pointsToUse,
                points_discount: discountBaht,
                order_status: "paid",
                status: "paid",
                payment_method: "wallet",
                created_at: new Date().toISOString(),
              },
            });
          }
          // จ่ายด้วยกระเป๋าแล้ว (status paid | refunded) — หน้า /cart/payment จะอ่านสถานะจริงจาก API
          notifyWalletChanged();
          saveOrderSession(order, extra);
          window.location.href = `/cart/payment?refno=${encodeURIComponent(order.refno)}&paid=wallet`;
        } else {
          goToPayment(order, { ...extra, pay_method: payMethod });
        }
      }
    } catch (err) {
      if (err.code === "no_token") return redirectToLogin();
      setSubmitError(err.message);
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Container className="py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <Skeleton className="h-24 rounded-card" />
            <Skeleton className="h-36 rounded-card" />
            <Skeleton className="h-56 rounded-card" />
          </div>
          <Skeleton className="h-80 rounded-card" />
        </div>
      </Container>
    );
  }

  if (loadError || (!service && !course)) {
    return (
      <Container className="py-12">
        <EmptyState
          icon={SearchX}
          title={t("booking_not_found", "ไม่พบบริการนี้")}
          description={loadError || t("booking_not_found_msg", "บริการนี้อาจถูกปิดหรือย้ายไปแล้ว ลองเลือกบริการอื่นจากรายการทั้งหมด")}
          action={
            <Button href="/service">
              {t("booking_browse", "ดูบริการทั้งหมด")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          }
        />
      </Container>
    );
  }

  if (booked) {
    return (
      <Container className="flex min-h-[70vh] items-center justify-center py-10">
        <Card className="w-full max-w-md px-6 py-10 text-center sm:px-10">
          <span className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-600 ring-8 ring-brand-100">
            <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-semibold text-ink-900">
            {booked.paid_by_points
              ? t("payment_success_title", "ชำระเงินสำเร็จ")
              : t("booking_course_success", "จองด้วยคอร์สสำเร็จ")}
          </h1>
          <p className="mt-2 text-sm text-ink-500">
            {t("booking_course_success_msg", "ส่งคำขอนัดหมายให้คลินิกแล้ว คลินิกจะยืนยันเวลาให้อีกครั้ง")}
          </p>
          <dl className="mt-6 space-y-2 rounded-2xl bg-surface px-4 py-4 text-left text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-500">{t("booking_service", "บริการ")}</dt>
              <dd className="text-right font-medium text-ink-900">{itemName}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-500">{t("booking_clinic", "คลินิก")}</dt>
              <dd className="text-right text-ink-900">{shopName}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-500">{t("booking_datetime", "วันและเวลา")}</dt>
              <dd className="text-right font-medium text-brand-700">{formatSlotLabel(booked.datetime || slot, lang)}</dd>
            </div>
            {booked.assigned_user_name ? (
              <div className="flex justify-between gap-3">
                <dt className="text-ink-500">{t("booking_doctor", "แพทย์")}</dt>
                <dd className="text-right text-ink-900">{booked.assigned_user_name}</dd>
              </div>
            ) : null}
            {booked.paid_by_points ? (
              <>
                <div className="flex justify-between gap-3 border-t border-slate-200 pt-2">
                  <dt className="text-ink-500">{t("wallet_points_used_label", "ใช้แต้มสะสม")}</dt>
                  <dd className="text-right font-medium text-amber-700">
                    {Number(booked.points_used || 0).toLocaleString()} {t("profile2_point_unit", "แต้ม")} (−{baht(booked.points_discount)})
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">{t("payment_total", "ยอดที่ต้องชำระ")}</dt>
                  <dd className="text-right font-semibold text-brand-700">{baht(booked.net_amount || 0)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">{t("profile2_points_balance", "แต้มคงเหลือ")}</dt>
                  <dd className="text-right font-semibold text-ink-900">
                    {Number(booked.points_remaining || 0).toLocaleString()} {t("profile2_point_unit", "แต้ม")}
                  </dd>
                </div>
              </>
            ) : null}
          </dl>
          <div className="mt-7 flex flex-col gap-3">
            <Button size="lg" block href="/profile/appointment">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              {t("payment_view_bookings", "ดูการจองของฉัน")}
            </Button>
            <Button variant="ghost" block href="/">
              <Home className="h-4 w-4" aria-hidden="true" />
              {t("payment_back_home", "กลับหน้าแรก")}
            </Button>
          </div>
        </Card>
      </Container>
    );
  }

  const needKyc = profile && !profile.citizen_verified;
  const slots = availability?.slots || [];
  const allSlotsPast = slots.length > 0 && slots.every((s) => isSlotPast(s.datetime, nowMs));
  const step = !slot ? 1 : 3;
  const forMember = !payWithCourse && family.find((m) => m.member_citizen_id === forCitizenId);
  const forLabel = forMember ? forMember.member_name : t("booking_for_self", "ตัวเอง");
  const slotGroups = groupSlots(slots);
  const groupMeta = [
    { key: "morning", icon: Sun, label: t("booking_morning", "ช่วงเช้า") },
    { key: "afternoon", icon: Sunset, label: t("booking_afternoon", "ช่วงบ่าย") },
    { key: "evening", icon: Moon, label: t("booking_evening", "ช่วงเย็น") },
  ];
  const selectedDate = dates.find((d) => d.iso === dateIso);
  const noDoctor = !!availability?.no_doctor;
  const selectedDoctor = doctors.find((d) => d.user_id === doctorId);
  const doctorName = (d) => (lang === "en" && d.user_fullname_en ? d.user_fullname_en : d.user_fullname);

  // หัวบริการ (ใช้ทั้งมือถือและจอใหญ่)
  const serviceDiscountPct = Number(service?.discountPercent) || 0;
  const serviceHasOriginal = Number(service?.originalPrice) > Number(service?.price) && Number(service?.price) > 0;
  const serviceHasDiscount = serviceHasOriginal || serviceDiscountPct > 0;

  const serviceHeader = (
    <Card className="flex items-center gap-3.5 p-3.5 sm:gap-4 sm:p-5">
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-brand-50 sm:h-24 sm:w-24">
        {service?.photoUrl ? (
          <img src={service.photoUrl} alt={itemName || ""} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-brand-600">
            {courseMode ? <Ticket className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" /> : <Calendar className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />}
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        {courseMode ? (
          <Badge tone="brand" className="mb-1 sm:mb-1.5">
            <Ticket className="h-3 w-3" aria-hidden="true" />
            {t("booking_course_badge", "จองด้วยคอร์สที่มี")}
          </Badge>
        ) : null}
        <h1 className="line-clamp-2 text-base font-semibold text-ink-900 sm:text-xl">{itemName}</h1>
        <a href={`/clinicdetail/${shopId}`} className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-brand-700">
          <Store className="h-3.5 w-3.5" aria-hidden="true" />
          {shopName}
        </a>
        {!courseMode && service?.price ? (
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <Price value={service.price} className={cx("text-lg", serviceHasDiscount && "text-coral-500")} />
            {serviceHasOriginal ? (
              <span className="text-xs tabular-nums text-ink-500 line-through">
                ฿{Number(service.originalPrice).toLocaleString("th-TH", { maximumFractionDigits: 2 })}
              </span>
            ) : null}
            {serviceDiscountPct > 0 ? (
              <span className="rounded-full bg-coral-500 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white">
                -{serviceDiscountPct}%
              </span>
            ) : null}
            {service.promoLabel ? (
              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                {service.promoLabel}
              </span>
            ) : null}
            {service.unit ? <span className="text-xs text-ink-500">/ {service.unit}</span> : null}
          </div>
        ) : null}
        {courseMode ? (
          <p className="mt-1 text-sm text-brand-700">{t("booking_course_mode", "ใช้คอร์สที่ซื้อไว้แล้ว ไม่ต้องชำระเงินเพิ่ม")}</p>
        ) : null}
      </div>
    </Card>
  );

  if (isProduct) {
    return (
      <Container className="max-w-3xl py-8 sm:py-10">
        {serviceHeader}
        <Card className="mt-6 p-6 text-center sm:p-8">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <ShoppingBasket className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mx-auto max-w-md text-ink-700">
            {t("booking_product_note", "รายการนี้เป็นสินค้า ไม่ต้องจองเวลา เพิ่มลงตะกร้าแล้วชำระเงินได้เลย")}
          </p>
          <Button size="lg" className="mt-5" onClick={onAddToCart}>
            <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
            {t("booking_add_to_cart", "เพิ่มลงตะกร้า")}
          </Button>
          {cartMsg ? (
            <p className="mt-4 text-sm text-ink-700" role="status">
              {cartMsg}{" "}
              <a href="/cart" className="font-medium text-brand-700 underline">
                {t("booking_view_cart", "ดูตะกร้า")}
              </a>
            </p>
          ) : null}
        </Card>
      </Container>
    );
  }

  if (needKyc) {
    return (
      <Container className="max-w-3xl py-8 sm:py-10">
        {serviceHeader}
        <Card className="mt-6 flex flex-col gap-4 p-6 sm:flex-row sm:items-start">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold text-ink-900">{t("booking_kyc_title", "ยืนยันตัวตนด้วยเลขบัตรประชาชนก่อนจอง")}</p>
            <p className="mt-1 text-sm text-ink-500">
              {t("booking_kyc_msg", "คลินิกต้องใช้เลขบัตรประชาชนเพื่อเปิดประวัติและสร้างนัดหมายให้คุณ ทำครั้งเดียวใช้ได้ทุกคลินิก")}
            </p>
            <Button href="/profile/account?tab=kyc" className="mt-4">
              {t("booking_kyc_action", "ยืนยันตัวตน")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </Card>
      </Container>
    );
  }

  const ctaLabel = !slot
    ? t("booking_pick_slot", "เลือกวันและเวลาก่อน")
    : payWithCourse
      ? t("booking_confirm_course", "ยืนยันการจอง")
      : paidFullyByPoints ? (
          <span className="inline-flex flex-wrap items-center justify-center gap-x-1.5">
            <span className="whitespace-nowrap">{t("wallet_confirm_pay_points", "ยืนยันชำระด้วยแต้ม")}</span>
            <span className="whitespace-nowrap">
              ({pointsToUse.toLocaleString()} {t("profile2_point_unit", "แต้ม")})
            </span>
          </span>
        ) : payMethod === "wallet"
          ? `${t("wallet_pay_and_book", "จ่ายด้วยกระเป๋าและจอง")} ${baht(netAmount)}`
          : `${t("booking_pay_and_book", "ชำระเงินและจอง")} ${baht(netAmount)}`;

  const bookingSteps = [
    { id: "booking-step-date", label: t("booking_step_date", "เลือกวัน"), icon: <Calendar /> },
    { id: "booking-step-time", label: t("booking_step_time", "เลือกเวลา"), icon: <Clock /> },
    { id: "booking-step-person", label: t("booking_step_person", "ผู้รับบริการ"), icon: <User /> },
    {
      id: "booking-step-pay",
      label: payWithCourse ? t("booking_step_confirm", "ยืนยัน") : t("booking_step_pay", "ชำระเงิน"),
      icon: payWithCourse ? <CheckCircle2 /> : <CreditCard />,
    },
  ];

  const scrollToStep = (index) => {
    const targetId = bookingSteps[index]?.id;
    if (!targetId) return;
    document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <Container className="py-4 sm:py-10">
      {/* Compact Sticky Stepper เฉพาะมือถือ (< sm) — เลื่อนลงก็ยังรู้ว่าอยู่ขั้นไหนและแตะข้ามขั้นได้ */}
      <div className="sticky top-(--header-height) z-20 -mx-4 mb-4 border-b border-slate-200/80 bg-white/95 px-3 py-2 shadow-xs backdrop-blur sm:hidden">
        <StepsItem currentStep={step} steps={bookingSteps} compact onStepClick={scrollToStep} />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-4 sm:space-y-6">
          {serviceHeader}

          <Card className="hidden px-3 py-5 sm:block sm:px-6">
            <StepsItem currentStep={step} steps={bookingSteps} onStepClick={scrollToStep} />
          </Card>

          {/* ใช้คอร์สที่มี */}
          {!courseMode && ownedCourses.length > 0 ? (
            <Card className="border-brand-200 bg-brand-50/50 p-5">
              <p className="flex items-center gap-2 text-sm font-medium text-ink-900">
                <Ticket className="h-4 w-4 text-brand-600" aria-hidden="true" />
                {t("booking_owned_course", "คุณมีคอร์สนี้คงเหลือ {{remaining}} {{unit}}", {
                  remaining: ownedCourses[0].ser_remaining,
                  unit: ownedCourses[0].course_unit || "",
                })}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <ChoicePill active={useCourse} onClick={() => setUseCourse(true)}>
                  {t("booking_use_course", "ใช้คอร์สที่มี (ไม่ต้องชำระ)")}
                </ChoicePill>
                <ChoicePill active={!useCourse} onClick={() => setUseCourse(false)}>
                  {t("booking_pay_new", "ซื้อใหม่และชำระเงิน")}
                </ChoicePill>
              </div>
            </Card>
          ) : null}

          {/* แพทย์ — เฉพาะบริการที่คลินิกผูกแพทย์ไว้ (ค่ามือแต่ละคนต่างกัน จองได้เฉพาะแพทย์ของบริการนี้) */}
          {!courseMode && doctors.length > 0 ? (
            <SectionCard icon={Stethoscope} title={t("booking_section_doctor", "เลือกแพทย์")}>
              <div className="flex flex-wrap gap-2">
                <ChoicePill active={doctorId === 0} onClick={() => setDoctorId(0)}>
                  {t("booking_doctor_any", "ให้คลินิกเลือกให้")}
                </ChoicePill>
                {doctors.map((d) => (
                  <ChoicePill key={d.user_id} active={doctorId === d.user_id} onClick={() => setDoctorId(d.user_id)}>
                    <DoctorAvatar doctor={d} />
                    <span>{doctorName(d)}</span>
                    {!d.on_duty ? (
                      <span className="text-xs font-normal text-ink-500">· {t("booking_doctor_off", "ไม่เข้าเวรวันนี้")}</span>
                    ) : null}
                  </ChoicePill>
                ))}
              </div>
            </SectionCard>
          ) : null}

          {/* วัน */}
          <SectionCard id="booking-step-date" icon={Calendar} step={1} title={t("booking_section_date", "เลือกวันที่")}>
            <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2 no-scrollbar" role="listbox" aria-label={t("booking_section_date", "เลือกวันที่")}>
              {dates.map((d) => {
                const active = d.iso === dateIso;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => setDateIso(d.iso)}
                    className={cx(
                      "flex min-w-13.5 snap-start flex-col items-center rounded-xl border px-2 py-1.5 transition sm:min-w-17 sm:rounded-2xl sm:px-3 sm:py-2.5",
                      active
                        ? "border-brand-500 bg-brand-500 text-white shadow-sm shadow-brand-500/30"
                        : "border-ink-300/70 bg-white text-ink-700 hover:border-brand-300"
                    )}
                  >
                    <span className={cx("text-[11px] sm:text-xs", active ? "text-white/85" : d.isWeekend ? "text-coral-500" : "text-ink-500")}>
                      {d.isToday ? t("booking_today", "วันนี้") : d.day}
                    </span>
                    <span className="text-base font-semibold leading-tight sm:text-xl">{d.date}</span>
                    <span className={cx("text-[10px] sm:text-[11px]", active ? "text-white/85" : "text-ink-500")}>{d.monthLabel}</span>
                  </button>
                );
              })}
            </div>
          </SectionCard>

          {/* เวลา */}
          <SectionCard
            id="booking-step-time"
            icon={Clock}
            step={2}
            title={t("booking_section_time", "เลือกเวลา")}
            action={
              !slotsLoading && slots.length > 0 ? (
                <span className="hidden items-center gap-3 text-xs text-ink-500 sm:flex">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full border border-ink-300 bg-white" />
                    {t("booking_slot_available", "ว่าง")}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                    {t("booking_slot_unavailable", "เต็ม / ผ่านเวลาแล้ว")}
                  </span>
                </span>
              ) : null
            }
          >
            {slotsLoading ? (
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2 md:grid-cols-6">
                {Array.from({ length: 12 }).map((_, i) => (
                  <Skeleton key={i} className="h-9.5 rounded-full sm:h-11" />
                ))}
              </div>
            ) : slotsError ? (
              <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">
                {slotsError}
              </p>
            ) : noDoctor ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-ink-300 px-4 py-8 text-center">
                <Stethoscope className="h-8 w-8 text-ink-300" aria-hidden="true" />
                <p className="mt-2 text-sm text-ink-700">
                  {t("booking_no_doctor", "บริการนี้ยังไม่ได้กำหนดแพทย์ผู้ให้บริการ กรุณาติดต่อคลินิก")}
                </p>
              </div>
            ) : availability?.is_holiday || slots.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-ink-300 px-4 py-8 text-center">
                <CalendarX className="h-8 w-8 text-ink-300" aria-hidden="true" />
                <p className="mt-2 text-sm text-ink-700">
                  {availability?.is_holiday
                    ? t("booking_holiday", "คลินิกปิดทำการในวันนี้ กรุณาเลือกวันอื่น")
                    : doctorId
                      ? t("booking_no_slots_doctor", "แพทย์ท่านนี้ไม่มีเวลาว่างในวันนี้ กรุณาเลือกวันอื่นหรือแพทย์ท่านอื่น")
                      : t("booking_no_slots", "ไม่มีช่วงเวลาว่างในวันนี้ กรุณาเลือกวันอื่น")}
                </p>
              </div>
            ) : (
              <div className="space-y-3.5 sm:space-y-5">
                {allSlotsPast ? (
                  <p role="status" className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-200">
                    {t("booking_all_slots_past", "ช่วงเวลาทำการของวันนี้ผ่านไปหมดแล้ว กรุณาเลือกวันอื่น")}
                  </p>
                ) : null}
                {groupMeta.map(({ key, icon: GIcon, label }) => {
                  const groupList = slotGroups[key];
                  if (!groupList.length) return null;
                  const allGroupPast = groupList.every((s) => isSlotPast(s.datetime, nowMs));
                  if (allGroupPast) {
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs text-ink-400"
                      >
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <GIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          {label}
                        </span>
                        <span>{t("booking_slot_past", "ผ่านเวลาแล้ว")}</span>
                      </div>
                    );
                  }
                  return (
                    <div key={key}>
                      <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-ink-500">
                        <GIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {label}
                      </p>
                      <div className="grid grid-cols-4 gap-1.5 sm:gap-2 md:grid-cols-6">
                        {groupList.map((s) => {
                          const isPast = isSlotPast(s.datetime, nowMs);
                          const isFull = !isPast && s.available <= 0;
                          const off = isPast || isFull;
                          const active = !off && s.datetime === slot;
                          const timeLabel = s.datetime.slice(11, 16);
                          const offReason = isPast
                            ? t("booking_slot_past", "ผ่านเวลาแล้ว")
                            : t("booking_slot_full", "เต็ม");
                          return (
                            <button
                              key={s.datetime}
                              type="button"
                              disabled={off}
                              aria-pressed={active}
                              onClick={() => !off && setSlot(s.datetime)}
                              title={off ? `${timeLabel} (${offReason})` : undefined}
                              className={cx(
                                "h-9.5 rounded-full border text-xs font-medium transition sm:h-11 sm:text-sm",
                                active && "border-brand-600 bg-brand-600 text-white shadow-sm shadow-brand-500/30",
                                !active && !off && "border-ink-300/70 bg-white text-ink-900 hover:border-brand-400 hover:text-brand-700",
                                off && "cursor-not-allowed border-transparent bg-slate-100 text-ink-500/60 line-through"
                              )}
                              aria-label={off ? `${timeLabel} ${offReason}` : undefined}
                            >
                              {timeLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>

          {/* ผู้รับบริการ (จองแทนสมาชิกได้เฉพาะแบบชำระเงิน — /booking/confirm ไม่รองรับจองแทนสมาชิก) */}
          <SectionCard id="booking-step-person" icon={Users} step={3} title={t("booking_for", "ผู้รับบริการ")}>
            <div className="flex flex-wrap gap-2">
              <ChoicePill active={payWithCourse || forCitizenId === ""} onClick={() => setForCitizenId("")}>
                <User className="h-4 w-4" aria-hidden="true" />
                {t("booking_for_self", "ตัวเอง")}
              </ChoicePill>
              {!payWithCourse &&
                family.map((m) => (
                  <ChoicePill
                    key={m.id}
                    active={forCitizenId === m.member_citizen_id}
                    onClick={() => setForCitizenId(m.member_citizen_id)}
                  >
                    {m.member_name}
                    {m.relationship ? <span className="text-ink-500">({m.relationship})</span> : null}
                  </ChoicePill>
                ))}
            </div>
            <p className="mt-3 text-xs text-ink-500">
              {payWithCourse
                ? t("booking_for_course_note", "การจองด้วยคอร์สใช้ได้กับเจ้าของคอร์สเท่านั้น")
                : family.length === 0
                  ? t("booking_for_family_hint", "ต้องการจองให้คนในครอบครัว? เพิ่มสมาชิกได้ที่หน้าบัญชีของฉัน")
                  : t("booking_for_family_note", "สมาชิกครอบครัวที่ยืนยันตัวตนแล้วเท่านั้นที่เลือกได้")}
            </p>

            {/* Phase 3 Interactive Preview: Couple/Group Booking & Gift Voucher */}
            {mockPhase3 && !payWithCourse && (
              <div className="mt-4 space-y-3 rounded-2xl border border-dashed border-brand-300 bg-brand-50/40 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-800">
                    <HeartHandshake className="h-4 w-4 text-brand-600" aria-hidden="true" />
                    {t("booking_groupTitle", "จองเป็นคู่ / มาเป็นกลุ่ม (Phase 3 Preview)")}
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setGroupCount(n)}
                        className={cx(
                          "rounded-full px-2.5 py-1 text-xs font-semibold transition",
                          groupCount === n ? "bg-brand-600 text-white" : "bg-white text-ink-700 hover:bg-brand-100"
                        )}
                      >
                        {n} คน
                      </button>
                    ))}
                  </div>
                </div>
                {groupCount > 1 && (
                  <p className="text-xs text-brand-800">
                    จองพร้อมกัน <strong>{groupCount} ท่าน</strong> ในเวลาเดียวกัน · ยอดประมาณการ{" "}
                    <strong>{baht(basePrice * groupCount)}</strong>
                  </p>
                )}

                <div className="border-t border-brand-200/60 pt-2.5">
                  <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-ink-900">
                    <span className="inline-flex items-center gap-1.5">
                      <Gift className="h-4 w-4 text-coral-500" aria-hidden="true" />
                      {t("booking_giftToggle", "ส่งแพ็กเกจนี้เป็นของขวัญ (Gift Voucher)")}
                    </span>
                    <input
                      type="checkbox"
                      checked={isGift}
                      onChange={(e) => setIsGift(e.target.checked)}
                      className="h-4 w-4 accent-brand-600"
                    />
                  </label>
                  {isGift && (
                    <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={giftRecipient}
                        onChange={(e) => setGiftRecipient(e.target.value)}
                        placeholder="ชื่อผู้รับของขวัญ"
                        className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-brand-400"
                      />
                      <input
                        type="text"
                        value={giftContact}
                        onChange={(e) => setGiftContact(e.target.value)}
                        placeholder="เบอร์โทร / อีเมลผู้รับ"
                        className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-brand-400"
                      />
                      <input
                        type="text"
                        value={giftMessage}
                        onChange={(e) => setGiftMessage(e.target.value)}
                        placeholder="ข้อความอวยพรบนการ์ดดิจิทัล..."
                        className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-brand-400 sm:col-span-2"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </SectionCard>
        </div>

        {/* สรุปการจอง */}
        <Card id="booking-step-pay" className="min-w-0 scroll-mt-32 p-4 sm:p-5 lg:sticky lg:top-24">
          <h2 className="text-base font-semibold text-ink-900">{t("booking_summary", "สรุปการจอง")}</h2>
          <dl className="mt-3.5 space-y-2.5 text-sm sm:mt-4 sm:space-y-3">
            <div className="flex items-start justify-between gap-3 lg:justify-start">
              <div className="flex shrink-0 items-center gap-2 lg:items-start lg:gap-3">
                <Calendar className="h-4 w-4 shrink-0 text-brand-600 lg:mt-0.5" aria-hidden="true" />
                <dt className="text-xs text-ink-500 lg:hidden">{t("booking_datetime", "วันและเวลา")}</dt>
              </div>
              <div className="min-w-0 text-right lg:text-left">
                <dt className="hidden text-xs text-ink-500 lg:block">{t("booking_datetime", "วันและเวลา")}</dt>
                <dd className={cx("text-xs font-medium sm:text-sm", slot ? "text-ink-900" : "text-ink-500")}>
                  {slot
                    ? formatSlotLabel(slot, lang)
                    : selectedDate
                      ? `${selectedDate.day} ${selectedDate.date} ${selectedDate.monthLabel} · ${t("booking_time_not_selected", "ยังไม่ได้เลือกเวลา")}`
                      : t("booking_pick_slot", "เลือกวันและเวลาก่อน")}
                </dd>
              </div>
            </div>
            {!courseMode && doctors.length > 0 ? (
              <div className="flex items-start justify-between gap-3 lg:justify-start">
                <div className="flex shrink-0 items-center gap-2 lg:items-start lg:gap-3">
                  <Stethoscope className="h-4 w-4 shrink-0 text-brand-600 lg:mt-0.5" aria-hidden="true" />
                  <dt className="text-xs text-ink-500 lg:hidden">{t("booking_doctor", "แพทย์")}</dt>
                </div>
                <div className="min-w-0 text-right lg:text-left">
                  <dt className="hidden text-xs text-ink-500 lg:block">{t("booking_doctor", "แพทย์")}</dt>
                  <dd className="text-xs font-medium text-ink-900 sm:text-sm">
                    {selectedDoctor ? doctorName(selectedDoctor) : t("booking_doctor_any", "ให้คลินิกเลือกให้")}
                  </dd>
                </div>
              </div>
            ) : null}
            <div className="flex items-start justify-between gap-3 lg:justify-start">
              <div className="flex shrink-0 items-center gap-2 lg:items-start lg:gap-3">
                <User className="h-4 w-4 shrink-0 text-brand-600 lg:mt-0.5" aria-hidden="true" />
                <dt className="text-xs text-ink-500 lg:hidden">{t("booking_for", "ผู้รับบริการ")}</dt>
              </div>
              <div className="min-w-0 text-right lg:text-left">
                <dt className="hidden text-xs text-ink-500 lg:block">{t("booking_for", "ผู้รับบริการ")}</dt>
                <dd className="text-xs font-medium text-ink-900 sm:text-sm">{forLabel}</dd>
              </div>
            </div>
            <div className="flex items-start justify-between gap-3 lg:justify-start">
              <div className="flex shrink-0 items-center gap-2 lg:items-start lg:gap-3">
                <Store className="h-4 w-4 shrink-0 text-brand-600 lg:mt-0.5" aria-hidden="true" />
                <dt className="text-xs text-ink-500 lg:hidden">{t("booking_clinic", "คลินิก")}</dt>
              </div>
              <div className="min-w-0 text-right lg:text-left">
                <dt className="hidden text-xs text-ink-500 lg:block">{t("booking_clinic", "คลินิก")}</dt>
                <dd className="text-xs font-medium text-ink-900 sm:text-sm">{shopName}</dd>
              </div>
            </div>
            {!payWithCourse && discountBaht > 0 ? (
              <div className="space-y-1.5 border-t border-dashed border-ink-300 pt-3">
                <div className="flex items-baseline justify-between text-xs text-ink-500">
                  <dt>{t("booking_service_price", "ราคาบริการ")}</dt>
                  <dd className="tabular-nums">{baht(basePrice)}</dd>
                </div>
                <div className="flex items-baseline justify-between text-xs font-medium text-brand-700">
                  <dt>
                    {t("wallet_points_discount_label", "ส่วนลดจากแต้มสะสม")} ({pointsToUse.toLocaleString()} {t("profile2_point_unit", "แต้ม")})
                  </dt>
                  <dd className="tabular-nums">−{baht(discountBaht)}</dd>
                </div>
              </div>
            ) : null}
            <div className={cx("flex items-baseline justify-between pt-3", (!discountBaht || payWithCourse) && "border-t border-dashed border-ink-300")}>
              <dt className="font-medium text-ink-900">{payWithCourse ? t("booking_pay_with_course", "ชำระด้วยคอร์ส") : t("payment_total", "ยอดที่ต้องชำระ")}</dt>
              <dd>{payWithCourse ? <span className="font-semibold text-brand-700">{t("booking_free", "ไม่มีค่าใช้จ่าย")}</span> : <Price value={netAmount} className="text-xl" />}</dd>
            </div>
          </dl>

          {!payWithCourse ? (
            <ClinicPointsRedeemBox
              className="mt-5"
              pointsData={pointsData}
              loading={pointsLoading}
              baseAmount={basePrice}
              enabled={useClinicPoints}
              onToggle={setUseClinicPoints}
              customPoints={customPoints}
              onChangePoints={setCustomPoints}
            />
          ) : null}

          {!payWithCourse && !paidFullyByPoints ? (
            <PayMethodPicker
              className="mt-5"
              value={payMethod}
              onChange={setPayMethod}
              amount={netAmount}
              balance={walletBalance}
              loading={walletLoading}
            />
          ) : null}

          {submitError ? (
            <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">
              {submitError}
            </p>
          ) : null}

          <div className="mt-5 flex justify-center">
            <Button
              size="lg"
              block
              className="sm:max-w-sm lg:max-w-none"
              disabled={!slot || noDoctor}
              loading={submitting}
              onClick={onSubmit}
            >
              {ctaLabel}
            </Button>
          </div>
          {!payWithCourse ? (
            <p className="mt-3 text-center text-xs text-ink-500">
              {t("booking_pay_note", "ชำระก่อนเพื่อยืนยันการจอง คลินิกจะยืนยันเวลาให้อีกครั้งหลังชำระเงิน")}
            </p>
          ) : null}
        </Card>
      </div>
    </Container>
  );
}
