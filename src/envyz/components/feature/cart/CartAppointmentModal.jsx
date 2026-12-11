// CartAppointmentModal.jsx — ป๊อปอัปเลือกวันเวลานัดหมายในหน้าตะกร้าสินค้า (/cart)
// ลูกค้าสามารถเลือกแพทย์ วันที่ ช่วงเวลา และผู้รับบริการ (ตัวเอง/สมาชิกครอบครัว) ล่วงหน้า หรือเลือกที่จะข้าม/นัดหมายภายหลังได้
import React, { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Calendar,
  Clock,
  Stethoscope,
  Sun,
  Sunset,
  Moon,
  X,
  Check,
  CalendarX,
  Info,
  Loader2,
  User,
  Users,
} from "lucide-react";
import { Button, Skeleton, cx } from "@/components/ui";
import api from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";

const DAYS = 14;
const DAY_LABELS = {
  th: ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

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
      fullDateLabel: d.toLocaleDateString(lang === "en" ? "en-GB" : "th-TH", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      isToday: i === 0,
      isWeekend: d.getDay() === 0 || d.getDay() === 6,
    };
  });
}

function groupSlots(slots) {
  const groups = { morning: [], afternoon: [], evening: [] };
  (slots || []).forEach((s) => {
    const h = Number((s.datetime || "").slice(11, 13));
    if (h < 12) groups.morning.push(s);
    else if (h < 17) groups.afternoon.push(s);
    else groups.evening.push(s);
  });
  return groups;
}

// ตรวจสอบว่าเวลาของ slot ผ่านเวลาปัจจุบันไปแล้วหรือยัง
function isSlotPast(datetime, nowMs = Date.now()) {
  if (!datetime) return false;
  const ts = new Date(String(datetime).replace(" ", "T")).getTime();
  return Number.isFinite(ts) && ts <= nowMs;
}

function DoctorAvatar({ doctor, size = "h-7 w-7" }) {
  const img = doctor?.user_image || "";
  if (/^https?:\/\//.test(img)) {
    return <img src={img} alt="" className={cx(size, "rounded-full object-cover")} loading="lazy" />;
  }
  const initial = (doctor?.user_fullname || "?").trim().charAt(0);
  return (
    <span
      className={cx(
        size,
        "inline-flex items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700"
      )}
    >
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
        "inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-xs sm:text-sm font-medium transition",
        active
          ? "border-brand-500 bg-brand-50 text-brand-800 ring-2 ring-brand-300"
          : "border-ink-300/70 bg-white text-ink-700 hover:border-brand-300 hover:bg-slate-50"
      )}
    >
      {children}
    </button>
  );
}

