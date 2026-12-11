// Herobar — ส่วนหัวหน้าแรก: Marketplace Split Hero + 3-Part Search Capsule + Quick Vertical Shortcuts + Full-Width Banner + Trust Strip
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Search,
  CalendarCheck,
  ShieldCheck,
  Star,
  ArrowRight,
  Tag,
  MapPin,
  Sparkles,
  HeartPulse,
  Smile,
  Building2,
  FlaskConical,
  CreditCard,
} from "lucide-react";
import { Container, Button } from "@/components/ui";
import ImageSlide from "@/components/common/Ui/ImageSlide";
import { useServiceGroups, groupHref } from "@/components/feature/service/catalogGroups";
import { useCatalogRefs } from "@/components/feature/service/catalogShared";

const QUICK_IDS = [1, 5, 6, 8, 17, 14];

const HERO_SHORTCUTS = [
  {
    href: "/health",
    titleKey: "hero_shortcut_health",
    title: "ตรวจสุขภาพ & วัคซีน",
    sub: "ดูผลแล็บออนไลน์ได้",
    Icon: HeartPulse,
    cls: "border-brand-100/90 bg-linear-to-br from-brand-50/75 via-white to-white hover:border-brand-300",
    iconCls: "bg-linear-to-br from-brand-500 to-brand-600 text-white shadow-sm",
  },
  {
    href: "/wellness",
    titleKey: "hero_shortcut_beauty",
    title: "ความงาม & ผิวพรรณ",
    sub: "เทียบราคาและรีวิวจริง",
    Icon: Sparkles,
    cls: "border-brand-100/90 bg-linear-to-br from-brand-50/75 via-white to-white hover:border-brand-300",
    iconCls: "bg-linear-to-br from-brand-500 to-brand-600 text-white shadow-sm",
  },
  {
    href: "/service?group=17",
    titleKey: "hero_shortcut_dental",
    title: "ทันตกรรม",
    sub: "ขูดหินปูน ฟอกสีฟัน จัดฟัน",
    Icon: Smile,
    cls: "border-brand-100/90 bg-linear-to-br from-brand-50/75 via-white to-white hover:border-brand-300",
    iconCls: "bg-linear-to-br from-brand-500 to-brand-600 text-white shadow-sm",
  },
  {
    href: "/clinics",
    titleKey: "hero_shortcut_clinics",
    title: "คลินิกใกล้ฉัน",
    sub: "ดูแผนที่ & ทีมแพทย์",
    Icon: Building2,
    cls: "border-brand-100/90 bg-linear-to-br from-brand-50/75 via-white to-white hover:border-brand-300",
    iconCls: "bg-linear-to-br from-brand-500 to-brand-600 text-white shadow-sm",
  },
];

