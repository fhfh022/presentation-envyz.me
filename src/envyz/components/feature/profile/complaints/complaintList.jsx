// complaintList.jsx — หน้า /profile/complaints รายการเรื่องที่แจ้ง + ฟอร์มแจ้งเรื่องใหม่ (2026-10-13)
// - GET /complaints?status=&before_id= (≤20 ต่อหน้า · keyset) · กรองตามสถานะด้วยแท็บ
// - POST /complaints {category, subject, detail, order_refno?, images?} → {id, code} แล้วพาไปหน้ารายละเอียด
// - ?refno=<เลขคำสั่งซื้อ> (จากปุ่ม "แจ้งปัญหาคำสั่งซื้อนี้") หรือ ?new=1 → เปิดฟอร์มทันที (เติมเลขคำสั่งซื้อ + หมวดคำสั่งซื้อ)
import React, { useCallback, useEffect, useState } from "react";
import { MessageSquareWarning, Plus, ChevronRight, Inbox } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import { formatDateShort } from "@/lib/format";
import { Badge, Button, Card, EmptyState, Skeleton, SelectField } from "@/components/ui";
import { ProfilePage, PillTabs, ProfileModal, Field, inputCls, getInputCls, useUrlTab } from "../profileShared";
import { Pager, paginateItems } from "../records/recordsShared";
import { ComplaintDetailModal } from "./complaintDetail";
import {
  COMPLAINT_CATEGORIES,
  SUBJECT_MAX,
  BODY_MAX,
  ImagePicker,
  categoryLabel,
  statusLabel,
  statusTone,
  complaintErrorMessage,
} from "./complaintsShared";

const PAGE_SIZE = 20;
const DISPLAY_PER_PAGE = 10;

const toItems = (res) => (Array.isArray(res) ? res : res?.items || res?.complaints || []);

