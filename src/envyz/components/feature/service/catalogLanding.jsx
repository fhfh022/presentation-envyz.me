import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import {
  ArrowRight,
  Check,
  FileBadge,
  FlaskConical,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  Tag,
} from "lucide-react";
import { Button, Container, cx } from "@/components/ui";
import ServiceBlogs from "@/components/common/Ui/serviceBlogs";
import CatalogProductList from "@/components/feature/service/catalogProductList";
import { HEALTH_GROUP_IDS, BEAUTY_GROUP_IDS } from "@/types/group";
import { readUrlFilters, writeUrlFilters } from "@/components/feature/service/catalogShared";
import { useServiceGroups } from "@/components/feature/service/catalogGroups";

// โครงหน้า บริการ (/service) · สุขภาพ (/health) · ความงาม (/wellness)
// ทั้ง 3 หน้าใช้คอมโพเนนต์ <ServiceBlogs /> ชุดเดียวกับหน้าแรก (กริดกะทัดรัด 7 คอลัมน์ + ชื่อไทย/อังกฤษ + hover ยกการ์ดและซูมไอคอน):
// - all    (/service)  : ศูนย์รวมค้นหา + แถบสลับหมวด (ทั้งหมด/สุขภาพ/ความงาม) + กริดหมวดหมู่ + Sidebar กรองละเอียด
// - health (/health)   : สายการแพทย์ — Topic Header พร้อม trust badges + กริดหมวดสุขภาพ + Sidebar กรอง
// - beauty (/wellness) : สายความงาม — Topic Header พร้อมชิปยอดนิยม + กริดหมวดความงาม + Sidebar กรอง (เรียงคะแนนรีวิว)
const VARIANTS = {
  all: {
    titleKey: "catalog_pageAllTitle",
    title: "บริการทั้งหมด",
    subKey: "catalog_pageAllSub",
    sub: "ค้นหาและเปรียบเทียบบริการความงามและสุขภาพจากคลินิกที่เข้าร่วม แล้วจองคิวออนไลน์ได้ทันที",
  },
  health: {
    titleKey: "catalog_pageHealthTitle",
    title: "บริการด้านสุขภาพ",
    subKey: "catalog_pageHealthSub",
    sub: "ตรวจสุขภาพ วัคซีน ตรวจแล็บ กายภาพบำบัด และบริการดูแลสุขภาพจากคลินิกที่ไว้ใจได้",
  },
  beauty: {
    titleKey: "catalog_pageBeautyTitle",
    title: "บริการด้านความงาม",
    subKey: "catalog_pageBeautySub",
    sub: "ฟิลเลอร์ โบท็อกซ์ ยกกระชับ ดูแลผิวพรรณ และศัลยกรรมความงามจากคลินิกที่เข้าร่วม",
  },
};

const BEAUTY_CONCERNS = [
  { id: 6, key: "beauty_concern_botox", fallback: "ลดริ้วรอย · โบท็อกซ์" },
  { id: 7, key: "beauty_concern_lift", fallback: "ยกกระชับใบหน้า" },
  { id: 5, key: "beauty_concern_filler", fallback: "เติมเต็ม · ฟิลเลอร์" },
  { id: 8, key: "beauty_concern_skin", fallback: "ดูแลผิวพรรณ · เลเซอร์" },
  { id: 17, key: "beauty_concern_dental", fallback: "ทันตกรรม" },
];

function Breadcrumbs({ homeLabel, currentLabel }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("breadcrumb_label", "เส้นทางนำทาง")} className="mb-3 hidden text-sm text-ink-500 sm:block">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <a href="/" className="hover:text-brand-600">
            {homeLabel}
          </a>
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true">/</span>
          <span className="text-ink-700">{currentLabel}</span>
        </li>
      </ol>
    </nav>
  );
}