const Herobar = () => {
  const { t, i18n } = useTranslation();
  const [q, setQ] = useState("");
  const [province, setProvince] = useState("");
  const [mounted, setMounted] = useState(false);
  const groups = useServiceGroups(i18n.language);
  const { provinces } = useCatalogRefs();
  const quick = QUICK_IDS.map((id) => groups.all.find((g) => g.id === id)).filter(Boolean);

  useEffect(() => {
    setMounted(true);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (province) params.set("province", province);
    const qs = params.toString();
    window.location.href = qs ? `/service?${qs}` : "/service";
  };

  const trustPoints = [
    { icon: CalendarCheck, title: t("home_point1", "จองคิวและเลือกแพทย์ Real-time") },
    { icon: FlaskConical, title: t("home_point_apsx", "ดูผลแล็บ/เอกซเรย์และคอร์สคงเหลือ") },
    { icon: Star, title: t("home_point2", "รีวิวจากผู้ใช้บริการจริง") },
    { icon: CreditCard, title: t("home_point_installment", "ผ่อน 0% & สะสมแต้มคลินิก") },
  ];

  return (
    <section className="relative overflow-hidden bg-hero-aura">
      <Container className="relative pb-5 pt-5 sm:pb-7 sm:pt-8 lg:pt-10">
        <div className="grid items-center gap-6 lg:grid-cols-[1.22fr_1fr] lg:gap-9">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-brand-700 shadow-xs ring-1 ring-brand-200/80">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                envyz.me by APSTH
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200/80">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                {t("hero_live_badge", "จองคิวตรงเข้าตารางคลินิก 24 ชม.")}
              </span>
            </div>

            <h1 className="text-2xl font-semibold leading-tight text-ink-900 sm:text-4xl lg:text-[2.65rem]">
              {t("home_heroTitle1", "จองบริการคลินิก")}{" "}
              <span className="text-gradient-brand">{t("home_heroTitle2", "ความงามและสุขภาพ")}</span>{" "}
              {t("home_heroTitle3", "ได้ในที่เดียว")}
            </h1>
            <p className="mt-2.5 max-w-xl text-sm text-ink-700 sm:mt-3 sm:text-base">
              {t("home_heroSub", "ค้นหาบริการ เปรียบเทียบราคาและรีวิว จองคิวและชำระเงินออนไลน์ แล้วไปรับบริการที่คลินิกได้ทันที")}
            </p>

            {/* 3-Part Floating Search Capsule */}
            <form
              onSubmit={submit}
              role="search"
              className="mt-5 flex flex-col gap-2 rounded-3xl bg-white p-2 shadow-card ring-1 ring-brand-200/70 focus-within:ring-2 focus-within:ring-brand-400 sm:flex-row sm:items-center sm:rounded-full"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2 px-2.5">
                <Search className="h-4.5 w-4.5 shrink-0 text-brand-600" aria-hidden="true" />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t("home_searchPlaceholder_v2", "ค้นหาบริการ เช่น ตรวจสุขภาพ ฟิลเลอร์ โบท็อกซ์...")}
                  aria-label={t("home_searchLabel", "ค้นหาบริการ")}
                  className="h-10 min-w-0 flex-1 bg-transparent text-sm text-ink-900 outline-none placeholder:text-ink-500 sm:text-base"
                />
              </div>

              <div className="flex items-center gap-2 border-t border-slate-100 pt-2 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0">
                <label className="flex flex-1 items-center gap-1.5 rounded-full bg-surface px-3 py-2 text-xs text-ink-700 sm:flex-none">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
                  <select
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    aria-label={t("catalog_province", "จังหวัด")}
                    className="max-w-32 bg-transparent font-medium text-ink-900 outline-none"
                  >
                    <option value="">{t("hero_all_provinces", "ทุกพื้นที่")}</option>
                    {mounted &&
                      provinces
                        .map((p) => (typeof p === "string" ? p : p?.province))
                        .filter(Boolean)
                        .map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                  </select>
                </label>

                <Button type="submit" className="shrink-0 px-5">
                  <span>{t("home_search", "ค้นหา")}</span>
                </Button>
              </div>
            </form>

            {quick.length > 0 && (
              <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-ink-500">{t("home_popular", "ยอดนิยม:")}</span>
                {quick.map((g) => (
                  <a
                    key={g.id}
                    href={groupHref(g)}
                    className="inline-flex h-8 items-center rounded-full bg-white/90 px-3 text-xs font-medium text-ink-700 ring-1 ring-slate-200/80 transition-colors hover:bg-brand-50 hover:text-brand-700 hover:ring-brand-200"
                  >
                    {g.name}
                  </a>
                ))}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <Button href="/service" size="md">
                {t("home_ctaBrowse", "ดูบริการทั้งหมด")}
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Button>
              <Button href="/promotion" size="md" variant="secondary">
                <Tag className="h-4 w-4 shrink-0 text-coral-500" aria-hidden="true" />
                {t("home_ctaPromotion", "โปรโมชันพิเศษ")}
              </Button>
              <Button href="/clinics" size="md" variant="outline" className="bg-white/80">
                <Building2 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                {t("home_ctaAllClinics", "ดูคลินิกทั้งหมด")}
              </Button>
            </div>
          </div>

          {/* Right Column: Pastel Vertical Shortcut Bento (HDmall-inspired Visual Entry) */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {HERO_SHORTCUTS.map(({ href, titleKey, title, sub, Icon, cls, iconCls }) => (
              <a
                key={href}
                href={href}
                className={`group flex flex-col justify-between rounded-card border p-3.5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card sm:p-4 ${cls}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${iconCls}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <ArrowRight className="h-4 w-4 text-ink-500 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-700" aria-hidden="true" />
                </div>
                <div className="mt-3">
                  <p className="text-sm font-semibold leading-snug text-ink-900 sm:text-base">{t(titleKey, title)}</p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-ink-500">{sub}</p>
                </div>
              </a>
            ))}
          </div>
        </div>

        <ImageSlide className="mt-6 sm:mt-7" />

        {/* Compact 4-Pillar Trust Strip */}
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {trustPoints.map(({ icon: Icon, title }) => (
            <li
              key={title}
              className="flex items-center gap-2.5 rounded-2xl border border-slate-200/70 bg-white/85 px-3 py-2.5 text-xs font-medium text-ink-700 shadow-2xs backdrop-blur-xs sm:text-sm"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="line-clamp-2 leading-snug">{title}</span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
};

export default Herobar;
