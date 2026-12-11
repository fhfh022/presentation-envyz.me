// InteractiveClinicMap.jsx — แผนที่ Interactive ปักหมุดคลินิกพร้อมราคา/เรตติ้ง (Zero-API-Key Prototype)
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { MapPin, Star, Navigation, ArrowRight, Stethoscope, X } from "lucide-react";
import { cx } from "@/components/ui";
import { getMockClinicEnrichment } from "@/lib/qaMock";

export default function InteractiveClinicMap({
  clinics = [],
  selectedId = null,
  onSelectClinic,
  className = "",
}) {
  const { t } = useTranslation();
  const [activeId, setActiveId] = useState(selectedId);
  const [isMock, setIsMock] = useState(false);

  useEffect(() => {
    setIsMock(Boolean(getMockClinicEnrichment(clinics[0]?.id || 999002)));
  }, [clinics]);

  useEffect(() => {
    if (selectedId != null) setActiveId(selectedId);
  }, [selectedId]);

  const points = useMemo(() => {
    if (!clinics.length) return [];
    const withCoords = clinics.filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lng));
    const lats = withCoords.map((c) => c.lat);
    const lngs = withCoords.map((c) => c.lng);
    const minLat = lats.length ? Math.min(...lats) : 13.7;
    const maxLat = lats.length ? Math.max(...lats) : 13.82;
    const minLng = lngs.length ? Math.min(...lngs) : 100.48;
    const maxLng = lngs.length ? Math.max(...lngs) : 100.62;
    const latSpan = Math.max(0.02, maxLat - minLat);
    const lngSpan = Math.max(0.02, maxLng - minLng);

    return clinics.map((c, idx) => {
      let x = 20 + ((idx * 23) % 62);
      let y = 20 + ((idx * 29) % 58);
      if (Number.isFinite(c.lat) && Number.isFinite(c.lng) && lats.length > 1) {
        x = 12 + ((c.lng - minLng) / lngSpan) * 76;
        y = 14 + (1 - (c.lat - minLat) / latSpan) * 68;
      }
      const meta = isMock ? getMockClinicEnrichment(c.id) : null;
      return {
        ...c,
        x: Math.max(10, Math.min(88, x)),
        y: Math.max(14, Math.min(82, y)),
        startingPrice: meta?.previewServices?.[0]?.price || null,
      };
    });
  }, [clinics, isMock]);

  const selected = useMemo(
    () => points.find((p) => Number(p.id) === Number(activeId)) || points[0] || null,
    [points, activeId]
  );

  return (
    <div
      className={cx(
        "relative overflow-hidden rounded-card border border-brand-200/80 bg-linear-to-br from-[#eef7f6] via-[#f4f8fb] to-[#e7f3f9] shadow-card",
        className
      )}
    >
      {/* Stylized Street Map Grid */}
      <svg viewBox="0 0 800 480" className="h-[340px] w-full sm:h-[420px]" aria-hidden="true">
        <defs>
          <pattern id="envyz-map-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(0, 143, 126, 0.08)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="800" height="480" fill="url(#envyz-map-grid)" />
        {/* River */}
        <path d="M 140 0 Q 210 140 165 260 T 220 480" fill="none" stroke="rgba(2, 132, 199, 0.18)" strokeWidth="26" strokeLinecap="round" />
        {/* Main Road 1 */}
        <path d="M 60 220 L 420 220 L 740 310" fill="none" stroke="rgba(16, 185, 129, 0.35)" strokeWidth="4" strokeDasharray="8 6" />
        {/* Main Road 2 */}
        <path d="M 380 40 L 410 260 L 340 450" fill="none" stroke="rgba(59, 130, 246, 0.3)" strokeWidth="4" strokeDasharray="6 6" />
      </svg>

      {/* Top Map Label */}
      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-ink-900 shadow-xs backdrop-blur">
          <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
          {t("map_clinicPins", "{{count}} คลินิกบนแผนที่", { count: points.length })}
        </span>
      </div>

      {/* Interactive Pin Markers */}
      {points.map((pt) => {
        const isSelected = selected && Number(selected.id) === Number(pt.id);
        return (
          <button
            key={pt.id}
            type="button"
            onClick={() => {
              setActiveId(pt.id);
              onSelectClinic?.(pt);
            }}
            style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
            className={cx(
              "absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-md transition-all",
              isSelected
                ? "z-20 scale-110 bg-ink-900 text-white ring-4 ring-brand-300/70"
                : "z-10 border border-brand-200 bg-white text-ink-900 hover:z-20 hover:scale-105 hover:bg-brand-500 hover:text-white"
            )}
          >
            {pt.startingPrice
              ? `฿${Number(pt.startingPrice).toLocaleString("th-TH")}`
              : pt.avgRating > 0
                ? `★ ${Number(pt.avgRating).toFixed(1)}`
                : pt.name.slice(0, 10)}
          </button>
        );
      })}

      {/* Floating Clinic Preview Card */}
      {selected && (
        <div className="absolute inset-x-3 bottom-3 z-30 rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-xl backdrop-blur sm:left-3 sm:right-auto sm:w-84">
          <div className="flex items-start gap-2.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-50 ring-1 ring-slate-200">
              {selected.logoUrl ? (
                <img src={selected.logoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <Stethoscope className="h-5 w-5 text-brand-600" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 text-sm font-semibold text-ink-900">{selected.name}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-500">
                {selected.avgRating > 0 && (
                  <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                    <Star className="h-3 w-3 fill-amber-glow text-amber-glow" aria-hidden="true" />
                    {Number(selected.avgRating).toFixed(1)}
                  </span>
                )}
                {selected.distanceKm != null && (
                  <span className="inline-flex items-center gap-0.5 text-[11px]">
                    <Navigation className="h-3 w-3" aria-hidden="true" />
                    {selected.distanceKm.toFixed(1)} กม.
                  </span>
                )}
              </p>
            </div>
            {points.length > 1 && (
              <button
                type="button"
                onClick={() => setActiveId(null)}
                aria-label={t("catalog_close", "ปิด")}
                className="rounded-full p-1 text-ink-500 hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
            <span className="truncate text-xs text-ink-500">{selected.area || t("map_viewServices", "เปิดจองออนไลน์")}</span>
            <a
              href={`/clinicdetail/${selected.id}`}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-500 px-3 py-1 text-xs font-semibold text-white hover:bg-brand-600"
            >
              {t("catalog_viewClinic", "ดูคลินิก")}
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