/** ส่วนเลือกหมวดหมู่สำหรับหน้า /service (สลับแท็บ ทั้งหมด / สุขภาพ / ความงาม + การ์ดแบบหน้าหลัก) */
function CompactGroupExplorer({ groups, activeGroup, onSelect, onClear }) {
  const { t } = useTranslation();
  const [scope, setScope] = useState("all");

  const visible = useMemo(() => {
    if (scope === "health") return groups.health;
    if (scope === "beauty") return groups.beauty;
    return groups.all;
  }, [groups, scope]);

  const scopeTabs = [
    { id: "all", label: t("catalog_all", "ทั้งหมด"), count: groups.all.length },
    { id: "health", label: t("catalog_scope_health", "สุขภาพ"), count: groups.health.length },
    { id: "beauty", label: t("catalog_scope_beauty", "ความงาม"), count: groups.beauty.length },
  ];

  return (
    <section aria-labelledby="catalog-groups-title">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="catalog-groups-title" className="text-base font-semibold text-ink-900 sm:text-lg">
            {t("catalog_browseByGroup", "เลือกตามหมวดหมู่")}
          </h2>
          <div className="flex items-center gap-1 rounded-full bg-slate-100 p-0.5" role="tablist">
            {scopeTabs.map((tab) => {
              const active = scope === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setScope(tab.id)}
                  className={cx(
                    "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors",
                    active ? "bg-white text-brand-700 shadow-xs" : "text-ink-500 hover:text-ink-900"
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="tabular-nums opacity-70">{tab.count}</span>
                </button>
              );
            })}
          </div>
        </div>
        {activeGroup ? (
          <button type="button" onClick={onClear} className="text-sm font-medium text-brand-700 hover:underline">
            {t("catalog_showAllGroups", "แสดงทุกหมวด")}
          </button>
        ) : null}
      </div>

      <ServiceBlogs data={visible} activeId={activeGroup} onClick={onSelect} />
    </section>
  );
}

/** Hero + 7 การ์ดแนวนอนสไตล์การแพทย์สำหรับหน้า /health (คุมโทน brand เข้มสุขุม) */
function HealthTopSection({ title, subtitle, tiles, activeGroup, onSelect, onClear }) {
  const { t } = useTranslation();
  const badges = [
    { icon: FlaskConical, text: t("health_trust_lab", "ดูผลแล็บออนไลน์ได้ในบัญชี") },
    { icon: FileBadge, text: t("health_trust_cert", "เก็บใบรับรองแพทย์และผลเอกซเรย์") },
    { icon: ShieldCheck, text: t("health_trust_clinic", "คลินิกและแพทย์ได้มาตรฐาน") },
  ];

  return (
    <div className="space-y-3 sm:space-y-7">
      <div>
        <Breadcrumbs homeLabel={t("catalog_home", "หน้าแรก")} currentLabel={title} />
        <div className="relative overflow-hidden rounded-card bg-linear-to-r from-brand-500 to-brand-400 px-4 py-3.5 text-white shadow-[var(--shadow-card)] sm:p-7">
          <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-16 left-1/3 h-44 w-44 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col gap-2 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 max-w-2xl space-y-1.5 sm:space-y-3">
              <span className="hidden items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white ring-1 ring-inset ring-white/30 backdrop-blur-xs sm:inline-flex">
                <Stethoscope className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                {t("health_hero_eyebrow", "คลินิกและบริการทางการแพทย์")}
              </span>
              <div className="flex items-center justify-between gap-2.5 sm:block">
                <h1 className="truncate text-lg font-semibold text-white sm:text-3xl">{title}</h1>
                <Button
                  variant="secondary"
                  size="sm"
                  href="/profile/labresult"
                  className="shrink-0 border-white/60 bg-white px-3 text-xs text-brand-700 hover:bg-brand-50 sm:hidden"
                >
                  <FlaskConical className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                  {t("health_hero_my_records_short", "ผลตรวจของฉัน")}
                </Button>
              </div>
              <p className="line-clamp-2 text-xs leading-relaxed text-white/90 sm:line-clamp-none sm:text-base">{subtitle}</p>
              <div className="hidden flex-wrap gap-2 pt-1 sm:flex">
                {badges.map(({ icon: Icon, text }) => (
                  <span
                    key={text}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-brand-700 shadow-xs"
                  >
                    <Icon className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                    {text}
                  </span>
                ))}
              </div>
            </div>
            <div className="hidden shrink-0 flex-wrap gap-2 sm:flex">
              <Button variant="secondary" href="/profile/labresult" className="border-white/60 bg-white text-brand-700 hover:bg-brand-50">
                <FlaskConical className="h-4 w-4 text-brand-600" aria-hidden="true" />
                {t("health_hero_my_records", "ประวัติผลตรวจของฉัน")}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <section className="hidden sm:block" aria-labelledby="catalog-groups-title">
        <div className="mb-3.5 flex items-end justify-between gap-3">
          <h2 id="catalog-groups-title" className="text-base font-semibold text-ink-900 sm:text-lg">
            {t("health_categories_title", "เลือกบริการตามหมวดสุขภาพ")}
          </h2>
          {activeGroup ? (
            <button type="button" onClick={onClear} className="text-sm font-medium text-brand-700 hover:underline">
              {t("catalog_showAllGroups", "แสดงทุกหมวด")}
            </button>
          ) : null}
        </div>
        <ServiceBlogs data={tiles} activeId={activeGroup} onClick={onSelect} tone="health" />
      </section>
    </div>
  );
}