function NewComplaintModal({ open, onClose, initialRefno }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({ category: "", subject: "", detail: "", order_refno: "" });
  const [images, setImages] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({ category: initialRefno ? "order" : "", subject: "", detail: "", order_refno: initialRefno || "" });
    setImages([]);
    setErrors({});
    setSubmitError("");
  }, [open, initialRefno]);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.category) e.category = t("cmp_err_category", "กรุณาเลือกหมวดของปัญหา");
    if (!form.subject.trim()) e.subject = t("cmp_err_subject", "กรุณาระบุหัวข้อ");
    if (!form.detail.trim()) e.detail = t("cmp_err_detail", "กรุณาเล่ารายละเอียดของปัญหา");
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (submitting || !validate()) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await api.createComplaint({
        category: form.category,
        subject: form.subject.trim().slice(0, SUBJECT_MAX),
        detail: form.detail.trim().slice(0, BODY_MAX),
        order_refno: form.order_refno.trim() || undefined,
        images,
      });
      setSubmitting(false);
      if (res?.id) {
        onClose(true, res);
        return;
      }
      onClose(true);
    } catch (err) {
      setSubmitError(complaintErrorMessage(err, t));
      setSubmitting(false);
    }
  };

  return (
    <ProfileModal
      open={open}
      onClose={submitting ? undefined : () => onClose(false)}
      size="md"
      title={t("cmp_new_title", "แจ้งปัญหา / ร้องเรียน")}
      subtitle={t("cmp_new_subtitle", "ทีมงาน envyz จะตอบกลับภายใน 2 วันทำการ")}
      footer={
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:justify-end">
          <Button variant="outline" onClick={() => onClose(false)} disabled={submitting}>
            {t("Cancel")}
          </Button>
          <Button onClick={submit} loading={submitting}>
            {t("cmp_submit", "ส่งเรื่อง")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {submitError && (
          <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {submitError}
          </p>
        )}
        <Field label={t("cmp_category", "หมวดของปัญหา")} htmlFor="cmp-category" required error={errors.category}>
          <SelectField id="cmp-category" error={Boolean(errors.category)} value={form.category} onChange={set("category")}>
            <option value="">{t("cmp_category_placeholder", "เลือกหมวด")}</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {t(c.label[0], c.label[1])}
              </option>
            ))}
          </SelectField>
        </Field>
        <Field
          label={t("cmp_subject", "หัวข้อ")}
          htmlFor="cmp-subject"
          required
          error={errors.subject}
          counter={`${form.subject.length}/${SUBJECT_MAX}`}
        >
          <input
            id="cmp-subject"
            type="text"
            maxLength={SUBJECT_MAX}
            aria-invalid={Boolean(errors.subject)}
            value={form.subject}
            onChange={set("subject")}
            placeholder={t("cmp_subject_placeholder", "สรุปปัญหาสั้น ๆ")}
            className={getInputCls(errors.subject)}
          />
        </Field>
        <Field
          label={t("cmp_detail", "รายละเอียด")}
          htmlFor="cmp-detail"
          required
          error={errors.detail}
          counter={`${form.detail.length}/${BODY_MAX}`}
        >
          <textarea
            id="cmp-detail"
            rows={5}
            maxLength={BODY_MAX}
            aria-invalid={Boolean(errors.detail)}
            value={form.detail}
            onChange={set("detail")}
            placeholder={t("cmp_detail_placeholder", "เกิดอะไรขึ้น เมื่อไหร่ และอยากให้เราช่วยอย่างไร")}
            className={getInputCls(errors.detail, { multiline: true })}
          />
        </Field>
        <Field
          label={t("cmp_order_refno", "เลขที่คำสั่งซื้อ (ถ้ามี)")}
          htmlFor="cmp-refno"
          helper={t("cmp_order_refno_hint", "ดูได้ที่หน้าประวัติคำสั่งซื้อ")}
        >
          <input id="cmp-refno" type="text" value={form.order_refno} onChange={set("order_refno")} className={inputCls} />
        </Field>
        <Field label={t("cmp_images", "รูปประกอบ (ไม่บังคับ)")}>
          <ImagePicker value={images} onChange={setImages} disabled={submitting} />
        </Field>
      </div>
    </ProfileModal>
  );
}

