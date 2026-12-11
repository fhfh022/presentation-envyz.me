import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, X } from 'lucide-react';

const INITIAL_ROWS = [
  // 1. ค้นหา & ข้อมูลคลินิก (13 ข้อ)
  { r: 2, cat: 'search', name: 'ค้นหาชื่อหัตถการที่ต้องการ', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 3, cat: 'search', name: 'ค้นหาคลีนิกตามชื่อ', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 4, cat: 'search', name: 'ค้นหาตามปัญหาที่ต้องการแก้ไข', u: '✓', e: '◐', h: '✓', g: '—', note: 'envyz: มีต้นแบบ Quiz ใน v2' },
  { r: 6, cat: 'search', name: 'แสดงรายชื่อคลินิกที่ให้บริการ', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 7, cat: 'search', name: 'แสดงรายละเอียดของคลินิก', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 8, cat: 'search', name: 'แสดงตำแหน่งที่ตั้งของคลินิก', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 9, cat: 'search', name: 'แสดงประเภทบริการของแต่ละคลินิก', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 10, cat: 'search', name: 'ค้นหาคลินิกตามพื้นที่', u: '✓', e: '✓', h: '✓', g: '✓', note: 'envyz: กรองจังหวัด (v2 เพิ่มแผนที่คลินิกใกล้ฉัน & /clinics)' },
  { r: 34, cat: 'search', name: 'กำหนดช่วงราคา', u: '✓', e: '✓', h: '✓', g: '✓', note: 'envyz PRT: Slider 2 หัว ฿0–฿50,000+' },
  { r: 38, cat: 'search', name: 'สามารถเช็คโรงพยาบาล/คลีนิกแต่ละแห่ง', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 39, cat: 'search', name: 'ขึ้นแนะนำหัตถการต่างๆในย่านดัง', u: '✓', e: '—', h: '—', g: '✓', note: 'ช่องว่างที่ควรเพิ่ม' },
  { r: 40, cat: 'search', name: 'แนะนำที่เที่ยวใกล้ๆที่ที่จองไปทำศัลยกรรมพร้อมรายละเอียด', u: '✓', e: '—', h: '—', g: '—', note: 'จุดเด่นเฉพาะตลาดศัลยกรรม UNNI' },
  { r: 24, cat: 'search', name: 'จองหัตถการหรือศัลยกรรมพร้อมกับการท่องเที่ยว', u: '✓', e: '—', h: '—', g: '—', note: 'Medical Tourism (UNNI)' },

  // 2. ราคา, โปรโมชัน & สิทธิพิเศษ (7 ข้อ)
  { r: 5, cat: 'pricing', name: 'ดูหัตถการแนะนำและโปรโมชั่น', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 11, cat: 'pricing', name: 'แสดงราคาของแต่ละหัตถการ', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 12, cat: 'pricing', name: 'แสดงราคาโปรโมชั่น', u: '✓', e: '✓', h: '✓', g: '✓', note: 'envyz PRT: รองรับราคาเดิมขีดฆ่าแล้ว' },
  { r: 13, cat: 'pricing', name: 'แสดงส่วนลดจากคลินิก', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 14, cat: 'pricing', name: 'แสดงสิทธิพิเศษและข้อเสนอจากพันธมิตร', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 47, cat: 'pricing', name: 'โค้ดส่วนลด', u: '✓', e: '◐', h: '✓', g: '✓', note: 'envyz: มีต้นแบบใน v2 / รอหลังบ้าน' },
  { r: 59, cat: 'pricing', name: 'เครดิตเงินคืนเข้ากระเป๋า', u: '—', e: '—', h: '✓', g: '✓', note: 'ช่องว่างที่ควรเพิ่ม (Cashback)' },

  // 3. รีวิว & ความน่าเชื่อถือ (7 ข้อ)
  { r: 15, cat: 'review', name: 'อ่านรีวิวจากผู้ใช้บริการจริง', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 16, cat: 'review', name: 'ดูคะแนนความพึงพอใจของคลินิก', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 17, cat: 'review', name: 'ดูจำนวนรีวิวของแต่ละบริการ', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 18, cat: 'review', name: 'เขียนรีวิวหลังใช้บริการ', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 19, cat: 'review', name: 'รับสิทธิประโยชน์จากการรีวิวตามเงื่อนไข', u: '✓', e: '—', h: '✓', g: '✓', note: 'ช่องว่างที่ควรเพิ่ม (Review Reward)' },
  { r: 26, cat: 'review', name: 'อัปโหลดภาพประกอบรีวิว', u: '✓', e: '—', h: '✓', g: '✓', note: 'ช่องว่างที่ควรเพิ่ม (รูปรีวิว)' },
  { r: 35, cat: 'review', name: 'ดูภาพก่อนและหลังทำ', u: '✓', e: '—', h: '—', g: '—', note: 'ช่องว่างที่ควรเพิ่ม (Before/After)' },

  // 4. การจอง, ปรึกษา, AI & เวชระเบียน (20 ข้อ)
  { r: 20, cat: 'booking', name: 'เข้าถึงสิทธิประโยชน์สำหรับสมาชิก', u: '✓', e: '✓', h: '✓', g: '✓', note: 'ยืนยันจากเว็บจริง: มีแล้ว (Silver–Diamond)' },
  { r: 21, cat: 'booking', name: 'ปรึกษากับคลีนิกโดยตรง', u: '◐', e: '◐', h: '✓', g: '—', note: '**UNNI ต้องติดตั้งแอป / envyz: ต้นแบบ LINE' },
  { r: 22, cat: 'booking', name: 'แชทสอบถามข้อมูลกับคลินิก', u: '◐', e: '—', h: '✓', g: '—', note: 'UNNI: ใช้ผ่านแอป · ช่องว่างสำหรับ envyz' },
  { r: 23, cat: 'booking', name: 'นัดหมายเพื่อเข้ารับบริการ', u: '◐', e: '✓', h: '◐', g: '✓', note: 'จุดเด่น envyz: จองคิวเข้าตารางคลินิกจริง' },
  { r: 25, cat: 'booking', name: 'มีบริการด้านสุขภาพ', u: '—', e: '✓', h: '✓', g: '—', note: 'จุดเด่น envyz (/health & ตรวจสุขภาพ)' },
  { r: 27, cat: 'booking', name: 'ดูข้อมูลประกอบการตัดสินใจเลือกหัตถการ', u: '✓', e: '✓', h: '✓', g: '✓', note: 'v2 เพิ่มข้อมูลแบบแยกหัวข้อ' },
  { r: 28, cat: 'booking', name: 'ปรึกษาแพทย์ออนไลน์', u: '—', e: '—', h: '✓', g: '—', note: 'ช่องว่าง (ปรึกษาแพทย์ทางไกล)' },
  { r: 29, cat: 'booking', name: 'แจ้งเตือนกิจกรรมและโปรโมชั่น', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 30, cat: 'booking', name: 'แจ้งเตือนสิทธิประโยชน์สำหรับสมาชิก', u: '✓', e: '✓', h: '—', g: '✓', note: '' },
  { r: 31, cat: 'booking', name: 'แจ้งปัญหาการใช้งานผ่านระบบช่วยเหลือ', u: '✓', e: '✓', h: '✓', g: '✓', note: 'envyz PRT: แจ้งปัญหา + หน้าต่างตอบกลับ' },
  { r: 32, cat: 'booking', name: 'แสดงวิธีการจอง', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 33, cat: 'booking', name: 'บทความให้ความรู้การดูแลสุขภาพและความงาม', u: '—', e: '◐', h: '✓', g: '—', note: 'envyz: ตัวอย่างบทความรอเปิดใช้งานจริง' },
  { r: 36, cat: 'booking', name: 'เลือกคอร์สที่สนใจลงตระกร้าก่อนจองได้', u: '—', e: '✓', h: '✓', g: '✓', note: 'จุดเด่น envyz: รองรับนัดหมายภายหลัง' },
  { r: 37, cat: 'booking', name: 'สามารถใช้งานการจองบนเว็บได้', u: '—', e: '✓', h: '✓', g: '✓', note: '**UNNI ต้องติดตั้งแอปเท่านั้น' },
  { r: 41, cat: 'booking', name: 'AI แนะนำคลีนิก', u: '✓', e: '◐', h: '—', g: '—', note: 'envyz: ต้นแบบผู้ช่วย AI ใน v2' },
  { r: 42, cat: 'booking', name: 'บันทึกรายการโปรด', u: '✓', e: '✓', h: '✓', g: '✓', note: 'envyz PRT: หน้ารายการโปรด + โหลดไวขึ้น' },
  { r: 43, cat: 'booking', name: 'สามารถเช็คประวัติผลตรวจสุขภาพได้', u: '—', e: '✓', h: '—', g: '—', note: '★ จุดชนะขาดเฉพาะ envyz' },
  { r: 44, cat: 'booking', name: 'เก็บใบรับรองแพทย์และผลเอ็กซเรย์', u: '—', e: '✓', h: '—', g: '—', note: '★ จุดชนะขาดเฉพาะ envyz' },
  { r: 45, cat: 'booking', name: 'popupโฆษณาเด้งขึ้นเมื่อเข้าหน้าเว็บ', u: '✓', e: '—', h: '—', g: '✓', note: 'envyz ตั้งใจไม่ใส่เพื่อความสะอาดตา' },
  { r: 46, cat: 'booking', name: 'AI แชท', u: '✓', e: '◐', h: '—', g: '—', note: 'envyz: ต้นแบบผู้ช่วย AI ใน v2' },

  // 5. ช่องทางการชำระเงิน (11 ข้อ)
  { r: 48, cat: 'payment', name: 'ชำระเงินผ่านบัตรเครดิต', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 49, cat: 'payment', name: 'ชำระเงินผ่านพร้อมเพย์', u: '—', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 50, cat: 'payment', name: 'ชำระเงินผ่านLine pay', u: '—', e: '—', h: '✓', g: '✓', note: 'ช่องทางชำระเงินเพิ่มเติม' },
  { r: 51, cat: 'payment', name: 'ชำระเงินผ่านShopeePay', u: '—', e: '—', h: '✓', g: '✓', note: 'ช่องทางชำระเงินเพิ่มเติม' },
  { r: 52, cat: 'payment', name: 'ชำระเงินผ่านTrue Money', u: '—', e: '—', h: '✓', g: '✓', note: 'ช่องทางชำระเงินเพิ่มเติม' },
  { r: 53, cat: 'payment', name: 'ชำระเงินผ่านการโอนเงิน/โมบายแบงค์กิ้ง', u: '✓', e: '✓', h: '✓', g: '✓', note: '' },
  { r: 54, cat: 'payment', name: 'ชำระเงินผ่านAlipay 支付宝', u: '—', e: '—', h: '—', g: '✓', note: 'รองรับลูกค้านักท่องเที่ยวจีน' },
  { r: 55, cat: 'payment', name: 'ชำระเงินผ่านGoogle pay', u: '—', e: '—', h: '—', g: '✓', note: '' },
  { r: 56, cat: 'payment', name: 'ชำระเงินผ่านเว็บเอง เช่น กระเป๋าเงิน envyz', u: '—', e: '✓', h: '—', g: '✓', note: '★ จุดเด่น envyz Wallet & แต้มคลินิก' },
  { r: 57, cat: 'payment', name: 'ชำระเงินผ่านบิล', u: '—', e: '—', h: '✓', g: '✓', note: '' },
  { r: 58, cat: 'payment', name: 'ผ่อนชำระ', u: '?', e: '✓', h: '✓', g: '✓', note: 'UNNI: ไม่แน่ใจ · envyz: รองรับผ่าน PaySo แล้ว (เสนอโชว์ยอดผ่อนบนการ์ด)' },
];

