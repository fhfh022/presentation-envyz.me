// reportReview.jsx — ปุ่ม "รายงาน" รีวิวไม่เหมาะสม + หน้าต่างเลือกเหตุผล (2026-10-13)
// POST /reviews/:reviewId/report {reason(spam|offensive|fake|personal_info|other), detail?≤500}
// ต้องเข้าสู่ระบบ · รายงานซ้ำ → code already_reported (แสดงว่าเคยรายงานแล้ว ไม่ถือเป็น error)
import React, { useState } from "react";
import { Flag, CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import api from "@/lib/api";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import { Button, cx } from "@/components/ui";
import { ProfileModal, Field, getInputCls } from "@/components/feature/profile/profileShared";

const DETAIL_MAX = 500;
const REASONS = [
  { id: "spam", label: ["rvrep_spam", "สแปมหรือโฆษณา"] },
  { id: "offensive", label: ["rvrep_offensive", "ถ้อยคำหยาบคายหรือไม่เหมาะสม"] },
  { id: "fake", label: ["rvrep_fake", "รีวิวปลอมหรือไม่ได้ใช้บริการจริง"] },
  { id: "personal_info", label: ["rvrep_personal_info", "เปิดเผยข้อมูลส่วนตัว"] },
  { id: "other", label: ["rvrep_other", "อื่น ๆ"] },
];

export default function ReportReviewButton({ reviewId, className, iconOnly = false }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(""); // "" | "done" | "already"

  if (!reviewId) return null;

  const openModal = (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (!isLoggedIn()) {
      redirectToLogin();
      return;
    }
    setReason("");
    setDetail("");
    setError("");
    setResult("");
    setOpen(true);
  };

  const submit = async () => {
    if (!reason || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await api.reportReview(reviewId, reason, detail.trim().slice(0, DETAIL_MAX));
      setResult("done");
    } catch (err) {
      if (err?.code === "already_reported") setResult("already");
      else if (err?.code === "no_token" || /token/i.test(err?.message || "")) redirectToLogin();
      else setError(err?.message || t("An error occurred, Please try again"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className={cx(
          iconOnly
            ? "inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-slate-100 hover:text-red-600"
            : "inline-flex h-8 items-center gap-1 rounded-full px-2 text-xs font-medium text-ink-500 transition-colors hover:bg-slate-100 hover:text-red-600",
          className
        )}
        title={t("rvrep_aria", "รายงานรีวิวนี้")}
        aria-label={t("rvrep_aria", "รายงานรีวิวนี้")}
      >
        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
        {!iconOnly && t("rvrep_btn", "รายงาน")}
      </button>

      <ProfileModal
        open={open}
        onClose={submitting ? undefined : () => setOpen(false)}
        size="md"
        title={t("rvrep_title", "รายงานรีวิว")}
        subtitle={result ? undefined : t("rvrep_subtitle", "ทีมงานจะตรวจสอบและซ่อนรีวิวที่ผิดหลักเกณฑ์")}
        footer={
          result ? (
            <div className="flex justify-end">
              <Button onClick={() => setOpen(false)}>{t("Close", "ปิด")}</Button>
            </div>
          ) : (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
                {t("Cancel")}
              </Button>
              <Button variant="danger" onClick={submit} loading={submitting} disabled={!reason}>
                {t("rvrep_submit", "ส่งรายงาน")}
              </Button>
            </div>
          )
        }
      >
        {result ? (
          <div className="flex flex-col items-center py-4 text-center">
            <CheckCircle2 className="mb-3 h-10 w-10 text-brand-600" aria-hidden="true" />
            <p className="font-medium text-ink-900">
              {result === "already"
                ? t("rvrep_already", "คุณเคยรายงานรีวิวนี้แล้ว")
                : t("rvrep_done", "ส่งรายงานแล้ว ขอบคุณที่ช่วยดูแลชุมชน")}
            </p>
            <p className="mt-1 text-sm text-ink-500">{t("rvrep_done_hint", "เราจะแจ้งผลการตรวจสอบให้ทราบทางการแจ้งเตือน")}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {error && (
              <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-medium text-ink-700">{t("rvrep_reason", "เหตุผลที่รายงาน")}</legend>
              {REASONS.map((r) => (
                <label
                  key={r.id}
                  className={cx(
                    "flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 ring-1 transition-colors",
                    reason === r.id ? "bg-brand-50 ring-brand-300" : "bg-white ring-slate-200 hover:bg-slate-50"
                  )}
                >
                  <input
                    type="radio"
                    name={`rvrep-${reviewId}`}
                    value={r.id}
                    checked={reason === r.id}
                    onChange={() => setReason(r.id)}
                    className="h-4 w-4 accent-brand-500"
                  />
                  <span className="text-sm text-ink-900">{t(r.label[0], r.label[1])}</span>
                </label>
              ))}
            </fieldset>
            <Field
              label={t("rvrep_detail_label", "รายละเอียดเพิ่มเติม (ไม่บังคับ)")}
              htmlFor={`rvrep-detail-${reviewId}`}
              counter={`${detail.length}/${DETAIL_MAX}`}
            >
              <textarea
                id={`rvrep-detail-${reviewId}`}
                rows={3}
                maxLength={DETAIL_MAX}
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                className={getInputCls(false, { multiline: true })}
              />
            </Field>
          </div>
        )}
      </ProfileModal>
    </>
  );
}