/** Hero + Concern Chips + การ์ดหมวดความงามสำหรับหน้า /wellness (คุมโทน brand สว่างสดใส) */
function BeautyTopSection({ title, subtitle, tiles, activeGroup, onSelect, onClear }) {
  const { t } = useTranslation();

  return (
    <div className="space-y-3 sm:space-y-7">
      <div>
        <Breadcrumbs homeLabel={t("catalog_home", "หน้าแรก")} currentLabel={title} />
        <div className="relative overflow-hidden rounded-card bg-linear-to-r from-brand-500 to-brand-400 px-4 py-3.5 text-white shadow-[var(--shadow-card)] sm:p-7">
          <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-16 left-1/3 h-44 w-44 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col gap-2 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 max-w-2xl space-y-1.5 sm:space-y-3">
              <span className="hidden items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white ring-1 ring-inset ring-white/30 backdrop-blur-xs sm:inline-flex">
                <Sparkles className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
                {t("beauty_hero_eyebrow", "คลินิกความงามและเวลเนส")}
              </span>
              <div className="flex items-center justify-between gap-2.5 sm:block">
                <h1 className="truncate text-lg font-semibold text-white sm:text-3xl">{title}</h1>
                <Button
                  variant="secondary"
                  size="sm"
                  href="/review"
                  className="shrink-0 border-white/60 bg-white px-3 text-xs text-brand-700 hover:bg-brand-50 sm:hidden"
                >
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {t("nav_reviews", "รีวิว")}
                </Button>
              </div>
              <p className="line-clamp-2 text-xs leading-relaxed text-white/90 sm:line-clamp-none sm:text-base">{subtitle}</p>
              <div className="hidden flex-wrap items-center gap-2 pt-1 sm:flex">
                <span className="text-xs font-semibold text-white">{t("beauty_quick_concern", "ยอดนิยม:")}</span>
                {BEAUTY_CONCERNS.map((c) => {
                  const active = Number(activeGroup) === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelect({ id: c.id })}
                      className={cx(
                        "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-all shadow-xs",
                        active
                          ? "bg-brand-600 font-semibold text-white ring-1 ring-inset ring-white/30"
                          : "bg-white text-brand-700 hover:bg-brand-50"
                      )}
                    >
                      {active ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
                      {t(c.key, c.fallback)}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="hidden shrink-0 flex-wrap gap-2 sm:flex">
              <Button variant="secondary" href="/review" className="border-white/60 bg-white text-brand-700 hover:bg-brand-50">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                {t("beauty_hero_reviews", "อ่านรีวิวจากผู้ใช้จริง")}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <section className="hidden sm:block" aria-labelledby="catalog-groups-title">
        <div className="mb-3.5 flex items-end justify-between gap-3">
          <h2 id="catalog-groups-title" className="text-base font-semibold text-ink-900 sm:text-lg">
            {t("beauty_categories_title", "หมวดหมู่ความงามและเวลเนส")}
          </h2>
          {activeGroup ? (
            <button type="button" onClick={onClear} className="text-sm font-medium text-brand-700 hover:underline">
              {t("catalog_showAllGroups", "แสดงทุกหมวด")}
            </button>
          ) : null}
        </div>
        <ServiceBlogs data={tiles} activeId={activeGroup} onClick={onSelect} tone="beauty" />
      </section>
    </div>
  );
}

const CatalogLanding = ({ variant = "all" }) => {
  const { t, i18n } = useTranslation();
  const v = VARIANTS[variant] || VARIANTS.all;
  const groups = useServiceGroups(i18n.language);
  const [activeGroup, setActiveGroup] = useState(undefined);
  const groupIds = variant === "health" ? HEALTH_GROUP_IDS : variant === "beauty" ? BEAUTY_GROUP_IDS : undefined;
  const title = t(v.titleKey, v.title);
  const subtitle = t(v.subKey, v.sub);

  const tiles = useMemo(
    () => (variant === "health" ? groups.health : variant === "beauty" ? groups.beauty : groups.all),
    [groups, variant]
  );

  // อัปเดต title ของแท็บตามหมวดที่เลือก (หน้า astro เป็น static อ่าน query ไม่ได้)
  const onFiltersChange = (filters) => {
    setActiveGroup(filters?.group);
    const g = groups.all.find((x) => x.id === filters?.group);
    document.title = `${g ? g.name : title} | envyz.me`;
  };

  useEffect(() => {
    setActiveGroup(readUrlFilters().group);
  }, []);

  const handleTile = (tile) => {
    const cur = readUrlFilters();
    const same = Number(cur.group) === Number(tile.id);
    writeUrlFilters({ ...cur, group: same ? undefined : tile.id, category: undefined, page: 1 });
    window.dispatchEvent(new PopStateEvent("popstate"));
    document.getElementById("catalog-list")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleClearGroup = () => {
    const cur = readUrlFilters();
    writeUrlFilters({ ...cur, group: undefined, category: undefined, page: 1 });
    window.dispatchEvent(new PopStateEvent("popstate"));
  };

  return (
    <Container className="py-3.5 sm:py-8">
      {variant === "health" ? (
        <HealthTopSection
          title={title}
          subtitle={subtitle}
          tiles={tiles}
          activeGroup={activeGroup}
          onSelect={handleTile}
          onClear={handleClearGroup}
        />
      ) : variant === "beauty" ? (
        <BeautyTopSection
          title={title}
          subtitle={subtitle}
          tiles={tiles}
          activeGroup={activeGroup}
          onSelect={handleTile}
          onClear={handleClearGroup}
        />
      ) : (
        <div className="space-y-3 sm:space-y-7">
          <div>
            <Breadcrumbs homeLabel={t("catalog_home", "หน้าแรก")} currentLabel={title} />
            <div className="relative overflow-hidden rounded-card bg-linear-to-r from-brand-500 to-brand-400 px-4 py-3.5 text-white shadow-[var(--shadow-card)] sm:px-8 sm:py-8">
              <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute -bottom-16 left-1/3 h-44 w-44 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
              <div className="relative flex flex-col gap-2 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 max-w-2xl space-y-1.5 sm:space-y-2.5">
                  <span className="hidden items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white ring-1 ring-inset ring-white/30 backdrop-blur-xs sm:inline-flex">
                    <Sparkles className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
                    {t("nav_services", "บริการ")}
                  </span>
                  <div className="flex items-center justify-between gap-2.5 sm:block">
                    <h1 className="truncate text-lg font-semibold tracking-tight text-white sm:text-3xl">{title}</h1>
                    <Button
                      variant="secondary"
                      size="sm"
                      href="/promotion"
                      className="shrink-0 border-white/60 bg-white px-3 text-xs text-brand-700 hover:bg-brand-50 sm:hidden"
                    >
                      <Tag className="h-3.5 w-3.5 text-coral-500" aria-hidden="true" />
                      {t("Promotion", "โปรโมชัน")}
                      <ArrowRight className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                    </Button>
                  </div>
                  <p className="line-clamp-2 text-xs leading-relaxed text-white/90 sm:line-clamp-none sm:text-base">{subtitle}</p>
                </div>
                <div className="hidden shrink-0 flex-wrap gap-2 sm:flex">
                  <Button variant="secondary" href="/promotion" className="border-white/60 bg-white text-brand-700 hover:bg-brand-50">
                    <Tag className="h-4 w-4 text-coral-500" aria-hidden="true" />
                    {t("promo_page_title", "โปรโมชันและดีลพิเศษ")}
                    <ArrowRight className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
          <div className="hidden sm:block">
            <CompactGroupExplorer
              groups={groups}
              activeGroup={activeGroup}
              onSelect={handleTile}
              onClear={handleClearGroup}
            />
          </div>
        </div>
      )}

      <section id="catalog-list" className="mt-4 scroll-mt-28 sm:mt-8" aria-label={t("catalog_serviceList", "รายการบริการ")}>
        <CatalogProductList
          groupIds={groupIds}
          onFiltersChange={onFiltersChange}
          layout="sidebar"
          defaultSort={variant === "beauty" ? "rating" : "newest"}
          hideGroup
          fallbackNotice={
            variant === "health"
              ? t("health_fallback_notice", "ขณะนี้คลินิกกำลังทยอยเพิ่มบริการในหมวดสุขภาพ — แสดงบริการทั้งหมดที่มีให้จองอยู่ในขณะนี้แทน")
              : ""
          }
        />
      </section>
    </Container>
  );
};

export { HEALTH_GROUP_IDS, BEAUTY_GROUP_IDS };
export default CatalogLanding;
