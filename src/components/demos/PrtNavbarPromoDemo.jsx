import { useMemo, useRef, useState } from 'react';
import { Bell, Heart, Search, ShoppingCart, SlidersHorizontal, Star, X } from 'lucide-react';

const INITIAL_ITEMS = [
  {
    id: 1,
    clinic: 'Envyz Wellness Clinic',
    rating: '4.9',
    titleTh: 'โปรแกรมตรวจสุขภาพ 14 รายการ',
    titleEn: '14-Item Annual Health Checkup',
    cat: 'health',
    orig: 4900,
    price: 3430,
    pct: 30,
    deal: 'Top Deal',
    fav: true,
  },
  {
    id: 2,
    clinic: 'Aura Aesthetic Clinic',
    rating: '4.8',
    titleTh: 'Pico Laser หน้าใส ลดรอยสิว',
    titleEn: 'Pico Laser Skin Brightening',
    cat: 'beauty',
    orig: 6000,
    price: 4500,
    pct: 25,
    deal: 'Flash',
    fav: false,
  },
  {
    id: 3,
    clinic: 'Envyz Wellness Clinic',
    rating: '4.7',
    titleTh: 'วิตามินดริปผิวสูตรเข้มข้น',
    titleEn: 'Concentrated Vitamin IV Drip',
    cat: 'beauty',
    orig: 1490,
    price: 1490,
    pct: 0,
    deal: '',
    fav: false,
  },
];

