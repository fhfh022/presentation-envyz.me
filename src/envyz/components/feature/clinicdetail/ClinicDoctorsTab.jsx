// ClinicDoctorsTab.jsx — แท็บทีมแพทย์ของคลินิก (Phase 2 Prototype + รองรับ API จริงเมื่อส่ง doctors[])
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Stethoscope, BadgeCheck, Star, CalendarCheck, Award } from "lucide-react";
import { Button, Card, EmptyState } from "@/components/ui";
import { getMockClinicEnrichment } from "@/lib/qaMock";

export default function ClinicDoctorsTab({ slug, clinic }) {
  const { t } = useTranslation();
  const [doctors, setDoctors] = useState([]);

  useEffect(() => {
    const real = Array.isArray(clinic?.doctorsList) && clinic.doctorsList.length > 0 ? clinic.doctorsList : null;
    if (real) {
      setDoctors(real);
      return;
    }
    const mock = getMockClinicEnrichment(slug);
    setDoctors(mock?.doctors || []);
  }, [slug, clinic?.doctorsList]);

  if (doctors.length === 0) {
    return (
      <Card className="p-8">
        <EmptyState
          icon={Stethoscope}
          title={t("clinic_doctorsEmpty", "กำลังอัปเดตข้อมูลทีมแพทย์ประจำคลินิก")}
          description={t("clinic_doctorsEmptyHint", "คุณสามารถเลือกดูบริการและเลือกแพทย์ที่มีตารางว่างได้ในขั้นตอนจองคิว")}
          action={
            <Button href={`/clinicdetail/allProducts/${slug}`}>
              {t("catalog_allServices", "ดูบริการทั้งหมด")}
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <section aria-labelledby="clinic-doctors-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="clinic-doctors-heading" className="text-base font-semibold text-ink-900 sm:text-lg">
          {t("clinic_doctorsTitle", "ทีมแพทย์และผู้เชี่ยวชาญประจำคลินิก")} ({doctors.length})
        </h2>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
          <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {t("clinic_doctorsVerified", "ยืนยันใบประกอบวิชาชีพแล้ว")}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {doctors.map((doc) => {
          const initial = (doc.name || "?").trim().charAt(0);
          return (
            <Card key={doc.id || doc.name} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start gap-3.5">
                  {doc.image ? (
                    <img src={doc.image} alt={doc.name} className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200" />
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-lg font-bold text-brand-700 ring-1 ring-brand-200/70">
                      {initial}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-semibold text-ink-900">{doc.name}</h3>
                    {doc.title && <p className="text-xs font-medium text-brand-700">{doc.title}</p>}
                    {doc.specialty && <p className="mt-0.5 text-xs text-ink-500">{doc.specialty}</p>}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5 text-xs">
                  {doc.license_no && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {doc.license_no}
                    </span>
                  )}
                  {doc.experience_years && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 font-medium text-ink-700">
                      <Award className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                      {t("clinic_docExp", "ประสบการณ์ {{years}} ปี", { years: doc.experience_years })}
                    </span>
                  )}
                  {doc.rating && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-700">
                      <Star className="h-3.5 w-3.5 fill-amber-glow text-amber-glow" aria-hidden="true" />
                      {Number(doc.rating).toFixed(1)}
                    </span>
                  )}
                </div>
              </div>

              <Button href={`/clinicdetail/allProducts/${slug}`} variant="secondary" size="sm" block className="mt-4">
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                {t("clinic_bookWithClinic", "ดูบริการและจองคิว")}
              </Button>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