const FILTERS = [
  { id: 'all', label: 'ทั้งหมด (58)' },
  { id: 'search', label: '1. ค้นหา & คลินิก (13)' },
  { id: 'pricing', label: '2. ราคา & โปรฯ (7)' },
  { id: 'review', label: '3. รีวิว (7)' },
  { id: 'booking', label: '4. จอง/AI/เวชระเบียน (20)' },
  { id: 'payment', label: '5. ชำระเงิน (11)' },
  { id: 'envyz_win', label: '★ จุดเด่น envyz' },
  { id: 'envyz_gap', label: '! ช่องว่างที่ควรเพิ่ม' },
];

const CYCLE_ORDER = ['✓', '—', '◐', '?'];

function badgeClass(val) {
  if (val === '✓') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (val === '◐') return 'bg-amber-50 text-amber-700 border-amber-200';
  if (val === '?') return 'bg-yellow-50 text-yellow-700 border-yellow-200';
  return 'bg-slate-100 text-slate-500 border-slate-300';
}

export default function Matrix58Modal() {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState(INITIAL_ROWS);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((item) => {
      if (q && !item.name.toLowerCase().includes(q) && !item.note.toLowerCase().includes(q)) return false;
      if (filter === 'all') return true;
      if (filter === 'envyz_win') return item.e === '✓' && (item.u !== '✓' || item.h !== '✓' || item.g !== '✓');
      if (filter === 'envyz_gap') return item.e !== '✓' && item.r !== 45;
      return item.cat === filter;
    });
  }, [rows, filter, query]);

  function cycleStatus(r, key) {
    setRows((prev) =>
      prev.map((row) => {
        if (row.r !== r) return row;
        const nextIdx = (CYCLE_ORDER.indexOf(row[key]) + 1) % CYCLE_ORDER.length;
        return { ...row, [key]: CYCLE_ORDER[nextIdx] };
      })
    );
  }

  return (
    <div>
      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-full border border-brand-300 bg-white px-4 py-1.5 text-[13px] font-semibold text-brand-700 shadow-xs transition hover:bg-brand-500 hover:text-white cursor-pointer"
        onClick={() => setOpen(true)}
      >
        ▶ ดูตารางเต็ม 58 หัวข้อ (กรอง/ค้นหาได้)
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[999] flex items-center justify-center bg-ink-900/80 p-5 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            <div className="flex max-h-[88vh] w-full max-w-[1000px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="flex items-center justify-between bg-ink-900 px-5 py-3.5 text-white">
                <div>
                  <div className="text-xs font-semibold text-brand-300">ตารางเปรียบเทียบตลาด · 58 หัวข้อ</div>
                  <div className="text-lg font-bold">UNNI · envyz.me · HDmall · GoWabi (คลิกช่องสถานะเพื่อสลับ ✓ / — / ◐ / ? ได้)</div>
                </div>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20 cursor-pointer"
                  onClick={() => setOpen(false)}
                >
                  <X className="h-4 w-4" /> ปิด
                </button>
              </div>

              <div className="flex flex-col gap-2.5 border-b border-slate-200 bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                          filter === f.id
                            ? 'border-brand-500 bg-brand-500 text-white'
                            : 'border-slate-300 bg-white text-ink-700 hover:border-brand-400'
                        }`}
                        onClick={() => setFilter(f.id)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-500" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      type="text"
                      placeholder="ค้นหาฟีเจอร์..."
                      className="rounded-full border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-ink-900 outline-none focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto bg-white">
                <table className="w-full border-collapse text-xs">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-ink-900 text-white">
                      <th className="w-10 px-3 py-2.5 text-center font-semibold">#</th>
                      <th className="px-3 py-2.5 text-left font-semibold">หัวข้อฟีเจอร์ ({filteredRows.length})</th>
                      <th className="w-20 bg-[#c2410c] px-2 py-2.5 text-center font-semibold">UNNI</th>
                      <th className="w-22 bg-brand-700 px-2 py-2.5 text-center font-semibold">envyz.me</th>
                      <th className="w-20 bg-[#0e7490] px-2 py-2.5 text-center font-semibold">HDmall</th>
                      <th className="w-20 bg-[#a16207] px-2 py-2.5 text-center font-semibold">GoWabi</th>
                      <th className="w-52 px-3 py-2.5 text-left font-semibold">หมายเหตุ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRows.map((row) => (
                      <tr key={row.r} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2 text-center text-ink-500">{row.r - 1}</td>
                        <td className="px-3 py-2 text-left font-medium text-ink-900">{row.name}</td>
                        <td className="px-2 py-2 text-center">
                          <button
                            type="button"
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold cursor-pointer ${badgeClass(row.u)}`}
                            onClick={() => cycleStatus(row.r, 'u')}
                          >
                            {row.u}
                          </button>
                        </td>
                        <td className="bg-brand-50/50 px-2 py-2 text-center">
                          <button
                            type="button"
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold cursor-pointer ${badgeClass(row.e)}`}
                            onClick={() => cycleStatus(row.r, 'e')}
                          >
                            {row.e}
                          </button>
                        </td>
                        <td className="px-2 py-2 text-center">
                          <button
                            type="button"
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold cursor-pointer ${badgeClass(row.h)}`}
                            onClick={() => cycleStatus(row.r, 'h')}
                          >
                            {row.h}
                          </button>
                        </td>
                        <td className="px-2 py-2 text-center">
                          <button
                            type="button"
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold cursor-pointer ${badgeClass(row.g)}`}
                            onClick={() => cycleStatus(row.r, 'g')}
                          >
                            {row.g}
                          </button>
                        </td>
                        <td className="px-3 py-2 text-left text-[11.5px] text-ink-500">{row.note || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
