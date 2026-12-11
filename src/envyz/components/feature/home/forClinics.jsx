// forClinics.jsx — ชวนคลินิกเข้าร่วม (ลิงก์ไป www.apsth.com / LINE @apsth) — แสดงเสมอ (2026-10-12)
import React from "react";
import { useTranslation } from "react-i18next";
import { Stethoscope, ArrowUpRight, MessageCircle } from "lucide-react";
import { Container, Section } from "@/components/ui";

const BTN = "inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-medium transition-colors";

const ForClinics = () => {
  const { t } = useTranslation();
  return (
    <Section className="pt-6 sm:pt-3">
      <Container>
        <div className="relative overflow-hidden rounded-card bg-linear-to-br from-brand-600 to-brand-800 px-6 py-10 text-white sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
          <div className="relative grid items-center gap-6 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="inline-flex items-center gap-2 text-sm font-medium text-brand-100">
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
                {t("home_clinicEyebrow", "สำหรับคลินิก")}
              </p>
              <h2 className="mt-2 text-2xl font-semibold leading-tight sm:text-3xl">
                {t("home_clinicTitle", "เปิดรับจองคิวออนไลน์กับ envyz.me")}
              </h2>
              <p className="mt-3 max-w-2xl text-brand-50/90">
                {t(
                  "home_clinicSub",
                  "คลินิกที่ใช้ระบบ APSX ของ APSTH สามารถนำบริการขึ้นแสดงบน envyz.me ให้ลูกค้าค้นหา จองคิว และชำระเงินออนไลน์ได้ สนใจเข้าร่วมติดต่อทีมงานได้เลย"
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href="https://www.apsth.com" target="_blank" rel="noopener noreferrer" className={`${BTN} bg-white text-brand-800 hover:bg-brand-50`}>
                {t("home_clinicCta", "ดูรายละเอียดที่ apsth.com")}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a href="https://line.me/R/ti/p/@apsth" target="_blank" rel="noopener noreferrer" className={`${BTN} text-white ring-1 ring-white/40 hover:bg-white/10`}>
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                LINE @apsth
              </a>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
};

export default ForClinics;
