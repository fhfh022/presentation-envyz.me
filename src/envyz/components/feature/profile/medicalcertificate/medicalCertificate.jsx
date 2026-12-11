// ใบรับรองแพทย์ของลูกค้า (รายคลินิก) — GET /profile/medical-certs ของ envyz/api (2026-10-12)
// ไม่มีเส้นดาวน์โหลด PDF → บอกให้ขอฉบับจริงที่คลินิก (ห้ามทำปุ่มดาวน์โหลดหลอก)
import React, { useEffect, useMemo, useState } from "react";
import { FileBadge, Calendar, Store, Activity, Hash, Stethoscope, BedDouble } from "lucide-react";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import {
  useSelectedClinic,
  ClinicSelect,
  ClinicGate,
  LoadingBlock,
  ErrorBlock,
  Pager,
  formatDate,
} from "../records/recordsShared";
import { ProfilePage, PillTabs, SearchInput, MetaItem, useUrlTab } from "../profileShared";
import { Card, Badge, EmptyState, cx } from "@/components/ui";

const PER_PAGE = 8;

function MedicalCertificate() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const clinic = useSelectedClinic();
  const { shopId } = clinic;

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useUrlTab("all");

  useEffect(() => {
    setPage(1);
  }, [shopId]);

  useEffect(() => {
    if (!shopId) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .getMyMedicalCerts(shopId, page, PER_PAGE)
      .then((data) => {
        if (cancelled) return;
        setRows(data?.items || []);
        setTotal(data?.total || 0);
      })
      .catch((err) => {
        if (cancelled) return;
        setRows([]);
        setTotal(0);
        setError(err?.message || "");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [shopId, page, reloadKey]);

  const typeName = (m) =>
    (lang === "en" ? m.type_name_en || m.type_name_th : m.type_name_th || m.type_name_en) ||
    t("profile2_cert_general", "ใบรับรองแพทย์");

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rows.filter((m) => {
      const sick = m.sick_notrest === 2;
      const matchTab = activeTab === "all" || (activeTab === "sick" && sick) || (activeTab === "other" && !sick);
      const matchSearch =
        !q ||
        `${m.mdc_code} ${m.que_code} ${m.type_name_th} ${m.type_name_en} ${m.opd_dx} ${m.doctor_name}`
          .toLowerCase()
          .includes(q);
      return matchTab && matchSearch;
    });
  }, [rows, activeTab, searchTerm]);

  const gateBlocks = clinic.isLoading || clinic.clinicItems.length === 0;

  const tabs = [
    { id: "all", label: t("profile2_all", "ทั้งหมด") },
    { id: "sick", label: t("profile2_cert_sick", "ให้พักรักษาตัว") },
    { id: "other", label: t("profile2_cert_other", "อื่น ๆ") },
  ];

  return (
    <ProfilePage
      title={t("profile2_cert_title", "ใบรับรองแพทย์")}
      subtitle={t("profile2_cert_subtitle2", "ใบรับรองแพทย์ที่คลินิกออกให้คุณ")}
      action={<ClinicSelect clinic={clinic} />}
    >
      {!gateBlocks && (
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <PillTabs items={tabs} value={activeTab} onChange={setActiveTab} ariaLabel={t("profile2_cert_title", "ใบรับรองแพทย์")} />
          <SearchInput
            className="md:max-w-sm"
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder={t("profile2_cert_search", "ค้นหาเลขที่ใบรับรอง ประเภท หรือการวินิจฉัย")}
          />
        </div>
      )}

      {gateBlocks ? (
        <ClinicGate clinic={clinic} />
      ) : loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileBadge}
          title={searchTerm || activeTab !== "all" ? t("profile2_no_match", "ไม่พบรายการที่ตรงกับเงื่อนไข") : t("profile2_cert_empty", "ยังไม่มีใบรับรองแพทย์")}
          description={
            searchTerm || activeTab !== "all"
              ? t("profile2_no_match_desc", "ลองเปลี่ยนคำค้นหาหรือตัวกรอง")
              : t("profile2_cert_empty_desc", "เมื่อคลินิกออกใบรับรองแพทย์ให้คุณ จะแสดงที่นี่")
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => {
            const isSick = m.sick_notrest === 2;
            const restStart = m.sick_start_date ? formatDate(m.sick_start_date, lang) : "";
            const restEnd = m.sick_end_date ? formatDate(m.sick_end_date, lang) : "";
            const restText = restStart && restEnd && restStart !== restEnd ? `${restStart} – ${restEnd}` : restStart || restEnd;
            return (
              <Card key={m.id} className="p-4 sm:p-5">
                <div className="flex items-start gap-3 sm:gap-4">
                  <span
                    className={cx(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
                      isSick ? "bg-sky-50 text-sky-600" : "bg-brand-50 text-brand-600"
                    )}
                  >
                    <FileBadge className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-semibold text-ink-900">{typeName(m)}</p>
                      {isSick && <Badge tone="blue">{t("profile2_cert_sick", "ให้พักรักษาตัว")}</Badge>}
                    </div>
                    <div className="mt-1.5 flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-x-4">
                      <MetaItem icon={Calendar}>
                        {t("profile2_cert_issued", "วันที่ออก")} {formatDate(m.mdc_create, lang)}
                      </MetaItem>
                      <MetaItem icon={Store}>{m.shop_name || "-"}</MetaItem>
                      {m.doctor_name && <MetaItem icon={Stethoscope}>{m.doctor_name}</MetaItem>}
                      <MetaItem icon={Hash}>{m.mdc_code || "-"}</MetaItem>
                    </div>
                  </div>
                </div>

                {(m.opd_date || m.opd_dx || (isSick && restText) || m.opd_remark) && (
                  <dl className="mt-4 grid gap-x-6 gap-y-2 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
                    {m.opd_date && (
                      <div>
                        <dt className="text-xs text-ink-500">{t("profile2_cert_exam_date", "วันที่ตรวจ")}</dt>
                        <dd className="font-medium text-ink-900">
                          {formatDate(m.opd_date, lang)}
                          {m.que_code && <span className="ml-1 font-normal text-ink-500">({m.que_code})</span>}
                        </dd>
                      </div>
                    )}
                    {isSick && restText && (
                      <div>
                        <dt className="flex items-center gap-1 text-xs text-ink-500">
                          <BedDouble className="h-3.5 w-3.5" aria-hidden="true" />
                          {t("profile2_cert_rest_range", "ให้พักตั้งแต่")}
                        </dt>
                        <dd className="font-medium text-ink-900">{restText}</dd>
                      </div>
                    )}
                    {m.opd_dx && (
                      <div className="sm:col-span-2">
                        <dt className="flex items-center gap-1 text-xs text-ink-500">
                          <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                          {t("profile2_cert_dx", "การวินิจฉัย")}
                        </dt>
                        <dd className="font-medium text-ink-900 wrap-break-word">{m.opd_dx}</dd>
                      </div>
                    )}
                    {m.opd_remark && (
                      <div className="sm:col-span-2">
                        <dt className="text-xs text-ink-500">{t("profile2_remark", "หมายเหตุ")}</dt>
                        <dd className="text-ink-700 wrap-break-word">{m.opd_remark}</dd>
                      </div>
                    )}
                  </dl>
                )}
              </Card>
            );
          })}
          <p className="px-1 text-xs text-ink-500">{t("profile2_cert_original_note2", "ต้องการฉบับจริง ติดต่อขอรับได้ที่คลินิก")}</p>
          <Pager page={page} total={total} perPage={PER_PAGE} onChange={setPage} />
        </div>
      )}
    </ProfilePage>
  );
}

export default MedicalCertificate;
