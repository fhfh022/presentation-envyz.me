// โครงหน้าเข้าสู่ระบบ/สมัคร/ลืมรหัสผ่าน (2026-10-12)
// เดสก์ท็อป = การ์ดแบ่งสองฝั่ง (ภาพแบรนด์ + จุดเด่น ซ้าย · ฟอร์มขวา) · มือถือ = การ์ดฟอร์มกึ่งกลาง
// + ช่องกรอกที่ใช้ร่วมกัน (AuthField · PasswordInput · OtpInputs · AuthDivider · LegalNote)
import React from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { CalendarCheck, ShieldCheck, Wallet, AlertCircle } from "lucide-react";
import { cx, fieldClass, OtpField, PasswordField } from "@/components/ui";

export const inputClass = (hasError) => fieldClass({ error: Boolean(hasError), size: "lg" });

export function AuthShell({ title, subtitle, children, footer }) {
  const { t } = useTranslation();
  const points = [
    { icon: CalendarCheck, text: t("auth_value_book", "จองคอร์สและนัดคลินิกออนไลน์ได้ในไม่กี่ขั้นตอน") },
    { icon: Wallet, text: t("auth_value_pay", "ชำระผ่าน PromptPay หรือกระเป๋าเงิน envyz อย่างปลอดภัย") },
    { icon: ShieldCheck, text: t("auth_value_records", "ดูคอร์สคงเหลือ ผลตรวจ และใบเสร็จได้ในที่เดียว") },
  ];

  return (
    <div className="container-page py-8 sm:py-12">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-card bg-white shadow-[var(--shadow-card)] ring-1 ring-ink-900/5 lg:grid-cols-[1fr_1.05fr]">
        {/* ฝั่งแบรนด์ — แสดงเฉพาะจอใหญ่ */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink-900 p-10 text-white lg:flex">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/25 blur-3xl" aria-hidden="true" />
          <div className="relative">
            <a href="/" className="inline-flex items-center gap-2 text-lg font-semibold tracking-wide">
              envyz<span className="text-brand-400">.me</span>
            </a>
            <p className="mt-1 text-sm text-white/60">{t("auth_brand_tagline", "รวมคลินิกความงามและสุขภาพ จองและชำระออนไลน์")}</p>
          </div>
          <img
            src="/images/login/login-1.webp"
            alt={t("auth_brand_image_alt", "envyz.me ศูนย์รวมคอร์สสุขภาพและความงามออนไลน์")}
            className="relative my-6 min-h-0 w-full flex-1 object-contain"
            loading="lazy"
          />
          <ul className="relative space-y-3">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm text-white/85">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-500/20 text-brand-300">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="pt-1.5">{text}</span>
              </li>
            ))}
          </ul>
        </aside>

        {/* ฝั่งฟอร์ม */}
        <div className="flex flex-col justify-center px-5 py-8 sm:px-10 sm:py-12">
          <div className="mx-auto w-full max-w-md">
            <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
              <a href="/" className="mb-4 inline-flex sm:mb-6" aria-label="envyz.me">
                <img src="/images/Group.png" alt="envyz.me" className="h-12 w-12 object-contain sm:h-14 sm:w-14" />
              </a>
              <h1 className="text-2xl font-semibold text-ink-900 sm:text-3xl">{title}</h1>
              {subtitle && <p className="mt-2 max-w-[34ch] text-sm text-ink-500 lg:max-w-none">{subtitle}</p>}
            </div>
            <div className="mt-6 sm:mt-7">{children}</div>
            {footer && <div className="mt-6">{footer}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

/** ช่องกรอก + label + ข้อความผิดพลาดใต้ช่อง */
export function AuthField({ id, label, error, hint, children }) {
  return (
    <div className="mb-4">
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-700">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p id={id ? `${id}-error` : undefined} className="mt-1.5 flex items-center gap-1 text-xs text-red-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-ink-500">{hint}</p>
      )}
    </div>
  );
}

/** ช่องรหัสผ่านพร้อมปุ่มแสดง/ซ่อน */
export function PasswordInput({ id, error, className, ...rest }) {
  return <PasswordField id={id} error={Boolean(error)} size="lg" className={className} {...rest} />;
}

/** ช่อง OTP 6 หลัก — รองรับวางรหัสทั้งชุด */
export function OtpInputs({ value, onChange, inputRefs, onComplete, disabled, error = false }) {
  return (
    <OtpField
      length={Array.isArray(value) ? value.length : 6}
      value={value}
      onChange={onChange}
      inputRefs={inputRefs}
      onComplete={onComplete}
      disabled={disabled}
      error={error}
      size="lg"
      className="justify-between"
    />
  );
}

export function AuthDivider({ children }) {
  return (
    <div className="my-6 flex items-center gap-3 text-xs text-ink-500 peer-empty:hidden">
      <span className="h-px flex-1 bg-ink-300/70" />
      <span>{children}</span>
      <span className="h-px flex-1 bg-ink-300/70" />
    </div>
  );
}

export function FormError({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="mb-4 flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

/** หมายเหตุข้อกำหนด/นโยบาย ท้ายฟอร์ม */
export function LegalNote({ action = "register" }) {
  const { t } = useTranslation();
  return (
    <p className="text-center text-xs leading-relaxed text-ink-500">
      {action === "login"
        ? t("auth_legal_prefix_login", "การเข้าสู่ระบบถือว่าคุณยอมรับ")
        : t("auth_legal_prefix", "การสมัครถือว่าคุณยอมรับ")}{" "}
      <a href="/terms" className="font-medium text-brand-700 hover:underline">
        {t("auth_legal_terms", "ข้อกำหนดการใช้งาน")}
      </a>{" "}
      {t("auth_legal_and", "และ")}{" "}
      <a href="/privacy-policy" className="font-medium text-brand-700 hover:underline">
        {t("auth_legal_privacy", "นโยบายความเป็นส่วนตัว")}
      </a>
    </p>
  );
}
