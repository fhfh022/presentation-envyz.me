// ClinicCard — การ์ดคลินิก (ปก + โลโก้ + ยศ + พื้นที่ + Embedded Service Preview แบบ Fresha)
// props: clinic = catalogToClinic(row) · loading = แสดงโครงโหลด
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { MapPin, Stethoscope, Navigation, ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui";
import { RatingInline, TierBadge, TierRibbon } from "@/components/feature/service/catalogUi";
import { getMockClinicEnrichment } from "@/lib/qaMock";

const ClinicCard = ({ clinic, loading }) => {
  const { t } = useTranslation();
  const [mockMeta, setMockMeta] = useState(null);

  useEffect(() => {
    if (clinic?.id) setMockMeta(getMockClinicEnrichment(clinic.id));
  }, [clinic?.id]);

  if (loading || !clinic) {
    return (
      <div className="card overflow-hidden" aria-hidden="true">
        <Skeleton className="aspect-16/9 w-full rounded-none" />
        <div className="space-y-2 p-4 pt-8">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-full" />
        </div>
      </div>
    );
  }

  const previewServices = clinic.previewServices || mockMeta?.previewServices || [];

  return (
    <a href={`/clinicdetail/${clinic.id}`} className="group card card-hover relative flex h-full flex-col overflow-visible">
      <div className="relative aspect-16/9 overflow-hidden rounded-t-card bg-linear-to-br from-brand-50 to-brand-100">
        {clinic.coverUrl && (
          <img src={clinic.coverUrl} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        )}
        <TierRibbon tier={clinic.tier} position="top-left" />
      </div>
      <div className="relative flex flex-1 flex-col gap-1.5 p-4 pt-9">
        <span className="absolute -top-7 left-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-card ring-4 ring-white">
          {clinic.logoUrl ? (
            <img src={clinic.logoUrl} alt={clinic.name} loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <Stethoscope className="h-6 w-6 text-brand-500" aria-hidden="true" />
          )}
        </span>
        <div className="absolute right-4 top-2.5">
          <TierBadge tier={clinic.tier} short />
        </div>

        <h3 className="line-clamp-1 text-base font-semibold text-ink-900 group-hover:text-brand-700">{clinic.name}</h3>
        {clinic.area && (
          <p className="flex min-w-0 items-center gap-1 text-xs text-ink-500 sm:text-sm">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600/80" aria-hidden="true" />
            <span className="truncate">{clinic.area}</span>
          </p>
        )}
        {clinic.detail && (
          <p className="line-clamp-2 text-xs leading-relaxed text-ink-500">{clinic.detail}</p>
        )}

        {previewServices.length > 0 && (
          <div className="mt-1.5 space-y-1 rounded-xl border border-slate-100 bg-surface/70 p-2">
            {previewServices.map((svc) => (
              <div key={svc.id} className="flex items-center justify-between gap-2 text-[11px]">
                <span className="line-clamp-1 text-ink-700">{svc.name}</span>
                <span className="shrink-0 font-semibold tabular-nums text-coral-500">
                  ฿{Number(svc.price || 0).toLocaleString("th-TH")}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
            <span className="inline-flex items-center rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
              {t("catalog_serviceCount", "{{count}} บริการ", { count: clinic.serviceCount || 0 })}
            </span>
            {clinic.distanceKm != null && (
              <span className="inline-flex items-center gap-1">
                <Navigation className="h-3 w-3 shrink-0" aria-hidden="true" />
                {t("catalog_distanceKm", "{{km}} กม.", { km: clinic.distanceKm.toFixed(1) })}
              </span>
            )}
            <RatingInline rating={clinic.avgRating} count={clinic.reviewCount} className="text-xs" />
          </div>
          <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-brand-700 group-hover:text-brand-800">
            {t("catalog_viewClinic", "ดูคลินิก")}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </a>
  );
};

export default ClinicCard;
