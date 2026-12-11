import { useMemo, useState } from 'react';
import {
  Building2,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  FlaskConical,
  HeartPulse,
  MapPin,
  RotateCcw,
  Search,
  Smile,
  Sparkles,
  Star,
} from 'lucide-react';

const CONCERNS_MAP = {
  health: [
    { label: 'ตรวจสุขภาพ / ตรวจเลือดประจำปี', groupId: 1 },
    { label: 'ปวดคอ บ่า ไหล่ / ออฟฟิศซินโดรม', groupId: 14 },
    { label: 'ขูดหินปูน / ฟอกสีฟัน', groupId: 17 },
  ],
  beauty: [
    { label: 'หน้าเรียว / ยกกระชับ / ลดริ้วรอย', groupId: 6 },
    { label: 'ผิวกระจ่างใส / ลดฝ้า รอยสิว', groupId: 8 },
    { label: 'เติมเต็มใต้ตา ร่องแก้ม ปรับรูปหน้า', groupId: 5 },
  ],
  wellness: [
    { label: 'ดริปวิตามิน เพิ่มความสดชื่น', groupId: 16 },
    { label: 'ดูแลผู้สูงอายุ / ฟื้นฟูร่างกาย', groupId: 15 },
    { label: 'ตรวจวิตามินและภูมิคุ้มกัน', groupId: 4 },
  ],
};

const CLINICS = [
  { id: 1, name: 'Envyz Wellness Clinic', bts: 'BTS อโศก (250 ม.)', rating: '4.9', price: '฿1,490', x: 24, y: 34, perk: 'มีผลแล็บออนไลน์ · จอดรถฟรี' },
  { id: 2, name: 'Aura Aesthetic Clinic', bts: 'BTS สยาม (180 ม.)', rating: '4.8', price: '฿3,900', x: 52, y: 26, perk: 'ไม่ Upsell · แพทย์เฉพาะทาง' },
  { id: 3, name: 'BKK Dental & Smile', bts: 'MRT พระราม 9 (300 ม.)', rating: '4.9', price: '฿890', x: 74, y: 54, perk: 'ผ่อน 0% · เปิดถึง 20:00' },
  { id: 4, name: 'Khon Kaen Med Center', bts: 'อ.เมือง ขอนแก่น', rating: '4.8', price: '฿1,200', x: 38, y: 72, perk: 'จองคิวแพทย์ทันที' },
];

