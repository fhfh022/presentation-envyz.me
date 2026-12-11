// complaintsShared — ของใช้ร่วมของ "แจ้งปัญหา / ร้องเรียน" (/profile/complaints/**) · 2026-10-13
// สถานะ/หมวดตามสัญญา envyz/api · รูปแนบ: ย่อในเบราว์เซอร์ (lib/imageResize) ≤3 รูปต่อข้อความ · ดูรูปผ่าน GET /complaints/files/:id
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { ImagePlus, X, ImageOff } from "lucide-react";
import api from "@/lib/api";
import { compressImage } from "@/lib/imageResize";
import { cx } from "@/components/ui";

export const MAX_IMAGES = 3;
export const SUBJECT_MAX = 150;
export const BODY_MAX = 3000;

export const COMPLAINT_CATEGORIES = [
  { id: "order", label: ["cmp_cat_order", "คำสั่งซื้อ/การชำระเงิน"] },
  { id: "refund", label: ["cmp_cat_refund", "ขอคืนเงิน"] },
  { id: "clinic", label: ["cmp_cat_clinic", "คลินิก/การให้บริการ"] },
  { id: "app", label: ["cmp_cat_app", "แอป/เว็บไซต์"] },
  { id: "account", label: ["cmp_cat_account", "บัญชี/ความเป็นส่วนตัว"] },
  { id: "other", label: ["cmp_cat_other", "อื่น ๆ"] },
];

export const COMPLAINT_STATUS = {
  open: { label: ["cmp_st_open", "รอดำเนินการ"], tone: "amber" },
  in_progress: { label: ["cmp_st_in_progress", "กำลังดำเนินการ"], tone: "blue" },
  waiting_customer: { label: ["cmp_st_waiting_customer", "รอข้อมูลจากคุณ"], tone: "red" },
  resolved: { label: ["cmp_st_resolved", "แก้ไขแล้ว"], tone: "green" },
  closed: { label: ["cmp_st_closed", "ปิดเรื่อง"], tone: "gray" },
  rejected: { label: ["cmp_st_rejected", "ไม่รับเรื่อง"], tone: "gray" },
};

/** สถานะที่ตอบกลับ/ปิดเรื่องเองไม่ได้แล้ว */
export const FINAL_STATUSES = ["closed", "rejected"];

export function categoryLabel(t, id) {
  const c = COMPLAINT_CATEGORIES.find((x) => x.id === id);
  return c ? t(c.label[0], c.label[1]) : id || "-";
}

export function statusLabel(t, status) {
  const s = COMPLAINT_STATUS[status];
  return s ? t(s.label[0], s.label[1]) : status || "-";
}

export const statusTone = (status) => COMPLAINT_STATUS[status]?.tone || "gray";

/** ข้อความ error ของการส่งเรื่อง/ข้อความ → ข้อความที่ผู้ใช้อ่านเข้าใจ */
export function complaintErrorMessage(err, t) {
  switch (err?.code) {
    case "too_many_open":
      return t("cmp_err_too_many_open", "คุณมีเรื่องที่ยังไม่ปิดครบ 5 เรื่องแล้ว กรุณาปิดเรื่องเดิมหรือรอทีมงานดำเนินการก่อน");
    case "rate_limited":
      return t("cmp_err_rate_limited", "วันนี้แจ้งเรื่องใหม่ครบจำนวนแล้ว กรุณาลองใหม่พรุ่งนี้ หรือเพิ่มข้อความในเรื่องเดิม");
    default:
      return err?.message || t("An error occurred, Please try again");
  }
}

/** เลือกรูปแนบ ≤3 รูป (ย่อเป็น JPEG ก่อนเก็บ) — value: [dataURL] */
export function ImagePicker({ value, onChange, disabled }) {
  const { t } = useTranslation();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const left = MAX_IMAGES - value.length;

  const onFiles = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, left);
    e.target.value = "";
    if (!files.length) return;
    setBusy(true);
    setErr("");
    const out = [];
    for (const f of files) {
      try {
        out.push(await compressImage(f));
      } catch (ex) {
        setErr(
          ex?.message === "image_too_large"
            ? t("cmp_img_too_large", "รูปใหญ่เกินไป (เกิน 3MB หลังย่อแล้ว)")
            : t("cmp_img_invalid", "ไฟล์นี้ไม่ใช่รูปภาพที่รองรับ (JPG/PNG/WebP)")
        );
      }
    }
    onChange([...value, ...out].slice(0, MAX_IMAGES));
    setBusy(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {value.map((src, i) => (
          <div key={i} className="relative h-20 w-20 overflow-hidden rounded-xl ring-1 ring-slate-200">
            <img src={src} alt={t("cmp_img_alt", { defaultValue: "รูปแนบ {{n}}", n: i + 1 })} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              disabled={disabled}
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink-900/70 text-white"
              aria-label={t("cmp_img_remove", "ลบรูปนี้")}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
        {left > 0 && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || busy}
            className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 text-xs text-ink-500 transition-colors hover:border-brand-400 hover:text-brand-700 disabled:opacity-60"
          >
            {busy ? (
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />
            ) : (
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            )}
            {t("cmp_img_add", "เพิ่มรูป")}
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={onFiles} />
      <p className={cx("text-xs", err ? "text-red-600" : "text-ink-500")}>
        {err || t("cmp_img_hint", { defaultValue: "แนบรูปได้สูงสุด {{n}} รูป (JPG/PNG/WebP)", n: MAX_IMAGES })}
      </p>
    </div>
  );
}

/** รูปแนบที่บันทึกแล้ว — โหลดจาก API เมื่อแสดง (เจ้าของเรื่องเท่านั้น) */
export function ComplaintFileThumb({ file }) {
  const { t } = useTranslation();
  const [src, setSrc] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    let objectUrl = "";
    api
      .getComplaintFile(file.id)
      .then(async (res) => {
        if (!res?.data) throw new Error("empty");
        const mime = res.mime || file.mime || "image/jpeg";
        const dataUrl = String(res.data).startsWith("data:") ? res.data : `data:${mime};base64,${res.data}`;
        // blob URL — เปิดในแท็บใหม่ได้ (เบราว์เซอร์บล็อกการเปิด data: URL ตรง ๆ)
        const blob = await (await fetch(dataUrl)).blob();
        objectUrl = URL.createObjectURL(blob);
        if (alive) setSrc(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file.id, file.mime]);

  if (failed) {
    return (
      <span className="flex h-24 w-24 items-center justify-center rounded-xl bg-slate-100 text-ink-300" title={t("cmp_img_load_failed", "โหลดรูปไม่สำเร็จ")}>
        <ImageOff className="h-5 w-5" aria-hidden="true" />
      </span>
    );
  }
  if (!src) return <span className="block h-24 w-24 animate-pulse rounded-xl bg-slate-200/70" aria-hidden="true" />;
  return (
    <a href={src} target="_blank" rel="noopener" className="block h-24 w-24 overflow-hidden rounded-xl ring-1 ring-slate-200">
      <img src={src} alt={t("cmp_img_attached", "รูปที่แนบ")} className="h-full w-full object-cover" />
    </a>
  );
}
