// SmartRebookBanner.jsx — เตือนนัดซ้ำอัตโนมัติจากคอร์สคงเหลือ (Phase 3 Preview เฉพาะเมื่อเปิด QA Mock)
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarClock, ArrowRight, Sparkles } from "lucide-react";
import { Container, Button } from "@/components/ui";
import { getMockRebookReminders } from "@/lib/qaMock";

export default function SmartRebookBanner() {
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState([]);
  const isEn = i18n.language?.startsWith("en");

  useEffect(() => {
    const sync = () => setItems(getMockRebookReminders());
    sync();
    window.addEventListener("envyz:qa-mock-changed", sync);
    return () => window.removeEventListener("envyz:qa-mock-changed", sync);
  }, []);

  if (!items.length) return null;
  const rem = items[0];
  const bookingHref = `/booking/course?shop_id=${rem.shopId}&shop_name=${encodeURIComponent(rem.shopName)}&course_name=${encodeURIComponent(rem.courseName)}&course_unit=${encodeURIComponent(rem.unit || "ครั้ง")}`;

  return (
    <section className="pt-4 sm:pt-5" aria-label={t("rebook_aria", "แจ้งเตือนนัดหมายครั้งถัดไป")}>
      <Container>
        <div className="flex flex-col gap-3 rounded-card border border-brand-200 bg-linear-to-r from-brand-50 via-white to-brand-50/60 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-sm shadow-brand-500/25">
              <CalendarClock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2.5 py-0.5 text-[11px] font-semibold text-brand-800">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  {t("rebook_badge", "แจ้งเตือนคอร์สคงเหลือ (Smart Re-book)")}
                </span>
                <span className="text-xs font-medium text-ink-500">{rem.shopName}</span>
              </div>
              <p className="mt-1 text-sm font-semibold text-ink-900 sm:text-base">{rem.courseName}</p>
              <p className="mt-0.5 text-xs text-ink-700">
                {isEn ? rem.dueLabelEn : rem.dueLabel} ·{" "}
                <strong className="text-brand-700">
                  {t("rebook_remaining", "คงเหลือ {{left}}/{{total}} {{unit}}", {
                    left: rem.remainingSessions,
                    total: rem.totalSessions,
                    unit: rem.unit,
                  })}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button href="/profile/remaining" variant="outline" size="sm" className="bg-white">
              {t("rebook_viewAll", "ดูคอร์สคงเหลือ")}
            </Button>
            <Button href={bookingHref} size="sm">
              {t("rebook_bookNow", "จองครั้งถัดไป")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
