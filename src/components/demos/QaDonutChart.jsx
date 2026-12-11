export default function QaDonutChart() {
  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <span className="text-[16px] font-bold text-ink-900">สัดส่วนผลการทดสอบรวม</span>
        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
          ไม่มีรายการไม่ผ่าน
        </span>
      </div>

      <div className="flex items-center justify-center py-2">
        <div className="relative h-[168px] w-[168px]">
          <svg viewBox="0 0 160 160" className="h-full w-full">
            <circle cx="80" cy="80" r="64" fill="none" stroke="#e2e8f0" strokeWidth="18" />
            {/* Pass 572/607 = 378.93 / 402.12 */}
            <circle
              cx="80"
              cy="80"
              r="64"
              fill="none"
              stroke="#10b981"
              strokeWidth="18"
              strokeDasharray="378.93 402.12"
              strokeDashoffset="0"
              transform="rotate(-90 80 80)"
            />
            {/* Blocked 25/607 = 16.56 */}
            <circle
              cx="80"
              cy="80"
              r="64"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="18"
              strokeDasharray="16.56 402.12"
              strokeDashoffset="-378.93"
              transform="rotate(-90 80 80)"
            />
            {/* Pending 10/607 = 6.62 */}
            <circle
              cx="80"
              cy="80"
              r="64"
              fill="none"
              stroke="#3b82f6"
              strokeWidth="18"
              strokeDasharray="6.62 402.12"
              strokeDashoffset="-395.49"
              transform="rotate(-90 80 80)"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[32px] font-bold leading-none text-emerald-600">94.2%</span>
            <span className="mt-1 text-[13px] leading-tight text-ink-500">
              ผ่านแล้ว
              <br />
              (572 / 607)
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-3 py-2 text-emerald-800">
          <div className="text-[22px] font-bold leading-tight">572</div>
          <div className="text-[12.5px] font-semibold">ผ่านแล้ว (94.2%)</div>
        </div>
        <div className="rounded-xl border border-amber-200/70 bg-amber-50/70 px-3 py-2 text-amber-800">
          <div className="text-[22px] font-bold leading-tight">25</div>
          <div className="text-[12.5px] font-semibold">รอระบบหลังบ้าน (4.1%)</div>
        </div>
        <div className="rounded-xl border border-blue-200/70 bg-blue-50/70 px-3 py-2 text-blue-800">
          <div className="text-[22px] font-bold leading-tight">10</div>
          <div className="text-[12.5px] font-semibold">รอข้อมูลทดสอบ (1.6%)</div>
        </div>
        <div className="rounded-xl border border-rose-200/70 bg-rose-50/70 px-3 py-2 text-rose-800">
          <div className="text-[22px] font-bold leading-tight">0</div>
          <div className="text-[12.5px] font-semibold">ไม่ผ่าน (0%)</div>
        </div>
      </div>
    </div>
  );
}
