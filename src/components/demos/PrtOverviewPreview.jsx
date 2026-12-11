import { ArrowRight, CheckCircle2, Layers, Smartphone, Sparkles } from 'lucide-react';

const PILLARS = [
  {
    title: '1. แถบเมนู หน้าแรก & ความเร็ว',
    badge: 'ใช้งานลื่นไหล',
    accent: '#00ad98',
    Icon: Sparkles,
    items: [
      'แถบเมนู 2 ชั้น + ช่องค้นหาผลลัพธ์ทันที & เปลี่ยนภาษาไทย–อังกฤษทั้งแถบ',
      'จัดหน้าแรกใหม่เป็นแถวเดียว แก้ปัญหาหน้าจอล้นขอบบนมือถือ',
      'สร้างแถบแจ้งเตือนแบบลอย, หน้าจอระหว่างโหลด และจำรายการโปรดไม่โหลดซ้ำ',
    ],
  },
  {
    title: '2. บริการ ตัวกรอง & โปรโมชัน',
    badge: 'ค้นหาง่ายขึ้น',
    accent: '#0284c7',
    Icon: Layers,
    items: [
      'รวมรูปแบบหน้าบริการ สุขภาพ และความงามให้ใช้มาตรฐานเดียวกัน',
      'แถบเลื่อนเลือกช่วงราคา ฿0–฿50,000+ และตัวกรองมือถือแบบรูดลงเพื่อปิด',
      'หน้า /promotion โชว์ Top Deals, ป้ายส่วนลด -XX%, ราคาขีดฆ่า และยอดประหยัด',
    ],
  },
  {
    title: '3. จองคิว ตะกร้า & โปรไฟล์มือถือ',
    badge: 'คล้ายแอปมือถือ',
    accent: '#7c3aed',
    Icon: Smartphone,
    items: [
      'ซ่อนเวลาที่ผ่านแล้วของวันนี้, รองรับ "นัดหมายภายหลัง" และใช้แต้มลดเหลือ ฿0',
      'สลับหน้าต่างดูออเดอร์/ร้องเรียน/กระเป๋าเงินทันทีโดยไม่โหลดหน้าซ้ำ',
      'ช่องกรอกรหัสยืนยัน 6 หลัก, ค้นหาที่อยู่ไทย 77 จังหวัด และบันทึก Contract ข้ามทีม',
    ],
  },
];

export default function PrtOverviewPreview() {
  return (
    <div className="flex flex-col gap-3.5 h-full">
      <div className="flex items-center justify-between rounded-2xl bg-ink-900 px-5 py-3 text-white shadow-sm">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-slate-700 px-3 py-1 font-mono text-sm font-semibold text-slate-200">
            master (เดิม)
          </span>
          <ArrowRight className="h-4 w-4 text-brand-300" />
          <span className="rounded-lg bg-brand-500 px-3 py-1 font-mono text-sm font-bold text-white shadow-sm">
            Branch: PRT (ปรับปรุงพร้อม Merge)
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm text-brand-100">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>ปรับปรุงพื้นฐานเว็บจริงเรียบร้อยก่อนต่อยอดฟีเจอร์ใหม่ (ดูหน้าถัดไปเป็น Live UI Mock)</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 flex-1 min-h-0">
        {PILLARS.map((p) => {
          const Icon = p.Icon;
          return (
            <div
              key={p.title}
              className="envyz-card justify-between"
              style={{ borderTop: `4px solid ${p.accent}` }}
            >
              <div>
                <div className="envyz-card-title mb-2.5">
                  <span className="flex items-center gap-2">
                    <Icon className="h-4.5 w-4.5 shrink-0" style={{ color: p.accent }} />
                    <span>{p.title}</span>
                  </span>
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                    {p.badge}
                  </span>
                </div>
                <ul className="envyz-list" style={{ gap: '8px' }}>
                  {p.items.map((txt) => (
                    <li key={txt}>{txt}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-2 flex items-center justify-between rounded-xl bg-surface px-3 py-2 text-xs text-ink-500">
                <span>
                  สถานะบน Branch <strong className="text-ink-900">PRT</strong>
                </span>
                <span className="font-semibold text-emerald-600">✓ พร้อม Merge</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
