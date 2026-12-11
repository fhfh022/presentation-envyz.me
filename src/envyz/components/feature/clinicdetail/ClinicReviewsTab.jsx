// ClinicReviewsTab.jsx — แท็บรีวิวรวมของคลินิก (คะแนนรวม + กรองดาว + รูป/คลินิกตอบกลับ)
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { MessageSquareHeart, Star } from "lucide-react";
import { Button, Card, EmptyState, Skeleton, cx } from "@/components/ui";
import ReviewCard from "@/components/feature/review/reviewCard";
import { computeReviewSummary, loadLatestReviews } from "@/components/feature/review/latestReviews";
import { RatingStars } from "@/components/feature/service/catalogUi";

export default function ClinicReviewsTab({ slug, clinic }) {
  const { t } = useTranslation();
  const shopId = Number(slug);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [star, setStar] = useState("all");

  useEffect(() => {
    if (!shopId) return;
    let alive = true;
    setLoading(true);
    loadLatestReviews({ page: 1, perPage: 100 })
      .then(({ items }) => {
        if (!alive) return;
        const matched = (items || []).filter((r) => Number(r.clinicShopId) === shopId);
        setReviews(matched);
      })
      .catch(() => alive && setReviews([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [shopId]);

  const summary = useMemo(() => computeReviewSummary(reviews), [reviews]);
  const filtered = useMemo(() => {
    if (star === "all") return reviews;
    return reviews.filter((r) => Math.round(Number(r.rating || 0)) === Number(star));
  }, [reviews, star]);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-52 rounded-card" />
        ))}
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <Card className="p-8">
        <EmptyState
          icon={MessageSquareHeart}
          title={t("clinic_reviewsEmpty", "ยังไม่มีรีวิวสำหรับคลินิกนี้")}
          description={t("catalog_noReviewsHint", "รีวิวจะแสดงเมื่อลูกค้าใช้บริการและให้คะแนนแล้ว")}
          action={<Button href={`/clinicdetail/allProducts/${slug}`}>{t("catalog_allServices", "ดูบริการทั้งหมด")}</Button>}
        />
      </Card>
    );
  }

  return (
    <section aria-labelledby="clinic-reviews-heading" className="space-y-5">
      <Card className="p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 sm:flex-col sm:border-r sm:border-slate-200 sm:pr-6">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-bold tabular-nums text-ink-900">
                {(clinic?.avgRating || summary.avg || 0).toFixed(1)}
              </span>
              <span className="text-xs text-ink-500">/ 5</span>
            </div>
            <div className="sm:text-center">
              <RatingStars rating={clinic?.avgRating || summary.avg || 0} />
              <p className="mt-1 text-xs text-ink-500">
                {t("catalog_fromReviews", "จาก {{count}} รีวิว", { count: reviews.length })}
              </p>
            </div>
          </div>

          <div className="flex flex-1 flex-wrap gap-2">
            {["all", "5", "4", "3", "2", "1"].map((lv) => {
              const active = star === lv;
              const cnt = lv === "all" ? reviews.length : summary.counts?.[Number(lv)] || 0;
              return (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setStar(lv)}
                  className={cx(
                    "inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium transition",
                    active ? "bg-brand-500 text-white" : "bg-surface text-ink-700 hover:bg-brand-50"
                  )}
                >
                  {lv !== "all" && <Star className={cx("h-3 w-3", active ? "fill-white text-white" : "fill-amber-400 text-amber-400")} />}
                  <span>{lv === "all" ? t("review_filter_all", "ทั้งหมด") : `${lv} ดาว`}</span>
                  <span className="opacity-75">({cnt})</span>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <ReviewCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
