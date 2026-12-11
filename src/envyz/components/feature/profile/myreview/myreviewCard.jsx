// myreviewCard.jsx — การ์ดรีวิวของฉัน (GET /reviews/mine) สำหรับ Grid 2 คอลัมน์
import React from "react";
import { Calendar, Star, Pencil, Trash2, EyeOff, Sparkles, Store } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import { Badge, Card, cx } from "@/components/ui";

function MyReviewCard({ comment, time, shopName, service, serviceImage, rating, isHidden, onEdit, onDelete }) {
  const { t } = useTranslation();
  return (
    <Card className="flex h-full flex-col p-4 sm:p-5">
      {/* หัวการ์ด: ไอคอน/รูปบริการ + ชื่อบริการ + คลินิก */}
      <div className="flex items-start gap-3">
        {serviceImage ? (
          <img
            src={serviceImage}
            alt=""
            loading="lazy"
            className="h-11 w-11 shrink-0 rounded-2xl object-cover ring-1 ring-ink-900/5"
          />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="line-clamp-1 font-semibold text-ink-900">{service}</p>
          {shopName && (
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-500">
              <Store className="h-3.5 w-3.5 shrink-0 text-ink-300" aria-hidden="true" />
              <span className="truncate">{shopName}</span>
            </p>
          )}
        </div>
      </div>

      {/* ดาวคะแนน */}
      <div className="mt-3.5 flex items-center gap-0.5" aria-label={`${rating}/5`}>
        {[1, 2, 3, 4, 5].map((s) => (
          <Star key={s} className={cx("h-4 w-4", s <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300")} aria-hidden="true" />
        ))}
      </div>

      {/* กล่องข้อความรีวิว */}
      {comment && (
        <div className="mt-2.5 flex-1 rounded-2xl bg-surface/85 px-3.5 py-2.5">
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink-700">{comment}</p>
        </div>
      )}

      {/* แถบล่าง: วันที่ + ป้ายสถานะ + ปุ่มแก้ไข/ลบ */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
          {time && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {time}
            </span>
          )}
          {isHidden && (
            <Badge tone="amber">
              <EyeOff className="h-3 w-3" aria-hidden="true" /> {t("review_hidden", "ถูกซ่อนโดยผู้ดูแล")}
            </Badge>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            aria-label={t("review_edit", "แก้ไขรีวิว")}
            className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            {t("Edit", "แก้ไข")}
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={t("review_delete", "ลบรีวิว")}
            className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-ink-500 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            {t("Delete", "ลบ")}
          </button>
        </div>
      </div>
    </Card>
  );
}

export default MyReviewCard;
