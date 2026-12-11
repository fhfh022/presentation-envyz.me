import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Check,
  Clock,
  FileSearch,
  ImageOff,
  Lightbulb,
  Share2,
  Sparkles,
  Store,
  UserRound,
} from "lucide-react";
import api from "@/lib/api";
import { showToast } from "@/lib/toast";
import { Container, EmptyState, Button, Price, cx } from "@/components/ui";
import ProductCard from "@/components/common/Ui/productCard";
import { ProductListSkeleton, PRODUCT_GRID } from "@/components/common/Ui/productCardSkeleton";
import { catalogToService } from "@/components/feature/service/catalogShared";
import {
  ENABLE_MOCK_ARTICLES,
  MOCK_ARTICLES,
  formatArticleDate,
  getArticleBySlug,
  getCategoryMeta,
} from "../mockArticles";

// การ์ดบริการแทรกกลางบทความ (หลังหัวข้อแรก) — จุดพักสายตาที่ชวนคลิกดูรายละเอียดหรือจองคิวทันที
function InlineServiceSpotlight({ service, t }) {
  if (!service) return null;
  const hasDiscount =
    (Number(service.originalPrice) > Number(service.price) && Number(service.price) > 0) ||
    Number(service.discountPercent) > 0;
  const discountPct =
    Number(service.discountPercent) > 0
      ? Math.round(Number(service.discountPercent))
      : hasDiscount && Number(service.originalPrice) > 0
        ? Math.round(((Number(service.originalPrice) - Number(service.price)) / Number(service.originalPrice)) * 100)
        : 0;

  return (
    <aside
      aria-label={t("article_inline_service_aria", "บริการที่แนะนำในบทความ")}
      className="my-6 flex flex-col gap-3.5 rounded-2xl border border-brand-200/80 bg-linear-to-r from-brand-50/55 via-white to-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-4.5"
    >
      <a href={`/productdetail/${service.id}`} className="group flex min-w-0 flex-1 items-center gap-3.5">
        <div className="relative h-18 w-18 shrink-0 overflow-hidden rounded-xl bg-brand-50 ring-1 ring-ink-900/5 sm:h-20 sm:w-20">
          {service.photoUrl ? (
            <img
              src={service.photoUrl}
              alt={service.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-brand-300">
              <ImageOff className="h-6 w-6" aria-hidden="true" />
            </div>
          )}
          {discountPct > 0 && (
            <span className="absolute left-1.5 top-1.5 rounded-full bg-coral-500 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white shadow-xs">
              -{discountPct}%
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700">
            <Sparkles className="h-3 w-3 text-brand-500" aria-hidden="true" />
            {t("article_inline_service_label", "บริการที่เกี่ยวข้องกับบทความนี้")}
          </span>
          <p className="mt-0.5 line-clamp-1 text-sm font-semibold text-ink-900 transition-colors group-hover:text-brand-700 sm:text-base">
            {service.name}
          </p>
          {service.clinicName && (
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-500">
              <Store className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{service.clinicName}</span>
            </p>
          )}
          <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
            <Price value={service.price} className={cx("text-base", hasDiscount && "text-coral-500")} />
            {Number(service.originalPrice) > Number(service.price) && (
              <span className="text-xs tabular-nums text-ink-500 line-through">
                ฿{Number(service.originalPrice).toLocaleString("th-TH", { maximumFractionDigits: 2 })}
              </span>
            )}
            {service.unit && <span className="text-xs text-ink-500">/ {service.unit}</span>}
          </div>
        </div>
      </a>

      <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch lg:flex-row lg:items-center">
        <Button size="sm" variant="outline" href={`/productdetail/${service.id}`} className="flex-1 justify-center sm:flex-none">
          {t("article_view_service", "ดูรายละเอียด")}
        </Button>
        <Button size="sm" href={`/booking/${service.id}`} className="flex-1 justify-center sm:flex-none">
          <CalendarCheck className="h-4 w-4" aria-hidden="true" />
          {t("catalog_book", "จองคิว")}
        </Button>
      </div>
    </aside>
  );
}

// หน้าอ่านบทความ /article/detail?slug=... — เต็มความกว้าง 1 คอลัมน์ + การ์ดบริการจริงแทรกกลางบทความ + โซนบริการที่เกี่ยวข้องท้ายบทความ
function ArticleDetailComponents() {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith("en");
  const [slug, setSlug] = useState("");
  const [copied, setCopied] = useState(false);
  const [servicesState, setServicesState] = useState({ rows: [], loading: true });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setSlug(params.get("slug") || "");
  }, []);

  const article = ENABLE_MOCK_ARTICLES ? getArticleBySlug(slug) : null;

  useEffect(() => {
    if (!article) return;
    const title = isEn ? article.titleEn : article.title;
    document.title = `${title} | envyz.me`;
  }, [article, isEn]);

  // ดึงบริการจริงที่เกี่ยวข้องกับบทความ (ค้นตามคีย์เวิร์ดก่อน ถ้าไม่มีจึง fallback เป็นบริการแนะนำล่าสุด)
  useEffect(() => {
    if (!article) return;
    let alive = true;
    setServicesState({ rows: [], loading: true });

    const loadRelatedServices = async () => {
      try {
        let rows = [];
        if (article.relatedServiceQuery) {
          const searchRes = await api
            .searchServices(article.relatedServiceQuery, { per_page: 4 })
            .catch(() => null);
          rows = (searchRes?.result_data || []).map(catalogToService);
        }
        if (rows.length < 4) {
          const browseRes = await api.browseServices({ per_page: 4, sort: "newest" }).catch(() => null);
          const extra = (browseRes?.result_data || []).map(catalogToService);
          const seen = new Set(rows.map((r) => r.id));
          for (const item of extra) {
            if (!seen.has(item.id) && rows.length < 4) {
              seen.add(item.id);
              rows.push(item);
            }
          }
        }
        if (alive) setServicesState({ rows, loading: false });
      } catch {
        if (alive) setServicesState({ rows: [], loading: false });
      }
    };

    loadRelatedServices();
    return () => {
      alive = false;
    };
  }, [article?.slug]);

  const handleShare = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.share && window.innerWidth < 640) {
        await navigator.share({
          title: article ? (isEn ? article.titleEn : article.title) : document.title,
          url: window.location.href,
        });
        return;
      }
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      showToast({
        message: t("copied_link", "คัดลอกลิงก์แล้ว"),
        tone: "success",
        duration: 2600,
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  if (!article) {
    return (
      <Container className="py-6 sm:py-8">
        <EmptyState
          icon={FileSearch}
          title={t("article_notFound", "ไม่พบบทความนี้")}
          description={t("article_notFoundHint", "บทความอาจถูกย้ายหรือยังไม่เผยแพร่")}
          action={<Button href="/article">{t("article_back", "กลับไปหน้าบทความ")}</Button>}
        />
      </Container>
    );
  }

  const title = isEn ? article.titleEn : article.title;
  const excerpt = isEn ? article.excerptEn : article.excerpt;
  const author = isEn ? article.authorEn : article.author;
  const authorRole = isEn ? article.authorRoleEn : article.authorRole;
  const catMeta = getCategoryMeta(article.category);
  const catLabel = t(catMeta.key, isEn ? catMeta.en : catMeta.th);
  const serviceHref = article.relatedServiceQuery
    ? `/service?q=${encodeURIComponent(article.relatedServiceQuery)}`
    : "/service";

  const spotlightService = servicesState.rows[0] || null;
  const relatedArticles = MOCK_ARTICLES.filter((a) => a.slug !== article.slug)
    .sort((a, b) => (a.category === article.category ? -1 : b.category === article.category ? 1 : 0))
    .slice(0, 3);

  return (
    <Container className="py-3.5 sm:py-8">
      {/* แถบย้อนกลับ + แชร์สไตล์แอปมือถือเฉพาะ < sm */}
      <div className="mb-3 flex items-center justify-between gap-2 sm:hidden">
        <a
          href="/article"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-ink-700 shadow-xs active:scale-95"
        >
          <ArrowLeft className="h-4 w-4 text-brand-600" aria-hidden="true" />
          {t("article_crumb", "บทความ")}
        </a>
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-ink-700 shadow-xs active:scale-95"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
          ) : (
            <Share2 className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
          )}
          {copied ? t("article_copied", "คัดลอกลิงก์แล้ว") : t("article_share", "แชร์บทความ")}
        </button>
      </div>

      {/* Breadcrumb */}
      <nav aria-label={t("breadcrumb_label", "เส้นทางนำทาง")} className="mb-5 hidden text-sm text-ink-500 sm:block">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <a href="/" className="hover:text-brand-600">
              {t("catalog_home", "หน้าแรก")}
            </a>
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true">/</span>
            <a href="/article" className="hover:text-brand-600">
              {t("article_crumb", "บทความ")}
            </a>
          </li>
          <li className="flex min-w-0 items-center gap-1.5">
            <span aria-hidden="true">/</span>
            <span className="truncate text-ink-700">{title}</span>
          </li>
        </ol>
      </nav>

      {/* ชั้นที่ 1: เนื้อหาบทความเต็มความกว้าง (Split Editorial Hero ด้านบนให้หัวข้อและรูปปกเด่นทันทีในจอแรก) */}
      <article className="card overflow-hidden">
        {/* Topic Hero Banner: หัวข้อซ้าย + รูปปกเด่นขวา (บนมือถือรูปขึ้นบนสุด) */}
        <header className="relative overflow-hidden bg-linear-to-r from-brand-500 to-brand-400 px-4 py-4 text-white sm:px-8 sm:py-8 lg:px-10 lg:py-9">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-20 left-1/4 h-52 w-52 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />

          <div className="relative grid gap-4 sm:gap-6 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-8">
            <div className="space-y-2 sm:space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-white/90">
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-medium text-white ring-1 ring-inset ring-white/30 backdrop-blur-xs sm:px-3 sm:py-1">
                  {catLabel}
                </span>
                <span aria-hidden="true">·</span>
                <time dateTime={article.publishedAt}>{formatArticleDate(article.publishedAt, i18n.language)}</time>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("article_read_min", "อ่าน {{min}} นาที", { min: article.readMinutes })}
                </span>
              </div>

              <h1 className="text-xl font-semibold leading-snug tracking-tight text-white sm:text-3xl lg:text-[34px]">
                {title}
              </h1>
              <p className="text-xs leading-relaxed text-white/90 sm:text-base">{excerpt}</p>
            </div>

            {/* รูปปกเด่นระดับสายตาในจอแรก */}
            <div className="order-first overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-white/25 lg:order-last">
              <img
                src={article.coverImage}
                alt={title}
                className="aspect-16/10 w-full object-cover object-center"
              />
            </div>
          </div>
        </header>

        {/* ผู้เขียน / ผู้ตรวจทาน (E-E-A-T) + ปุ่มแชร์ */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-surface/50 px-4 py-3 sm:px-8 sm:py-3.5 lg:px-10">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-200/70 sm:h-10 sm:w-10">
              <UserRound className="h-4.5 w-4.5 sm:h-5 sm:w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-sm font-semibold text-ink-900">{author}</p>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                  <BadgeCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {t("article_medically_reviewed", "ตรวจทานโดยผู้เชี่ยวชาญ")}
                </span>
              </div>
              <p className="text-xs text-ink-500">{authorRole}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="hidden h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-medium text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700 sm:inline-flex"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
            ) : (
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? t("article_copied", "คัดลอกลิงก์แล้ว") : t("article_share", "แชร์บทความ")}
          </button>
        </div>

        {/* เนื้อหาบทความ + การ์ดบริการจริงแทรกกลางบทความหลังหัวข้อแรก */}
        <div className="px-4 py-5 sm:px-8 sm:py-8 lg:px-10 lg:py-9">
          <div className="space-y-5 sm:space-y-7">
            {article.sections.map((sec, idx) => {
              const heading = isEn ? sec.headingEn : sec.heading;
              const paragraphs = isEn ? sec.paragraphsEn : sec.paragraphs;
              const tip = isEn ? sec.tipEn : sec.tip;
              return (
                <React.Fragment key={idx}>
                  <section className="space-y-3 sm:space-y-3.5">
                    <h2 className="text-lg font-semibold text-ink-900 sm:text-2xl">{heading}</h2>
                    {paragraphs.map((p, pIdx) => (
                      <p key={pIdx} className="text-[15px] leading-relaxed text-ink-700 sm:text-base sm:leading-8">
                        {p}
                      </p>
                    ))}
                    {tip && (
                      <div className="flex items-start gap-2.5 rounded-2xl border border-brand-200/70 bg-brand-50/60 p-3.5 text-xs text-brand-900 sm:gap-3 sm:p-4 sm:text-sm">
                        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 sm:h-4.5 sm:w-4.5" aria-hidden="true" />
                        <p className="leading-relaxed">{tip}</p>
                      </div>
                    )}
                  </section>

                  {/* จุดสายตาที่ 1: แทรกการ์ดบริการจริง 1 ใบหลังหัวข้อแรก */}
                  {idx === 0 && spotlightService && <InlineServiceSpotlight service={spotlightService} t={t} />}
                </React.Fragment>
              );
            })}
          </div>

          <div className="mt-7 border-t border-slate-100 pt-4 sm:mt-9 sm:pt-5">
            <a
              href="/article"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t("article_back", "กลับไปหน้าบทความ")}
            </a>
          </div>
        </div>
      </article>

      {/* ชั้นที่ 2 (จุดสายตาที่ 2): บริการที่เกี่ยวข้องกับบทความนี้ (มือถือ < sm เลื่อนแนวนอนแบบแอป · sm+ กริดตามเดิม) */}
      <section className="mt-6 sm:mt-10" aria-labelledby="article-services-heading">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2 sm:mb-4 sm:gap-3">
          <div>
            <h2 id="article-services-heading" className="text-base font-semibold text-ink-900 sm:text-xl">
              {t("article_related_services_heading", "บริการที่เกี่ยวข้องกับบทความนี้")}
            </h2>
            <p className="mt-0.5 text-xs text-ink-500 sm:text-sm">
              {t("article_related_service_desc", "เปรียบเทียบราคา รีวิวจริง และจองคิวคลินิกที่เข้าร่วมออนไลน์ได้ทันที")}
            </p>
          </div>
          <a
            href={serviceHref}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-brand-700 transition-colors hover:text-brand-800 sm:text-sm"
          >
            {t("catalog_browseServices", "ดูบริการทั้งหมด")}
            <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
          </a>
        </div>

        {servicesState.loading ? (
          <ProductListSkeleton count={4} />
        ) : servicesState.rows.length > 0 ? (
          <ul className="no-scrollbar relative -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 md:grid-cols-3 xl:grid-cols-4">
            {servicesState.rows.map((service) => (
              <li key={service.id} className="w-[46%] shrink-0 snap-start sm:w-auto">
                <ProductCard service={service} />
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {/* ชั้นที่ 3: บทความที่เกี่ยวข้อง (มือถือ < sm เลื่อนแนวนอน · sm+ กริดตามเดิม) */}
      {relatedArticles.length > 0 && (
        <section className="mt-6 sm:mt-10" aria-labelledby="related-articles-heading">
          <h2 id="related-articles-heading" className="mb-3 text-base font-semibold text-ink-900 sm:mb-4 sm:text-xl">
            {t("article_related_heading", "บทความที่เกี่ยวข้อง")}
          </h2>
          <div className="no-scrollbar relative -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
            {relatedArticles.map((item) => {
              const rCat = getCategoryMeta(item.category);
              return (
                <a
                  key={item.slug}
                  href={`/article/detail?slug=${encodeURIComponent(item.slug)}`}
                  className="card card-hover group flex w-[240px] shrink-0 snap-start flex-col overflow-hidden sm:w-auto"
                >
                  <div className="relative aspect-16/10 overflow-hidden bg-brand-50">
                    <img
                      src={item.coverImage}
                      alt={isEn ? item.titleEn : item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-medium text-ink-700 shadow-xs">
                      {t(rCat.key, isEn ? rCat.en : rCat.th)}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-3.5 sm:p-4">
                    <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink-900 group-hover:text-brand-700 sm:text-base">
                      {isEn ? item.titleEn : item.title}
                    </h3>
                    <p className="mt-2 inline-flex items-center gap-1 text-xs text-ink-500">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("article_read_min", "อ่าน {{min}} นาที", { min: item.readMinutes })}
                    </p>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}
    </Container>
  );
}

export default ArticleDetailComponents;
