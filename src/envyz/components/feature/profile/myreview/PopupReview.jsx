// PopupReview.jsx — เขียน/แก้รีวิว (คะแนน 1-5 + ความคิดเห็น) · redesign 2026-10-12
// envyz/api รับแค่ rating + comment (ไม่มีรูปภาพ) · สร้าง: {order_id, product_online_id, rating, comment}
// แก้: {rating, comment} — ตัว popup แค่เก็บค่าแล้วส่งให้ onSubmit (async) เป็นคนยิง API
import React, { useState } from "react";
import { Star } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import { ProfileModal, Field, getInputCls } from "../profileShared";
import { Button, cx } from "@/components/ui";

const RATING_LABEL = {
  1: ["review_rate_1", "ควรปรับปรุง"],
  2: ["review_rate_2", "พอใช้"],
  3: ["review_rate_3", "ดี"],
  4: ["review_rate_4", "ดีมาก"],
  5: ["review_rate_5", "ยอดเยี่ยม"],
};

function PopupReview({ open, onClose, onSubmit, title, subtitle, initialRating = 0, initialComment = "" }) {
  const { t } = useTranslation();
  const [rating, setRating] = useState(initialRating);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState(initialComment);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleSubmit = async () => {
    if (!rating || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await onSubmit({ rating, comment: comment.trim() });
      onClose();
    } catch (err) {
      setError(err?.message || t("review_save_failed", "บันทึกรีวิวไม่สำเร็จ"));
    } finally {
      setSubmitting(false);
    }
  };

  const shown = hoverRating || rating;

  return (
    <ProfileModal
      open={open}
      onClose={onClose}
      size="md"
      title={t("review_popup_title", "รีวิวการใช้บริการ")}
      subtitle={
        <span>
          {title}
          {subtitle ? ` · ${subtitle}` : ""}
        </span>
      }
      footer={
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:justify-end">
          <Button variant="outline" onClick={onClose}>
            {t("Cancel", "ยกเลิก")}
          </Button>
          <Button onClick={handleSubmit} disabled={rating === 0} loading={submitting}>
            {t("review_submit", "ส่งรีวิว")}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="text-center">
          <p className="font-medium text-ink-900">{t("review_how", "บริการเป็นอย่างไรบ้าง")}</p>
          <p className="text-sm text-ink-500">{t("review_how_desc", "รีวิวของคุณช่วยให้ผู้อื่นตัดสินใจได้ง่ายขึ้น")}</p>
          <div className="mt-3 flex items-center justify-center gap-1" role="radiogroup" aria-label={t("review_rating", "คะแนน")}>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={rating === star}
                aria-label={`${star} ${t("review_stars", "ดาว")}`}
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                className="flex h-11 w-11 items-center justify-center rounded-full transition-transform hover:scale-110"
              >
                <Star className={cx("h-8 w-8 transition-colors", star <= shown ? "fill-amber-400 text-amber-400" : "text-slate-300")} aria-hidden="true" />
              </button>
            ))}
          </div>
          <p className="mt-1 h-5 text-sm font-medium text-amber-700">{shown ? t(...RATING_LABEL[shown]) : ""}</p>
        </div>
        <Field label={t("review_comment", "เล่าประสบการณ์ของคุณ (ไม่บังคับ)")} htmlFor="review-comment" counter={`${comment.length}/500`} error={error}>
          <textarea
            id="review-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={4}
            maxLength={500}
            aria-invalid={Boolean(error)}
            placeholder={t("review_comment_ph", "ชอบอะไร หรืออยากให้ปรับปรุงตรงไหน")}
            className={getInputCls(error, { multiline: true, className: "resize-none" })}
          />
        </Field>
      </div>
    </ProfileModal>
  );
}

export default PopupReview;
