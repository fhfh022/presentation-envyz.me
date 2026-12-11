// howItWorks.jsx — ขั้นตอนใช้งาน 3 ขั้น (ค้นหา → จอง/ชำระ → เข้ารับบริการ) — แสดงเสมอ (2026-10-12)
import React from "react";
import { useTranslation } from "react-i18next";
import { Search, CreditCard, Building2 } from "lucide-react";
import { Container, Section, SectionHeader } from "@/components/ui";

const HowItWorks = () => {
  const { t } = useTranslation();
  const steps = [
    { icon: Search, title: t("home_step1", "ค้นหาบริการ"), desc: t("home_step1Desc", "เลือกตามหมวดหมู่หรือพิมพ์ค้นหา เปรียบเทียบราคา รายละเอียด และรีวิวจากผู้ใช้บริการจริง") },
    { icon: CreditCard, title: t("home_step2", "จองคิวและชำระเงิน"), desc: t("home_step2Desc", "เลือกวันและเวลาที่สะดวก แล้วชำระเงินออนไลน์ผ่านระบบได้อย่างปลอดภัย") },
    { icon: Building2, title: t("home_step3", "เข้ารับบริการที่คลินิก"), desc: t("home_step3Desc", "ไปตามนัดที่คลินิก ดูนัดหมาย คอร์สคงเหลือ และประวัติการรักษาได้ในบัญชีของคุณ") },
  ];
  return (
    <Section>
      <Container>
        <SectionHeader
          align="center"
          eyebrow={t("home_howEyebrow", "ใช้งานง่าย")}
          title={t("home_howTitle", "จองบริการได้ใน 3 ขั้นตอน")}
        />
        <ol className="grid gap-4 md:grid-cols-3 md:gap-5">
          {steps.map(({ icon: Icon, title, desc }, i) => (
            <li key={title} className="card relative p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-sm shadow-brand-500/30">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold text-brand-600">
                  {t("home_stepLabel", "ขั้นตอนที่ {{n}}", { n: i + 1 })}
                </span>
              </div>
              <h3 className="mt-4 text-lg font-semibold text-ink-900">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{desc}</p>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
};

export default HowItWorks;
