// appointment.jsx — หน้า /profile/appointment (2026-10-12) ต่อ envyz/api GET /profile/bookings
// แถว: {refno, order_type booking|cart, shop_id, shop_name, service_name, datetime, amount, order_status
//       pending_payment|paid|failed|expired, appointment_id, ap_status_id, ap_confirm, doctor_name}
// มุมมอง: รายการ (แท็บสถานะ) / ปฏิทินเดือน / สัปดาห์ · คำสั่งซื้อจากตะกร้า (ไม่มีวันนัด) แยกแท็บ "คำสั่งซื้อสินค้า"
// เพิ่มนัด = เลือกคลินิก → บริการ → /booking/<id> (addAppointment.jsx) · ต้นแบบ envyz/app/app/(tabs)/bookings.js
import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { ProfileModal, useUrlTab } from "../profileShared";
import AddAppointment from "@/components/feature/profile/appointment/addAppointment/addAppointment";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
  CheckCircle2,
  CalendarPlus,
  XCircle,
  Building2,
  CreditCard,
  List,
  CalendarDays,
  CalendarRange,
  RefreshCw,
  ShoppingBag,
  AlertTriangle,
} from "lucide-react";
import { Button, Card, Badge, EmptyState, Skeleton, cx } from "@/components/ui";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import confirmDialog from "@/components/common/Ui/confirmDialog";
import { mapBookingStatus, orderStatusLabel as orderStatusLabelOf } from "../orderStatus";
import { Pager, paginateItems } from "../records/recordsShared";

const LIST_PER_PAGE = 10;

// สถานะเดียวกับแอป: wait | confirm | done | cancel — ตัวกลางอยู่ที่ ../orderStatus.js
export { mapBookingStatus };

const STATUS_TONE = { wait: "amber", confirm: "green", done: "brand", cancel: "gray" };
const STATUS_DOT = { wait: "bg-amber-400", confirm: "bg-emerald-500", done: "bg-brand-500", cancel: "bg-slate-400" };
const STATUS_CHIP = {
  wait: "bg-amber-50 text-amber-800",
  confirm: "bg-emerald-50 text-emerald-800",
  done: "bg-brand-50 text-brand-800",
  cancel: "bg-slate-100 text-ink-500",
};

const parseDate = (s) => {
  if (!s) return null;
  const d = new Date(String(s).replace(" ", "T"));
  return isNaN(d) ? null : d;
};
const pad = (n) => String(n).padStart(2, "0");

