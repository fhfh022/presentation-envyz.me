import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { ArrowRight, BookOpenText, Clock, RotateCcw, Sparkles } from "lucide-react";
import { Container, EmptyState, Button, cx } from "@/components/ui";
import { SearchInput } from "@/components/feature/profile/profileShared";
import {
  ARTICLE_CATEGORIES,
  ENABLE_MOCK_ARTICLES,
  MOCK_ARTICLES,
  formatArticleDate,
  getCategoryMeta,
} from "./mockArticles";

// หน้า /article — บทความสุขภาพและความงาม (Mockup Editorial Magazine Layout บน branch feat/qa-mock-data-v1)
// eslint-disable-next-line no-unused-vars
const Article = ({ locale }) => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith("en");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");

  const title = t("article_title", "บทความสุขภาพและความงาม");
  const subtitle = t("article_sub", "ความรู้เรื่องการดูแลสุขภาพ ผิวพรรณ และหัตถการความงาม จากทีมแพทย์และผู้เชี่ยวชาญ");

  const articles = ENABLE_MOCK_ARTICLES ? MOCK_ARTICLES : [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (category !== "all" && a.category !== category) return false;
      if (!q) return true;
      const hay = `${a.title} ${a.titleEn} ${a.excerpt} ${a.excerptEn} ${a.author} ${a.authorEn}`.toLowerCase();
      return hay.includes(q);
    });
  }, [articles, category, query]);

  const showFeatured = category === "all" && !query.trim() && filtered.length > 0;
  const featured = showFeatured ? filtered.find((a) => a.featured) || filtered[0] : null;
  const gridItems = featured ? filtered.filter((a) => a.slug !== featured.slug) : filtered;

  const getTitle = (a) => (isEn ? a.titleEn : a.title);
  const getExcerpt = (a) => (isEn ? a.excerptEn : a.excerpt);
  const getAuthor = (a) => (isEn ? a.authorEn : a.author);
  const getAuthorRole = (a) => (isEn ? a.authorRoleEn : a.authorRole);
  const getCatLabel = (catId) => {
    const meta = getCategoryMeta(catId);
    return t(meta.key, isEn ? meta.en : meta.th);
  };

  if (!ENABLE_MOCK_ARTICLES) {
    return (
      <Container className="py-6 sm:py-8">
        <EmptyState
          icon={BookOpenText}
          title={t("article_comingSoon", "บทความกำลังจะมาเร็ว ๆ นี้")}
          description={t(
            "article_comingSoonHint",
            "เรากำลังเตรียมบทความที่เป็นประโยชน์ ระหว่างนี้ลองดูบริการและรีวิวจากผู้ใช้บริการจริงได้เลย"
          )}
          action={<Button href="/service">{t("catalog_browseServices", "ดูบริการทั้งหมด")}</Button>}
        />
      </Container>
    );
  }

  return (
    <Container className="py-3.5 sm:py-8">
      {/* Breadcrumb */}
      <nav aria-label={t("breadcrumb_label", "เส้นทางนำทาง")} className="mb-4 hidden text-sm text-ink-500 sm:block">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <a href="/" className="hover:text-brand-600">
              {t("catalog_home", "หน้าแรก")}
            </a>
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true">/</span>
            <span className="text-ink-700">{t("article_crumb", "บทความ")}</span>
          </li>
        </ol>
      </nav>

      {/* Topic Header โทน Brand Teal สดใสสว่างตา + ช่องค้นหาบทความ */}
      <header className="relative mb-3.5 overflow-hidden rounded-card bg-linear-to-r from-brand-500 to-brand-400 px-4 py-3.5 text-white shadow-[var(--shadow-card)] sm:mb-6 sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-44 w-44 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-3 sm:gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-1.5 sm:space-y-2">
            <span className="hidden items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-medium text-white ring-1 ring-inset ring-white/30 backdrop-blur-xs sm:inline-flex">
              <BookOpenText className="h-3.5 w-3.5 text-white" aria-hidden="true" />
              {t("article_crumb", "บทความ")}
            </span>
            <h1 className="text-lg font-semibold tracking-tight text-white sm:text-3xl">{title}</h1>
            <p className="line-clamp-2 text-xs leading-relaxed text-white/90 sm:line-clamp-none sm:text-base">{subtitle}</p>
          </div>

          <div className="w-full lg:w-76 xl:w-84">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder={t("article_search_placeholder", "ค้นหาบทความ...")}
            />
          </div>
        </div>
      </header>

      {/* แถบหมวดหมู่บทความ */}
      <div
        role="tablist"
        aria-label={t("article_categories_aria", "หมวดหมู่บทความ")}
        className="no-scrollbar relative -mx-4 mb-4 flex flex-nowrap items-center gap-2 overflow-x-auto px-4 py-0.5 scroll-px-4 sm:mx-0 sm:mb-6 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {ARTICLE_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(cat.id)}
              className={cx(
                "inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-xs font-medium transition-colors sm:h-9 sm:px-3.5 sm:text-sm",
                active
                  ? "bg-brand-500 text-white shadow-xs shadow-brand-500/25"
                  : "border border-slate-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-700"
              )}
            >
              {t(cat.key, isEn ? cat.en : cat.th)}
            </button>
          );
        })}
      </div>

      {/* บทความแนะนำเด่น (Featured Spotlight) */}
      {featured && (
        <section className="mb-4 sm:mb-8" aria-label={t("article_featured", "บทความแนะนำ")}>
          <a
            href={`/article/detail?slug=${encodeURIComponent(featured.slug)}`}
            className="card card-hover group grid overflow-hidden lg:grid-cols-[1.15fr_1fr]"
          >
            <div className="relative aspect-16/10 overflow-hidden bg-brand-50 lg:aspect-auto lg:min-h-[320px]">
              <img
                src={featured.coverImage}
                alt={getTitle(featured)}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-brand-700 shadow-xs backdrop-blur sm:left-4 sm:top-4 sm:px-3 sm:py-1">
                <Sparkles className="h-3.5 w-3.5 text-brand-500" aria-hidden="true" />
                {t("article_featured", "บทความแนะนำ")}
              </span>
            </div>

            <div className="flex flex-col justify-between p-4 sm:p-7">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-medium text-brand-700">
                    {getCatLabel(featured.category)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <time>{formatArticleDate(featured.publishedAt, i18n.language)}</time>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("article_read_min", "อ่าน {{min}} นาที", { min: featured.readMinutes })}
                  </span>
                </div>

                <h2 className="mt-2.5 text-lg font-semibold leading-snug text-ink-900 transition-colors group-hover:text-brand-700 sm:mt-3 sm:text-2xl">
                  {getTitle(featured)}
                </h2>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-500 sm:mt-2.5 sm:line-clamp-3 sm:text-[15px]">
                  {getExcerpt(featured)}
                </p>
              </div>

              <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:mt-5 sm:pt-4">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-ink-900 sm:text-sm">{getAuthor(featured)}</p>
                  <p className="truncate text-[11px] text-ink-500 sm:text-xs">{getAuthorRole(featured)}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-700 transition-transform group-hover:translate-x-0.5 sm:text-sm">
                  {t("article_read_more", "อ่านบทความ")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </div>
          </a>
        </section>
      )}

      {/* กริดบทความทั้งหมด (มือถือ < sm เป็นการ์ดแนวนอนกระชับแบบแอป · sm+ เป็นกริด 2-3 คอลัมน์ตามเดิม) */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpenText}
          title={t("article_no_results", "ไม่พบบทความที่ตรงกับคำค้นหา")}
          description={t("article_no_results_hint", "ลองเปลี่ยนคำค้นหาหรือเลือกดูหมวดหมู่อื่น")}
          action={
            <Button
              variant="outline"
              onClick={() => {
                setCategory("all");
                setQuery("");
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {t("catalog_clearAll", "ล้างทั้งหมด")}
            </Button>
          }
        />
      ) : (
        <section aria-label={t("article_all_heading", "บทความทั้งหมด")}>
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {gridItems.map((article) => (
              <a
                key={article.slug}
                href={`/article/detail?slug=${encodeURIComponent(article.slug)}`}
                className="card card-hover group flex h-full flex-row overflow-hidden sm:flex-col"
              >
                <div className="relative w-28 shrink-0 overflow-hidden bg-brand-50 sm:aspect-16/10 sm:w-full">
                  <img
                    src={article.coverImage}
                    alt={getTitle(article)}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 hidden rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-medium text-ink-700 shadow-xs backdrop-blur sm:inline-flex">
                    {getCatLabel(article.category)}
                  </span>
                </div>

                <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-5">
                  <div className="flex items-center gap-1.5 text-[11px] text-ink-500 sm:gap-2 sm:text-xs">
                    <span className="truncate rounded-full bg-brand-50 px-2 py-0.5 font-medium text-brand-700 sm:hidden">
                      {getCatLabel(article.category)}
                    </span>
                    <time className="hidden sm:inline">{formatArticleDate(article.publishedAt, i18n.language)}</time>
                    <span className="hidden sm:inline" aria-hidden="true">·</span>
                    <span className="inline-flex shrink-0 items-center gap-1">
                      <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                      {t("article_read_min", "อ่าน {{min}} นาที", { min: article.readMinutes })}
                    </span>
                  </div>

                  <h3 className="mt-1.5 line-clamp-2 text-sm font-semibold leading-snug text-ink-900 transition-colors group-hover:text-brand-700 sm:mt-2.5 sm:text-base">
                    {getTitle(article)}
                  </h3>
                  <p className="mt-2 hidden line-clamp-2 flex-1 text-sm leading-relaxed text-ink-500 sm:block">
                    {getExcerpt(article)}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-2 pt-2 sm:mt-4 sm:border-t sm:border-slate-100 sm:pt-3">
                    <span className="truncate text-[11px] font-medium text-ink-500 sm:text-xs sm:text-ink-700">{getAuthor(article)}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-700">
                      {t("article_read_short", "อ่านต่อ")}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}
    </Container>
  );
};

export default Article;
