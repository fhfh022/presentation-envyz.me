// addAppointment.jsx — "เพิ่มนัดหมาย" (2026-10-12) เลือกคลินิก (useClinicStore) → เลือกบริการของคลินิกนั้น
// (GET /envyz/services?shop_id=) → ไปหน้า /booking/<catalog id> ที่เลือกวัน/เวลา/ชำระเงินจริง
// (แทนฟอร์มเดิมที่ยิง linecrmapi appointment/add โดยไม่ผ่านการชำระเงิน)
import React, { useEffect, useMemo, useState } from "react";
import { Stethoscope, ChevronRight, Building2, CalendarDays, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { useClinicStore } from "@/store/clinicStore";
import { catalogToService } from "@/lib/catalogAdapter";
import { Button, Card, EmptyState, Skeleton, Price, cx } from "@/components/ui";
import { SearchInput } from "../../profileShared";

const AddAppointment = ({ day }) => {
  const { t } = useTranslation();
  const clinicItems = useClinicStore((s) => s.clinicItems);
  const selectClinic = useClinicStore((s) => s.selectClinic);
  const fetchClinics = useClinicStore((s) => s.fetchClinics);
  const clinicsLoading = useClinicStore((s) => s.isLoading);
  const clinicsLoaded = useClinicStore((s) => s.loaded);

  const [shopId, setShopId] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchClinics();
  }, [fetchClinics]);

  useEffect(() => {
    if (!shopId && selectClinic?.shop_id) setShopId(selectClinic.shop_id);
  }, [selectClinic, shopId]);

  useEffect(() => {
    if (!shopId) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .getShopServices(shopId, { per_page: 100 })
      .then((data) => {
        if (cancelled) return;
        const rows = (data?.result_data || []).map(catalogToService).filter((s) => s.typeId !== 3);
        setServices(rows);
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [shopId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? services.filter((s) => (s.name || "").toLowerCase().includes(q)) : services;
  }, [services, search]);

  if (clinicsLoading || !clinicsLoaded) {
    return (
      <div className="space-y-3 p-4">
        <Skeleton className="h-24 rounded-card" />
        <Skeleton className="h-64 rounded-card" />
      </div>
    );
  }

  if (clinicItems.length === 0) {
    return (
      <div className="p-4">
        <EmptyState
          icon={Building2}
          title={t("appt_no_clinic", "บัญชีของคุณยังไม่ได้เชื่อมกับคลินิกใด")}
          description={t("appt_no_clinic_msg", "ยืนยันตัวตนด้วยเลขบัตรประชาชนเพื่อดูคลินิกของคุณ หรือเลือกจองจากบริการของคลินิกที่สนใจได้เลย")}
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button href="/service">{t("booking_browse", "ดูบริการทั้งหมด")}</Button>
              <Button variant="outline" href="/profile/account?tab=kyc">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {t("booking_kyc_action", "ยืนยันตัวตน")}
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4">
      {day ? (
        <p className="flex items-center gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800">
          <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {t("appt_selected_day_hint", "วันที่ที่เลือก")}: <span className="font-medium">{day}</span> ·{" "}
            {t("appt_pick_time_next", "เลือกเวลาได้ในขั้นตอนถัดไป")}
          </span>
        </p>
      ) : null}

      <Card className="p-4">
        <p className="mb-3 text-sm font-medium text-ink-700">{t("appt_choose_clinic", "1. เลือกคลินิก")}</p>
        <div className="flex flex-wrap gap-2">
          {clinicItems.map((c) => (
            <button
              key={c.shop_id}
              type="button"
              onClick={() => setShopId(c.shop_id)}
              aria-pressed={shopId === c.shop_id}
              className={cx(
                "inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium transition",
                shopId === c.shop_id
                  ? "border-brand-500 bg-brand-50 text-brand-800 ring-4 ring-brand-100"
                  : "border-ink-300/70 bg-white text-ink-700 hover:border-brand-300"
              )}
            >
              {c.shop_name}
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-4">
        <p className="mb-3 text-sm font-medium text-ink-700">{t("appt_choose_service", "2. เลือกบริการที่ต้องการจอง")}</p>
        <SearchInput
          className="mb-3"
          value={search}
          onChange={setSearch}
          placeholder={t("appt_search_service", "ค้นหาบริการ")}
        />
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-16 rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : filtered.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-ink-300 px-4 py-8 text-center text-sm text-ink-500">
            {search.trim()
              ? t("appt_no_search_result", "ไม่พบบริการที่ตรงกับคำค้น")
              : t("appt_no_services", "คลินิกนี้ยังไม่มีบริการที่จองออนไลน์ได้")}
          </p>
        ) : (
          <ul className="space-y-1">
            {filtered.map((s) => (
              <li key={s.id}>
                <a href={`/booking/${s.id}`} className="flex items-center gap-3 rounded-2xl px-2 py-2.5 transition hover:bg-brand-50/60">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-brand-50">
                    {s.photoUrl ? (
                      <img src={s.photoUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-brand-600">
                        <Stethoscope className="h-5 w-5" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-900">{s.name}</p>
                    <p className="text-sm">
                      <Price value={s.price} />
                      {s.unit ? <span className="text-xs text-ink-500"> / {s.unit}</span> : null}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-ink-300" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};

export default AddAppointment;
