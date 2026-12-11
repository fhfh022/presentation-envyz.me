import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { MapPin, Navigation, Map as MapIcon } from "lucide-react";
import { Card, Button, Skeleton } from "@/components/ui";
import { loadClinicInfo } from "@/components/feature/service/catalogShared";

// แท็บ "ที่ตั้งคลินิก" — envyz/api ยังไม่มีข้อมูลสาขา จึงแสดงที่ตั้งของคลินิกนี้เอง
// (shop_district/shop_province + shop_latlong "lat,lng" จาก catalog)
function parseLatLong(s) {
  const [lat, lng] = String(s || "")
    .split(",")
    .map((x) => Number(x.trim()));
  return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0) ? { lat, lng } : null;
}

function Branch({ slug }) {
  const { t } = useTranslation();
  const [state, setState] = useState({ clinic: null, loading: true });

  useEffect(() => {
    loadClinicInfo(slug)
      .then((clinic) => setState({ clinic, loading: false }))
      .catch(() => setState({ clinic: null, loading: false }));
  }, [slug]);

  if (state.loading) return <Skeleton className="h-80 rounded-card" />;
  const c = state.clinic;
  if (!c) return null;

  const pos = parseLatLong(c.shop_latlong);
  const area = [c.shop_district, c.shop_province].filter(Boolean).join(", ");
  const query = pos ? `${pos.lat},${pos.lng}` : [c.shop_name, area].filter(Boolean).join(" ");
  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

  return (
    <Card as="section" className="overflow-hidden" aria-labelledby="clinic-location-title">
      {/* มีพิกัด = ปักหมุดตรงตำแหน่ง · ไม่มีพิกัด (ร้านยังไม่ได้ปักหมุด) = ค้นจากชื่อร้าน+อำเภอ+จังหวัด แสดงตำแหน่งโดยประมาณ (2026-10-12) */}
      {pos || query ? (
        <div className="relative aspect-16/9 w-full bg-brand-50 sm:aspect-21/9">
          <iframe
            title={t("catalog_mapTitle", "แผนที่ {{name}}", { name: c.shop_name })}
            src={
              pos
                ? `https://maps.google.com/maps?q=${pos.lat},${pos.lng}&z=15&output=embed`
                : `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=13&output=embed`
            }
            className="h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          {!pos && (
            <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-medium text-ink-700 shadow-sm">
              {t("catalog_mapApprox", "ตำแหน่งโดยประมาณ — คลินิกยังไม่ได้ปักหมุด")}
            </span>
          )}
        </div>
      ) : (
        <div className="flex aspect-21/9 w-full items-center justify-center bg-brand-50 text-brand-300">
          <MapIcon className="h-12 w-12" aria-hidden="true" />
        </div>
      )}
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <MapPin className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 id="clinic-location-title" className="font-semibold text-ink-900">
              {c.shop_name}
            </h2>
            <p className="text-sm text-ink-500">{area || t("catalog_noAddress", "ยังไม่ระบุที่อยู่")}</p>
          </div>
        </div>
        <Button href={mapsLink} target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto">
          <Navigation className="h-4 w-4" aria-hidden="true" />
          {t("catalog_openMap", "เปิดแผนที่ / นำทาง")}
        </Button>
      </div>
    </Card>
  );
}

export default Branch;
