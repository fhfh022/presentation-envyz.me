import React, { useEffect, useMemo, useState } from "react";
import { Clock3, Copy, Flame, TicketPercent } from "lucide-react";
import { QA_MOCK_COUPONS } from "@/lib/qaMockData";
import { showToast } from "@/lib/toast";
import { MockBadge, ServiceMiniCard, serviceById, SectionHeading } from "./proposalShared";

const DEALS = [
  { id: 999104, total: 30, sold: 24 },
  { id: 999109, total: 20, sold: 13 },
  { id: 999102, total: 40, sold: 35 },
];

function useEndOfDayCountdown() {
  const calc = () => {
    const now = new Date();
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    return Math.max(0, Math.floor((end - now) / 1000));
  };
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    const t = setInterval(() => setLeft(calc()), 1000);
    return () => clearInterval(t);
  }, []);
  const h = String(Math.floor(left / 3600)).padStart(2, "0");
  const m = String(Math.floor((left % 3600) / 60)).padStart(2, "0");
  const s = String(left % 60).padStart(2, "0");
  return [h, m, s];
}

function TimeBox({ value, label }) {
  return (
    <div className="flex flex-col items-center">
      <span className="min-w-11 rounded-lg bg-white px-2 py-1 text-center text-xl font-bold tabular-nums text-rose-600 shadow-sm">
        {value}
      </span>
      <span className="mt-0.5 text-[10px] text-white/85">{label}</span>
    </div>
  );
}

export default function DealCountdownStrip() {
  const [h, m, s] = useEndOfDayCountdown();
  const deals = useMemo(() => DEALS.map((d) => ({ ...d, service: serviceById(d.id) })), []);

  const copy = async (code) => {
    try {
      await navigator.clipboard?.writeText(code);
    } catch {
      /* ignore */
    }
    showToast({ message: `คัดลอกโค้ด ${code} แล้ว — นำไปกรอกในตะกร้าด้านล่างได้เลย`, tone: "success", duration: 2600 });
  };

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-card bg-linear-to-r from-rose-500 via-orange-500 to-amber-500 p-4 text-white shadow-lg shadow-rose-500/20 sm:p-5">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" aria-hidden="true" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-white/90">
              <Flame className="h-4 w-4" aria-hidden="true" /> Flash Deal วันนี้เท่านั้น
            </div>
            <div className="mt-0.5 text-xl font-bold sm:text-2xl">ลดสูงสุด 40% · จำนวนสิทธิ์จำกัด</div>
            <div className="mt-1 text-xs text-white/85">ดีลจะหมดเวลาเที่ยงคืนนี้ — ราคากลับเป็นปกติอัตโนมัติ</div>
          </div>
          <div className="flex items-center gap-2">
            <Clock3 className="h-5 w-5 text-white/90" aria-hidden="true" />
            <TimeBox value={h} label="ชั่วโมง" />
            <span className="pb-4 text-xl font-bold">:</span>
            <TimeBox value={m} label="นาที" />
            <span className="pb-4 text-xl font-bold">:</span>
            <TimeBox value={s} label="วินาที" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {deals.map((d) => {
          const pct = Math.round((d.sold / d.total) * 100);
          return (
            <ServiceMiniCard
              key={d.id}
              service={d.service}
              compact
              onBook={(svc) => showToast({ message: `เพิ่ม "${svc.name}" ลงตะกร้าในราคาดีล (ตัวอย่าง)`, tone: "success", duration: 2400 })}
              footer={
                <div className="mt-2">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-rose-100">
                    <div className="h-full rounded-full bg-rose-500" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-rose-600">
                    ขายแล้ว {d.sold}/{d.total} · เหลือ {d.total - d.sold} สิทธิ์
                  </div>
                </div>
              }
            />
          );
        })}
      </div>

      <div className="card p-4">
        <SectionHeading
          eyebrow="โค้ดส่วนลด"
          title="เก็บโค้ดแล้วกรอกในตะกร้า"
          subtitle="กดคัดลอกโค้ด แล้วนำไปกรอกในช่อง “โค้ดส่วนลด” ของตะกร้าจริงด้านล่าง"
          right={<MockBadge />}
        />
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {QA_MOCK_COUPONS.map((c) => (
            <div key={c.code} className="flex items-stretch overflow-hidden rounded-xl border border-dashed border-brand-300 bg-brand-50/50">
              <div className="flex w-20 shrink-0 flex-col items-center justify-center bg-brand-500 px-2 text-center text-white">
                <TicketPercent className="h-5 w-5" aria-hidden="true" />
                <span className="mt-1 text-[11px] font-bold leading-tight">{c.badge}</span>
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1 p-2.5">
                <div className="line-clamp-2 text-xs font-medium text-ink-800">{c.title}</div>
                <div className="text-[10.5px] text-ink-500">{c.expiryLabel}</div>
                <button
                  type="button"
                  onClick={() => copy(c.code)}
                  className="mt-auto inline-flex w-fit items-center gap-1 rounded-full border border-brand-300 bg-white px-2.5 py-1 text-[11px] font-bold tracking-wide text-brand-700 hover:bg-brand-500 hover:text-white cursor-pointer"
                >
                  <Copy className="h-3 w-3" aria-hidden="true" /> {c.code}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
