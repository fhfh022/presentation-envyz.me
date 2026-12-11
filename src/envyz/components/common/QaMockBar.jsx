// QaMockBar.jsx — แผงควบคุม QA Mock Studio แบบ Dynamic (แสดงเฉพาะเมื่อเปิด ?qa_mock=1 บน branch feat/qa-mock-data-v1)
import React, { useEffect, useState } from "react";
import { FlaskConical, RotateCcw, RefreshCw, X, ChevronUp, ChevronDown, Sparkles } from "lucide-react";
import {
  DEFAULT_QA_CONFIG,
  QA_MOCK_PRESETS,
  isQaMockEnabled,
  getQaMockConfig,
  updateQaMockConfig,
  applyQaMockPreset,
  resetQaMockAll,
  disableQaMock,
} from "@/lib/qaMock";
import useCartStore from "@/store/cartStore";

const TIERS = [
  { id: "silver", label: "Silver", hint: "฿6k" },
  { id: "gold", label: "Gold", hint: "฿20k" },
  { id: "platinum", label: "Platinum", hint: "฿55k" },
  { id: "diamond", label: "Diamond", hint: "฿95k" },
];

const DENSITIES = [
  { id: "off", label: "API จริง", short: "OFF" },
  { id: "empty", label: "ว่าง (0)", short: "0" },
  { id: "normal", label: "ปกติ (12+)", short: "12+" },
  { id: "dense", label: "จัดเต็ม (24+)", short: "24+" },
];

const PROMO_MODES = [
  { id: "mixed", label: "คละ" },
  { id: "all", label: "ลดทุกรายการ" },
  { id: "none", label: "ปิดส่วนลด" },
];

const CLINIC_COUNTS = [1, 3, 6];

const TOGGLES = [
  { key: "extraCatalog", label: "แคตตาล็อก / คลินิก / แนะนำ" },
  { key: "extraReviews", label: "รีวิว 1–5 ดาว / รอรีวิว" },
  { key: "extraCart", label: "ตะกร้าคลินิกที่ 2" },
  { key: "longText", label: "ข้อความยาว (Stress Test)" },
];

const chipCls = (active) =>
  `rounded-xl px-2 py-1.5 text-[11px] font-medium transition ${
    active
      ? "bg-brand-600 text-white shadow-xs"
      : "border border-slate-200 bg-slate-50 text-ink-700 hover:border-brand-300"
  }`;

