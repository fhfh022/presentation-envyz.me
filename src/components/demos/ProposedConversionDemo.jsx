import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Bot,
  CalendarClock,
  CreditCard,
  MessageCircle,
  Scale,
  Send,
  Sparkles,
  Stethoscope,
} from 'lucide-react';

const SERVICES = [
  { id: 0, name: 'HIFU 400 ช็อต', clinic: 'Aura Clinic', price: 5900, rating: '4.9', shot: '400 ช็อต' },
  { id: 1, name: 'Ultraformer III', clinic: 'Envyz Skin', price: 9900, rating: '4.8', shot: '300 ช็อต' },
  { id: 2, name: 'Pico Laser', clinic: 'Envyz Skin', price: 4500, rating: '4.7', shot: 'ทั่วหน้า' },
];

const DOCTORS = [
  { name: 'พญ.ณัฐชา วงศ์สุวรรณ', role: 'แพทย์เฉพาะทางผิวหนัง & เลเซอร์', license: 'ว.48291', exp: 'ประสบการณ์ 9 ปี' },
  { name: 'นพ.ธีรภัทร จิรวัฒน์', role: 'เวชศาสตร์ชะลอวัย & ตรวจสุขภาพ', license: 'ว.51042', exp: 'ประสบการณ์ 7 ปี' },
];