export default function PrtNavbarPromoDemo() {
  const [lang, setLang] = useState('th');
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [budget, setBudget] = useState('all');
  const [onlyDiscount, setOnlyDiscount] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetCat, setSheetCat] = useState('all');
  const [toastMsg, setToastMsg] = useState('');
  const [items, setItems] = useState(INITIAL_ITEMS);
  const toastTimerRef = useRef(null);

  const navLabels =
    lang === 'en'
      ? ['All Services', 'Health', 'Beauty', 'Promotions', 'Reviews']
      : ['บริการทั้งหมด', 'สุขภาพ', 'ความงาม', 'โปรโมชัน', 'รีวิว'];

  const filteredCards = useMemo(
    () =>
      items.filter((it) => {
        if (onlyDiscount && it.pct === 0) return false;
        if (sheetCat !== 'all' && it.cat !== sheetCat) return false;
        if (budget === 'under1500' && it.price > 1500) return false;
        if (budget === 'under3500' && it.price > 3500) return false;
        if (budget === 'over3500' && it.price <= 3500) return false;
        return true;
      }),
    [items, onlyDiscount, sheetCat, budget]
  );

  function showToast(msg) {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg('');
    }, 2200);
  }

  function toggleFav(id) {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextFav = !item.fav;
        showToast(
          nextFav
            ? `เพิ่ม "${item.titleTh}" ลงรายการโปรดแล้ว`
            : `นำ "${item.titleTh}" ออกจากรายการโปรดแล้ว`
        );
        return { ...item, fav: nextFav };
      })
    );
  }

  return (
    <div className="relative flex flex-col gap-3 h-full">
      {toastMsg && (
        <div className="absolute right-3 top-2 z-30 flex items-center gap-2 rounded-xl bg-brand-500 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
          <span>✓</span>
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 1. Real White 2-Tier Header */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-500 text-sm font-bold text-white">
              e
            </span>
            <span className="text-lg font-bold tracking-tight text-ink-900">
              envyz<span className="text-brand-500">.me</span>
            </span>
          </div>

          <div className="relative flex-1 max-w-[440px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              type="text"
              placeholder={
                lang === 'en' ? 'Search services, clinics, or promotions...' : 'ค้นหาบริการ คลินิก หรือโปรโมชัน...'
              }
              className="h-9.5 w-full rounded-full border border-slate-200 bg-surface pl-9 pr-11 text-xs text-ink-900 outline-none focus:border-brand-400 focus:bg-white"
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
            />
            <button
              type="button"
              className="absolute right-1 top-1/2 flex h-7.5 w-7.5 -translate-y-1/2 items-center justify-center rounded-full bg-brand-500 text-white cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
            </button>

            {searchFocused && (
              <div className="absolute inset-x-0 top-full z-20 mt-1.5 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                <div className="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-ink-500">
                  Realtime Search Results
                </div>
                {items.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs hover:bg-brand-50 cursor-pointer"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSearchText(lang === 'en' ? s.titleEn : s.titleTh);
                    }}
                  >
                    <span className="font-medium text-ink-900">{lang === 'en' ? s.titleEn : s.titleTh}</span>
                    <span className="font-semibold text-brand-700">฿{s.price.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-full bg-brand-50 p-0.5 text-xs font-semibold">
              <button
                type="button"
                className={`rounded-full px-2.5 py-1 cursor-pointer transition ${
                  lang === 'th' ? 'bg-brand-500 text-white' : 'text-brand-700'
                }`}
                onClick={() => setLang('th')}
              >
                TH
              </button>
              <button
                type="button"
                className={`rounded-full px-2.5 py-1 cursor-pointer transition ${
                  lang === 'en' ? 'bg-brand-500 text-white' : 'text-brand-700'
                }`}
                onClick={() => setLang('en')}
              >
                EN
              </button>
            </div>
            <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-surface text-ink-700">
              <Bell className="h-4 w-4" />
              <span className="absolute -right-0.5 -top-0.5 rounded-full bg-coral-500 px-1 text-[9.5px] font-bold text-white">
                2
              </span>
            </span>
            <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-surface text-ink-700">
              <ShoppingCart className="h-4 w-4" />
              <span className="absolute -right-0.5 -top-0.5 rounded-full bg-brand-500 px-1 text-[9.5px] font-bold text-white">
                1
              </span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-4 py-1.5">
          {navLabels.map((lbl, idx) => (
            <span
              key={lbl}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                idx === 3 ? 'bg-brand-500 font-semibold text-white shadow-xs' : 'text-ink-700 hover:bg-brand-50'
              }`}
            >
              {lbl}
            </span>
          ))}
        </div>
      </div>

      {/* 2. /promotion Deals Hub + ProductCards + Mobile Filter Sheet */}
      <div className="relative flex flex-1 flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-ink-900 mr-1">งบประมาณ (/promotion):</span>
            {[
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'under1500', label: '≤ ฿1,500' },
              { id: 'under3500', label: '≤ ฿3,500' },
              { id: 'over3500', label: '฿3,500+' },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium cursor-pointer transition ${
                  budget === b.id
                    ? 'border-brand-500 bg-brand-500 text-white'
                    : 'border-slate-200 bg-surface text-ink-700'
                }`}
                onClick={() => setBudget(b.id)}
              >
                {b.label}
              </button>
            ))}
            <label className="ml-2 inline-flex items-center gap-1.5 text-xs font-medium text-ink-700 cursor-pointer">
              <input
                checked={onlyDiscount}
                onChange={(e) => setOnlyDiscount(e.target.checked)}
                type="checkbox"
                className="accent-[#00ad98] h-3.5 w-3.5"
              />
              เฉพาะลดราคา (Top Deals)
            </label>
          </div>

          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-300 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 cursor-pointer hover:bg-brand-500 hover:text-white transition"
            onClick={() => setSheetOpen((v) => !v)}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            ตัวกรองมือถือ (Bottom Sheet)
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 flex-1 min-h-0">
          {filteredCards.map((it) => (
            <div
              key={it.id}
              className="flex flex-col overflow-hidden rounded-[20px] border border-ink-900/10 bg-white shadow-sm"
            >
              <div
                className="relative flex h-20 items-center justify-center text-xs font-medium"
                style={{
                  background:
                    it.cat === 'beauty'
                      ? 'linear-gradient(135deg,#fff1f2,#ffe4e6)'
                      : 'linear-gradient(135deg,#e8f8f6,#c8efea)',
                  color: it.cat === 'beauty' ? '#be123c' : '#007366',
                }}
              >
                <div className="absolute left-2.5 top-2.5 flex gap-1">
                  {it.pct > 0 && (
                    <span className="rounded-full bg-coral-500 px-2 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                      -{it.pct}%
                    </span>
                  )}
                  {it.deal && (
                    <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                      {it.deal}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  className="absolute right-2.5 top-2.5 flex h-7.5 w-7.5 items-center justify-center rounded-full bg-white/95 shadow-xs cursor-pointer"
                  onClick={() => toggleFav(it.id)}
                >
                  <Heart className={`h-4 w-4 ${it.fav ? 'fill-[#f2685b] text-[#f2685b]' : 'text-ink-500'}`} />
                </button>
                <span>{it.cat === 'health' ? '🩺 ตรวจสุขภาพ' : '✨ ความงาม & ผิว'}</span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-3">
                <div>
                  <div className="flex items-center justify-between text-[11px] text-ink-500">
                    <span>{it.clinic}</span>
                    <span className="inline-flex items-center gap-0.5 font-medium text-ink-700">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {it.rating}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[13.5px] font-semibold text-ink-900 leading-snug">
                    {lang === 'en' ? it.titleEn : it.titleTh}
                  </div>
                </div>

                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className={`text-base font-bold ${it.pct > 0 ? 'text-coral-500' : 'text-brand-700'}`}>
                      ฿{it.price.toLocaleString()}
                    </span>
                    {it.pct > 0 && (
                      <span className="text-[11.5px] text-slate-400 line-through">฿{it.orig.toLocaleString()}</span>
                    )}
                  </div>
                  {it.pct > 0 && (
                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10.5px] font-semibold text-brand-700">
                      ประหยัด ฿{(it.orig - it.price).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {sheetOpen && (
          <div
            className="absolute inset-0 z-20 flex items-end justify-center bg-ink-900/40 backdrop-blur-[1px]"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSheetOpen(false);
            }}
          >
            <div className="w-full max-w-[380px] rounded-t-[20px] bg-white px-4 pb-4 pt-2.5 shadow-2xl">
              <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-300" />
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-sm font-bold text-ink-900">ตัวกรองบริการ (Swipe Bottom Sheet)</span>
                <button
                  type="button"
                  className="rounded-full p-1 text-ink-500 hover:bg-slate-100 cursor-pointer"
                  onClick={() => setSheetOpen(false)}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'ทั้งหมด' },
                  { id: 'health', label: 'ตรวจสุขภาพ' },
                  { id: 'beauty', label: 'ความงาม & เลเซอร์' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
                      sheetCat === c.id
                        ? 'border-brand-500 bg-brand-500 text-white'
                        : 'border-slate-200 bg-surface text-ink-700'
                    }`}
                    onClick={() => {
                      setSheetCat(c.id);
                      setSheetOpen(false);
                    }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