export default function ComplaintList() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith("en") ? "en-GB" : "th-TH";
  const [status, setStatus] = useUrlTab("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState({ open: false, refno: "" });
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [status]);

  useEffect(() => {
    if (!isLoggedIn()) {
      redirectToLogin();
      return;
    }
    const q = new URLSearchParams(window.location.search);
    const refno = q.get("refno") || "";
    if (refno || q.get("new") === "1") setModal({ open: true, refno });
  }, []);

  const load = useCallback(
    async (beforeId) => {
      if (!isLoggedIn()) return;
      beforeId ? setLoadingMore(true) : setLoading(true);
      setError("");
      try {
        const rows = toItems(await api.listComplaints(status || undefined, beforeId));
        setItems((prev) => (beforeId ? [...prev, ...rows] : rows));
        setHasMore(rows.length >= PAGE_SIZE);
      } catch (err) {
        setError(err?.message || t("cmp_load_failed", "โหลดรายการไม่สำเร็จ"));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [status, t]
  );

  useEffect(() => {
    load();
  }, [load]);

  const tabs = [
    { id: "", label: t("cmp_tab_all", "ทั้งหมด") },
    { id: "open", label: t("cmp_st_open", "รอดำเนินการ") },
    { id: "in_progress", label: t("cmp_st_in_progress", "กำลังดำเนินการ") },
    { id: "waiting_customer", label: t("cmp_st_waiting_customer", "รอข้อมูลจากคุณ") },
    { id: "resolved", label: t("cmp_st_resolved", "แก้ไขแล้ว") },
    { id: "closed", label: t("cmp_st_closed", "ปิดเรื่อง") },
  ];

  const closeModal = (created, createdItem) => {
    setModal({ open: false, refno: "" });
    // ล้าง ?refno/?new ออกจาก URL ไม่ให้เปิดฟอร์มซ้ำตอนรีเฟรช
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
    if (created) {
      load();
      if (createdItem?.id) setSelectedComplaint(createdItem);
    }
  };

  const showingEmptyNewAction = !loading && !error && items.length === 0 && !status;

  return (
    <ProfilePage
      title={t("cmp_title", "แจ้งปัญหา / ร้องเรียน")}
      subtitle={t("cmp_subtitle", "ติดตามเรื่องที่คุณแจ้งกับทีมงาน envyz")}
      action={
        !showingEmptyNewAction ? (
          <Button onClick={() => setModal({ open: true, refno: "" })} block className="sm:w-auto">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("cmp_new_btn", "แจ้งเรื่องใหม่")}
          </Button>
        ) : null
      }
    >
      <PillTabs items={tabs} value={status} onChange={setStatus} ariaLabel={t("cmp_filter_aria", "กรองตามสถานะ")} />

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-card" />
          ))}
        </div>
      ) : error ? (
        <Card className="flex items-center justify-between gap-3 p-4 text-sm text-red-700">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={() => load()}>
            {t("profile2_retry", "ลองใหม่")}
          </Button>
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={status ? Inbox : MessageSquareWarning}
          title={status ? t("cmp_empty_filtered", "ไม่มีเรื่องในสถานะนี้") : t("cmp_empty", "ยังไม่มีเรื่องที่แจ้ง")}
          description={t("cmp_empty_desc", "พบปัญหาการสั่งซื้อ การชำระเงิน หรือการให้บริการ แจ้งเราได้ทุกเมื่อ")}
          action={
            !status && (
              <Button onClick={() => setModal({ open: true, refno: "" })}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {t("cmp_new_btn", "แจ้งเรื่องใหม่")}
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {paginateItems(items, page, DISPLAY_PER_PAGE).items.map((c) => (
            <a
              key={c.id}
              href={`/profile/complaints/${c.id}`}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                setSelectedComplaint(c);
              }}
              className="block"
            >
              <Card hover className="flex items-center gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-ink-500">{c.code}</span>
                    <Badge tone={statusTone(c.status)}>{statusLabel(t, c.status)}</Badge>
                  </div>
                  <p className="truncate font-medium text-ink-900">{c.subject}</p>
                  <p className="mt-0.5 text-xs text-ink-500">
                    {categoryLabel(t, c.category)}
                    {" · "}
                    {t("cmp_updated", "อัปเดต")} {formatDateShort(c.last_message_at || c.updated_at || c.created_at, locale, true)}
                    {c.order_refno && (
                      <span className="mt-0.5 block truncate font-mono text-[11px] text-ink-500 sm:mt-0 sm:inline sm:text-xs">
                        <span className="hidden sm:inline"> · </span>
                        {c.order_refno}
                      </span>
                    )}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-ink-300" aria-hidden="true" />
              </Card>
            </a>
          ))}
          {(() => {
            const paged = paginateItems(items, page, DISPLAY_PER_PAGE);
            return (
              <>
                <Pager page={paged.page} total={paged.total} perPage={DISPLAY_PER_PAGE} onChange={setPage} />
                {hasMore && paged.page >= paged.totalPages && (
                  <div className="flex justify-center pt-2">
                    <Button variant="outline" loading={loadingMore} onClick={() => load(items[items.length - 1]?.id)}>
                      {t("cmp_load_more", "โหลดเพิ่ม")}
                    </Button>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}

      <NewComplaintModal open={modal.open} initialRefno={modal.refno} onClose={closeModal} />
      <ComplaintDetailModal
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
        onUpdated={() => load()}
        onCreateNew={() => {
          setSelectedComplaint(null);
          setModal({ open: true, refno: "" });
        }}
      />
    </ProfilePage>
  );
}
