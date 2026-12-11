const ITEMS = [
  {
    title: '1. บัตรเครดิต/เดบิตที่บันทึกไว้',
    count: 11,
    pct: '100%',
    desc: 'รอเชื่อมต่อระบบเก็บข้อมูลบัตรกับผู้ให้บริการชำระเงิน (ฝั่งหน้าเว็บทำหน้าจอต้นแบบไว้แล้ว)',
  },
  {
    title: '2. เงื่อนไขเวลาของผู้แนะนำบริการ (7 วัน / รายเดือน)',
    count: 6,
    pct: '54.5%',
    desc: 'ติดเงื่อนไขรอยืนยันหลังจ่าย 7 วัน, เพดาน ฿2,000, การชวนตัวเอง และบัญชีที่อนุมัติแล้ว',
  },
  {
    title: '3. ยกเลิกเชื่อมบัญชีโซเชียล & ลบบัญชีครบ 30 วัน',
    count: 4,
    pct: '36.4%',
    desc: 'รอระบบหลังบ้านเปิดคำสั่งตัดการเชื่อมต่อจริง และจำลองการลบบัญชีถาวรเมื่อครบ 30 วัน',
  },
  {
    title: '4. ชำระเงินจริง & ตัดแต้มสะสมคลินิก',
    count: 3,
    pct: '27.3%',
    desc: 'รอทดสอบการจ่ายเงินจริง และรอระบบคลินิกรองรับคำสั่งซื้อที่ใช้แต้มลดจนเหลือ ฿0',
  },
  {
    title: '5. ข้อความแจ้งเตือน 2 ภาษา (ไทย / อังกฤษ)',
    count: 1,
    pct: '9.1%',
    desc: 'รอระบบหลังบ้านส่งข้อความภาษาอังกฤษมาให้ครบ (หน้าเว็บรองรับการแสดงผลไว้แล้ว)',
  },
];

export default function BlockedBars() {
  return (
    <div className="flex flex-col gap-2.5">
      {ITEMS.map((item) => (
        <div key={item.title} className="rounded-xl border border-slate-100 bg-surface/60 px-3 py-2">
          <div className="flex justify-between text-[13.5px] font-semibold text-ink-900">
            <span>{item.title}</span>
            <span className="shrink-0 text-amber-700">{item.count} รายการ</span>
          </div>
          <div className="my-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
            <div
              className="h-full rounded-full"
              style={{ width: item.pct, background: 'linear-gradient(90deg, #f59e0b, #d97706)' }}
            />
          </div>
          <div className="text-[12px] leading-snug text-ink-500">{item.desc}</div>
        </div>
      ))}
    </div>
  );
}
