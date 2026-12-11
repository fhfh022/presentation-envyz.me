// PartnerClinicStrip.jsx — แถบแสดงคลินิกพาร์ทเนอร์ชั้นนำ + สถิติความน่าเชื่อถือบนหน้าแรก
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, ShieldCheck, Star, Stethoscope, Building2 } from "lucide-react";
import api from "@/lib/api";
import { Container } from "@/components/ui";
import { catalogToClinic } from "@/components/feature/service/catalogShared";

export default function PartnerClinicStrip() {
  const { t } = useTranslation();
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    api
      .browseShops({ per_page: 10 })
      .then((d) => {
        if (!alive) return;
        setClinics((d?.result_data || []).map(catalogToClinic));
        setLoading(false);
      })
      .catch(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  if (!loading && clinics.length === 0) return null;

  return (
    <section className="border-y border-slate-200/70 bg-white py-5 sm:py-6" aria-label={t("partner_strip_title", "คลินิกและศูนย์สุขภาพพาร์ทเนอร์")}>
      <Container>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t("partner_strip_eyebrow", "คลินิกพาร์ทเนอร์ที่เข้าร่วม")}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-ink-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              {t("partner_strip_sub", "เชื่อมต่อตารางนัดหมายและเวชระเบียน APSX โดยตรง")}
            </span>
          </div>
          <a
            href="/clinics"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800 sm:text-sm"
          >
            {t("partner_strip_viewAll", "ดูคลินิกทั้งหมด & แผนที่")}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="no-scrollbar -mx-4 mt-3.5 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-14 w-52 shrink-0 rounded-2xl skeleton-shimmer" aria-hidden="true" />
              ))
            : clinics.map((c) => (
                <a
                  key={c.id}
                  href={`/clinicdetail/${c.id}`}
                  className="group flex shrink-0 items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-surface/60 px-3 py-2 transition hover:border-brand-300 hover:bg-brand-50/40"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white ring-1 ring-slate-200/80">
                    {c.logoUrl ? (
                      <img src={c.logoUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <Stethoscope className="h-4 w-4 text-brand-500" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 max-w-44">
                    <p className="truncate text-xs font-semibold text-ink-900 group-hover:text-brand-700">{c.name}</p>
                    <p className="flex items-center gap-1.5 text-[11px] text-ink-500">
                      {c.avgRating > 0 && (
                        <span className="inline-flex items-center gap-0.5 font-medium text-amber-600">
                          <Star className="h-3 w-3 fill-amber-glow text-amber-glow" aria-hidden="true" />
                          {Number(c.avgRating).toFixed(1)}
                        </span>
                      )}
                      {c.area && <span className="truncate">{c.area}</span>}
                    </p>
                  </div>
                </a>
              ))}
        </div>
      </Container>
    </section>
  );
}
