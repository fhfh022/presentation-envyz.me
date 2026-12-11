// healthBlog.jsx — ไทล์หมวดหมู่บริการหน้าแรก (สุขภาพ + ความงาม) — 2026-10-12
// แสดงจากรายการคงที่ (types/group.js) เสมอ ไม่รอ API · GET /envyz/groups ใช้แค่เติมจำนวนบริการ/ชื่อจริง
// กลุ่มที่ API มีเพิ่มนอกรายการคงที่ แสดงในส่วน "บริการอื่น ๆ"
import React from "react";
import { useTranslation } from "react-i18next";
import { HeartPulse, Sparkles, LayoutGrid, ArrowRight } from "lucide-react";
import { Container, Section, cx } from "@/components/ui";
import ServiceBlogs from "@/components/common/Ui/serviceBlogs";
import { useServiceGroups, groupHref } from "@/components/feature/service/catalogGroups";

const TONES = {
  health: {
    card: "border-brand-100/80 bg-linear-to-b from-brand-50/40 via-white to-white",
    icon: "bg-brand-500 text-white shadow-sm shadow-brand-500/25",
    link: "text-brand-600 hover:text-brand-700",
  },
  beauty: {
    card: "border-brand-100/80 bg-linear-to-b from-brand-50/40 via-white to-white",
    icon: "bg-brand-500 text-white shadow-sm shadow-brand-500/25",
    link: "text-brand-600 hover:text-brand-700",
  },
  brand: {
    card: "",
    icon: "bg-brand-500 text-white shadow-sm shadow-brand-500/30",
    link: "text-brand-700",
  },
};

const Block = ({ icon: Icon, title, subtitle, href, viewAll, tiles, tone = "brand" }) => {
  const th = TONES[tone] || TONES.brand;
  return (
    <div className={cx("card p-5 sm:p-6", th.card)}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl", th.icon)}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-lg font-semibold text-ink-900 sm:text-xl">{title}</h3>
            {subtitle && <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p>}
          </div>
        </div>
        {href && (
          <a href={href} className={cx("inline-flex shrink-0 items-center gap-1 text-sm font-medium hover:underline", th.link)}>
            {viewAll}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        )}
      </div>
      <ServiceBlogs data={tiles} hrefFor={groupHref} tone={tone} />
    </div>
  );
};

const HealthBlog = () => {
  const { t, i18n } = useTranslation();
  const groups = useServiceGroups(i18n.language);
  const viewAll = t("home_viewAll", "ดูทั้งหมด");

  return (
    <Section id="categories" className="pt-4 sm:pt-6">
      <Container>
        <div className="mb-5 text-center">
          <p className="mb-2 inline-flex items-center rounded-full bg-brand-50 px-3 py-0.5 text-xs font-semibold tracking-wide text-brand-700 ring-1 ring-inset ring-brand-200/80">
            {t("home_catEyebrow", "หมวดหมู่บริการ")}
          </p>
          <h2 className="text-2xl font-semibold text-ink-900 sm:text-3xl">{t("home_catTitle", "เลือกบริการที่ใช่สำหรับคุณ")}</h2>
          <p className="mx-auto mt-1.5 max-w-2xl text-sm text-ink-500 sm:text-base">
            {t("home_catSub", "รวมบริการด้านสุขภาพและความงามจากคลินิกที่เข้าร่วม แยกหมวดชัดเจน ค้นหาง่าย")}
          </p>
        </div>
        <div className="space-y-5">
          <Block
            tone="health"
            icon={HeartPulse}
            title={t("home_healthTitle", "บริการด้านสุขภาพ")}
            subtitle={t("home_healthSub", "ตรวจสุขภาพ วัคซีน ตรวจแล็บ และการดูแลสุขภาพอย่างครบถ้วน")}
            href="/health"
            viewAll={viewAll}
            tiles={groups.health}
          />
          <Block
            tone="beauty"
            icon={Sparkles}
            title={t("home_beautyTitle", "บริการด้านความงาม")}
            subtitle={t("home_beautySub", "เสริมความงามและความมั่นใจด้วยเทคโนโลยีและผู้เชี่ยวชาญ")}
            href="/wellness"
            viewAll={viewAll}
            tiles={groups.beauty}
          />
          {groups.other.length > 0 && (
            <Block icon={LayoutGrid} title={t("catalog_otherGroups", "บริการอื่น ๆ")} href="/service" viewAll={viewAll} tiles={groups.other} />
          )}
        </div>
      </Container>
    </Section>
  );
};

export default HealthBlog;
