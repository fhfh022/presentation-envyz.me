import { useMemo, useState } from 'react';
import { Gift, Tag, Users } from 'lucide-react';

const PROMO_MAP = {
  ENVYZ200: 'ใช้โค้ด ENVYZ200 สำเร็จ: ลดทันที ฿200',
  WELCOME10: 'ใช้โค้ด WELCOME10 สำเร็จ: ลด 10% (สูงสุด ฿500)',
  BEAUTY300: 'ใช้โค้ด BEAUTY300 สำเร็จ: ลดเพิ่ม ฿300 หมวดความงาม',
};

export default function V2PitchSandboxDemo() {
  const [tab, setTab] = useState('promo');
  const [promoInput, setPromoInput] = useState('ENVYZ200');
  const [promoResult, setPromoResult] = useState('ใช้โค้ด ENVYZ200 สำเร็จ: ลดทันที ฿200');
  const [guests, setGuests] = useState(2);
  const [recipient, setRecipient] = useState('คุณแม่สมใจ');
  const [giftNote, setGiftNote] = useState('สุขสันต์วันเกิดครับ ขอให้สุขภาพแข็งแรง');

  const unitPrice = 3430;
  const groupTotal = useMemo(() => (guests * unitPrice).toLocaleString(), [guests]);

  function applyCode(code) {
    const c = (code || promoInput).trim().toUpperCase();
    setPromoInput(c);
    setPromoResult(PROMO_MAP[c] || `ไม่พบโค้ด ${c} (ลอง ENVYZ200 / WELCOME10 / BEAUTY300)`);
  }

  return (
    <div className="grid grid-cols-12 gap-4 h-full">
      {/* Left Summary */}
      <div className="col-span-5 envyz-card justify-between" style={{ borderTop: '4px solid #f97316' }}>
        <div>
          <div className="envyz-card-title mb-2">
            <span>
              <code className="envyz-code">feat/ui-refresh-v2-prototype</code>
            </span>
            <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
              ตัวอย่างเสนอทีม
            </span>
          </div>
          <ul className="envyz-list" style={{ gap: '8px' }}>
            <li>
              <strong>ต้นแบบ UI Redesign &amp; ฟีเจอร์คู่แข่งครบชุด:</strong> แตกสาขาแยกจาก{' '}
              <code className="envyz-code">PRT</code> เพื่อใช้ Demo ให้ทีมดูเห็นภาพจริง
            </li>
            <li>
              <strong>Promo Code ในตะกร้า:</strong> ทดสอบกรอกโค้ดลดราคาคำนวณส่วนลดทันที
            </li>
            <li>
              <strong>จองเป็นคู่ / หลายคน (1–4 ท่าน):</strong> แก้จุดอ่อนคู่แข่งที่ต้องกดจองแยกทีละคน
            </li>
            <li>
              <strong>ส่งเป็นของขวัญ (Gift Voucher):</strong> ซื้อแพ็กเกจสุขภาพ/ความงามส่งเป็นการ์ดดิจิทัลให้คนสำคัญ
            </li>
          </ul>
        </div>

        <div className="rounded-xl bg-orange-50 p-3 text-xs text-orange-900">
          เปิดโหมด <code className="envyz-code">?qa_mock=1</code> → เลือก Preset <strong>UI v2 Pitch Demo</strong> ได้บนเว็บจริงโดยไม่กระทบผู้ใช้ทั่วไป
        </div>
      </div>

      {/* Right Mini Browser Sandbox */}
      <div className="col-span-7 flex flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-md">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-4 py-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="rounded-full bg-white px-4 py-0.5 font-mono text-[11px] text-ink-500 border border-slate-200">
            envyz.me/?qa_mock=1&amp;preset=ui-v2
          </div>
          <div className="text-[11px] font-semibold text-brand-700">Interactive Demo</div>
        </div>

        <div className="flex gap-2 border-b border-slate-200 bg-surface px-4 py-2.5">
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${
              tab === 'promo' ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-200 bg-white text-ink-700'
            }`}
            onClick={() => setTab('promo')}
          >
            <Tag className="h-3.5 w-3.5" /> โค้ดส่วนลดในตะกร้า
          </button>
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${
              tab === 'group' ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-200 bg-white text-ink-700'
            }`}
            onClick={() => setTab('group')}
          >
            <Users className="h-3.5 w-3.5" /> จองเป็นคู่ / หลายคน
          </button>
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${
              tab === 'gift' ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-200 bg-white text-ink-700'
            }`}
            onClick={() => setTab('gift')}
          >
            <Gift className="h-3.5 w-3.5" /> ส่งเป็นของขวัญ (Gift)
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-center p-5 bg-white">
          {tab === 'promo' && (
            <div className="flex flex-col gap-3">
              <div className="text-sm font-bold text-ink-900">ทดลองใช้ Promo Code ในหน้าตะกร้า (/cart)</div>
              <div className="flex gap-2">
                <input
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  type="text"
                  className="flex-1 rounded-full border border-slate-300 px-4 py-2 text-xs text-ink-900 outline-none focus:border-brand-500"
                />
                <button
                  type="button"
                  className="rounded-full bg-brand-500 px-5 py-2 text-xs font-semibold text-white hover:bg-brand-600 cursor-pointer"
                  onClick={() => applyCode()}
                >
                  ใช้โค้ด
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['ENVYZ200', 'WELCOME10', 'BEAUTY300'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="rounded-full border border-slate-200 bg-surface px-3 py-1 text-xs font-semibold text-ink-700 hover:border-brand-400 cursor-pointer"
                    onClick={() => applyCode(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs font-medium text-brand-800">
                {promoResult}
              </div>
            </div>
          )}

          {tab === 'group' && (
            <div className="flex flex-col gap-3">
              <div className="text-sm font-bold text-ink-900">จองเป็นคู่ หรือมาเป็นกลุ่มในออเดอร์เดียว (/booking)</div>
              <p className="text-xs text-ink-500">เลือกจำนวนผู้เข้ารับบริการ (โปรแกรมตรวจสุขภาพ ฿3,430 / ท่าน) เพื่อจองเวลาเดียวกัน</p>
              <div className="flex gap-2">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`flex-1 rounded-xl border py-2.5 text-xs font-bold cursor-pointer transition ${
                      guests === n
                        ? 'border-brand-500 bg-brand-500 text-white shadow-xs'
                        : 'border-slate-200 bg-surface text-ink-900'
                    }`}
                    onClick={() => setGuests(n)}
                  >
                    {n} ท่าน {n === 2 ? '(มาเป็นคู่)' : ''}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-surface px-4 py-3">
                <span className="text-xs text-ink-700">
                  ยอดรวมสำหรับ <strong>{guests} ท่าน</strong> (นัดเวลาเดียวกัน)
                </span>
                <span className="text-lg font-bold text-coral-500">฿{groupTotal}</span>
              </div>
            </div>
          )}

          {tab === 'gift' && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  type="text"
                  placeholder="ชื่อผู้รับของขวัญ"
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-brand-500"
                />
                <input
                  value={giftNote}
                  onChange={(e) => setGiftNote(e.target.value)}
                  type="text"
                  placeholder="ข้อความอวยพร"
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-brand-500"
                />
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-brand-800 via-brand-600 to-ink-900 p-4 text-white shadow-md">
                <div className="flex items-center justify-between text-[11px] opacity-85">
                  <span>ENVYZ DIGITAL GIFT VOUCHER</span>
                  <span>🎁 ส่งต่อได้ทันที</span>
                </div>
                <div className="mt-2 text-base font-bold">สำหรับ: {recipient || 'ผู้รับคนสำคัญ'}</div>
                <div className="mt-1 text-xs text-brand-100">“{giftNote}”</div>
                <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-2 text-xs">
                  <span>โปรแกรมตรวจสุขภาพ 14 รายการ</span>
                  <span className="font-bold text-amber-300">฿3,430</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
