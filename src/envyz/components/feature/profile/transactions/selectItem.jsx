// dropdown ตัวกรองหน้าประวัติการซื้อ — items = [{ value, label }] · value "__month__" = เปิดตัวเลือกเดือน
// onDataSelect(value) · onMonthClick("YYYY-MM" | "") ("" = ล้างตัวกรองเดือน)
import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, ChevronUp, Calendar, ChevronRight, ChevronLeft, TimerReset } from "lucide-react";

export const MONTH_ITEM = "__month__";

const ym = (year, monthIndex) => `${year}-${String(monthIndex + 1).padStart(2, "0")}`;

function SelectItem({ items, title, value, onDataSelect, onMonthClick, monthLabels, resetLabel, pickMonthLabel }) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);
  const [year, setYear] = useState(new Date().getFullYear());
  const [isOpenMonth, setIsOpenMonth] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setIsOpen(false);
        setIsOpenMonth(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const isMonthValue = /^\d{4}-\d{2}$/.test(value || "");
  const shownLabel = isMonthValue
    ? `${monthLabels?.[Number(value.slice(5, 7)) - 1] || value.slice(5, 7)} ${value.slice(0, 4)}`
    : items.find((i) => i.value === value)?.label || title;

  return (
    <div className="flex justify-center w-full max-w-50" ref={ref}>
      <div className="relative w-full">
        <button
          onClick={() => {
            setIsOpen(!isOpen);
            setIsOpenMonth(false);
          }}
          className={`${isOpen ? "rounded-t-3xl" : "rounded-3xl"} w-full h-full px-4 py-1 text-base cursor-pointer flex items-center justify-between bg-[#EFF4FA]`}
        >
          <span className="truncate">{shownLabel}</span>
          {isOpen ? <ChevronUp className="w-5 h-5 text-gray-600" /> : <ChevronDown className="w-5 h-5 text-gray-600" />}
        </button>

        {isOpen && (
          <div className="absolute left-0 top-full w-full bg-[#EFF4FA] shadow-xs z-10 rounded-b-3xl">
            <ul className="max-h-96 overflow-y-auto text-center px-2 pb-4">
              {items.map((item, index) =>
                item.value === MONTH_ITEM ? (
                  <li key={item.value} className="cursor-pointer hover:bg-[#f5f8fd] grid gap-1 items-center justify-center border-b">
                    <button onClick={() => setIsOpenMonth(!isOpenMonth)} className="flex gap-1 py-1">
                      <Calendar className="size-5" />
                      <p>{item.label}</p>
                    </button>
                    {isOpenMonth && (
                      <div className="w-80 absolute right-0 top-1 rounded-lg shadow-lg bg-[#EFF4FA] text-center p-4 z-20">
                        <div className="flex justify-between items-center mb-4">
                          <div className="text-sm grid justify-start gap-1">
                            <span className="text-lg">{pickMonthLabel}</span>
                            <button
                              onClick={() => {
                                onMonthClick && onMonthClick("");
                                setIsOpenMonth(false);
                                setIsOpen(false);
                              }}
                              className="flex items-center gap-1 px-2 py-1 text-white bg-yellow-500 rounded-md hover:bg-yellow-400 transition-colors"
                            >
                              <TimerReset className="size-5" />
                              <span>{resetLabel}</span>
                            </button>
                          </div>
                          <button
                            onClick={() => setYear(year - 1)}
                            className="text-xl p-1 text-white bg-secondary hover:bg-primary transition-colors rounded-lg"
                          >
                            <ChevronLeft />
                          </button>
                          <span className="font-semibold text-lg">{year}</span>
                          <button
                            onClick={() => setYear(year + 1)}
                            className="text-xl p-1 text-white bg-secondary hover:bg-primary transition-colors rounded-lg"
                          >
                            <ChevronRight />
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {(monthLabels || []).map((m, mi) => (
                            <button
                              key={m}
                              onClick={() => {
                                onMonthClick && onMonthClick(ym(year, mi));
                                setIsOpenMonth(false);
                                setIsOpen(false);
                              }}
                              className={`py-2 rounded hover:bg-secondary hover:text-white transition-colors ${
                                value === ym(year, mi) ? "bg-primary text-white font-semibold" : "hover:bg-gray-100"
                              }`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </li>
                ) : (
                  <li
                    key={item.value}
                    onClick={() => {
                      onDataSelect && onDataSelect(item.value);
                      setIsOpen(false);
                    }}
                    className={`cursor-pointer py-1 hover:bg-[#f5f8fd] transition-all ${index === 0 ? "border-y" : "border-b"}`}
                  >
                    {item.label}
                  </li>
                )
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default SelectItem;
