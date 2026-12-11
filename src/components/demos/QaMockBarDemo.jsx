import { useState } from 'react';

const TIERS = {
  silver: {
    label: 'SILVER',
    hintBtn: '฿6k',
    spend: '฿6,000',
    pts: '600 แต้ม',
    pct: 24,
    bg: 'linear-gradient(135deg,#475569,#94a3b8)',
    hint: 'ซื้ออีก ฿9,000 เพื่ออัปเกรดเป็นระดับ Gold',
    benefit: 'สะสมแต้มเมื่อใช้บริการที่คลินิกในเครือ · รับข่าวสารและโปรโมชันจากคลินิกพันธมิตร',
  },
  gold: {
    label: 'GOLD',
    hintBtn: '฿20k',
    spend: '฿20,000',
    pts: '2,450 แต้ม',
    pct: 52,
    bg: 'linear-gradient(135deg,#b45309,#f59e0b)',
    hint: 'ซื้ออีก ฿30,000 เพื่ออัปเกรดเป็นระดับ Platinum',
    benefit: 'สิทธิประโยชน์ทั้งหมดของระดับ Silver · สิทธิ์รับโปรโมชันและดีลพิเศษสำหรับสมาชิก',
  },
  platinum: {
    label: 'PLATINUM',
    hintBtn: '฿55k',
    spend: '฿55,000',
    pts: '6,800 แต้ม',
    pct: 78,
    bg: 'linear-gradient(135deg,#007366,#00ad98)',
    hint: 'ซื้ออีก ฿35,000 เพื่ออัปเกรดเป็นระดับ Diamond',
    benefit: 'สิทธิประโยชน์ทั้งหมดของระดับ Gold · สิทธิ์เข้าร่วมแคมเปญเฉพาะสมาชิกระดับสูง',
  },
  diamond: {
    label: 'DIAMOND',
    hintBtn: '฿95k',
    spend: '฿95,000',
    pts: '12,500 แต้ม',
    pct: 100,
    bg: 'linear-gradient(135deg,#111c2d,#312e81)',
    hint: 'คุณอยู่ระดับสูงสุดแล้ว (ซ่อนข้อความชวนซื้อเพิ่มอัตโนมัติ)',
    benefit: 'สิทธิประโยชน์ทั้งหมดของระดับ Platinum · สิทธิพิเศษสูงสุดจากคลินิกพันธมิตรที่ร่วมรายการ',
  },
};

export default function QaMockBarDemo() {
  const [tier, setTier] = useState('gold');
  const active = TIERS[tier];

  return (
    <div className="envyz-card justify-between h-full">
      <div>
        <div className="envyz-card-title mb-1.5">
          <span>
            <code className="envyz-code">feat/qa-mock-data-v1</code>
          </span>
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
            ช่วยทดสอบระบบ
          </span>
        </div>
        <p className="text-xs text-ink-500 mb-2.5">
          แถบควบคุม <code className="envyz-code">QaMockBar</code> (?qa_mock=1) สลับระดับสมาชิก Real-time ช่วยปลดล็อกเทสต์ 19 เคส + Mockup บทความ
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ink-900 px-3 py-2 text-white mb-2.5">
          <span className="text-[11.5px] font-semibold text-brand-400">QaMockBar</span>
          <div className="flex flex-wrap gap-1">
            {Object.entries(TIERS).map(([key, val]) => (
              <button
                key={key}
                type="button"
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer transition ${
                  tier === key ? 'bg-brand-500 text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
                onClick={() => setTier(key)}
              >
                {val.label} ({val.hintBtn})
              </button>
            ))}
          </div>
        </div>

        <div
          className="flex flex-col gap-2 rounded-2xl p-4 text-white shadow-md transition-all"
          style={{ background: active.bg }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] tracking-wider opacity-90">ENVYZ MEMBER CARD</span>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold">{active.label}</span>
          </div>
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-[11px] opacity-85">ยอดสะสมทั้งหมด</div>
              <div className="text-2xl font-bold">{active.spend}</div>
            </div>
            <div className="text-right">
              <div className="text-[11px] opacity-85">คะแนนสะสม</div>
              <div className="text-base font-bold">{active.pts}</div>
            </div>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/25">
            <div className="h-full rounded-full bg-white transition-all duration-300" style={{ width: `${active.pct}%` }} />
          </div>
          <div className="text-[11.5px] opacity-95">{active.hint}</div>
        </div>
      </div>

      <div className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-[11.5px] text-brand-900">
        <strong>สิทธิประโยชน์ ({active.label}):</strong> {active.benefit}
      </div>
    </div>
  );
}
