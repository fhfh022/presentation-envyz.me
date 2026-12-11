// myReviewComponent.jsx — รีวิวของฉัน (envyz/api)
// - ส่วนที่ 1: ยังไม่ได้รีวิว (GET /reviews/eligible → POST /reviews)
// - ส่วนที่ 2: รีวิวที่เขียนแล้ว (GET /reviews/mine → PUT/DELETE /reviews/:id) แสดงแบบ Grid 2 คอลัมน์
import React, { useState, useEffect, useCallback, useRef } from "react";
import { CheckCircle2, ThumbsUp } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import { toast } from "@/lib/toast";
import ModernAlertDialog from "@/components/common/Ui/modernAlertDialog";
import PopupReview from "./PopupReview";
import PreReviewCard from "./prereviewCard";
import MyReviewCard from "./myreviewCard";
import { ProfilePage } from "../profileShared";
import { LoadingBlock, Pager, paginateItems } from "../records/recordsShared";
import { Button, EmptyState } from "@/components/ui";
import { formatDateShort } from "@/lib/format";

const PER_PAGE = 8;

function MyReviewComponent() {
  const { t, i18n } = useTranslation();
  const locale = i18n?.language?.startsWith("en") ? "en-US" : "th-TH";
  const [page, setPage] = useState(1);
  const [eligible, setEligible] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [writing, setWriting] = useState(null); // eligible row
  const [editing, setEditing] = useState(null); // my review row
  const [confirmDelete, setConfirmDelete] = useState(null);
  const autoOpenedRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [e, r] = await Promise.all([api.getEligibleReviews(), api.getMyReviews()]);
      setEligible(e || []);
      setReviews(r || []);
      // ?refno=<เลขที่> (มาจากปุ่ม "รีวิว" ในหน้ารายละเอียดคำสั่งซื้อ) → เปิดฟอร์มรีวิวของรายการนั้นทันที (ครั้งเดียว)
      if (!autoOpenedRef.current) {
        autoOpenedRef.current = true;
        const ref = new URLSearchParams(window.location.search).get("refno");
        const row = ref ? (e || []).find((x) => x.refno === ref) : null;
        if (row) setWriting(row);
      }
    } catch (err) {
      setError(err?.message || t("profile2_load_failed", "โหลดข้อมูลไม่สำเร็จ"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (!isLoggedIn()) {
      redirectToLogin();
      return;
    }
    load();
  }, [load]);

  const formatDate = (s) => (s ? formatDateShort(s, locale, false, null) : "");

  const submitNew = async ({ rating, comment }) => {
    await api.createReview({
      order_id: writing.order_id,
      product_online_id: writing.product_online_id,
      rating,
      comment,
    });
    toast.success(t("review_thanks", "ขอบคุณสำหรับรีวิว"));
    await load();
  };

  const submitEdit = async ({ rating, comment }) => {
    await api.updateReview(editing.id, { rating, comment });
    toast.success(t("review_updated", "แก้ไขรีวิวแล้ว"));
    await load();
  };

  const doDelete = async () => {
    const id = confirmDelete;
    setConfirmDelete(null);
    if (!id) return;
    try {
      await api.deleteReview(id);
      toast.success(t("review_deleted", "ลบรีวิวแล้ว"));
      await load();
    } catch (err) {
      const msg = err?.message || t("review_delete_failed", "ลบรีวิวไม่สำเร็จ");
      setError(msg);
      toast.error(msg);
    }
  };

  const paged = paginateItems(reviews, page, PER_PAGE);

  return (
    <ProfilePage title={t("pnav_reviews", "รีวิวของฉัน")} subtitle={t("review_subtitle", "ให้คะแนนและรีวิวบริการที่คุณใช้แล้ว")}>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={load}>
            {t("profile2_retry", "ลองใหม่")}
          </Button>
        </div>
      )}

      {loading ? (
        <LoadingBlock rows={3} />
      ) : (
        !error && (
          <div className="space-y-6">
            {/* ส่วนที่ 1: ยังไม่ได้รีวิว */}
            <section aria-labelledby="unreviewed-heading" className="space-y-3">
              <div className="flex items-center gap-2">
                <h2 id="unreviewed-heading" className="text-base font-semibold text-ink-900">
                  {t("review_section_unreviewed", "ยังไม่ได้รีวิว")}
                </h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium tabular-nums text-ink-700">
                  {eligible.length}
                </span>
              </div>

              {eligible.length === 0 ? (
                <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-sm text-ink-500">
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-brand-500" aria-hidden="true" />
                  <span>{t("review_empty_pending", "ยังไม่มีบริการที่รอรีวิว")}</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {eligible.map((item) => (
                    <PreReviewCard
                      key={`${item.order_id}-${item.product_online_id}`}
                      shopName={item.shop_name}
                      service={item.service_name}
                      refno={item.refno}
                      onViewDetails={() => setWriting(item)}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* ส่วนที่ 2: รีวิวที่เขียนแล้ว (Grid 2 คอลัมน์) */}
            <section aria-labelledby="my-reviews-heading" className="space-y-3">
              <div className="flex items-center gap-2">
                <h2 id="my-reviews-heading" className="text-base font-semibold text-ink-900">
                  {t("review_section_reviewed", "รีวิวที่เขียนแล้ว")}
                </h2>
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium tabular-nums text-brand-700">
                  {reviews.length}
                </span>
              </div>

              {reviews.length === 0 ? (
                <EmptyState
                  icon={ThumbsUp}
                  title={t("review_empty_mine", "คุณยังไม่ได้เขียนรีวิว")}
                  description={t("review_empty_mine_desc", "รีวิวที่คุณเขียนจะแสดงที่นี่ และแก้ไขหรือลบได้ภายหลัง")}
                />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {paged.items.map((item) => (
                      <MyReviewCard
                        key={item.id}
                        comment={item.comment}
                        time={formatDate(item.updated_at || item.created_at)}
                        shopName={item.shop_name}
                        service={item.service_name}
                        serviceImage={item.service_image}
                        rating={item.rating}
                        isHidden={item.is_hidden}
                        onEdit={() => setEditing(item)}
                        onDelete={() => setConfirmDelete(item.id)}
                      />
                    ))}
                  </div>
                  <Pager page={paged.page} total={paged.total} perPage={PER_PAGE} onChange={setPage} />
                </>
              )}
            </section>
          </div>
        )
      )}

      {writing && (
        <PopupReview
          open
          title={writing.service_name}
          subtitle={writing.shop_name}
          onClose={() => setWriting(null)}
          onSubmit={submitNew}
        />
      )}
      {editing && (
        <PopupReview
          open
          title={editing.service_name}
          subtitle={editing.shop_name}
          initialRating={editing.rating}
          initialComment={editing.comment || ""}
          onClose={() => setEditing(null)}
          onSubmit={submitEdit}
        />
      )}

      <ModernAlertDialog
        isOpen={!!confirmDelete}
        type="delete"
        title={t("review_delete", "ลบรีวิว")}
        message={t("review_delete_confirm", "ต้องการลบรีวิวนี้ใช่หรือไม่")}
        onClose={() => setConfirmDelete(null)}
        onConfirm={doDelete}
      />
    </ProfilePage>
  );
}

export default MyReviewComponent;
