// remainingCourses.jsx — คอร์สคงเหลือ + ประวัติการใช้บริการ (envyz/api) — เขียนใหม่ 2026-10-12
// - คอร์ส: GET /profile/courses?shop_id= → [{ser_id, ser_name, ser_use, ser_qty, ser_remaining, ser_exp_date,
//   is_active, course_type_id, course_unit}] (ต้นแบบ envyz/app/app/profile/courses.js)
// - ประวัติใช้บริการ: GET /profile/service-usage?shop_id=&page= → {items,total,page,per_page}
// - คลินิกที่ดูอยู่มาจาก useClinicStore (เปลี่ยนจาก ClinicDropdown แล้วโหลดใหม่ทันที)
// - "จองด้วยคอร์ส" → /booking/course?shop_id=&shop_name=&course_name=&course_unit= (หน้าของกลุ่ม booking)
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Package, Calendar, History, CalendarPlus, RotateCcw } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import { useSelectedClinic, ClinicSelect, ClinicGate, LoadingBlock, ErrorBlock, InfoRow, Pager, paginateItems } from "../records/recordsShared";
import { ProfilePage, PillTabs, SearchInput, ProfileModal, useUrlTab } from "../profileShared";
import { Button, Card, Badge, EmptyState, cx } from "@/components/ui";
import { formatDateShort } from "@/lib/format";

const USAGE_PER_PAGE = 10;
const COURSES_PER_PAGE = 9;

function parseDate(s) {
  if (!s || String(s).startsWith("0000")) return null;
  const d = new Date(String(s).replace(" ", "T"));
  return isNaN(d.getTime()) ? null : d;
}

