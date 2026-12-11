// ผลเอกซเรย์ของลูกค้า (รายคลินิก) — GET /profile/xrays ของ envyz/api (2026-10-12 ย้ายจาก linecrmapi)
// 1 รายการ = 1 การตรวจ X-Ray · images[] มีทั้งรูปและ PDF (PDF เปิดเป็นลิงก์)
import { FileText, Eye, Clock, CheckCircle, Building2, Stethoscope, X, ExternalLink, ScanLine, ZoomIn } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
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
  isPdf,
} from "../records/recordsShared";
import { ProfilePage, PillTabs, SearchInput, ProfileModal, MetaItem, useUrlTab } from "../profileShared";
import { Button, Card, Badge, EmptyState, cx } from "@/components/ui";

const PER_PAGE = 10;

const readingOf = (item) => String(item.chk_xray_text_detail || item.chk_direction_detail || "").trim();
const isReady = (item) => readingOf(item) !== "" || (item.images || []).length > 0 || !!item.chk_value;

export default function XrayResults() {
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
  const [selected, setSelected] = useState(null);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [shopId]);

  useEffect(() => {
    if (!shopId) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .getMyXrayResults(shopId, page, PER_PAGE)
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

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rows.filter((item) => {
      const ready = isReady(item);
      const matchTab = activeTab === "all" || (activeTab === "completed" && ready) || (activeTab === "pending" && !ready);
      const matchSearch = !q || `${item.que_code} ${item.chk_name} ${item.chk_code}`.toLowerCase().includes(q);
      return matchTab && matchSearch;
    });
  }, [rows, activeTab, searchTerm]);

  const gateBlocks = clinic.isLoading || clinic.clinicItems.length === 0;
  const tabs = [
    { id: "all", label: t("profile2_all", "ทั้งหมด") },
    { id: "completed", label: t("profile2_result_ready", "ผลพร้อม") },
    { id: "pending", label: t("profile2_result_pending", "รอผล") },
  ];

  return (
    <ProfilePage
      title={t("profile2_xray_title", "ผลเอกซเรย์")}
      subtitle={t("profile2_xray_subtitle2", "ภาพและผลการอ่านฟิล์มเอกซเรย์จากคลินิกที่คุณใช้บริการ")}
      action={<ClinicSelect clinic={clinic} />}
    >
      {!gateBlocks && (
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <PillTabs items={tabs} value={activeTab} onChange={setActiveTab} ariaLabel={t("profile2_xray_title", "ผลเอกซเรย์")} />
          <SearchInput
            className="md:max-w-sm"
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder={t("profile2_lab_search", "ค้นหาเลขที่บริการ หรือชื่อรายการตรวจ")}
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
          icon={ScanLine}
          title={searchTerm || activeTab !== "all" ? t("profile2_no_match", "ไม่พบรายการที่ตรงกับเงื่อนไข") : t("profile2_xray_empty", "ยังไม่มีผลเอกซเรย์")}
          description={
            searchTerm || activeTab !== "all"
              ? t("profile2_no_match_desc", "ลองเปลี่ยนคำค้นหาหรือตัวกรอง")
              : t("profile2_xray_empty_desc", "เมื่อคลินิกบันทึกผลเอกซเรย์ของคุณ ผลจะแสดงที่นี่")
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const ready = isReady(item);
            const imgs = (item.images || []).filter((u) => !isPdf(u));
            return (
              <Card key={item.id} className="p-4 sm:p-5">
                <div className="flex items-start gap-3 sm:gap-4">
                  {imgs[0] ? (
                    <img src={imgs[0]} alt={t("xray_image_alt", { defaultValue: "ภาพเอกซเรย์ {{name}}", name: item.chk_name || "" })} loading="lazy" className="h-14 w-14 shrink-0 rounded-2xl bg-ink-900 object-cover" />
                  ) : (
                    <span
                      className={cx(
                        "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl",
                        ready ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                      )}
                    >
                      <ScanLine className="h-6 w-6" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-semibold text-ink-900">{item.chk_name || t("profile2_xray_title", "ผลเอกซเรย์")}</p>
                      <Badge tone={ready ? "green" : "amber"}>
                        {ready ? <CheckCircle className="h-3 w-3" aria-hidden="true" /> : <Clock className="h-3 w-3" aria-hidden="true" />}
                        {ready ? t("profile2_result_ready", "ผลพร้อม") : t("profile2_result_pending", "รอผล")}
                      </Badge>
                    </div>
                    <div className="mt-1.5 flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-x-4">
                      <MetaItem icon={Clock}>{formatDate(item.chk_datetime, lang, true)}</MetaItem>
                      <MetaItem icon={Building2}>{item.shop_name || "-"}</MetaItem>
                      {item.doctor_name && <MetaItem icon={Stethoscope}>{item.doctor_name}</MetaItem>}
                      <MetaItem icon={FileText}>
                        {t("profile2_service_no", "เลขที่บริการ")} {item.que_code || "-"}
                      </MetaItem>
                    </div>
                  </div>
                  <div className="hidden shrink-0 sm:block">
                    <Button variant="secondary" size="sm" onClick={() => setSelected(item)}>
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      {t("profile2_view_result", "ดูผลตรวจ")}
                    </Button>
                  </div>
                </div>
                <div className="mt-3 sm:hidden">
                  <Button variant="secondary" size="sm" block onClick={() => setSelected(item)}>
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    {t("profile2_view_result", "ดูผลตรวจ")}
                  </Button>
                </div>
              </Card>
            );
          })}
          <Pager page={page} total={total} perPage={PER_PAGE} onChange={setPage} />
        </div>
      )}

      <ProfileModal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={t("profile2_xray_sheet", "ใบผลตรวจเอกซเรย์")}
        subtitle={
          selected && (
            <span className="flex flex-wrap gap-x-3 gap-y-0.5">
              <span>
                {selected.chk_name} {selected.chk_code ? `(${selected.chk_code})` : ""}
              </span>
              <span>{selected.shop_name || "-"}</span>
              <span>{formatDate(selected.chk_datetime, lang, true)}</span>
              {selected.doctor_name && <span>{selected.doctor_name}</span>}
            </span>
          )
        }
      >
        {selected && (
          <div className="space-y-5">
            <div>
              <p className="mb-1.5 text-sm font-medium text-ink-700">{t("profile2_xray_reading", "ผลการอ่านฟิล์ม")}</p>
              <p className="whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-ink-900 wrap-break-word">
                {readingOf(selected) || selected.chk_value || t("profile2_result_pending", "รอผล")}
              </p>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-ink-700">{t("profile2_xray_images", "ภาพและไฟล์ผลตรวจ")}</p>
              {(selected.images || []).length === 0 ? (
                <p className="text-sm text-ink-500">{t("profile2_xray_no_image", "ยังไม่มีไฟล์แนบ")}</p>
              ) : (() => {
                const isSingle = selected.images.length === 1;
                return (
                  <div className={cx("grid gap-2.5 sm:gap-3", isSingle ? "grid-cols-1" : "grid-cols-2 sm:grid-cols-3")}>
                    {selected.images.map((url, i) =>
                      isPdf(url) ? (
                        <a
                          key={i}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cx(
                            "flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 text-sm font-medium text-brand-700 hover:bg-brand-50",
                            isSingle ? "h-36" : "aspect-square"
                          )}
                        >
                          <FileText className="h-8 w-8" aria-hidden="true" />
                          <span className="flex items-center gap-1">
                            {t("profile2_open_file", "เปิดไฟล์")} <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          </span>
                        </a>
                      ) : (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setPreview(url)}
                          className="group relative block w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
                        >
                          <img
                            src={url}
                            alt={t("xray_image_n_alt", { defaultValue: "ภาพเอกซเรย์ {{name}} ภาพที่ {{n}}", name: selected.chk_name || "", n: i + 1 })}
                            className={cx(
                              "w-full object-contain transition-opacity group-hover:opacity-90",
                              isSingle ? "mx-auto max-h-72 sm:max-h-96" : "aspect-square"
                            )}
                            loading="lazy"
                          />
                          <span
                            className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-ink-900/65 text-white shadow-xs transition group-hover:bg-ink-900/80"
                            aria-hidden="true"
                          >
                            <ZoomIn className="h-4 w-4" />
                          </span>
                        </button>
                      )
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </ProfileModal>

      {preview && (
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/85 p-4" onClick={() => setPreview(null)} role="presentation">
          <button
            type="button"
            onClick={() => setPreview(null)}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label={t("Close", "ปิด")}
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
          <img src={preview} alt={t("profile2_xray_preview_alt", "ภาพเอกซเรย์ขนาดเต็ม")} className="max-h-full max-w-full object-contain" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </ProfilePage>
  );
}