export default function CartAppointmentModal({
  isOpen,
  onClose,
  target, // { shopId, shopName, item, currentAppointment }
  onSave,
  onClear,
  onDefer,
}) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language || "th").slice(0, 2);

  const dates = useMemo(() => buildDates(lang), [lang]);
  const [dateIso, setDateIso] = useState(dates[0].iso);
  const [doctorId, setDoctorId] = useState(0);
  const [slot, setSlot] = useState(null);
  const [forCitizenId, setForCitizenId] = useState("");

  const [availability, setAvailability] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [family, setFamily] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const shopId = target?.shopId;
  const item = target?.item;
  const currentAppt = target?.currentAppointment;

  // Initialize form when opened
  useEffect(() => {
    if (!isOpen || !target) return;
    const now = Date.now();
    setNowMs(now);
    if (currentAppt) {
      setDateIso(currentAppt.dateIso || dates[0].iso);
      setDoctorId(currentAppt.doctorId ?? 0);
      setSlot(currentAppt.slot && !isSlotPast(currentAppt.slot, now) ? currentAppt.slot : null);
      setForCitizenId(currentAppt.forCitizenId || "");
    } else {
      setDateIso(dates[0].iso);
      setDoctorId(0);
      setSlot(null);
      setForCitizenId("");
    }
  }, [isOpen, target, currentAppt, dates]);

  useEffect(() => {
    if (!isOpen) return undefined;
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [isOpen, dateIso]);

  useEffect(() => {
    if (slot && isSlotPast(slot, nowMs)) {
      setSlot(null);
    }
  }, [slot, nowMs]);

  // Lock scroll on background
  useEffect(() => {
    if (!isOpen) return;
    const orig = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = orig;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  // Fetch family members for logged-in user
  useEffect(() => {
    if (!isOpen || !isLoggedIn()) return;
    let cancelled = false;
    api
      .listFamilyMembers()
      .then((rows) => {
        if (!cancelled) setFamily((rows || []).filter((m) => m.is_verified === 1));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Fetch slots & doctors for this date/doctor/product
  useEffect(() => {
    if (!isOpen || !shopId || !item) return;
    let cancelled = false;
    setSlotsLoading(true);
    setSlotsError("");
    api
      .getBookingAvailability(shopId, dateIso, item.product_online_id, doctorId)
      .then((data) => {
        if (cancelled) return;
        setAvailability(data);
        setDoctors(Array.isArray(data?.doctors) ? data.doctors : []);
      })
      .catch((err) => {
        if (!cancelled) setSlotsError(err.message || t("cart_slots_load_error", "ไม่สามารถโหลดตารางเวลาได้"));
      })
      .finally(() => {
        if (!cancelled) setSlotsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, shopId, item, dateIso, doctorId, t]);

  if (!isOpen || !target) return null;

  const doctorName = (d) =>
    lang === "en" && d.user_fullname_en ? d.user_fullname_en : d.user_fullname;

  const slots = availability?.slots || [];
  const allSlotsPast = slots.length > 0 && slots.every((s) => isSlotPast(s.datetime, nowMs));
  const slotGroups = groupSlots(slots);
  const groupMeta = [
    { key: "morning", icon: Sun, label: t("booking_morning", "ช่วงเช้า") },
    { key: "afternoon", icon: Sunset, label: t("booking_afternoon", "ช่วงบ่าย") },
    { key: "evening", icon: Moon, label: t("booking_evening", "ช่วงเย็น") },
  ];
  const noDoctor = !!availability?.no_doctor;
  const selectedDate = dates.find((d) => d.iso === dateIso);
  const selectedDoctor = doctors.find((d) => d.user_id === doctorId);

  const handleConfirm = () => {
    if (!slot) return;
    if (isSlotPast(slot, Date.now())) {
      setSlot(null);
      setNowMs(Date.now());
      setSlotsError(t("booking_slot_past_error", "ช่วงเวลาที่เลือกผ่านไปแล้ว กรุณาเลือกเวลาใหม่อีกครั้ง"));
      return;
    }
    const docDisplayName = selectedDoctor
      ? doctorName(selectedDoctor)
      : t("booking_doctor_any", "ให้คลินิกเลือกให้");

    const forMember = family.find((m) => m.member_citizen_id === forCitizenId);
    const forDisplayName = forMember
      ? `${forMember.member_name}${forMember.relationship ? ` (${forMember.relationship})` : ""}`
      : t("booking_for_self", "ตัวเอง");

    const apptData = {
      itemId: item.id,
      productOnlineId: item.product_online_id,
      dateIso,
      dateFormatted: selectedDate ? `${selectedDate.day} ${selectedDate.date} ${selectedDate.monthLabel}` : dateIso,
      fullDateLabel: selectedDate ? selectedDate.fullDateLabel : dateIso,
      slot,
      slotTime: slot.slice(11, 16),
      doctorId: doctorId || 0,
      doctorName: docDisplayName,
      forCitizenId: forCitizenId || "",
      forLabel: forDisplayName,
    };
    onSave(apptData);
    onClose();
  };

  const handleClear = () => {
    if (onClear) onClear(item.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-80 flex items-end sm:items-center justify-center bg-ink-900/45 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-appointment-title"
    >
      {/* Backdrop click */}
      <div className="absolute inset-0 -z-10" onClick={onClose} aria-hidden="true" />

      {/* Modal Card */}
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-ink-900/5 px-5 py-4 sm:px-6">
          <div className="min-w-0 pr-4">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Calendar className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 id="cart-appointment-title" className="text-base sm:text-lg font-bold text-ink-900 truncate">
                {t("cart_modal_title", "ระบุวันเวลานัดหมาย (ไม่บังคับ)")}
              </h2>
            </div>
            <p className="mt-1 truncate text-xs sm:text-sm text-ink-500">
              <span className="font-medium text-ink-900">{item.name_snapshot}</span>
              {" · "}
              <span>{target.shopName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-400 hover:bg-slate-100 hover:text-ink-700 transition"
            aria-label={t("common_close", "ปิด")}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 space-y-5">
          {/* Reassurance Banner */}
          <div className="flex items-start gap-3 rounded-2xl bg-brand-50/70 border border-brand-200/70 p-3.5 text-xs text-brand-900">
            <Info className="h-4 w-4 shrink-0 text-brand-600 mt-0.5" aria-hidden="true" />
            <div className="leading-relaxed">
              <span className="font-semibold">{t("cart_modal_tip_title", "สะดวกเลือกตอนไหนก็ได้:")}</span>{" "}
              {t(
                "cart_modal_tip_desc",
                "สามารถเลือกวันและเวลาที่สะดวกได้ทันที หรือกด 'เลือกภายหลัง' เพื่อชำระเงินก่อน แล้วค่อยเข้ามานัดหมายผ่านหน้าโปรไฟล์ในภายหลังได้ตลอดเวลา"
              )}
            </div>
          </div>

          {/* Doctor Section (if clinic configured doctors) */}
          {doctors.length > 0 ? (
            <div>
              <label className="mb-2.5 flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink-900">
                <Stethoscope className="h-4 w-4 text-brand-600" aria-hidden="true" />
                {t("booking_section_doctor", "เลือกแพทย์")}
              </label>
              <div className="flex flex-wrap gap-2">
                <ChoicePill active={doctorId === 0} onClick={() => setDoctorId(0)}>
                  {t("booking_doctor_any", "ให้คลินิกเลือกให้")}
                </ChoicePill>
                {doctors.map((d) => (
                  <ChoicePill
                    key={d.user_id}
                    active={doctorId === d.user_id}
                    onClick={() => setDoctorId(d.user_id)}
                  >
                    <DoctorAvatar doctor={d} />
                    <span>{doctorName(d)}</span>
                    {!d.on_duty ? (
                      <span className="text-[11px] font-normal text-ink-500">
                        · {t("booking_doctor_off", "ไม่เข้าเวรวันนี้")}
                      </span>
                    ) : null}
                  </ChoicePill>
                ))}
              </div>
            </div>
          ) : null}

          {/* Date Section */}
          <div>
            <label className="mb-2.5 flex items-center justify-between text-xs sm:text-sm font-semibold text-ink-900">
              <span className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-brand-600" aria-hidden="true" />
                {t("booking_section_date_numbered", "1. เลือกวันที่")}
              </span>
              {selectedDate ? (
                <span className="text-xs font-normal text-brand-700">
                  {selectedDate.fullDateLabel}
                </span>
              ) : null}
            </label>
            <div
              className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2 no-scrollbar"
              role="listbox"
              aria-label={t("booking_section_date", "เลือกวันที่")}
            >
              {dates.map((d) => {
                const active = d.iso === dateIso;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setDateIso(d.iso);
                      setSlot(null);
                    }}
                    className={cx(
                      "flex min-w-16 sm:min-w-18 snap-start flex-col items-center rounded-2xl border px-2.5 py-2 transition",
                      active
                        ? "border-brand-500 bg-brand-500 text-white shadow-sm shadow-brand-500/30"
                        : "border-ink-300/70 bg-white text-ink-700 hover:border-brand-300 hover:bg-slate-50"
                    )}
                  >
                    <span
                      className={cx(
                        "text-[11px]",
                        active ? "text-white/90" : d.isWeekend ? "text-coral-500 font-medium" : "text-ink-500"
                      )}
                    >
                      {d.isToday ? t("booking_today", "วันนี้") : d.day}
                    </span>
                    <span className="text-lg sm:text-xl font-bold leading-tight">{d.date}</span>
                    <span className={cx("text-[10px]", active ? "text-white/90" : "text-ink-500")}>
                      {d.monthLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Slot Section */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink-900">
                <Clock className="h-4 w-4 text-brand-600" aria-hidden="true" />
                {t("booking_section_time_numbered", "2. เลือกเวลา")}
              </label>
              {!slotsLoading && slots.length > 0 ? (
                <div className="flex items-center gap-2.5 text-[11px] text-ink-500">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full border border-ink-300 bg-white" />
                    {t("booking_slot_available", "ว่าง")}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-slate-200" />
                    {t("booking_slot_unavailable", "เต็ม / ผ่านเวลาแล้ว")}
                  </span>
                </div>
              ) : null}
            </div>

            {slotsLoading ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 rounded-full" />
                ))}
              </div>
            ) : slotsError ? (
              <p
                role="alert"
                className="rounded-2xl bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700 ring-1 ring-inset ring-red-200"
              >
                {slotsError}
              </p>
            ) : noDoctor ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-ink-300 px-4 py-6 text-center">
                <Stethoscope className="h-7 w-7 text-ink-300" aria-hidden="true" />
                <p className="mt-2 text-xs sm:text-sm text-ink-700">
                  {t("booking_no_doctor", "บริการนี้ยังไม่ได้กำหนดแพทย์ผู้ให้บริการ กรุณาติดต่อคลินิก")}
                </p>
              </div>
            ) : availability?.is_holiday || slots.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-ink-300 px-4 py-6 text-center">
                <CalendarX className="h-7 w-7 text-ink-300" aria-hidden="true" />
                <p className="mt-2 text-xs sm:text-sm text-ink-700">
                  {availability?.is_holiday
                    ? t("booking_holiday", "คลินิกปิดทำการในวันนี้ กรุณาเลือกวันอื่น")
                    : doctorId
                    ? t("booking_no_slots_doctor", "แพทย์ท่านนี้ไม่มีเวลาว่างในวันนี้ กรุณาเลือกวันอื่นหรือแพทย์ท่านอื่น")
                    : t("booking_no_slots", "ไม่มีช่วงเวลาว่างในวันนี้ กรุณาเลือกวันอื่น")}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {allSlotsPast ? (
                  <p role="status" className="rounded-2xl bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-800 ring-1 ring-inset ring-amber-200">
                    {t("booking_all_slots_past", "ช่วงเวลาทำการของวันนี้ผ่านไปหมดแล้ว กรุณาเลือกวันอื่น")}
                  </p>
                ) : null}
                {groupMeta.map(({ key, icon: GIcon, label }) =>
                  slotGroups[key].length ? (
                    <div key={key}>
                      <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-ink-500">
                        <GIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {label}
                      </p>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                        {slotGroups[key].map((s) => {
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
                              aria-label={off ? `${timeLabel} ${offReason}` : undefined}
                              className={cx(
                                "h-10 rounded-full border text-xs sm:text-sm font-medium transition",
                                active && "border-brand-600 bg-brand-600 text-white shadow-sm shadow-brand-500/30",
                                !active &&
                                  !off &&
                                  "border-ink-300/70 bg-white text-ink-900 hover:border-brand-400 hover:text-brand-700 hover:bg-brand-50/50",
                                off && "cursor-not-allowed border-transparent bg-slate-100 text-ink-400 line-through"
                              )}
                            >
                              {timeLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null
                )}
              </div>
            )}
          </div>

          {/* Recipient Section (เลือกให้ใคร) */}
          <div>
            <label className="mb-2.5 flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink-900">
              <Users className="h-4 w-4 text-brand-600" aria-hidden="true" />
              {t("booking_for_numbered", "3. ผู้รับบริการ")}
            </label>
            <div className="flex flex-wrap gap-2">
              <ChoicePill active={forCitizenId === ""} onClick={() => setForCitizenId("")}>
                <User className="h-4 w-4" aria-hidden="true" />
                <span>{t("booking_for_self", "ตัวเอง")}</span>
              </ChoicePill>
              {family.map((m) => (
                <ChoicePill
                  key={m.id}
                  active={forCitizenId === m.member_citizen_id}
                  onClick={() => setForCitizenId(m.member_citizen_id)}
                >
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span>{m.member_name}</span>
                  {m.relationship ? (
                    <span className="text-[11px] font-normal text-ink-500">({m.relationship})</span>
                  ) : null}
                </ChoicePill>
              ))}
            </div>
            <p className="mt-2 text-xs text-ink-500">
              {family.length === 0 ? (
                <>
                  {t("booking_for_family_hint", "ต้องการจองให้คนในครอบครัว?")}{" "}
                  <a
                    href="/profile/family"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-700 underline hover:text-brand-800"
                  >
                    {t("booking_manage_family", "จัดการสมาชิก")}
                  </a>
                </>
              ) : (
                <>
                  {t("booking_for_family_note", "สมาชิกครอบครัวที่ยืนยันตัวตนแล้วเท่านั้นที่เลือกได้")}{" "}
                  <a
                    href="/profile/family"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-700 underline hover:text-brand-800"
                  >
                    {t("booking_manage_family", "จัดการสมาชิก")}
                  </a>
                </>
              )}
            </p>
          </div>


        </div>

        {/* Footer */}
        <div className="border-t border-ink-900/5 bg-slate-50/70 px-5 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {currentAppt ? (
              <button
                type="button"
                onClick={handleClear}
                className="rounded-full px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 transition"
              >
                {t("cart_modal_clear_appt", "ยกเลิกนัด (เลือกภายหลัง)")}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (item?.id) onDefer?.(item.id);
                  onClose();
                }}
                className="rounded-full px-3 py-1.5 text-xs font-medium text-ink-600 hover:bg-slate-200/60 transition"
              >
                {t("cart_modal_skip_btn", "เลือกภายหลัง")}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              {t("common_cancel", "ยกเลิก")}
            </Button>
            <Button
              size="sm"
              disabled={!slot}
              onClick={handleConfirm}
              className="px-5 shadow-sm shadow-brand-500/20"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              {t("cart_modal_confirm_btn", "บันทึกวันเวลานัด")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
