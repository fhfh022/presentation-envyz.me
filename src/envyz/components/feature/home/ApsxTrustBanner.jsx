// ApsxTrustBanner.jsx — Dark-Teal Contrast Break ชูจุดแข็งการเชื่อมตรง APSX ที่คู่แข่งทำไม่ได้
import React from "react";
import { useTranslation } from "react-i18next";
import { CalendarCheck, FileCheck2, FlaskConical, Layers, ArrowRight, ShieldCheck } from "lucide-react";
import { Container, Section } from "@/components/ui";

export default function ApsxTrustBanner() {
  const { t } = useTranslation();
  const pillars = [
    { icon: CalendarCheck, title: t("apsx_p1_t", "นัดหมาย Real-time"), desc: t("apsx_p1_d", "เลือกแพทย์และช่วงเวลาที่ว่างจริงจากตารางคลินิก ไม่ต้องรอแอดมินคอนเฟิร์มซ้ำ") },
    { icon: FlaskConical, title: t("apsx_p2_t", "ผลแล็บ & เอกซเรย์"), desc: t("apsx_p2_d", "ดูผลตรวจสุขภาพย้อนหลังและค่าอ้างอิงเทียบปีต่อปีได้ทันทีในโปรไฟล์") },
    { icon: FileCheck2, title: t("apsx_p3_t", "ใบรับรองแพทย์ดิจิทัล"), desc: t("apsx_p3_d", "จัดเก็บใบรับรองแพทย์และใบเสร็จอิเล็กทรอนิกส์ไว้เบิกประกันสะดวก") },
    { icon: Layers, title: t("apsx_p4_t", "ติดตามคอร์สคงเหลือ"), desc: t("apsx_p4_d", "เช็กจำนวนครั้งคงเหลือของทุกคอร์สและกดจองครั้งถัดไปได้ในคลิกเดียว") },
  ];

  return (
    <Section>
      <Container>
        <div className="surface-dark-trust relative overflow-hidden rounded-card px-6 py-8 text-white shadow-card sm:px-10 sm:py-11">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-brand-400/15 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-brand-300/15 blur-3xl" aria-hidden="true" />

          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-200 ring-1 ring-white/20">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {t("apsx_eyebrow", "เชื่อมต่อระบบคลินิก APSX โดยตรง")}
              </span>
              <h2 className="mt-2.5 text-2xl font-semibold leading-tight sm:text-3xl">
                {t("apsx_title", "มากกว่าเว็บขายดีล — ดูแลครบตั้งแต่จองคิวจนถึงผลตรวจสุขภาพ")}
              </h2>
            </div>
            <a
              href="/profile"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-ink-900 shadow-sm transition hover:bg-brand-50"
            >
              {t("apsx_cta", "เปิดศูนย์สุขภาพส่วนตัว")}
              <ArrowRight className="h-4 w-4 text-brand-600" aria-hidden="true" />
            </a>
          </div>

          <ul className="relative mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {pillars.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="rounded-2xl border border-white/15 bg-white/8 p-4 backdrop-blur-xs">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-400/20 text-brand-200">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-base font-semibold text-white">{title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-200/90">{desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </Section>
  );
}
