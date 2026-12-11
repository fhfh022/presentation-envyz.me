// ตัวเลือกช่วงวันที่ (dropdown ปฏิทิน) — props: label, iconLabel, onDateRangeChange(start, end), selectDate
import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronRight, ChevronLeft } from "lucide-react";

const getDaysInMonth = (year, month) => {
  const date = new Date(year, month, 1);
  const days = [];
  while (date.getMonth() === month) {
    days.push(new Date(date));
    date.setDate(date.getDate() + 1);
  }
  return days;
};

export default function SelectedCalendar({
  label,
  iconLabel,
  onDateRangeChange,
  selectDate,
}) {
  const { t, i18n } = useTranslation();
  const locale = (i18n.language || "th").startsWith("en") ? "en-GB" : "th-TH";
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const today = new Date();
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());

  const handleClickOutside = (e) => {
    if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
      setIsOpen(false); // Close dropdown if clicked outside
    }
  };

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleDateClick = (date) => {
    if (!startDate || (startDate && endDate)) {
      setStartDate(date);
      setEndDate(null);
      onDateRangeChange?.(date, null); // เรียกเมื่อเริ่มต้น
    } else if (date < startDate) {
      setStartDate(date);
      setEndDate(null);
      onDateRangeChange?.(date, null); // เรียกใหม่เมื่อ date < start
    } else {
      setEndDate(date);
      onDateRangeChange?.(startDate, date); // เมื่อเลือกครบ 2 วัน
    }
  };

  const isInRange = (date) => {
    if (startDate && endDate) {
      return date >= startDate && date <= endDate;
    }
    return false;
  };

  const currentMonthDays = getDaysInMonth(currentYear, currentMonth);
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay(); // index เริ่มต้นวันอาทิตย์ = 0

  // วันที่ของเดือนก่อนหน้า
  const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
  const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
  const prevMonthDays = getDaysInMonth(prevYear, prevMonth);
  const prevDays = firstDayIndex ? prevMonthDays.slice(-firstDayIndex) : [];

  // เติมวันจากเดือนถัดไป
  const totalShownDays = [...prevDays, ...currentMonthDays];
  const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
  const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
  const nextDaysNeeded = 42 - totalShownDays.length;
  const nextDays = [];
  for (let i = 1; i <= nextDaysNeeded; i++) {
    nextDays.push(new Date(nextYear, nextMonth, i));
  }

  const calendarDays = [...prevDays, ...currentMonthDays, ...nextDays];
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 7 + i).toLocaleDateString(locale, { weekday: "short" }));
  const fmt = (d) => d.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const goMonth = (dir) => {
    const d = new Date(currentYear, currentMonth + dir, 1);
    setCurrentMonth(d.getMonth());
    setCurrentYear(d.getFullYear());
  };

  return (
    <div className="flex w-full items-center" ref={dropdownRef}>
      <div className="relative w-full">
        {label ? <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span> : null}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          className="flex h-11 w-full items-center justify-between rounded-2xl border border-ink-300 bg-white px-4 text-sm text-ink-900 transition hover:border-brand-400 focus:border-brand-500 focus:outline-hidden focus:ring-4 focus:ring-brand-100"
        >
          <span className="flex items-center gap-2">
            {iconLabel}
            <span>{selectDate || label}</span>
          </span>
          <ChevronDown className={`h-5 w-5 text-ink-500 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>

        {isOpen && (
          <div className="absolute z-20 mt-2 w-full max-w-sm rounded-card bg-white p-4 shadow-[var(--shadow-card-hover)] ring-1 ring-ink-900/5">
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                className="flex h-10 w-10 items-center justify-center rounded-full text-ink-700 hover:bg-brand-50 hover:text-brand-700"
                onClick={() => goMonth(-1)}
                aria-label={t("appt_prev", "ก่อนหน้า")}
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="text-sm font-semibold text-ink-900">
                {new Date(currentYear, currentMonth).toLocaleDateString(locale, { month: "long", year: "numeric" })}
              </div>
              <button
                type="button"
                className="flex h-10 w-10 items-center justify-center rounded-full text-ink-700 hover:bg-brand-50 hover:text-brand-700"
                onClick={() => goMonth(1)}
                aria-label={t("appt_next", "ถัดไป")}
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mb-1 grid grid-cols-7 text-center text-xs font-medium text-ink-500">
              {weekdays.map((d, i) => (
                <div key={d} className={i === 0 || i === 6 ? "text-coral-500" : ""}>
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-y-1 text-center text-sm">
              {calendarDays.map((date) => {
                const isCurrentMonth = date.getMonth() === currentMonth;
                const isSelected =
                  startDate?.toDateString() === date.toDateString() || endDate?.toDateString() === date.toDateString();
                const isToday = date.toDateString() === today.toDateString();
                return (
                  <button
                    type="button"
                    key={date.toDateString()}
                    disabled={!isCurrentMonth}
                    onClick={() => isCurrentMonth && handleDateClick(date)}
                    className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full transition ${
                      isSelected
                        ? "bg-brand-500 font-semibold text-white"
                        : isInRange(date)
                          ? "bg-brand-50 text-brand-800"
                          : !isCurrentMonth
                            ? "cursor-default text-ink-300"
                            : `text-ink-900 hover:bg-brand-50 ${isToday ? "ring-1 ring-brand-400" : ""}`
                    }`}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 rounded-2xl bg-surface px-3 py-2.5 text-xs text-ink-700">
              <span className="font-medium">{t("calendar_selected_range", "ช่วงวันที่ที่เลือก")}:</span>{" "}
              {startDate ? fmt(startDate) : "-"}
              {endDate ? ` – ${fmt(endDate)}` : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
