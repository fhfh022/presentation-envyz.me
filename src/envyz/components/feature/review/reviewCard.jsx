import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BadgeCheck, ChevronRight, Sparkles, Store, MessageSquare, Camera, X } from "lucide-react";
import { formatReviewDate } from "./latestReviews";
import { RatingStars } from "@/components/feature/service/catalogUi";
import { getMockReviewEnrichment } from "@/lib/qaMock";

// การ์ดรีวิว — ความสูงเท่ากันทุกใบในแถว (รูปแนบและตอบกลับคลินิกย่อเป็นปุ่มเปิดดูรายละเอียด)
function ReviewCard({ item, compact = false }) {
  const { t, i18n } = useTranslation();
  const [mockMeta, setMockMeta] = useState(null);
  const [zoomIdx, setZoomIdx] = useState(-1);
  const [replyOpen, setReplyOpen] = useState(false);

  useEffect(() => {
    setMockMeta(getMockReviewEnrichment(item));
  }, [item?.id]);

  const hasLink = Boolean(item.serviceId);
  const Wrapper = hasLink ? "a" : "div";
  const initial = (item.customerName || "?").trim().charAt(0).toUpperCase();
  const score = Number(item.rating || 0);
  const tags = Array.isArray(item.tags) && item.tags.length > 0 ? item.tags : mockMeta?.tags || [];
  const photos = Array.isArray(item.photos) && item.photos.length > 0 ? item.photos : mockMeta?.photos || [];
  const clinicReply = item.clinicReply || item.clinic_reply || mockMeta?.clinicReply || null;
  const zoomPhoto = zoomIdx >= 0 && photos[zoomIdx] ? photos[zoomIdx] : "";

  return (
    <>
      {zoomPhoto && (
        <div
          className="fixed inset-0 z-80 flex flex-col items-center justify-center gap-4 bg-ink-900/90 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomIdx(-1)}
        >
          <button
            type="button"
            onClick={() => setZoomIdx(-1)}
            aria-label={t("catalog_close", "ปิด")}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={zoomPhoto}
            alt=""
            onClick={(e) => e.stopPropagation()}
            className="max-h-[76vh] max-w-full rounded-2xl object-contain"
          />
          {photos.length > 1 && (
            <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
              {photos.map((src, i) => (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  onClick={() => setZoomIdx(i)}
                  className={`h-14 w-14 overflow-hidden rounded-xl border-2 transition ${
                    i === zoomIdx ? "border-brand-400 scale-105" : "border-white/30 opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {replyOpen && clinicReply?.message && (
        <div
          className="fixed inset-0 z-80 flex items-center justify-center bg-ink-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setReplyOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-brand-800">
                <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold">{t("review_clinicReply", "ตอบกลับจากคลินิก")}</span>
              </div>
              <button
                type="button"
                onClick={() => setReplyOpen(false)}
                aria-label={t("catalog_close", "ปิด")}
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {item.shopName && (
              <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-ink-500">
                <Store className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                {item.shopName}
              </p>
            )}
            <p className="mt-2 rounded-xl border-l-[3px] border-brand-500 bg-brand-50/55 px-3.5 py-2.5 text-sm leading-relaxed text-ink-800">
              {clinicReply.message}
            </p>
          </div>
        </div>
      )}

      <Wrapper
        {...(hasLink ? { href: `/productdetail/${item.serviceId}` } : {})}
        className="card card-hover group relative flex h-full flex-col p-5"
      >
        {/* หัวการ์ด: ผู้รีวิว + ป้ายใช้บริการจริง + วันที่ คู่ดาวคะแนนขวา */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700 ring-1 ring-brand-100">
              {initial}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="truncate text-sm font-semibold text-ink-900">
                  {item.customerName || t("catalog_reviewAnonymous", "ไม่ระบุชื่อ")}
                </p>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-brand-50 px-2 py-0.5 text-[10.5px] font-medium text-brand-700">
                  <BadgeCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {t("review_verified_badge", "ใช้บริการจริง")}
                </span>
              </div>
              {item.createdAt && (
                <time className="mt-0.5 block text-[11.5px] text-ink-500">
                  {formatReviewDate(item.createdAt, i18n.language)}
                </time>
              )}
            </div>
          </div>

          <div className="shrink-0 pt-0.5">
            <RatingStars rating={score} className="h-3.5 w-3.5" />
            <span className="sr-only">{t("catalog_ratingOf", "{{n}} จาก 5 ดาว", { n: score })}</span>
          </div>
        </div>

        {/* เนื้อหารีวิว */}
        <div className="mt-3 flex flex-1 flex-col gap-2.5">
          <p className="line-clamp-3 text-sm leading-relaxed text-ink-800">
            “{item.comment || t("catalog_reviewNoComment", "ไม่มีข้อความรีวิว")}”
          </p>

          {!compact && tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-emerald-200/70 bg-emerald-50/80 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {!compact && (photos.length > 0 || clinicReply?.message) && (
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
              {photos.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setZoomIdx(0);
                  }}
                  aria-label={t("review_zoomPhoto", "ดูรูปรีวิวขนาดใหญ่")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-700 transition hover:border-brand-300 hover:bg-brand-50/70 hover:text-brand-800"
                >
                  <img src={photos[0]} alt="" loading="lazy" className="h-4 w-4 rounded-sm object-cover" />
                  <Camera className="h-3 w-3 text-ink-500" aria-hidden="true" />
                  <span>รูปแนบ ({photos.length})</span>
                </button>
              )}

              {clinicReply?.message && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setReplyOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50/75 px-2.5 py-1 text-[11px] font-medium text-brand-800 transition hover:bg-brand-100"
                >
                  <MessageSquare className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>คลินิกตอบกลับแล้ว</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* ส่วนท้าย: บริการและคลินิก */}
        {(item.serviceName || item.shopName) && (
          <div className="mt-3.5 flex items-center gap-2.5 border-t border-slate-100 pt-3 transition-colors">
            {item.serviceImage ? (
              <img
                src={item.serviceImage}
                alt=""
                loading="lazy"
                className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-ink-900/5"
              />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              {item.serviceName && (
                <p className="line-clamp-1 text-[13.5px] font-semibold text-ink-900 transition-colors group-hover:text-brand-700">
                  {item.serviceName}
                </p>
              )}
              {item.shopName && (
                <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-500">
                  <Store className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.shopName}</span>
                </p>
              )}
            </div>
            {hasLink && (
              <ChevronRight
                className="h-4 w-4 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600"
                aria-hidden="true"
              />
            )}
          </div>
        )}
      </Wrapper>
    </>
  );
}

export default ReviewCard;
