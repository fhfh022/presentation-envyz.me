import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import { Container, Section, SectionHeader, Button } from "@/components/ui";
import ReviewCard from "@/components/feature/review/reviewCard";
import { loadLatestReviews } from "@/components/feature/review/latestReviews";

const RESUME_DELAY_MS = 3000;

// รีวิว 5 ดาวจริงจากลูกค้า (GET /reviews/latest?min_rating=5)
// ≥ 4 รีวิว: Infinite Marquee ไหลเนียนต่อเนื่อง (หยุดเมื่อชี้เมาส์/แตะ/focus + ขอบจางซ้าย-ขวา)
// 1–3 รีวิว: แสดงแบบกริดนิ่งไม่ซ้ำการ์ด · 0 รีวิว: ซ่อนทั้งส่วน
const CustomerReviews = () => {
  const { t } = useTranslation();
  const [reviews, setReviews] = useState([]);
  const [touchPaused, setTouchPaused] = useState(false);
  const resumeTimerRef = useRef(null);

  useEffect(() => {
    loadLatestReviews({ perPage: 20, minRating: 5 })
      .then(({ items }) => setReviews(items.filter((r) => r.comment).slice(0, 10)))
      .catch(() => setReviews([]));
  }, []);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    };
  }, []);

  if (reviews.length === 0) return null;

  const pauseTouch = () => {
    if (resumeTimerRef.current) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    setTouchPaused(true);
  };

  const resumeTouchLater = () => {
    if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = window.setTimeout(() => {
      resumeTimerRef.current = null;
      setTouchPaused(false);
    }, RESUME_DELAY_MS);
  };

  const useMarquee = reviews.length >= 4;
  const durationSec = Math.max(28, Math.round(reviews.length * 5.5));

  return (
    <Section className="border-b border-brand-100/80 bg-brand-50/40">
      <Container>
        <SectionHeader
          eyebrow={t("home_reviewsEyebrow", "รีวิว 5 ดาว")}
          title={t("home_reviewsTitle", "เสียงจากผู้ใช้บริการจริง")}
          subtitle={t("home_reviewsSub", "รีวิวจากลูกค้าที่จองและเข้ารับบริการผ่าน envyz.me แล้ว")}
          action={
            <Button href="/review" variant="secondary" size="sm">
              {t("home_allReviews", "อ่านรีวิวทั้งหมด")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          }
        />

        {useMarquee ? (
          <div
            className="review-marquee-wrap relative -mx-4 overflow-hidden px-4 py-2 sm:mx-0 sm:px-0 sm:[mask-image:linear-gradient(to_right,transparent,black_3rem,black_calc(100%-3rem),transparent)]"
            data-paused={touchPaused ? "true" : undefined}
            onTouchStart={pauseTouch}
            onTouchEnd={resumeTouchLater}
            onTouchCancel={resumeTouchLater}
          >
            <div className="review-marquee-track" style={{ "--marquee-duration": `${durationSec}s` }}>
              <ul className="flex shrink-0 gap-4 pr-4">
                {reviews.map((review) => (
                  <li key={review.id} className="w-72 shrink-0 sm:w-80">
                    <ReviewCard item={review} compact />
                  </li>
                ))}
              </ul>
              <ul className="flex shrink-0 gap-4 pr-4" aria-hidden="true">
                {reviews.map((review) => (
                  <li key={`dup-${review.id}`} className="w-72 shrink-0 sm:w-80">
                    <ReviewCard item={review} compact />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review) => (
              <li key={review.id}>
                <ReviewCard item={review} compact />
              </li>
            ))}
          </ul>
        )}
      </Container>
    </Section>
  );
};

export default CustomerReviews;
