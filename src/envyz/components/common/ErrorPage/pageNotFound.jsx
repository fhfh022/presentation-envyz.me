// หน้า "ไม่พบหน้าที่ต้องการ" (404) — ใช้ทั้งหน้าเต็มและฝังในหน้าที่โหลดข้อมูลไม่เจอ (เช่น บริการถูกลบ)
// title/description ส่งมาแทนข้อความตั้งต้นได้
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { Home, ArrowLeft, LayoutGrid, Sparkles, HeartPulse, Tag, CircleHelp, SearchX } from "lucide-react";

const QUICK_LINKS = [
  { href: "/service", labelKey: "notfound_link_service", label: "ค้นหาบริการ", descKey: "notfound_link_service_desc", desc: "ดูบริการจากคลินิกทั้งหมด", icon: LayoutGrid },
  { href: "/wellness", labelKey: "notfound_link_beauty", label: "ความงาม", descKey: "notfound_link_beauty_desc", desc: "ผิวพรรณ ฟิลเลอร์ โบท็อกซ์", icon: Sparkles },
  { href: "/health", labelKey: "notfound_link_health", label: "สุขภาพ", descKey: "notfound_link_health_desc", desc: "ตรวจสุขภาพ แล็บ กายภาพ", icon: HeartPulse },
  { href: "/promotion", labelKey: "notfound_link_promotion", label: "โปรโมชัน", descKey: "notfound_link_promotion_desc", desc: "ข้อเสนอพิเศษจากคลินิก", icon: Tag },
];

export default function PageNotFound({ title, description }) {
  const { t } = useTranslation();
  const heading = title ?? t("notfound_title", "ไม่พบหน้าที่คุณต้องการ");
  const detail = description ?? t("notfound_description", "ลิงก์อาจไม่ถูกต้อง หรือหน้านี้ถูกย้าย/ลบไปแล้ว ลองค้นหาบริการหรือเลือกจากเมนูด้านล่าง");
  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) window.history.back();
    else window.location.href = "/";
  };

  return (
    <section className="container-page py-14 sm:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <SearchX className="h-8 w-8" aria-hidden="true" />
        </span>
        <p className="text-sm font-semibold tracking-widest text-brand-600">404</p>
        <h1 className="mt-2 text-2xl font-semibold text-ink-900 sm:text-3xl">{heading}</h1>
        <p className="mx-auto mt-3 max-w-lg text-ink-500">{detail}</p>

        <form action="/service" method="get" role="search" className="mx-auto mt-7 flex max-w-md gap-2">
          <label htmlFor="notfound-search" className="sr-only">
            {t("notfound_search_label", "ค้นหาบริการ")}
          </label>
          <input
            id="notfound-search"
            name="q"
            type="search"
            placeholder={t("notfound_search_placeholder", "ค้นหาบริการ คลินิก หรือโปรโมชัน")}
            className="h-11 min-w-0 flex-1 rounded-full border border-slate-200 bg-white px-5 text-sm text-ink-900 placeholder:text-ink-500 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100"
          />
          <button type="submit" className="h-11 shrink-0 rounded-full bg-brand-500 px-5 text-sm font-medium text-white hover:bg-brand-600">
            {t("notfound_search_button", "ค้นหา")}
          </button>
        </form>

        <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
          <a
            href="/"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-ink-300 bg-white px-5 text-sm font-medium text-ink-900 hover:border-brand-400 hover:text-brand-700"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            {t("notfound_go_home", "กลับหน้าแรก")}
          </a>
          <button
            type="button"
            onClick={goBack}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium text-ink-700 hover:bg-ink-900/5"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("notfound_go_back", "ย้อนกลับ")}
          </button>
        </div>
      </div>

      <ul className="mx-auto mt-12 grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_LINKS.map(({ href, labelKey, label, descKey, desc, icon: Icon }) => (
          <li key={href}>
            <a href={href} className="card card-hover flex h-full items-start gap-3 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-ink-900">{t(labelKey, label)}</span>
                <span className="mt-0.5 block text-xs text-ink-500">{t(descKey, desc)}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>

      <p className="mt-10 text-center text-sm text-ink-500">
        <CircleHelp className="mr-1 inline h-4 w-4 align-[-3px]" aria-hidden="true" />
        {t("notfound_need_help", "ต้องการความช่วยเหลือ?")}{" "}
        <a href="/contact" className="font-medium text-brand-700 hover:underline">
          {t("notfound_contact_us", "ติดต่อเรา")}
        </a>{" "}
        {t("notfound_or_see", "หรือดู")}{" "}
        <a href="/faq" className="font-medium text-brand-700 hover:underline">
          {t("notfound_faq", "คำถามที่พบบ่อย")}
        </a>
      </p>
    </section>
  );
}