const AppointmentCalendar = () => {
  const { t, i18n } = useTranslation();
  const locale = (i18n.language || "th").startsWith("en") ? "en-GB" : "th-TH";
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useUrlTab("list", ["list", "month", "week"], "view"); // list | month | week
  const [tab, setTab] = useUrlTab("wait");
  const [listPage, setListPage] = useState(1);
  const [currentDate, setCurrentDate] = useState(new Date());
  const weekTodayRef = useRef(null);

  useEffect(() => {
    if (view !== "week" || loading || !weekTodayRef.current) return;
    const raf = requestAnimationFrame(() => {
      weekTodayRef.current?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    });
    return () => cancelAnimationFrame(raf);
  }, [view, currentDate, loading]);

  useEffect(() => {
    setListPage(1);
  }, [tab]);

  // รับคำสั่งเปิดหน้าต่างเพิ่มนัดหมายจากปุ่ม "+ เพิ่มนัดหมาย" ที่หัวหน้า (appointmentLayout.jsx)
  useEffect(() => {
    const onOpenAdd = () => {
      setAddDay("");
      setIsAdd(true);
    };
    window.addEventListener("envyz:open-add-appointment", onOpenAdd);
    return () => window.removeEventListener("envyz:open-add-appointment", onOpenAdd);
  }, []);
  const [selected, setSelected] = useState(null); // booking[] ของวัน/แถวที่เลือก
  const [selectedTitle, setSelectedTitle] = useState("");
  const [addDay, setAddDay] = useState("");
  const [isAdd, setIsAdd] = useState(false);
  const [busyRef, setBusyRef] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    api
      .getMyBookings()
      .then((rows) => setBookings(rows || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!isLoggedIn()) {
      redirectToLogin();
      return;
    }
    load();
  }, [load]);

  const appointments = useMemo(() => bookings.filter((b) => b.order_type !== "cart"), [bookings]);
  const cartOrders = useMemo(() => bookings.filter((b) => b.order_type === "cart"), [bookings]);

  const statusLabel = (s) =>
    ({
      wait: t("appt_status_wait", "รอยืนยัน"),
      confirm: t("appt_status_confirm", "ยืนยันแล้ว"),
      done: t("appt_status_done", "เสร็จสิ้น"),
      cancel: t("appt_status_cancel", "ยกเลิก"),
    })[s];

  const orderStatusLabel = (b) => orderStatusLabelOf(t, b.order_status);

  const fmtDateTime = (s) => {
    const d = parseDate(s);
    return d
      ? d.toLocaleString(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
      : "-";
  };

  const onCancel = async (b) => {
    if (!(await confirmDialog({ message: t("payment_cancel_confirm", "ต้องการยกเลิกคำสั่งซื้อนี้ใช่หรือไม่") }))) return;
    setBusyRef(b.refno);
    try {
      await api.cancelOrder(b.refno);
      setSelected(null);
      load();
    } catch (err) {
      window.alert(err.message);
    } finally {
      setBusyRef(null);
    }
  };

  const forDate = (date) =>
    appointments.filter((b) => {
      const d = parseDate(b.datetime);
      return d && d.toDateString() === date.toDateString();
    });

  const navigate = (dir) => {
    const d = new Date(currentDate);
    if (view === "week") {
      d.setDate(d.getDate() + dir * 7);
      setCurrentDate(d);
    } else {
      // ขยับเป็นวันที่ 1 ของเดือน — เดิม setMonth บนวันที่ 29-31 ล้นข้ามเดือน (31 ม.ค. → 3 มี.ค. ไปเดือน ก.พ. ไม่ได้)
      setCurrentDate(new Date(d.getFullYear(), d.getMonth() + dir, 1));
    }
  };

  const startOfToday = new Date(new Date().setHours(0, 0, 0, 0));
  const openAdd = (date) => {
    if (date && date < startOfToday) return;
    setAddDay(date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` : "");
    setIsAdd(true);
  };
  const openDay = (date, list) => {
    setSelected(list);
    setSelectedTitle(date.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
  };

  const BookingCard = ({ b }) => {
    const status = mapBookingStatus(b);
    const d = parseDate(b.datetime);
    return (
      <Card className="flex flex-col p-4 sm:p-5">
        <div className="flex items-start gap-4">
          {d ? (
            <div className="flex w-14 shrink-0 flex-col items-center rounded-2xl bg-brand-50 py-2 text-brand-800">
              <span className="text-[11px] font-medium uppercase">{d.toLocaleDateString(locale, { month: "short" })}</span>
              <span className="text-xl font-semibold leading-tight">{d.getDate()}</span>
              <span className="text-[11px]">{d.toLocaleDateString(locale, { weekday: "short" })}</span>
            </div>
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <ShoppingBag className="h-6 w-6" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="line-clamp-2 font-medium text-ink-900">{b.service_name || t("appt_unknown_service", "บริการ")}</p>
              <Badge tone={STATUS_TONE[status]} className="shrink-0 whitespace-nowrap">
                {statusLabel(status)}
              </Badge>
            </div>
            <a href={`/clinicdetail/${b.shop_id}`} className="mt-1 flex items-center gap-1.5 text-sm text-ink-500 hover:text-brand-700">
              <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{b.shop_name}</span>
            </a>
            {b.datetime ? (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-700">
                <Clock className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                {fmtDateTime(b.datetime)}
              </p>
            ) : null}
            {b.doctor_name ? (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-500">
                <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t("booking_doctor", "แพทย์")}: {b.doctor_name}
              </p>
            ) : null}
          </div>
        </div>
        {status === "cancel" && b.order_status === "paid" && b.order_type !== "cart" ? (
          <p className="mt-3 flex items-start gap-2 rounded-2xl bg-red-50 px-3 py-2 text-xs text-red-700">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {t("appt_paid_not_booked", "ชำระเงินแล้วแต่จองไม่สำเร็จ กรุณาติดต่อคลินิกเพื่อนัดเวลาใหม่หรือขอคืนเงิน")}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-ink-900/5 pt-3 text-sm">
          <span className="text-ink-500">
            {orderStatusLabel(b)}
            {b.amount != null && (Number(b.amount) > 0 || Number(b.points_used) > 0) ? (
              <span className="font-medium text-ink-900">{` · ฿${Number(b.amount).toLocaleString("th-TH")}`}</span>
            ) : (
              ""
            )}
            {Number(b.points_used) > 0 ? (
              <span className="ml-1.5 text-xs font-medium text-amber-700">
                {`(${t("wallet_used_points_short", "ใช้แต้ม {{points}} แต้ม (−฿{{discount}})", {
                  points: Number(b.points_used).toLocaleString(),
                  discount: Number(b.points_discount || b.points_used).toLocaleString("th-TH"),
                })})`}
              </span>
            ) : null}
          </span>
          {b.order_status === "pending_payment" ? (
            <span className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-red-600 hover:bg-red-50"
                loading={busyRef === b.refno}
                onClick={() => onCancel(b)}
              >
                {t("appt_cancel", "ยกเลิก")}
              </Button>
              <Button size="sm" variant="ghost" href={`/profile/orders/${encodeURIComponent(b.refno)}`}>
                {t("order_detail_view", "ดูรายละเอียด")}
              </Button>
              <Button size="sm" href={`/cart/payment?refno=${encodeURIComponent(b.refno)}`}>
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                {t("appt_continue_payment", "ชำระเงินต่อ")}
              </Button>
            </span>
          ) : (
            <a
              href={`/profile/orders/${encodeURIComponent(b.refno)}`}
              className="inline-flex h-9 items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
            >
              {t("order_detail_view", "ดูรายละเอียด")}
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>
      </Card>
    );
  };

  const emptyCopy = {
    wait: t("appt_empty_wait", "ยังไม่มีนัดที่รอยืนยัน"),
    confirm: t("appt_empty_confirm", "ยังไม่มีนัดที่คลินิกยืนยันแล้ว"),
    done: t("appt_empty_done", "ยังไม่มีนัดที่เสร็จสิ้น"),
    cancel: t("appt_empty_cancel", "ไม่มีนัดที่ถูกยกเลิก"),
    cart: t("appt_empty_cart", "ยังไม่มีคำสั่งซื้อสินค้า"),
  };

  const list = useMemo(
    () =>
      tab === "cart"
        ? cartOrders
        : appointments
            .filter((b) => mapBookingStatus(b) === tab)
            .sort((a, b) => {
              const da = parseDate(a.datetime)?.getTime() || 0;
              const db = parseDate(b.datetime)?.getTime() || 0;
              return tab === "wait" || tab === "confirm" ? da - db : db - da;
            }),
    [tab, cartOrders, appointments]
  );

  const showingEmptyAddAction = view === "list" && !loading && !error && list.length === 0;

  const renderList = () => {
    const tabs = [
      ...["wait", "confirm", "done", "cancel"].map((k) => ({ k, l: statusLabel(k), n: appointments.filter((b) => mapBookingStatus(b) === k).length })),
      { k: "cart", l: t("appt_cart_orders", "คำสั่งซื้อสินค้า"), n: cartOrders.length },
    ];
    const paged = paginateItems(list, listPage, LIST_PER_PAGE);
    return (
      <div>
        <div className="-mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1 no-scrollbar sm:mb-5 sm:gap-2" role="tablist">
          {tabs.map((x) => {
            const active = tab === x.k;
            return (
              <button
                key={x.k}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(x.k)}
                className={cx(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition sm:h-10 sm:gap-2 sm:px-4 sm:text-sm",
                  active ? "border-brand-500 bg-brand-500 text-white shadow-sm shadow-brand-500/30" : "border-ink-300/70 bg-white text-ink-700 hover:border-brand-300"
                )}
              >
                {x.l}
                <span className={cx("rounded-full px-1.5 text-[11px] sm:text-xs", active ? "bg-white/25" : "bg-slate-100 text-ink-500")}>{x.n}</span>
              </button>
            );
          })}
        </div>
        {list.length === 0 ? (
          <EmptyState
            icon={tab === "cart" ? ShoppingBag : CalendarPlus}
            title={emptyCopy[tab]}
            description={t("appt_empty_desc", "เลือกบริการจากคลินิกที่คุณสนใจ แล้วจองวันเวลาได้ทันที")}
          />
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {paged.items.map((b) => (
                <BookingCard key={b.refno} b={b} />
              ))}
            </div>
            <Pager page={paged.page} total={paged.total} perPage={LIST_PER_PAGE} onChange={setListPage} />
          </div>
        )}
      </div>
    );
  };

  const dayNames = useMemo(() => {
    // 7 ม.ค. 2024 = วันอาทิตย์
    return Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 7 + i).toLocaleDateString(locale, { weekday: "short" }));
  }, [locale]);

  const renderMonth = () => {
    const y = currentDate.getFullYear();
    const m = currentDate.getMonth();
    const first = new Date(y, m, 1).getDay();
    const days = Array.from({ length: 42 }, (_, i) => new Date(y, m, 1 - first + i));
    return (
      <Card className="p-2 sm:p-4">
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {dayNames.map((d, i) => (
            <div key={d} className={cx("py-2 text-center text-xs font-medium sm:text-sm", i === 0 || i === 6 ? "text-coral-500" : "text-ink-500")}>
              {d}
            </div>
          ))}
          {days.map((date) => {
            const inMonth = date.getMonth() === m;
            const isPast = date < startOfToday;
            const isToday = date.toDateString() === new Date().toDateString();
            const list = forDate(date);
            const clickable = list.length > 0 || (inMonth && !isPast);
            return (
              <button
                key={date.toISOString()}
                type="button"
                disabled={!clickable}
                onClick={() => (list.length ? openDay(date, list) : inMonth && openAdd(date))}
                className={cx(
                  "group relative flex min-h-16 flex-col rounded-xl border p-1 text-left transition sm:min-h-28 sm:p-2",
                  !inMonth && "border-transparent bg-transparent text-ink-300",
                  inMonth && isPast && "border-transparent bg-surface text-ink-500",
                  inMonth && !isPast && "border-ink-900/5 bg-white text-ink-900 hover:border-brand-300 hover:bg-brand-50/40",
                  !clickable && "cursor-default"
                )}
                aria-label={date.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })}
              >
                <span
                  className={cx(
                    "mx-auto flex h-7 w-7 items-center justify-center rounded-full text-sm font-medium sm:mx-0",
                    isToday && "bg-brand-500 text-white"
                  )}
                >
                  {date.getDate()}
                </span>
                <div className="mt-1 w-full flex-1 space-y-1">
                  {list.slice(0, 2).map((b) => {
                    const st = mapBookingStatus(b);
                    return (
                      <div key={b.refno} className={cx("hidden items-center gap-1.5 truncate rounded-full px-2 py-0.5 text-xs lg:flex", STATUS_CHIP[st])}>
                        <span className={cx("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOT[st])} />
                        <span className="truncate">{b.service_name}</span>
                      </div>
                    );
                  })}
                  {list.length > 2 ? <div className="hidden text-xs text-ink-500 lg:block">+{list.length - 2}</div> : null}
                  {list.length > 0 ? (
                    <div className="flex justify-center gap-0.5 lg:hidden">
                      {list.slice(0, 3).map((b) => (
                        <span key={b.refno} className={cx("h-1.5 w-1.5 rounded-full", STATUS_DOT[mapBookingStatus(b)])} />
                      ))}
                    </div>
                  ) : null}
                  {!isPast && inMonth && list.length === 0 ? (
                    <div className="hidden h-6 items-center gap-1 text-xs text-brand-700 opacity-0 transition-opacity group-hover:opacity-100 lg:flex">
                      <CalendarPlus className="size-3.5" aria-hidden="true" />
                      <span>{t("appt_add_short", "เพิ่มนัด")}</span>
                    </div>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      </Card>
    );
  };

  const renderWeek = () => {
    const start = new Date(currentDate);
    start.setDate(start.getDate() - start.getDay());
    const days = Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
    return (
      <Card className="overflow-x-auto no-scrollbar">
        <div className="grid min-w-160 grid-cols-7 divide-x divide-ink-900/5">
          {days.map((date) => {
            const isToday = date.toDateString() === new Date().toDateString();
            const list = forDate(date).sort((a, b) => parseDate(a.datetime) - parseDate(b.datetime));
            return (
              <div
                key={date.toISOString()}
                ref={isToday ? weekTodayRef : undefined}
                className={cx("min-h-[50vh] p-2", isToday && "bg-brand-50/50")}
              >
                <div className="mb-3 text-center">
                  <div className={cx("text-xs", date.getDay() === 0 || date.getDay() === 6 ? "text-coral-500" : "text-ink-500")}>{dayNames[date.getDay()]}</div>
                  <div
                    className={cx(
                      "mx-auto mt-0.5 flex h-8 w-8 items-center justify-center rounded-full text-base font-semibold",
                      isToday ? "bg-brand-500 text-white" : "text-ink-900"
                    )}
                  >
                    {date.getDate()}
                  </div>
                </div>
                <div className="space-y-2">
                  {list.map((b) => {
                    const st = mapBookingStatus(b);
                    return (
                      <button
                        key={b.refno}
                        type="button"
                        onClick={() => openDay(date, [b])}
                        className={cx("w-full rounded-xl p-2 text-left text-xs transition hover:brightness-95", STATUS_CHIP[st])}
                      >
                        <div className="font-semibold">{(b.datetime || "").slice(11, 16)}</div>
                        <div className="truncate">{b.service_name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    );
  };

  const title =
    view === "week"
      ? `${t("appt_week_of", "สัปดาห์ของ")} ${currentDate.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })}`
      : currentDate.toLocaleDateString(locale, { month: "long", year: "numeric" });

  const views = [
    ["list", t("appt_view_list", "รายการ"), List],
    ["month", t("appt_view_month", "เดือน"), CalendarDays],
    ["week", t("appt_view_week", "สัปดาห์"), CalendarRange],
  ];

  return (
    <div>
      {/* แถบเครื่องมือ */}
      <div className="mb-4 flex flex-col gap-3 sm:mb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid w-full grid-cols-3 rounded-full bg-white p-1 shadow-[var(--shadow-card)] ring-1 ring-ink-900/5 sm:inline-flex sm:w-auto sm:self-start" role="tablist">
          {views.map(([k, l, Icon]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={view === k}
              onClick={() => setView(k)}
              className={cx(
                "inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium transition sm:px-4 sm:text-sm",
                view === k ? "bg-brand-500 text-white shadow-sm" : "text-ink-700 hover:text-brand-700"
              )}
            >
              <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              {l}
            </button>
          ))}
        </div>
      </div>

      {view !== "list" ? (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink-700 ring-1 ring-ink-900/10 hover:text-brand-700"
              aria-label={t("appt_prev", "ก่อนหน้า")}
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => navigate(1)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink-700 ring-1 ring-ink-900/10 hover:text-brand-700"
              aria-label={t("appt_next", "ถัดไป")}
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <h2 className="ml-1 text-lg font-semibold text-ink-900">{title}</h2>
            <Button variant="outline" size="sm" className="ml-auto sm:ml-2" onClick={() => setCurrentDate(new Date())}>
              {t("Today")}
            </Button>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-ink-500">
            {["wait", "confirm", "done", "cancel"].map((st) => (
              <span key={st} className="flex items-center gap-1.5">
                <span className={cx("h-2.5 w-2.5 rounded-full", STATUS_DOT[st])} />
                {statusLabel(st)}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 rounded-card" />
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon={XCircle}
          title={t("appt_load_error", "โหลดรายการนัดหมายไม่สำเร็จ")}
          description={error}
          action={
            <Button variant="outline" onClick={load}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {t("appt_retry", "ลองใหม่")}
            </Button>
          }
        />
      ) : view === "month" ? (
        renderMonth()
      ) : view === "week" ? (
        renderWeek()
      ) : (
        renderList()
      )}

      <ProfileModal
        open={isAdd}
        onClose={() => setIsAdd(false)}
        title={t("Add an appointment")}
        subtitle={t("appt_add_subtitle", "เลือกคลินิกและบริการ แล้วเลือกเวลาในขั้นตอนถัดไป")}
        size="lg"
      >
        {isAdd ? <AddAppointment day={addDay} /> : null}
      </ProfileModal>

      <ProfileModal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={t("Appointment details")}
        subtitle={selectedTitle}
        size="lg"
      >
        <div className="space-y-3">
          {(selected || []).map((b) => (
            <BookingCard key={b.refno} b={b} />
          ))}
          {selected && selected.length > 0 && mapBookingStatus(selected[0]) === "confirm" ? (
            <p className="flex items-center gap-1.5 rounded-2xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t("appt_confirmed_hint", "คลินิกยืนยันนัดแล้ว กรุณามาถึงก่อนเวลานัด 10-15 นาที")}
            </p>
          ) : null}
        </div>
      </ProfileModal>
    </div>
  );
};

export default AppointmentCalendar;
