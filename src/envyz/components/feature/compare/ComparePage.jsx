// ComparePage.jsx — หน้า /compare เปรียบเทียบแพ็กเกจ Side-by-Side (Ref: HDmall / UNNI)
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import {
  Scale,
  Trash2,
  CalendarCheck,
  MapPin,
  Star,
  Store,
  ArrowRight,
  ImageOff,
  CheckCircle2,
  CreditCard,
  X,
} from "lucide-react";
import { Container, Button, Card, EmptyState, Price } from "@/components/ui";
import useCompareStore from "@/store/compareStore";
import { TierBadge, useTypeLabel } from "@/components/feature/service/catalogUi";
import { isBookable } from "@/components/feature/service/catalogShared";
import { getMockServiceEnrichment } from "@/lib/qaMock";

export default function ComparePage() {
  const { t } = useTranslation();
  const typeLabelOf = useTypeLabel();
  const items = useCompareStore((s) => s.items);
  const hydrate = useCompareStore((s) => s.hydrate);
  const removeItem = useCompareStore((s) => s.removeItem);
  const clear = useCompareStore((s) => s.clear);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <Container className="py-5 sm:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            {t("compare_eyebrow", "เปรียบเทียบแพ็กเกจ")}
          </span>
          <h1 className="mt-2 text-2xl font-semibold text-ink-900 sm:text-3xl">
            {t("compare_title", "เปรียบเทียบบริการเคียงข้างกัน")}
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            {t("compare_sub", "เลือกเปรียบเทียบได้สูงสุด 4 บริการ เพื่อดูความคุ้มค่า ยอดผ่อน และคลินิกที่สะดวกที่สุด")}
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-2">
            <Button href="/service" variant="outline" size="sm">
              {t("compare_addMore", "+ เพิ่มบริการเปรียบเทียบ")}
            </Button>
            <Button onClick={clear} variant="ghost" size="sm" className="text-red-600 hover:bg-red-50">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {t("compare_clearAll", "ล้างทั้งหมด")}
            </Button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            icon={Scale}
            title={t("compare_emptyTitle", "ยังไม่มีรายการที่เลือกเปรียบเทียบ")}
            description={t("compare_emptyDesc", "กดปุ่ม \"+ เทียบ\" บนการ์ดบริการที่สนใจ (สูงสุด 4 รายการ) เพื่อนำมาเทียบราคาและรายละเอียดที่นี่")}
            action={
              <Button href="/service">
                {t("catalog_browseServices", "เลือกดูบริการ")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="overflow-x-auto pb-4">
          <div className="min-w-[680px] overflow-hidden rounded-card border border-slate-200 bg-white shadow-card">
            <table className="w-full table-fixed border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-surface/70 align-top">
                  <th className="w-44 p-4 text-xs font-semibold uppercase tracking-wide text-ink-500">
                    {t("compare_colAttribute", "หัวข้อเปรียบเทียบ")}
                  </th>
                  {items.map((svc) => (
                    <th key={svc.id} className="w-60 border-l border-slate-100 p-4 font-normal">
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => removeItem(svc.id)}
                          aria-label={t("compare_remove", "นำออก")}
                          className="absolute right-1.5 top-1.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-ink-700 shadow-xs hover:bg-red-50 hover:text-red-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <a href={`/productdetail/${svc.id}`} className="block">
                          <div className="aspect-4/3 overflow-hidden rounded-2xl bg-brand-50">
                            {svc.photoUrl ? (
                              <img src={svc.photoUrl} alt={svc.name} className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full items-center justify-center text-brand-300">
                                <ImageOff className="h-8 w-8" />
                              </div>
                            )}
                          </div>
                          <p className="mt-2.5 line-clamp-2 text-sm font-semibold text-ink-900 hover:text-brand-700">
                            {svc.name}
                          </p>
                        </a>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="bg-surface/40 p-4 font-semibold text-ink-700">{t("compare_rowPrice", "ราคาสุทธิ")}</td>
                  {items.map((svc) => {
                    const hasDisc = Number(svc.originalPrice) > Number(svc.price) || Number(svc.discountPercent) > 0;
                    const pct =
                      Number(svc.discountPercent) > 0
                        ? Math.round(svc.discountPercent)
                        : hasDisc && svc.originalPrice
                          ? Math.round(((svc.originalPrice - svc.price) / svc.originalPrice) * 100)
                          : 0;
                    return (
                      <td key={svc.id} className="border-l border-slate-100 p-4">
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <Price value={svc.price} className="text-lg font-bold text-coral-500" />
                          {svc.unit && <span className="text-xs text-ink-500">/ {svc.unit}</span>}
                        </div>
                        {Number(svc.originalPrice) > Number(svc.price) && (
                          <div className="mt-1 flex items-center gap-1.5">
                            <span className="text-xs text-ink-500 line-through">
                              ฿{Number(svc.originalPrice).toLocaleString("th-TH")}
                            </span>
                            {pct > 0 && (
                              <span className="rounded-full bg-coral-500/10 px-2 py-0.5 text-[11px] font-semibold text-coral-500">
                                ประหยัด {pct}%
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="bg-surface/40 p-4 font-semibold text-ink-700">{t("compare_rowInstallment", "ประมาณการผ่อน 0%")}</td>
                  {items.map((svc) => (
                    <td key={svc.id} className="border-l border-slate-100 p-4 text-xs text-ink-700">
                      {Number(svc.price) >= 3000 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 font-medium text-brand-700">
                          <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                          เริ่ม ฿{Math.ceil(Number(svc.price) / 6).toLocaleString("th-TH")}/เดือน (6 ด.)
                        </span>
                      ) : (
                        <span className="text-ink-500">— (ขั้นต่ำ ฿3,000)</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-surface/40 p-4 font-semibold text-ink-700">{t("compare_rowRating", "คะแนนรีวิว")}</td>
                  {items.map((svc) => (
                    <td key={svc.id} className="border-l border-slate-100 p-4">
                      {svc.reviewCount > 0 ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-ink-900">
                          <Star className="h-4 w-4 fill-amber-glow text-amber-glow" aria-hidden="true" />
                          {Number(svc.avgRating).toFixed(1)}
                          <span className="font-normal text-ink-500">({svc.reviewCount})</span>
                        </span>
                      ) : (
                        <span className="text-xs text-ink-500">{t("catalog_noReviewsYet", "ยังไม่มีรีวิว")}</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-surface/40 p-4 font-semibold text-ink-700">{t("compare_rowClinic", "คลินิก & ที่ตั้ง")}</td>
                  {items.map((svc) => {
                    const loc = [svc.clinicDistrict, svc.clinicProvince].filter(Boolean).join(", ");
                    return (
                      <td key={svc.id} className="border-l border-slate-100 p-4">
                        <p className="flex items-center gap-1.5 font-semibold text-brand-700">
                          <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="line-clamp-1">{svc.clinicName || "—"}</span>
                        </p>
                        {svc.clinicTier && (
                          <div className="mt-1">
                            <TierBadge tier={svc.clinicTier} short />
                          </div>
                        )}
                        {loc && (
                          <p className="mt-1.5 flex items-center gap-1 text-xs text-ink-500">
                            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{loc}</span>
                          </p>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="bg-surface/40 p-4 font-semibold text-ink-700">{t("compare_rowCategory", "หมวดหมู่ / ประเภท")}</td>
                  {items.map((svc) => (
                    <td key={svc.id} className="border-l border-slate-100 p-4 text-xs text-ink-700">
                      <p className="font-medium">{svc.groupName || svc.categoryName || "—"}</p>
                      {svc.typeLabelKey && (
                        <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[11px]">
                          {typeLabelOf(svc.typeLabelKey)}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-surface/40 p-4 font-semibold text-ink-700">{t("compare_rowHighlights", "จุดเด่นบริการ")}</td>
                  {items.map((svc) => {
                    const hl = svc.highlights || getMockServiceEnrichment(svc)?.highlights || [
                      "ราคาโปร่งใส จองออนไลน์ได้ทันที",
                      "รีวิวจากผู้ใช้บริการจริง",
                    ];
                    return (
                      <td key={svc.id} className="border-l border-slate-100 p-4 align-top">
                        <ul className="space-y-1.5 text-xs text-ink-700">
                          {hl.slice(0, 3).map((line) => (
                            <li key={line} className="flex items-start gap-1.5">
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="bg-surface/40 p-4 font-semibold text-ink-700">{t("compare_rowAction", "ดำเนินการ")}</td>
                  {items.map((svc) => (
                    <td key={svc.id} className="border-l border-slate-100 p-4">
                      <div className="flex flex-col gap-2">
                        {isBookable(svc.typeId) && (
                          <Button href={`/booking/${svc.id}`} size="sm" block>
                            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                            {t("catalog_book", "จองคิว")}
                          </Button>
                        )}
                        <Button href={`/productdetail/${svc.id}`} variant="outline" size="sm" block>
                          {t("catalog_viewDetail", "ดูรายละเอียด")}
                        </Button>
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Container>
  );
}