export default function ProposedConversionDemo() {
  const [tab, setTab] = useState('compare');
  const [selectedCmp, setSelectedCmp] = useState([0, 1]);
  const [months, setMonths] = useState(6);
  const [starFilter, setStarFilter] = useState('all');
  const [rebookConfirmed, setRebookConfirmed] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      text: 'สวัสดีครับ! ผมคือ envyz AI อยากให้ช่วยเปรียบเทียบหัตถการ หรือแนะนำแพ็กเกจตามงบประมาณ กดเลือกคำถามด้านล่างได้เลยครับ',
    },
  ]);

  function toggleCmp(id) {
    setSelectedCmp((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      return [...prev, id];
    });
  }

  const cmpCols = useMemo(() => SERVICES.filter((s) => selectedCmp.includes(s.id)), [selectedCmp]);
  const monthlyPay = useMemo(() => Math.round(9900 / months).toLocaleString(), [months]);

  function askAi(prompt) {
    if (prompt.includes('HIFU')) {
      setMessages([
        { role: 'user', text: prompt },
        {
          role: 'ai',
          text: 'Ultraformer III ลงลึกถึงชั้น SMAS เสถียรกว่า HIFU ทั่วไป แนะนำแพ็กเกจยอดนิยมนี้ครับ:',
          rec: { title: 'Ultraformer III 300 ช็อต · Envyz Skin', price: '฿9,900 (ผ่อน 0% ฿990/ด.)' },
        },
      ]);
    } else {
      setMessages([
        { role: 'user', text: prompt },
        {
          role: 'ai',
          text: 'แนะนำโปรแกรมตรวจสุขภาพประจำปีพร้อมดูผลแล็บออนไลน์ในบัญชี envyz.me ได้ทันทีครับ:',
          rec: { title: 'ตรวจสุขภาพ 14 รายการ · Envyz Wellness', price: '฿3,430 (ลด 30%)' },
        },
      ]);
    }
  }

  return (
    <div className="grid grid-cols-12 gap-4 h-full">
      {/* Left Summary */}
      <div className="col-span-5 envyz-card justify-between" style={{ borderTop: '4px solid #3b82f6' }}>
        <div>
          <div className="envyz-card-title mb-2">
            <span>ด้านที่ 2 &amp; 3: ความคุ้มค่า, น่าเชื่อถือ &amp; ดูแลต่อเนื่อง</span>
          </div>
          <ul className="envyz-list" style={{ gap: '8px' }}>
            <li>
              <strong>เปรียบเทียบแพ็กเกจ + ผ่อน 0%:</strong> เทียบราคา/คลินิกสูงสุด 4 รายการ พร้อมคำนวณยอดผ่อน 3–10 เดือน
            </li>
            <li>
              <strong>แท็บทีมแพทย์ &amp; รีวิวแนบรูป:</strong> แสดงเลขใบประกอบวิชาชีพ, รูปรีวิวจริง และคำตอบจากคลินิก
            </li>
            <li>
              <strong>แจ้งเตือนนัดซ้ำ (Smart Re-book):</strong> เตือนจากคอร์สคงเหลือจริงของลูกค้า กดจองต่อได้ทันที
            </li>
            <li>
              <strong>ปรึกษา LINE + ผู้ช่วย AI:</strong> ตอบคำถามเทียบหัตถการและแนะนำแพ็กเกจตรงงบ
            </li>
          </ul>
        </div>

        <div className="rounded-xl bg-blue-50 p-3 text-xs text-blue-900">
          สลับแท็บด้านขวาเพื่อทดลองกด <strong>Mock UI จริง</strong> ทั้ง 4 ฟีเจอร์ได้ทันทีครับ
        </div>
      </div>

      {/* Right Interactive Live Mock */}
      <div className="col-span-7 flex flex-col gap-2.5 min-h-0">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'compare', label: '1. Compare + ผ่อน 0%' },
            { id: 'doctors', label: '2. ทีมแพทย์ & รีวิวมีรูป' },
            { id: 'rebook', label: '3. แจ้งเตือนคอร์สคงเหลือ' },
            { id: 'ai', label: '4. LINE + envyz AI' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${
                tab === t.id
                  ? 'border-brand-500 bg-brand-500 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-ink-700'
              }`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'compare' && (
          <div className="flex flex-1 flex-col justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="flex items-center gap-1.5 text-sm font-bold text-ink-900">
                  <Scale className="h-4 w-4 text-brand-500" /> Compare Side-by-Side (/compare)
                </span>
                <div className="flex gap-1.5">
                  {SERVICES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium cursor-pointer ${
                        selectedCmp.includes(s.id)
                          ? 'border-brand-500 bg-brand-500 text-white'
                          : 'border-slate-200 bg-surface text-ink-700'
                      }`}
                      onClick={() => toggleCmp(s.id)}
                    >
                      {selectedCmp.includes(s.id) ? '✓' : '+'} {s.name}
                    </button>
                  ))}
                </div>
              </div>

              <table className="envyz-table text-xs">
                <thead>
                  <tr>
                    <th>หัวข้อเทียบ</th>
                    {cmpCols.map((c) => (
                      <th key={c.id}>{c.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>ราคาแพ็กเกจ</td>
                    {cmpCols.map((c) => (
                      <td key={c.id} className="font-bold text-coral-500">
                        ฿{c.price.toLocaleString()}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td>คะแนนรีวิว</td>
                    {cmpCols.map((c) => (
                      <td key={c.id}>★ {c.rating}</td>
                    ))}
                  </tr>
                  <tr>
                    <td>จำนวน / ขอบเขต</td>
                    {cmpCols.map((c) => (
                      <td key={c.id}>{c.shot}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-brand-200 bg-brand-50/70 px-3.5 py-2.5">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-ink-900">
                  <CreditCard className="h-4 w-4 text-brand-600" /> คำนวณผ่อน 0% (แพ็กเกจ ฿9,900)
                  <span className="rounded bg-white px-1.5 py-0.5 text-[10px] text-ink-500">KBANK · SCB · KTC</span>
                </div>
                <div className="mt-0.5 text-sm font-bold text-brand-700">
                  ผ่อน 0% เพียง ฿{monthlyPay} / เดือน ({months} งวด)
                </div>
              </div>
              <div className="flex gap-1.5">
                {[3, 6, 10].map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${
                      months === m ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-200 bg-white text-ink-700'
                    }`}
                    onClick={() => setMonths(m)}
                  >
                    {m} ด.
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'doctors' && (
          <div className="flex flex-1 flex-col justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-bold text-ink-900">
                <Stethoscope className="h-4 w-4 text-brand-500" /> ทีมแพทย์ประจำคลินิก (ClinicDoctorsTab)
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11.5px] font-semibold text-emerald-700">
                <BadgeCheck className="h-3.5 w-3.5" /> ยืนยันใบประกอบวิชาชีพแล้ว
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {DOCTORS.map((doc) => (
                <div key={doc.license} className="rounded-xl border border-slate-200 bg-surface p-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">
                      {doc.name.charAt(0)}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-ink-900">{doc.name}</div>
                      <div className="text-[11px] text-ink-500">{doc.role}</div>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-brand-700 font-medium">
                    <span>เลข ว.: {doc.license}</span>
                    <span>{doc.exp}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-ink-900">รีวิวแนบรูป &amp; คำตอบจากคลินิก</span>
                <div className="flex gap-1">
                  {[
                    { id: 'all', label: 'ทั้งหมด' },
                    { id: 5, label: '5 ★' },
                    { id: 4, label: '4 ★' },
                  ].map((f) => (
                    <button
                      key={String(f.id)}
                      type="button"
                      className={`rounded-full border px-2 py-0.5 text-[11px] cursor-pointer ${
                        starFilter === f.id ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-200 text-ink-600'
                      }`}
                      onClick={() => setStarFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="text-xs text-ink-700">
                <span className="font-semibold text-amber-500">★★★★★</span> "คุณหมอมือเบามาก คลินิกสะอาด ราคาตรงปกครับ"
                <span className="ml-1 rounded bg-brand-50 px-1.5 py-0.5 text-[10.5px] text-brand-700">📷 แนบ 2 รูป</span>
              </div>
              <div className="mt-1.5 rounded-lg bg-surface px-2.5 py-1.5 text-[11.5px] text-ink-600">
                <strong>คลินิกตอบกลับ:</strong> ขอบคุณที่ไว้วางใจดูแลผิวกับเราครับ
              </div>
            </div>
          </div>
        )}

        {tab === 'rebook' && (
          <div className="flex flex-1 flex-col justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold text-ink-500">แสดงบนหน้าแรก/โปรไฟล์อัตโนมัติจากคอร์สคงเหลือจริงของลูกค้า:</div>
            <div className="flex flex-col gap-3 rounded-2xl border border-brand-200 bg-gradient-to-r from-brand-50 via-white to-health-50 p-4 shadow-xs">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-sm">
                  <CalendarClock className="h-5 w-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2.5 py-0.5 text-[11px] font-semibold text-brand-800">
                      <Sparkles className="h-3 w-3" /> แจ้งเตือนคอร์สคงเหลือ (Smart Re-book)
                    </span>
                    <span className="text-xs text-ink-500">Aura Aesthetic Clinic</span>
                  </div>
                  <div className="mt-1 text-base font-bold text-ink-900">Pico Laser หน้าใส ลดรอยสิว</div>
                  <div className="text-xs text-ink-700">
                    ครบกำหนดนัดครั้งที่ 3 แล้ว · <strong className="text-brand-700">คงเหลือ 3/5 ครั้ง</strong>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-ink-700">
                  ดูคอร์สคงเหลือ
                </span>
                <button
                  type="button"
                  className="rounded-full bg-brand-500 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-brand-600 cursor-pointer"
                  onClick={() => setRebookConfirmed(true)}
                >
                  {rebookConfirmed ? '✓ เปิดหน้าเลือกเวลาครั้งที่ 3 แล้ว' : 'จองครั้งถัดไป →'}
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'ai' && (
          <div className="flex flex-1 flex-col justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-bold text-ink-900">
                <Bot className="h-4 w-4 text-brand-500" /> ผู้ช่วย envyz AI Concierge
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#06c755] px-3 py-1 text-[11.5px] font-semibold text-white">
                <MessageCircle className="h-3.5 w-3.5" /> ปรึกษาแอดมิน LINE OA
              </span>
            </div>

            <div className="flex flex-1 flex-col gap-2 overflow-y-auto rounded-xl bg-surface p-3">
              {messages.map((m, idx) => (
                <div key={idx} className={m.role === 'user' ? 'self-end max-w-[85%]' : 'self-start max-w-[92%]'}>
                  <div
                    className={`rounded-xl px-3 py-2 text-xs ${
                      m.role === 'user' ? 'bg-ink-900 text-white' : 'border border-brand-200 bg-white text-ink-900'
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.rec && (
                    <div className="mt-1.5 flex items-center justify-between rounded-xl border border-brand-300 bg-brand-50 px-3 py-2 text-xs">
                      <strong className="text-ink-900">{m.rec.title}</strong>
                      <span className="font-bold text-coral-500">{m.rec.price}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['ยกกระชับ HIFU / Ultraformer ต่างกันยังไง?', 'ตรวจสุขภาพงบไม่เกิน ฿3,500'].map((q) => (
                <button
                  key={q}
                  type="button"
                  className="inline-flex items-center gap-1 rounded-full border border-brand-300 bg-brand-50 px-3 py-1 text-[11.5px] font-medium text-brand-700 hover:bg-brand-500 hover:text-white cursor-pointer transition"
                  onClick={() => askAi(q)}
                >
                  <Send className="h-3 w-3" /> {q}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
