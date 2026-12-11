import { useMemo, useRef, useState } from 'react';
import { Bell, CheckCircle2, MapPin, ShieldCheck, Wallet } from 'lucide-react';

const THAI_ADDR = [
  { subdistrict: 'ในเมือง', district: 'เมืองขอนแก่น', province: 'ขอนแก่น', zipcode: '40000' },
  { subdistrict: 'คลองตันเหนือ', district: 'วัฒนา', province: 'กรุงเทพมหานคร', zipcode: '10110' },
  { subdistrict: 'สุเทพ', district: 'เมืองเชียงใหม่', province: 'เชียงใหม่', zipcode: '50200' },
];

export default function PrtProfileDemo() {
  const [otp, setOtp] = useState(['4', '8', '2', '', '', '']);
  const otpInputs = useRef([]);
  const [toastMsg, setToastMsg] = useState('');
  const timerRef = useRef(null);

  const [walletTab, setWalletTab] = useState('topup');
  const [usePoints, setUsePoints] = useState(false);
  const [notiLang, setNotiLang] = useState('th');

  const [addrQuery, setAddrQuery] = useState('');
  const [selectedAddr, setSelectedAddr] = useState(THAI_ADDR[0]);

  const addrMatches = useMemo(() => {
    const q = addrQuery.trim();
    if (!q) return THAI_ADDR;
    return THAI_ADDR.filter(
      (a) => a.subdistrict.includes(q) || a.district.includes(q) || a.province.includes(q) || a.zipcode.includes(q)
    );
  }, [addrQuery]);

  function triggerToast(msg) {
    setToastMsg(msg);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setToastMsg('');
    }, 2400);
  }

  function onOtpInput(idx, e) {
    const val = e.target.value.replace(/\D/g, '').slice(0, 1);
    setOtp((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
    if (val && idx < 5) otpInputs.current[idx + 1]?.focus();
  }

  function onOtpKeydown(idx, e) {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpInputs.current[idx - 1]?.focus();
    }
  }

  function verifyOtp() {
    const code = otp.join('');
    triggerToast(
      code.length === 6 ? `ToastHost: ยืนยันรหัส OTP ${code} สำเร็จ!` : 'ToastHost: กรุณากรอก OTP ให้ครบ 6 หลัก'
    );
  }

  return (
    <div className="relative grid grid-cols-2 gap-4 h-full">
      {toastMsg && (
        <div className="absolute right-2 top-2 z-30 flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Left Column */}
      <div className="flex flex-col gap-3">
        <div className="envyz-card">
          <div className="envyz-card-title">
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-4.5 w-4.5 text-brand-500" />
              <span>1. ช่องกรอกรหัสยืนยัน 6 หลัก (OtpField.jsx)</span>
            </span>
          </div>
          <p className="text-xs text-ink-500">พิมพ์เลข 6 หลัก (เลื่อนช่องอัตโนมัติ) แล้วกดปุ่มเพื่อดูแจ้งเตือน ToastHost</p>

          <div className="flex items-center gap-2 my-1">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <input
                key={i}
                ref={(el) => {
                  otpInputs.current[i] = el;
                }}
                value={otp[i]}
                maxLength={1}
                inputMode="numeric"
                className="h-11 w-10 rounded-xl border-2 border-slate-300 text-center text-lg font-bold text-ink-900 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
                onChange={(e) => onOtpInput(i, e)}
                onKeyDown={(e) => onOtpKeydown(i, e)}
              />
            ))}
            <button
              type="button"
              className="ml-auto rounded-full bg-brand-500 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-brand-600 cursor-pointer"
              onClick={verifyOtp}
            >
              ยืนยัน OTP
            </button>
          </div>
        </div>

        <div className="envyz-card flex-1 justify-between">
          <div>
            <div className="envyz-card-title mb-1">
              <span className="flex items-center gap-2">
                <MapPin className="h-4.5 w-4.5 text-brand-500" />
                <span>2. ค้นหาที่อยู่ไทยอัตโนมัติ (77 จังหวัด)</span>
              </span>
            </div>
            <p className="text-xs text-ink-500 mb-2">ตัดคำนำหน้า ต./อ./จ. ออกอัตโนมัติก่อนส่งเข้าหลังบ้านตามมาตรฐาน</p>
            <input
              value={addrQuery}
              onChange={(e) => setAddrQuery(e.target.value)}
              type="text"
              placeholder="ลองพิมพ์: ขอนแก่น, วัฒนา, เชียงใหม่..."
              className="w-full rounded-xl border border-slate-300 bg-surface px-3 py-2 text-xs text-ink-900 outline-none focus:border-brand-500 focus:bg-white"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {addrMatches.map((a) => (
                <button
                  key={a.zipcode}
                  type="button"
                  className={`rounded-full border px-2.5 py-1 text-[11.5px] font-medium cursor-pointer transition ${
                    selectedAddr.zipcode === a.zipcode
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-slate-200 bg-white text-ink-700'
                  }`}
                  onClick={() => setSelectedAddr(a)}
                >
                  {a.subdistrict} · {a.district} · {a.province}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-surface px-3 py-2 text-xs text-ink-700">
            ค่าที่ส่งเข้า API:{' '}
            <span className="font-mono text-[11px] font-semibold text-brand-700">
              {selectedAddr.subdistrict} / {selectedAddr.district} / {selectedAddr.province} {selectedAddr.zipcode}
            </span>
          </div>
        </div>
      </div>

      {/* Right Column */}
      <div className="flex flex-col gap-3">
        <div className="envyz-card">
          <div className="envyz-card-title">
            <span className="flex items-center gap-2">
              <Wallet className="h-4.5 w-4.5 text-brand-500" />
              <span>3. Wallet SPA Tabs &amp; ใช้แต้มคลินิกลดเหลือ ฿0</span>
            </span>
          </div>

          <div className="inline-flex self-start rounded-full bg-brand-50 p-1">
            <button
              type="button"
              className={`rounded-full px-3.5 py-1 text-xs font-semibold cursor-pointer transition ${
                walletTab === 'topup' ? 'bg-brand-500 text-white shadow-xs' : 'text-brand-700'
              }`}
              onClick={() => setWalletTab('topup')}
            >
              เติมเงิน (สลับทันที)
            </button>
            <button
              type="button"
              className={`rounded-full px-3.5 py-1 text-xs font-semibold cursor-pointer transition ${
                walletTab === 'history' ? 'bg-brand-500 text-white shadow-xs' : 'text-brand-700'
              }`}
              onClick={() => setWalletTab('history')}
            >
              ประวัติรายการ
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-surface px-3.5 py-2.5 text-xs text-ink-700">
            {walletTab === 'topup' ? (
              <>
                <strong>เติมเงินเข้า Envyz Wallet:</strong> เลือกจำนวน ฿500 · ฿1,000 · ฿3,000 (ไม่ต้องรีเฟรชหน้าเว็บ)
              </>
            ) : (
              <>
                <strong>ประวัติล่าสุด:</strong> 28/11 ตัดแต้มคลินิก -1,500 แต้ม · 25/11 เติมเงิน +฿2,000
              </>
            )}
          </div>

          <label className="flex items-center justify-between rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs text-brand-900 cursor-pointer">
            <span>
              <strong>ใช้แต้มคลินิก 1,500 แต้ม</strong> ลดราคาเต็ม 100%
            </span>
            <input
              checked={usePoints}
              onChange={(e) => setUsePoints(e.target.checked)}
              type="checkbox"
              className="h-4 w-4 accent-[#00ad98]"
            />
          </label>

          <div className="flex items-center justify-between text-base font-bold">
            <span className="text-ink-900">ยอดชำระสุทธิ:</span>
            <span className="text-brand-700">{usePoints ? '฿0 (ตัดแต้มสำเร็จ)' : '฿1,500'}</span>
          </div>
        </div>

        <div className="envyz-card flex-1 justify-between">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-semibold text-ink-900">
              <Bell className="h-4 w-4 text-brand-500" />
              <span>4. การ์ดแจ้งเตือน 2 ภาษา (NotificationDropdown)</span>
            </span>
            <div className="flex rounded-full bg-brand-50 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                className={`rounded-full px-2.5 py-0.5 cursor-pointer ${
                  notiLang === 'th' ? 'bg-brand-500 text-white' : 'text-brand-700'
                }`}
                onClick={() => setNotiLang('th')}
              >
                TH
              </button>
              <button
                type="button"
                className={`rounded-full px-2.5 py-0.5 cursor-pointer ${
                  notiLang === 'en' ? 'bg-brand-500 text-white' : 'text-brand-700'
                }`}
                onClick={() => setNotiLang('en')}
              >
                EN
              </button>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-brand-200 bg-brand-50/70 p-3">
            <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-500" />
            <div>
              <div className="text-xs font-bold text-ink-900">
                {notiLang === 'en' ? 'Appointment Confirmed · #ENV-9042' : 'ยืนยันนัดหมายสำเร็จ · รหัส #ENV-9042'}
              </div>
              <div className="mt-0.5 text-xs text-ink-700">
                {notiLang === 'en'
                  ? 'The clinic has received your health checkup booking. Please arrive 15 mins early.'
                  : 'คลินิกได้รับนัดหมายตรวจสุขภาพของคุณแล้ว กรุณามาถึงก่อนเวลา 15 นาที'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
