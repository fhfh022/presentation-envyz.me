// ผลแล็บของลูกค้า (รายคลินิก) — GET /profile/labs ของ envyz/api (2026-10-12 ย้ายจาก linecrmapi)
// API คืนทีละรายการตรวจ → จัดกลุ่มเป็น "ครั้งที่มาตรวจ" ตามคิว (que_code + วันที่)
import { FileText, Eye, Clock, CheckCircle, AlertCircle, Building2, Stethoscope, FlaskConical } from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import {
  useSelectedClinic,
  ClinicSelect,
  ClinicGate,
  LoadingBlock,
  ErrorBlock,
  Pager,
  paginateItems,
  formatDate,
} from "../records/recordsShared";
import { ProfilePage, PillTabs, SearchInput, ProfileModal, MetaItem, useUrlTab } from "../profileShared";
import { Button, Card, Badge, EmptyState, cx } from "@/components/ui";

const API_BATCH = 50;
const VISITS_PER_PAGE = 10;

// flag ว่าง / N / Normal / ปกติ = ปกติ · อื่น ๆ (H, L, Abnormal, RED, …) = ผิดปกติ
const isAbnormalFlag = (flag) => {
  const f = String(flag || "").trim();
  if (!f) return false;
  return !/^(n\b|normal|ปกติ)/i.test(f);
};

const hasValue = (item) => String(item.chk_value || "").trim() !== "";