export default function QaMockBar() {
  const [active, setActive] = useState(false);
  const [open, setOpen] = useState(false);
  const [cfg, setCfg] = useState(() => ({ ...DEFAULT_QA_CONFIG }));
  const [needsReload, setNeedsReload] = useState(false);

  useEffect(() => {
    const enabled = isQaMockEnabled();
    setActive(enabled);
    if (enabled) setCfg(getQaMockConfig());
    const onSync = () => setCfg(getQaMockConfig());
    window.addEventListener("envyz:qa-mock-changed", onSync);
    return () => window.removeEventListener("envyz:qa-mock-changed", onSync);
  }, []);

  if (!active) return null;

  const densityObj = DENSITIES.find((d) => d.id === cfg.density) || DENSITIES[2];

  const onPatch = (patch, reloadImmediately = false) => {
    const next = updateQaMockConfig(patch);
    setCfg(next);
    if ("extraCart" in patch || "density" in patch) {
      useCartStore.getState().fetchCart?.();
    }
    if (reloadImmediately) {
      window.location.reload();
      return;
    }
    if (!("tier" in patch && Object.keys(patch).length === 1)) {
      setNeedsReload(true);
    }
  };

  const onPreset = (presetId) => {
    const next = applyQaMockPreset(presetId);
    setCfg(next);
    useCartStore.getState().fetchCart?.();
    window.location.reload();
  };

  const onReset = () => {
    resetQaMockAll();
    setCfg(getQaMockConfig());
    useCartStore.getState().fetchCart?.();
    window.location.reload();
  };

  const onDisable = () => {
    disableQaMock();
    const u = new URL(window.location.href);
    u.searchParams.delete("qa_mock");
    u.searchParams.delete("qa_tier");
    u.searchParams.delete("qa_density");
    u.searchParams.delete("qa_promo");
    u.searchParams.delete("qa_long");
    window.location.href = u.toString();
  };

  return (
    <div className="fixed bottom-20 left-3 z-50 md:bottom-4 md:left-4">
      {open ? (
        <div className="max-h-[82vh] w-80 overflow-y-auto rounded-2xl border border-amber-300/90 bg-white/95 p-3.5 shadow-xl backdrop-blur sm:w-96">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
              <FlaskConical className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              QA Mock Studio (Dynamic)
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1 text-ink-500 hover:bg-slate-100 hover:text-ink-900"
              aria-label="ย่อแถบ QA Mock"
            >
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* 1. Presets */}
          <div className="mt-2.5">
            <p className="flex items-center gap-1 text-[11px] font-semibold text-ink-700">
              <Sparkles className="h-3 w-3 text-amber-600" aria-hidden="true" />
              Preset สำเร็จรูป (คลิกใช้ทันที)
            </p>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {QA_MOCK_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onPreset(p.id)}
                  className={
                    p.featured
                      ? "col-span-2 rounded-xl border border-brand-300 bg-linear-to-r from-brand-50 to-brand-100/60 px-2.5 py-2 text-left transition hover:border-brand-500"
                      : "rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left transition hover:border-brand-400 hover:bg-brand-50/60"
                  }
                >
                  <span className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-ink-900">
                    <span>{p.label}</span>
                    {p.featured && (
                      <span className="rounded-full bg-brand-600 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                        NEW
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-[10px] text-ink-500">{p.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Density */}
          <div className="mt-3 border-t border-slate-100 pt-2.5">
            <p className="text-[11px] font-semibold text-ink-700">ปริมาณข้อมูลทดสอบ (Catalog / Clinic / Review)</p>
            <div className="mt-1.5 grid grid-cols-4 gap-1">
              {DENSITIES.map((d) => (
                <button key={d.id} type="button" onClick={() => onPatch({ density: d.id })} className={chipCls(cfg.density === d.id)}>
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Membership Tier */}
          <div className="mt-3 border-t border-slate-100 pt-2.5">
            <p className="text-[11px] font-semibold text-ink-700">ระดับสมาชิก (Membership Tier)</p>
            <div className="mt-1.5 grid grid-cols-4 gap-1">
              {TIERS.map((t) => (
                <button key={t.id} type="button" onClick={() => onPatch({ tier: t.id })} className={chipCls(cfg.tier === t.id)}>
                  <span className="block leading-tight">{t.label}</span>
                  <span className="block text-[9px] opacity-80">{t.hint}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 4. Promo Mode & Profile Clinics */}
          <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-2.5">
            <div>
              <p className="text-[11px] font-semibold text-ink-700">ป้ายส่วนลดโปรฯ</p>
              <div className="mt-1.5 flex flex-col gap-1">
                {PROMO_MODES.map((m) => (
                  <button key={m.id} type="button" onClick={() => onPatch({ promoMode: m.id })} className={chipCls(cfg.promoMode === m.id)}>
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-ink-700">คลินิกในโปรไฟล์</p>
              <div className="mt-1.5 grid grid-cols-3 gap-1">
                {CLINIC_COUNTS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onPatch({ profileClinics: n })}
                    className={chipCls(Number(cfg.profileClinics) === n)}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[10px] leading-snug text-ink-500">ปรับจำนวนคลินิกในหน้าสมาชิก/ผลตรวจ</p>
            </div>
          </div>

          {/* 5. Dynamic Toggles */}
          <div className="mt-3 border-t border-slate-100 pt-2.5">
            <p className="text-[11px] font-semibold text-ink-700">ปรับแต่งรายละเอียดข้อมูล</p>
            <div className="mt-1.5 space-y-1.5">
              {TOGGLES.map((item) => {
                const checked = Boolean(cfg[item.key]);
                return (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5 text-[11px] text-ink-900 hover:border-brand-300"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => onPatch({ [item.key]: e.target.checked })}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {/* 6. Apply / Reset / Disable */}
          {needsReload ? (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-600"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              รีเฟรชหน้าเพื่ออัปเดต Layout
            </button>
          ) : null}

          <div className="mt-2.5 flex items-center gap-2 border-t border-slate-100 pt-2.5">
            <button
              type="button"
              onClick={onReset}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-ink-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              รีเซ็ต Mock
            </button>
            <button
              type="button"
              onClick={onDisable}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              ปิด QA Mock
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50/95 px-3 py-1.5 text-xs font-semibold text-amber-900 shadow-md backdrop-blur transition hover:bg-amber-100"
        >
          <FlaskConical className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          <span>
            QA Mock · {cfg.tier.toUpperCase()} · {densityObj.short}
          </span>
          <ChevronUp className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