function courseState(c) {
  const exp = parseDate(c.ser_exp_date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (exp && exp < today) return "expired";
  if (Number(c.ser_remaining) <= 0) return "completed";
  if (c.is_active !== 1) return "expired";
  return "remaining";
}

const getRemainingDays = (d) => {
  const diff = Math.ceil((d - new Date()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
};

const getProgressPercentage = (used, total) => (total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0);

function goBookWithCourse(course, clinic) {
  if (!clinic) return;
  const q = new URLSearchParams({
    shop_id: String(clinic.shop_id),
    shop_name: clinic.shop_name || "",
    course_name: course.ser_name || "",
    course_unit: course.course_unit || "",
  });
  window.location.href = `/booking/course?${q.toString()}`;
}

function getCourseReorderHref(course, shopServices = []) {
  if (course?.product_online_id) return `/productdetail/${course.product_online_id}`;
  const target = String(course?.ser_name || "").trim().toLowerCase();
  if (target && Array.isArray(shopServices) && shopServices.length > 0) {
    const normalize = (s) => String(s?.pdo_name || s?.name || "").trim().toLowerCase();
    const exact = shopServices.find((s) => normalize(s) === target && s?.product_online_id);
    if (exact) return `/productdetail/${exact.product_online_id}`;
    const partial = shopServices.find((s) => {
      const name = normalize(s);
      return s?.product_online_id && name && (name.includes(target) || target.includes(name));
    });
    if (partial) return `/productdetail/${partial.product_online_id}`;
  }
  return `/service?q=${encodeURIComponent(course?.ser_name || "")}`;
}

// คอร์สล็อกยา (ser_lock_drug = 1) — แสดงยาแต่ละตัว: คงเหลือ / ทั้งหมด หน่วย · ใช้ไป (2026-10-14)
const fmtQty = (n) => {
  const v = Number(n || 0);
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.?0+$/, "");
};
function CourseDrugList({ products, t, detailed = false }) {
  if (!Array.isArray(products) || products.length === 0) return null;
  if (!detailed) {
    return (
      <ul className="mt-3 space-y-1.5">
        {products.map((p, i) => (
          <li key={i} className="flex items-center justify-between gap-2 text-sm">
            <span className="truncate text-ink-700">{p.name}</span>
            <span className={cx("shrink-0 tabular-nums", Number(p.balance) > 0 ? "font-semibold text-brand-700" : "text-ink-400")}>
              {fmtQty(p.balance)}
              <span className="font-normal text-ink-500"> / {fmtQty(p.total)} {p.unit}</span>
            </span>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-slate-100">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-xs text-ink-500">
          <tr>
            <th className="px-3 py-2 text-left font-medium">{t("course_drug_item", "ยา/อุปกรณ์")}</th>
            <th className="px-2 py-2 text-right font-medium">{t("course_total", "จำนวนทั้งหมด")}</th>
            <th className="px-2 py-2 text-right font-medium">{t("course_used_label", "ใช้ไป")}</th>
            <th className="px-3 py-2 text-right font-medium">{t("course_remaining_label", "คงเหลือ")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {products.map((p, i) => (
            <tr key={i}>
              <td className="px-3 py-2 text-ink-800">
                {p.name}
                {p.unit ? <span className="block text-xs text-ink-500">{t("course_drug_unit", "หน่วย")}: {p.unit}</span> : null}
              </td>
              <td className="px-2 py-2 text-right tabular-nums">{fmtQty(p.total)}</td>
              <td className="px-2 py-2 text-right tabular-nums">{fmtQty(p.used)}</td>
              <td className={cx("px-3 py-2 text-right font-semibold tabular-nums", Number(p.balance) > 0 ? "text-brand-700" : "text-ink-400")}>
                {fmtQty(p.balance)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const CourseRemainingSystem = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n?.language?.startsWith("en") ? "en-US" : "th-TH";
  const clinicHook = useSelectedClinic();
  const clinic = clinicHook.selectClinic;

  const [selectedCourse, setSelectedCourse] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useUrlTab("remaining");
  const [coursePage, setCoursePage] = useState(1);
  const [courses, setCourses] = useState([]);
  const [shopServices, setShopServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [usage, setUsage] = useState({ items: [], total: 0, page: 0 });
  const [usageLoading, setUsageLoading] = useState(false);
  const [usageError, setUsageError] = useState("");

  const formatDate = (s, withTime = false) => formatDateShort(s, locale, withTime);

  useEffect(() => {
    if (!isLoggedIn()) redirectToLogin();
  }, []);

  const shopId = clinic?.shop_id;

  const loadCourses = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    setError("");
    try {
      setCourses((await api.getMyCourses(shopId)) || []);
    } catch (err) {
      setCourses([]);
      setError(err?.message || t("profile2_load_failed", "โหลดข้อมูลไม่สำเร็จ"));
    } finally {
      setLoading(false);
    }
  }, [shopId, t]);

  const loadUsage = useCallback(
    async (page = 1) => {
      if (!shopId) return;
      setUsageLoading(true);
      setUsageError("");
      try {
        const data = await api.getMyServiceUsage(shopId, page, USAGE_PER_PAGE);
        const items = data?.items || [];
        setUsage({
          items,
          total: data?.total || 0,
          page,
        });
      } catch (err) {
        setUsageError(err?.message || t("profile2_load_failed", "โหลดข้อมูลไม่สำเร็จ"));
      } finally {
        setUsageLoading(false);
      }
    },
    [shopId, t]
  );

  // เปลี่ยนคลินิก / แท็บ / คำค้นหา → รีเซ็ตเลขหน้าของรายการคอร์ส
  useEffect(() => {
    setCoursePage(1);
  }, [shopId, activeTab, searchTerm]);

  // เปลี่ยนคลินิก → ล้างของเดิมแล้วโหลดใหม่
  useEffect(() => {
    setCourses([]);
    setShopServices([]);
    setUsage({ items: [], total: 0, page: 0 });
    setUsageError("");
    setSelectedCourse(null);
    loadCourses();
    if (!shopId) return;
    let alive = true;
    api
      .getShopServices(shopId, { per_page: 100 })
      .then((data) => {
        if (alive) setShopServices(Array.isArray(data?.result_data) ? data.result_data : []);
      })
      .catch(() => {
        /* best-effort สำหรับลิงก์ซื้อซ้ำตรงไปหน้ารายละเอียดบริการ */
      });
    return () => {
      alive = false;
    };
  }, [loadCourses, shopId]);

  useEffect(() => {
    if (activeTab === "history" && shopId && usage.page === 0 && !usageLoading && !usageError) loadUsage(1);
  }, [activeTab, shopId, usage.page, usageLoading, usageError, loadUsage]);

  const filteredCourses = useMemo(
    () =>
      courses.filter((course) => {
        const matchSearch = String(course.ser_name || "").toLowerCase().includes(searchTerm.toLowerCase());
        const matchTab = activeTab === "all" || courseState(course) === activeTab;
        return matchSearch && matchTab;
      }),
    [courses, searchTerm, activeTab]
  );

  const pagedCourses = useMemo(
    () => paginateItems(filteredCourses, coursePage, COURSES_PER_PAGE),
    [filteredCourses, coursePage]
  );

  const countOf = (st) => courses.filter((c) => courseState(c) === st).length;
  const tabs = [
    { id: "remaining", label: t("course_tab_usable", "ใช้ได้"), count: courses.length ? countOf("remaining") : null },
    { id: "all", label: t("profile2_all", "ทั้งหมด") },
    { id: "completed", label: t("course_tab_completed", "ใช้ครบแล้ว") },
    { id: "expired", label: t("course_tab_expired", "หมดอายุ") },
    { id: "history", label: t("course_tab_history", "ประวัติการใช้บริการ") },
  ];

  const gateBlocks = clinicHook.isLoading || clinicHook.clinicItems.length === 0;
  const stateBadge = (st) =>
    st === "remaining" ? (
      <Badge tone="green">{t("course_state_usable", "ใช้ได้")}</Badge>
    ) : st === "completed" ? (
      <Badge tone="gray">{t("course_tab_completed", "ใช้ครบแล้ว")}</Badge>
    ) : (
      <Badge tone="red">{t("course_tab_expired", "หมดอายุ")}</Badge>
    );

  return (
    <ProfilePage
      title={t("pnav_remaining", "คอร์สคงเหลือ")}
      subtitle={t("course_subtitle", "ติดตามจำนวนครั้งที่เหลือ และจองคิวด้วยคอร์สของคุณ")}
      action={<ClinicSelect clinic={clinicHook} />}
    >
      {gateBlocks ? (
        <ClinicGate clinic={clinicHook} />
      ) : (
        <>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <PillTabs items={tabs} value={activeTab} onChange={setActiveTab} ariaLabel={t("pnav_remaining", "คอร์สคงเหลือ")} />
            {activeTab !== "history" && (
              <SearchInput className="md:max-w-xs" value={searchTerm} onChange={setSearchTerm} placeholder={t("course_search", "ค้นหาชื่อคอร์ส")} />
            )}
          </div>

          {activeTab === "history" ? (
            usageError && usage.items.length === 0 ? (
              <ErrorBlock message={usageError} onRetry={() => loadUsage(1)} />
            ) : usageLoading && usage.items.length === 0 ? (
              <LoadingBlock />
            ) : usage.page > 0 && usage.items.length === 0 ? (
              <EmptyState
                icon={History}
                title={t("course_usage_empty", "ยังไม่มีประวัติการใช้บริการ")}
                description={t("course_usage_empty_desc", "เมื่อคุณใช้คอร์สที่คลินิก ประวัติจะแสดงที่นี่")}
              />
            ) : (
              <div className="space-y-3">
                <Card className="overflow-hidden">
                  <ul className="divide-y divide-slate-100">
                    {usage.items.map((u) => (
                      <li key={u.id} className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                            <History className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink-900">{u.seru_name}</p>
                            <p className="truncate text-xs text-ink-500">
                              {formatDate(u.seru_datetime, true)}
                              {u.doctor_name ? ` · ${u.doctor_name}` : ""}
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-base font-semibold tabular-nums text-ink-900">{Number(u.seru_qty || 0).toLocaleString()}</p>
                          <p className="text-xs text-ink-500">{u.seru_unit}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
                {usageError && <p className="text-center text-sm text-red-600">{usageError}</p>}
                <Pager page={usage.page || 1} total={usage.total} perPage={USAGE_PER_PAGE} onChange={loadUsage} />
              </div>
            )
          ) : loading || !clinic ? (
            <LoadingBlock rows={3} />
          ) : error ? (
            <ErrorBlock message={error} onRetry={loadCourses} />
          ) : filteredCourses.length === 0 ? (
            <EmptyState
              icon={Package}
              title={
                searchTerm || activeTab !== "remaining"
                  ? t("profile2_no_match", "ไม่พบรายการที่ตรงกับเงื่อนไข")
                  : t("course_empty", "ยังไม่มีคอร์สคงเหลือ")
              }
              description={
                searchTerm || activeTab !== "remaining"
                  ? t("profile2_no_match_desc", "ลองเปลี่ยนคำค้นหาหรือตัวกรอง")
                  : t("course_empty_desc", "ซื้อคอร์สกับคลินิกในเครือ envyz แล้วจำนวนครั้งที่เหลือจะแสดงที่นี่")
              }
              action={
                !searchTerm && activeTab === "remaining" ? (
                  <Button href="/service">{t("course_browse", "ดูบริการและคอร์ส")}</Button>
                ) : null
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {pagedCourses.items.map((course) => {
                const used = Number(course.ser_use || 0);
                const total = Number(course.ser_qty || 0);
                const remaining = Number(course.ser_remaining || 0);
                const percentage = getProgressPercentage(used, total);
                const exp = parseDate(course.ser_exp_date);
                const remainingDays = exp ? getRemainingDays(exp) : null;
                const st = courseState(course);
                const usable = st === "remaining";
                const lowRemaining = usable && remaining <= 1;
                const soon = usable && remainingDays !== null && remainingDays < 30;
                const showReorder = lowRemaining || soon || st === "completed" || st === "expired";
                const reorderHref = showReorder ? getCourseReorderHref(course, shopServices) : "";

                return (
                  <Card key={course.ser_id} className="flex flex-col p-4 sm:p-5">
                    <button type="button" onClick={() => setSelectedCourse(course)} className="flex-1 text-left">
                      <div className="flex items-start justify-between gap-2">
                        <p className="line-clamp-2 font-semibold text-ink-900">{course.ser_name}</p>
                        {stateBadge(st)}
                      </div>
                      {(lowRemaining || soon) && (
                        <div className="mt-2 inline-flex items-center rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                          {lowRemaining
                            ? t("course_last_session", "เหลือครั้งสุดท้าย")
                            : t("course_expiring_days", "หมดอายุใน {{days}} วัน", { days: remainingDays })}
                        </div>
                      )}
                      <div className="mt-4 flex items-end justify-between">
                        <div>
                          <p className="text-xs text-ink-500">{t("course_remaining_label", "คงเหลือ")}</p>
                          <p className="text-2xl font-semibold tabular-nums text-brand-700">
                            {remaining}
                            <span className="ml-1 text-sm font-normal text-ink-500">
                              / {total} {course.course_unit || ""}
                            </span>
                          </p>
                        </div>
                        <p className="text-xs text-ink-500">
                          {t("course_used_label", "ใช้ไป")} {used}
                        </p>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${percentage}%` }} />
                      </div>
                      <CourseDrugList products={course.products} t={t} />
                    </button>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <span className={cx("inline-flex items-center gap-1.5 text-xs", soon ? "font-medium text-amber-700" : "text-ink-500")}>
                        <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {exp ? `${t("course_expires", "หมดอายุ")} ${formatDate(course.ser_exp_date)}` : t("course_no_expiry", "ไม่มีวันหมดอายุ")}
                      </span>
                      <div className="ml-auto flex items-center gap-1.5">
                        {showReorder && (
                          <Button size="sm" variant="outline" href={reorderHref}>
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            {usable ? t("course_reorder", "ซื้อซ้ำ") : t("course_reorder_full", "ซื้อคอร์สนี้อีกครั้ง")}
                          </Button>
                        )}
                        {usable && (
                          <Button size="sm" onClick={() => goBookWithCourse(course, clinic)}>
                            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                            {t("course_book", "จองคิว")}
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
              </div>
              <Pager page={pagedCourses.page} total={pagedCourses.total} perPage={COURSES_PER_PAGE} onChange={setCoursePage} />
            </div>
          )}
        </>
      )}

      <ProfileModal
        open={!!selectedCourse}
        onClose={() => setSelectedCourse(null)}
        size="md"
        title={selectedCourse?.ser_name || ""}
        subtitle={clinic?.shop_name}
        footer={
          selectedCourse ? (
            courseState(selectedCourse) === "remaining" ? (
              <div className="flex w-full flex-col gap-2 sm:flex-row">
                {(Number(selectedCourse.ser_remaining || 0) <= 1 ||
                  (parseDate(selectedCourse.ser_exp_date) && getRemainingDays(parseDate(selectedCourse.ser_exp_date)) < 30)) && (
                  <Button
                    variant="outline"
                    className="sm:flex-1"
                    href={getCourseReorderHref(selectedCourse, shopServices)}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    {t("course_reorder", "ซื้อซ้ำ")}
                  </Button>
                )}
                <Button className="sm:flex-1" block onClick={() => goBookWithCourse(selectedCourse, clinic)}>
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                  {t("course_book_with", "จองคิวด้วยคอร์สนี้")}
                </Button>
              </div>
            ) : (
              <Button block href={getCourseReorderHref(selectedCourse, shopServices)}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {t("course_reorder_full", "ซื้อคอร์สนี้อีกครั้ง")}
              </Button>
            )
          ) : null
        }
      >
        {selectedCourse && (
          <div className="rounded-2xl bg-slate-50 px-4 py-2">
            <InfoRow label={t("course_status", "สถานะ")}>{stateBadge(courseState(selectedCourse))}</InfoRow>
            <InfoRow label={t("course_total", "จำนวนทั้งหมด")}>
              {selectedCourse.ser_qty} {selectedCourse.course_unit || ""}
            </InfoRow>
            <InfoRow label={t("course_used_label", "ใช้ไป")}>
              {selectedCourse.ser_use} {selectedCourse.course_unit || ""}
            </InfoRow>
            <InfoRow label={t("course_remaining_label", "คงเหลือ")}>
              <span className="text-brand-700">
                {selectedCourse.ser_remaining} {selectedCourse.course_unit || ""}
              </span>
            </InfoRow>
            <InfoRow label={t("course_expiry_date", "วันหมดอายุ")}>
              {parseDate(selectedCourse.ser_exp_date) ? formatDate(selectedCourse.ser_exp_date) : t("course_no_expiry", "ไม่มีวันหมดอายุ")}
            </InfoRow>
          </div>
        )}
        {selectedCourse && Array.isArray(selectedCourse.products) && selectedCourse.products.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-semibold text-ink-900">{t("course_drug_title", "ยา/อุปกรณ์ในคอร์ส")}</p>
            <CourseDrugList products={selectedCourse.products} t={t} detailed />
          </div>
        )}
      </ProfileModal>
    </ProfilePage>
  );
};

export default CourseRemainingSystem;