export default function LabHistory() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const clinic = useSelectedClinic();
  const { shopId } = clinic;

  const [rows, setRows] = useState([]);
  const [serverTotal, setServerTotal] = useState(0);
  const [serverPage, setServerPage] = useState(1);
  const [uiPage, setUiPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [batchStopped, setBatchStopped] = useState(false);
  const loadingMoreRef = useRef(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useUrlTab("all");
  const [selected, setSelected] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setUiPage(1);
  }, [shopId, activeTab, searchTerm]);

  useEffect(() => {
    if (!shopId) return;
    let cancelled = false;
    loadingMoreRef.current = false;
    setLoading(true);
    setBatchStopped(false);
    setError("");
    setRows([]);
    setServerTotal(0);
    setServerPage(1);
    api
      .getMyLabResults(shopId, 1, API_BATCH)
      .then((data) => {
        if (cancelled) return;
        setRows(data?.items || []);
        setServerTotal(data?.total || 0);
      })
      .catch((err) => {
        if (cancelled) return;
        setRows([]);
        setServerTotal(0);
        setError(err?.message || "");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [shopId, reloadKey]);

  const visits = useMemo(() => {
    const map = new Map();
    rows.forEach((item) => {
      const day = String(item.chk_datetime || "").slice(0, 10);
      const key = item.queue_id ? `q${item.queue_id}` : `${item.que_code}|${day}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          que_code: item.que_code || "-",
          shop_name: item.shop_name,
          doctor_name: item.doctor_name,
          datetime: item.chk_datetime,
          items: [],
        });
      }
      const v = map.get(key);
      v.items.push(item);
      if (item.chk_datetime && item.chk_datetime > (v.datetime || "")) v.datetime = item.chk_datetime;
      if (!v.doctor_name && item.doctor_name) v.doctor_name = item.doctor_name;
    });
    return Array.from(map.values()).map((v) => ({
      ...v,
      ready: v.items.every(hasValue),
      abnormalCount: v.items.filter((i) => isAbnormalFlag(i.chk_flag)).length,
    }));
  }, [rows]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return visits.filter((v) => {
      const matchTab =
        activeTab === "all" || (activeTab === "completed" && v.ready) || (activeTab === "pending" && !v.ready);
      const matchSearch =
        !q ||
        v.que_code.toLowerCase().includes(q) ||
        v.items.some((i) => `${i.chk_name} ${i.chk_code}`.toLowerCase().includes(q));
      return matchTab && matchSearch;
    });
  }, [visits, activeTab, searchTerm]);

  const hasMoreServer = rows.length < serverTotal;
  useEffect(() => {
    if (!shopId || loading || batchStopped || loadingMoreRef.current || !hasMoreServer) return;
    if (filtered.length > uiPage * VISITS_PER_PAGE) return;
    let cancelled = false;
    const nextBatch = serverPage + 1;
    loadingMoreRef.current = true;
    api
      .getMyLabResults(shopId, nextBatch, API_BATCH)
      .then((data) => {
        if (cancelled) return;
        const incoming = data?.items || [];
        if (incoming.length === 0) {
          setBatchStopped(true);
          return;
        }
        setRows((prev) => {
          const seen = new Set(prev.map((r) => r.id ?? `${r.queue_id}|${r.chk_code}|${r.chk_datetime}`));
          const unique = incoming.filter((r) => !seen.has(r.id ?? `${r.queue_id}|${r.chk_code}|${r.chk_datetime}`));
          return [...prev, ...unique];
        });
        setServerTotal((prevTotal) => Math.max(prevTotal, data?.total || 0));
        setServerPage(nextBatch);
      })
      .catch(() => {
        if (!cancelled) setBatchStopped(true);
      })
      .finally(() => {
        loadingMoreRef.current = false;
      });
    return () => {
      cancelled = true;
      loadingMoreRef.current = false;
    };
  }, [shopId, loading, batchStopped, hasMoreServer, filtered.length, uiPage, serverPage]);

  const paged = paginateItems(filtered, uiPage, VISITS_PER_PAGE);

  const gate = <ClinicGate clinic={clinic} />;
  const gateBlocks = clinic.isLoading || clinic.clinicItems.length === 0;

  const tabs = [
    { id: "all", label: t("profile2_all", "ทั้งหมด"), count: visits.length || null },
    { id: "completed", label: t("profile2_result_ready", "ผลพร้อม") },
    { id: "pending", label: t("profile2_result_pending", "รอผล") },
  ];

  return (
    <ProfilePage
      title={t("profile2_lab_title", "ผลแล็บ")}
      subtitle={t("profile2_lab_subtitle2", "ผลตรวจทางห้องปฏิบัติการจากคลินิกที่คุณใช้บริการ")}
      action={<ClinicSelect clinic={clinic} />}
    >
      {!gateBlocks && (
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <PillTabs items={tabs} value={activeTab} onChange={setActiveTab} ariaLabel={t("profile2_lab_title", "ผลแล็บ")} />
          <SearchInput
            className="md:max-w-sm"
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder={t("profile2_lab_search", "ค้นหาเลขที่บริการ หรือชื่อรายการตรวจ")}
          />
        </div>
      )}

      {gateBlocks ? (
        gate
      ) : loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title={searchTerm || activeTab !== "all" ? t("profile2_no_match", "ไม่พบรายการที่ตรงกับเงื่อนไข") : t("profile2_lab_empty", "ยังไม่มีผลแล็บ")}
          description={
            searchTerm || activeTab !== "all"
              ? t("profile2_no_match_desc", "ลองเปลี่ยนคำค้นหาหรือตัวกรอง")
              : t("profile2_lab_empty_desc", "เมื่อคลินิกบันทึกผลตรวจของคุณ ผลแล็บจะแสดงที่นี่")
          }
        />
      ) : (
        <div className="space-y-3">
          {paged.items.map((v) => (
            <Card key={v.key} className="p-4 sm:p-5">
              <div className="flex items-start gap-3 sm:gap-4">
                <span
                  className={cx(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
                    v.abnormalCount > 0
                      ? "bg-red-50 text-red-600"
                      : v.ready
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-amber-50 text-amber-600"
                  )}
                >
                  <FlaskConical className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-semibold text-ink-900">{formatDate(v.datetime, lang)}</p>
                    <Badge tone={v.ready ? "green" : "amber"}>
                      {v.ready ? <CheckCircle className="h-3 w-3" aria-hidden="true" /> : <Clock className="h-3 w-3" aria-hidden="true" />}
                      {v.ready ? t("profile2_result_ready", "ผลพร้อม") : t("profile2_result_pending", "รอผล")}
                    </Badge>
                    {v.abnormalCount > 0 && (
                      <Badge tone="red">
                        <AlertCircle className="h-3 w-3" aria-hidden="true" />
                        {t("profile2_abnormal", "ผิดปกติ")} {v.abnormalCount}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-x-4">
                    <MetaItem icon={Building2}>{v.shop_name || "-"}</MetaItem>
                    {v.doctor_name && <MetaItem icon={Stethoscope}>{v.doctor_name}</MetaItem>}
                    <MetaItem icon={FileText}>
                      {t("profile2_service_no", "เลขที่บริการ")} {v.que_code} · {v.items.length} {t("profile2_tests", "รายการตรวจ")}
                    </MetaItem>
                  </div>
                </div>
                <div className="hidden shrink-0 sm:block">
                  <Button variant="secondary" size="sm" onClick={() => setSelected(v)}>
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    {t("profile2_view_result", "ดูผลตรวจ")}
                  </Button>
                </div>
              </div>
              <div className="mt-3 sm:hidden">
                <Button variant="secondary" size="sm" block onClick={() => setSelected(v)}>
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  {t("profile2_view_result", "ดูผลตรวจ")}
                </Button>
              </div>
            </Card>
          ))}
          <Pager page={paged.page} total={paged.total} perPage={VISITS_PER_PAGE} onChange={setUiPage} />
        </div>
      )}

      <ProfileModal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={t("profile2_lab_sheet", "ใบผลตรวจแล็บ")}
        subtitle={
          selected && (
            <span className="flex flex-wrap gap-x-3 gap-y-0.5">
              <span>{selected.shop_name || "-"}</span>
              <span>{formatDate(selected.datetime, lang, true)}</span>
              <span>
                {t("profile2_service_no", "เลขที่บริการ")} {selected.que_code}
              </span>
              {selected.doctor_name && <span>{selected.doctor_name}</span>}
            </span>
          )
        }
        footer={<p className="text-xs text-ink-500">{t("profile2_lab_note", "ผลตรวจนี้ใช้เพื่อดูข้อมูลเท่านั้น หากมีข้อสงสัยโปรดปรึกษาแพทย์ของคลินิก")}</p>}
      >
        {selected && (
          <>
            {/* desktop: ตาราง */}
            <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 sm:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-ink-500">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">{t("profile2_lab_test", "รายการตรวจ")}</th>
                    <th className="px-4 py-2.5 text-center font-medium">{t("profile2_lab_result", "ผล")}</th>
                    <th className="px-4 py-2.5 text-center font-medium">{t("profile2_lab_unit", "หน่วย")}</th>
                    <th className="px-4 py-2.5 text-center font-medium">{t("profile2_lab_ref", "ค่าอ้างอิง")}</th>
                    <th className="px-4 py-2.5 text-center font-medium">{t("profile2_lab_prev", "ครั้งก่อน")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selected.items.map((item) => {
                    const abnormal = isAbnormalFlag(item.chk_flag);
                    return (
                      <tr key={item.id} className={abnormal ? "bg-red-50/60" : ""}>
                        <td className="max-w-52 px-4 py-2.5 wrap-break-word text-ink-900">{item.chk_name}</td>
                        <td className={cx("px-4 py-2.5 text-center tabular-nums", abnormal ? "font-semibold text-red-600" : "text-ink-900")}>
                          {item.chk_value || "-"}
                          {item.chk_flag ? <span className={cx("ml-1.5 text-xs", abnormal ? "text-red-600" : "text-ink-500")}>({item.chk_flag})</span> : null}
                        </td>
                        <td className="px-4 py-2.5 text-center text-ink-500">{item.chk_unit || "-"}</td>
                        <td className="max-w-40 px-4 py-2.5 text-center wrap-break-word text-ink-500">{item.direction_name || item.chk_direction_detail || "-"}</td>
                        <td className="px-4 py-2.5 text-center tabular-nums text-ink-500">{item.chk_old || "-"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {/* มือถือ: รายการ */}
            <ul className="space-y-2 sm:hidden">
              {selected.items.map((item) => {
                const abnormal = isAbnormalFlag(item.chk_flag);
                return (
                  <li key={item.id} className={cx("rounded-2xl border p-3", abnormal ? "border-red-200 bg-red-50/60" : "border-slate-200")}>
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium text-ink-900">{item.chk_name}</p>
                      <p className={cx("shrink-0 text-right text-sm tabular-nums", abnormal ? "font-semibold text-red-600" : "text-ink-900")}>
                        {item.chk_value || "-"} <span className="text-xs text-ink-500">{item.chk_unit || ""}</span>
                      </p>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-ink-500">
                      {item.chk_flag && <span className={abnormal ? "text-red-600" : ""}>{item.chk_flag}</span>}
                      <span>
                        {t("profile2_lab_ref", "ค่าอ้างอิง")}: {item.direction_name || item.chk_direction_detail || "-"}
                      </span>
                      {item.chk_old && (
                        <span>
                          {t("profile2_lab_prev", "ครั้งก่อน")}: {item.chk_old}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </ProfileModal>
    </ProfilePage>
  );
}
