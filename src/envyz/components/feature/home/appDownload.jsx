// appDownload.jsx — ชวนดาวน์โหลดแอป envyz (Android เปิดแล้ว · iOS เร็ว ๆ นี้) · แสดงเสมอ (2026-10-14)
import React from "react";
import { useTranslation } from "react-i18next";
import { Smartphone, BellRing, CalendarCheck, Wallet } from "lucide-react";
import { Container, Section } from "@/components/ui";
import { PLAY_STORE_URL, APP_STORE_URL } from "@/lib/appLinks";

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 sm:h-7 sm:w-7" aria-hidden="true">
    <path fill="currentColor" d="M3.6 2.3c-.3.2-.5.6-.5 1.1v17.2c0 .5.2.9.5 1.1l9.5-9.7L3.6 2.3zm10.6 8.6 2.7-2.7L5.4 1.7c-.3-.2-.6-.2-.9-.1l9.7 9.3zm0 2.2-9.7 9.3c.3.1.6.1.9-.1l11.5-6.5-2.7-2.7zm5.9-2.6-2.4-1.4-3 3 3 3 2.4-1.4c.7-.4.7-1.4 0-1.8z" />
  </svg>
);
const AppleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 sm:h-7 sm:w-7" aria-hidden="true">
    <path fill="currentColor" d="M16.4 12.6c0-2.5 2-3.7 2.1-3.8-1.2-1.7-3-1.9-3.6-2-1.5-.2-3 .9-3.8.9-.8 0-2-.9-3.3-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.9-1.1-2.9-4.2zM13.9 5.1c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3-1.5z" />
  </svg>
);

export const StoreButtons = ({ className = "" }) => {
  const { t } = useTranslation();
  const base =
    "inline-flex h-13 w-full items-center justify-center gap-2 rounded-2xl px-3 text-left transition-colors sm:h-14 sm:w-auto sm:min-w-[180px] sm:justify-start sm:gap-3 sm:px-4";
  return (
    <div className={`grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3 ${className}`}>
      <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className={`${base} bg-ink-900 text-white hover:bg-black`}
        aria-label={t("app_dl_play_aria", "ดาวน์โหลดแอป envyz บน Google Play")}>
        <PlayIcon />
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[10px] opacity-80 sm:text-[11px]">{t("app_dl_play_kicker", "ดาวน์โหลดได้ที่")}</span>
          <span className="block truncate text-sm font-semibold sm:text-base">Google Play</span>
        </span>
      </a>
      {APP_STORE_URL ? (
        <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className={`${base} bg-ink-900 text-white hover:bg-black`}
          aria-label={t("app_dl_ios_aria", "ดาวน์โหลดแอป envyz บน App Store")}>
          <AppleIcon />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[10px] opacity-80 sm:text-[11px]">{t("app_dl_ios_kicker", "ดาวน์โหลดได้ที่")}</span>
            <span className="block truncate text-sm font-semibold sm:text-base">App Store</span>
          </span>
        </a>
      ) : (
        <span className={`${base} cursor-not-allowed bg-slate-200 text-ink-500`} aria-disabled="true">
          <AppleIcon />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[10px] sm:text-[11px]">{t("app_dl_ios_soon", "เร็ว ๆ นี้บน")}</span>
            <span className="block truncate text-sm font-semibold sm:text-base">App Store</span>
          </span>
        </span>
      )}
    </div>
  );
};

const AppDownload = () => {
  const { t } = useTranslation();
  const points = [
    { icon: CalendarCheck, text: t("app_dl_point_book", "จองคิว เลือกแพทย์ และชำระเงินได้ในไม่กี่ขั้นตอน") },
    { icon: BellRing, text: t("app_dl_point_notify", "แจ้งเตือนก่อนถึงนัดและทุกความเคลื่อนไหวของคำสั่งซื้อ") },
    { icon: Wallet, text: t("app_dl_point_records", "ดูใบเสร็จ ผลแล็บ และคอร์สคงเหลือได้ในที่เดียว") },
  ];
  return (
    <Section className="hidden pb-4 sm:block sm:pb-6">
      <Container>
        <div className="grid items-center gap-8 rounded-card border border-brand-200/80 bg-linear-to-br from-white via-brand-50/50 to-brand-100/45 px-5 py-7 shadow-[var(--shadow-card)] sm:px-10 sm:py-10 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-200/80">
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              {t("app_dl_eyebrow", "แอป envyz")}
            </p>
            <h2 className="mt-2.5 text-2xl font-semibold leading-tight text-ink-900 sm:text-3xl">
              {t("app_dl_title", "จองคลินิกได้สะดวกกว่าเดิมบนแอป envyz")}
            </h2>
            <ul className="mt-5 space-y-3">
              {points.map(({ icon: I, text }) => (
                <li key={text} className="flex items-start gap-3 text-ink-700">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-xs ring-1 ring-brand-100">
                    <I className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="pt-1">{text}</span>
                </li>
              ))}
            </ul>
            <StoreButtons className="mt-6" />
          </div>
          {/* Bespoke CSS Phone Mockup (replaces static icon for stronger visual credibility) */}
          <div className="mx-auto hidden w-64 rounded-[2.25rem] border-[6px] border-ink-900 bg-surface p-3 shadow-2xl shadow-brand-900/20 lg:block" aria-hidden="true">
            <div className="mx-auto mb-2.5 h-1.5 w-14 rounded-full bg-ink-300" />
            <div className="space-y-2.5">
              <div className="rounded-2xl bg-linear-to-br from-brand-500 to-brand-600 p-3 text-white shadow-xs">
                <p className="text-[10px] font-medium text-white/80">นัดหมายถัดไป</p>
                <p className="mt-0.5 text-xs font-semibold">ตรวจสุขภาพประจำปี 18 รายการ</p>
                <p className="mt-1 inline-flex items-center rounded-full bg-white/20 px-2 py-0.5 text-[10px]">
                  พรุ่งนี้ · 10:30 น.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-2xs">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-ink-900">ผลแล็บล่าสุด</span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">พร้อมดูแล้ว</span>
                </div>
                <p className="mt-1 text-[10px] text-ink-500">FBS 92 mg/dL · Vitamin D ปกติ</p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-2xs">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-ink-900">คอร์สคงเหลือ</span>
                  <span className="font-semibold text-brand-700">2 / 3 ครั้ง</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-2/3 rounded-full bg-brand-500" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
};

export default AppDownload;