export default function ProposedDiscoveryDemo() {
  const [tab, setTab] = useState('hero');
  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState('health');
  const [concern, setConcern] = useState(null);
  const [budget, setBudget] = useState(null);
  const [activeClinicId, setActiveClinicId] = useState(1);

  const quizRecommendations = useMemo(() => {
    if (goal === 'beauty') {
      return [
        { name: 'Ultraformer III ยกกระชับ', clinic: 'Aura Aesthetic Clinic', price: '฿9,900' },
        { name: 'Pico Laser หน้าใส ลดรอยสิว', clinic: 'Envyz Skin Studio', price: '฿4,500' },
      ];
    }
    if (goal === 'wellness') {
      return [
        { name: 'Vitamin IV Drip สูตรฟื้นฟู', clinic: 'Envyz Wellness Clinic', price: '฿1,490' },
        { name: 'ตรวจภูมิแพ้ & วิตามิน 18 ชนิด', clinic: 'Envyz Wellness Clinic', price: '฿2,900' },
      ];
    }
    return [
      { name: 'โปรแกรมตรวจสุขภาพ 14 รายการ', clinic: 'Envyz Wellness Clinic', price: '฿3,430' },
      { name: 'กายภาพบำบัด Shockwave คอ บ่า ไหล่', clinic: 'BKK Rehab Clinic', price: '฿1,590' },
    ];
  }, [goal]);

  const selectedClinic = useMemo(() => CLINICS.find((c) => c.id === activeClinicId) || CLINICS[0], [activeClinicId]);

  return (
    <div className="grid grid-cols-12 gap-4 h-full">
      {/* Left Summary */}
      <div className="col-span-5 envyz-card justify-between" style={{ borderTop: '4px solid #00ad98' }}>
        <div>
          <div className="envyz-card-title mb-2">
            <span>ด้านที่ 1: ช่วยค้นหาและตัดสินใจง่ายขึ้น</span>
          </div>
          <ul className="envyz-list" style={{ gap: '9px' }}>
            <li>
              <strong>Split Hero + แยกสีหมวดหมู่:</strong> ทางลัดเข้าหมวดตรวจสุขภาพ, ความงาม, ทันตกรรม และคลินิกใกล้ฉันทันที
            </li>
            <li>
              <strong>ค้นหาตามปัญหา + แบบสอบถาม (Quiz):</strong> ตอบคำถาม 3 ขั้นตอนแล้วแนะนำแพ็กเกจตรงปัญหาและงบ
            </li>
            <li>
              <strong>แผนที่คลินิกใกล้ฉัน &amp; BTS/MRT:</strong> กดหมุดบนแผนที่ดูราคาเริ่มต้น เรตติ้ง และระยะทางจากรถไฟฟ้า
            </li>
            <li>
              <strong>สรุปรายละเอียดแพ็กเกจแบบอ่านง่าย:</strong> แยกสิ่งที่รวม การเตรียมตัว และเงื่อนไขชัดเจน
            </li>
          </ul>
        </div>

        <div className="rounded-xl bg-brand-50 p-3 text-xs text-brand-900">
          คลิกปุ่มแท็บด้านขวาเพื่อดูและทดลองกด <strong>Mock UI จริง</strong> ทั้ง 3 หน้าจอได้เลยครับ
        </div>
      </div>

      {/* Right Interactive Live Mock */}
      <div className="col-span-7 flex flex-col gap-2.5 min-h-0">
        <div className="flex gap-1.5">
          <button
            type="button"
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
              tab === 'hero' ? 'border-brand-500 bg-brand-500 text-white shadow-xs' : 'border-slate-200 bg-white text-ink-700'
            }`}
            onClick={() => setTab('hero')}
          >
            1. Split Hero &amp; ทางลัดสีหมวด
          </button>
          <button
            type="button"
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
              tab === 'quiz' ? 'border-brand-500 bg-brand-500 text-white shadow-xs' : 'border-slate-200 bg-white text-ink-700'
            }`}
            onClick={() => setTab('quiz')}
          >
            2. Concern Quiz 3 ขั้นตอน
          </button>
          <button
            type="button"
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
              tab === 'map' ? 'border-brand-500 bg-brand-500 text-white shadow-xs' : 'border-slate-200 bg-white text-ink-700'
            }`}
            onClick={() => setTab('map')}
          >
            3. Interactive Clinic Map
          </button>
        </div>

        {tab === 'hero' && (
          <div className="flex flex-1 flex-col justify-between rounded-2xl border border-slate-200 bg-gradient-to-b from-brand-50/60 to-white p-4 shadow-sm">
            <div>
              <div className="text-xs font-semibold text-brand-700">จองคิวคลินิก Real-time + ดูผลตรวจในบัญชีเดียว</div>
              <div className="mt-0.5 text-xl font-bold text-ink-900">ค้นหาบริการสุขภาพและความงามที่เหมาะกับคุณ</div>

              <div className="mt-2.5 flex items-center gap-1.5 rounded-full border border-slate-200 bg-white p-1.5 shadow-sm">
                <Search className="ml-2.5 h-4 w-4 shrink-0 text-ink-500" />
                <input
                  type="text"
                  placeholder="ค้นหาหัตถการ, ตรวจสุขภาพ, ชื่อคลินิก..."
                  className="flex-1 bg-transparent px-1 text-xs text-ink-900 outline-none"
                />
                <span className="rounded-full bg-surface px-3 py-1 text-[11.5px] font-medium text-ink-700">ทุกจังหวัด ▾</span>
                <button type="button" className="rounded-full bg-brand-500 px-4 py-1.5 text-xs font-semibold text-white">
                  ค้นหา
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 my-2">
              <div className="flex items-center gap-2.5 rounded-xl border border-health-100 bg-gradient-to-br from-health-50 to-white p-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-health-500 text-white">
                  <HeartPulse className="h-4.5 w-4.5" />
                </span>
                <div>
                  <div className="text-xs font-bold text-ink-900">ตรวจสุขภาพ &amp; วัคซีน</div>
                  <div className="text-[11px] text-ink-500">ดูผลแล็บออนไลน์ได้</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-beauty-100 bg-gradient-to-br from-beauty-50 to-white p-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-beauty-500 text-white">
                  <Sparkles className="h-4.5 w-4.5" />
                </span>
                <div>
                  <div className="text-xs font-bold text-ink-900">ความงาม &amp; ผิวพรรณ</div>
                  <div className="text-[11px] text-ink-500">เทียบราคาและรีวิวจริง</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white">
                  <Smile className="h-4.5 w-4.5" />
                </span>
                <div>
                  <div className="text-xs font-bold text-ink-900">ทันตกรรม</div>
                  <div className="text-[11px] text-ink-500">ขูดหินปูน ฟอกสีฟัน จัดฟัน</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-gradient-to-br from-deal-50 to-white p-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-deal-500 text-white">
                  <Building2 className="h-4.5 w-4.5" />
                </span>
                <div>
                  <div className="text-xs font-bold text-ink-900">คลินิกใกล้ฉัน</div>
                  <div className="text-[11px] text-ink-500">ดูแผนที่ &amp; ทีมแพทย์</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-[11px] font-medium text-ink-700">
              <span className="flex items-center gap-1">
                <CalendarCheck className="h-3.5 w-3.5 text-brand-500 shrink-0" /> จองคิว Real-time
              </span>
              <span className="flex items-center gap-1">
                <FlaskConical className="h-3.5 w-3.5 text-brand-500 shrink-0" /> ดูผลแล็บ/เอกซเรย์
              </span>
              <span className="flex items-center gap-1">
                <Star className="h-3.5 w-3.5 text-amber-400 shrink-0" /> รีวิวผู้ใช้จริง
              </span>
              <span className="flex items-center gap-1">
                <CreditCard className="h-3.5 w-3.5 text-brand-500 shrink-0" /> ผ่อน 0% &amp; แต้ม
              </span>
            </div>
          </div>
        )}

        {tab === 'quiz' && (
          <div className="flex flex-1 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-brand-700">Interactive Guided Quiz (3 ขั้นตอน)</div>
                <div className="text-base font-bold text-ink-900">เลือกไม่ถูก? ให้ระบบช่วยแนะนำบริการที่ตรงใจ</div>
              </div>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 text-xs text-ink-600 hover:bg-surface cursor-pointer"
                onClick={() => {
                  setStep(1);
                  setConcern(null);
                  setBudget(null);
                }}
              >
                <RotateCcw className="h-3 w-3" /> เริ่มใหม่
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs">
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  className={`rounded-full px-3 py-0.5 font-semibold ${
                    step >= n ? 'bg-brand-500 text-white' : 'bg-slate-100 text-ink-500'
                  }`}
                >
                  ขั้นที่ {n}
                </span>
              ))}
              {step === 4 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-0.5 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" /> แนะนำบริการที่ตรงกับคุณ
                </span>
              )}
            </div>

            {step === 1 && (
              <div className="grid grid-cols-3 gap-2.5 my-2">
                {[
                  { id: 'health', label: 'ตรวจสุขภาพ / ดูแลโรค', sub: 'ตรวจเลือด วัคซีน กายภาพ ฟัน' },
                  { id: 'beauty', label: 'ความงาม / ผิวพรรณ', sub: 'โบท็อกซ์ ฟิลเลอร์ ยกกระชับ' },
                  { id: 'wellness', label: 'ฟื้นฟูร่างกาย / เวลเนส', sub: 'วิตามินบำบัด ชะลอวัย' },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className="flex flex-col items-start rounded-xl border border-slate-200 bg-surface p-3 text-left transition hover:border-brand-500 hover:bg-brand-50 cursor-pointer"
                    onClick={() => {
                      setGoal(g.id);
                      setStep(2);
                    }}
                  >
                    <span className="text-sm font-bold text-ink-900">{g.label}</span>
                    <span className="mt-1 text-xs text-ink-500">{g.sub}</span>
                  </button>
                ))}
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-2 my-2">
                <div className="text-xs font-semibold text-ink-700">เลือกปัญหาหรือจุดที่กังวล:</div>
                <div className="grid grid-cols-1 gap-2">
                  {CONCERNS_MAP[goal].map((c) => (
                    <button
                      key={c.label}
                      type="button"
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink-900 hover:border-brand-500 hover:bg-brand-50 cursor-pointer"
                      onClick={() => {
                        setConcern(c);
                        setStep(3);
                      }}
                    >
                      <span>{c.label}</span>
                      <span className="text-brand-600">เลือก →</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="flex flex-col gap-2 my-2">
                <div className="text-xs font-semibold text-ink-700">งบประมาณที่ต้องการ ({concern?.label}):</div>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { label: 'ไม่เกิน ฿2,500', max: 2500 },
                    { label: '฿2,500 – ฿8,000', max: 8000 },
                    { label: 'ทุกช่วงงบประมาณ', max: null },
                  ].map((b) => (
                    <button
                      key={b.label}
                      type="button"
                      className="rounded-xl border border-slate-200 bg-surface px-3 py-3 text-xs font-bold text-ink-900 hover:border-brand-500 hover:bg-brand-50 cursor-pointer"
                      onClick={() => {
                        setBudget(b);
                        setStep(4);
                      }}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="grid grid-cols-2 gap-2.5 my-2">
                {quizRecommendations.map((rec) => (
                  <div
                    key={rec.name}
                    className="flex flex-col justify-between rounded-xl border border-brand-200 bg-brand-50/40 p-3"
                  >
                    <div>
                      <div className="text-[11px] text-ink-500">{rec.clinic}</div>
                      <div className="text-sm font-bold text-ink-900">{rec.name}</div>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-base font-bold text-coral-500">{rec.price}</span>
                      <span className="rounded-full bg-brand-500 px-3 py-1 text-[11px] font-semibold text-white">ดูสล็อตว่าง</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="text-[11.5px] text-ink-500">
              เป้าหมาย: <strong>{goal}</strong> · ความกังวล: <strong>{concern?.label || '—'}</strong> · งบ:{' '}
              <strong>{budget?.label || '—'}</strong>
            </div>
          </div>
        )}

        {tab === 'map' && (
          <div className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-brand-200 bg-gradient-to-br from-[#eef7f6] via-[#f4f8fb] to-[#e7f3f9] p-3.5 shadow-sm">
            <div className="flex items-center justify-between z-10">
              <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-ink-900 shadow-xs">
                คลิกหมุดบนแผนที่เพื่อดูคลินิกและราคาเริ่มต้น
              </span>
              <span className="rounded-full bg-brand-500 px-2.5 py-0.5 text-[11px] font-semibold text-white">ใกล้ BTS / MRT</span>
            </div>

            <div className="relative flex-1 my-1">
              <div
                className="pointer-events-none absolute inset-0 opacity-30"
                style={{
                  backgroundImage:
                    'linear-gradient(#94a3b8 1px, transparent 1px), linear-gradient(90deg, #94a3b8 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />
              {CLINICS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold shadow-md transition cursor-pointer ${
                    activeClinicId === c.id
                      ? 'z-20 scale-110 border-white bg-ink-900 text-white'
                      : 'z-10 border-brand-300 bg-white text-brand-700 hover:bg-brand-50'
                  }`}
                  style={{ left: `${c.x}%`, top: `${c.y}%` }}
                  onClick={() => setActiveClinicId(c.id)}
                >
                  <MapPin className={`h-3.5 w-3.5 ${activeClinicId === c.id ? 'text-brand-300' : 'text-coral-500'}`} />
                  <span>{c.price}</span>
                </button>
              ))}
            </div>

            <div className="z-10 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 shadow-md">
              <div>
                <div className="flex items-center gap-2">
                  <strong className="text-sm text-ink-900">{selectedClinic.name}</strong>
                  <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {selectedClinic.rating}
                  </span>
                </div>
                <div className="text-xs text-ink-500">
                  {selectedClinic.bts} · {selectedClinic.perk}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-ink-500">เริ่มต้น</div>
                <div className="text-base font-bold text-coral-500">{selectedClinic.price}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
