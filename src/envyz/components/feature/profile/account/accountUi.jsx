// accountUi.jsx — ชิ้น UI ที่ใช้ร่วมกันในหน้า "ข้อมูลส่วนตัว" (ProfileDetail + แท็บ) และ "รหัสผ่านและความปลอดภัย"
// redesign 2026-10-12: ช่องกรอก rounded-2xl สูง 44px · ปุ่มทรงเม็ดยาสี brand · export/props เดิมทั้งหมด
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import React from "react";
import { fieldClass, FormField } from "@/components/ui";

export const inputClass = fieldClass();
export const getInputClass = (error = false, opts = {}) =>
  fieldClass({ error: Boolean(error), ...opts });

export const primaryBtn =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-500 px-5 text-sm font-medium text-white shadow-sm shadow-brand-500/30 transition-colors hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50";

export const secondaryBtn =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 text-sm font-medium text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-60";

export const linkBtn =
  "text-sm font-medium text-brand-600 hover:text-brand-700 hover:underline disabled:text-ink-300 disabled:no-underline";

export function SectionHeader({ icon: Icon, title, subtitle, right = null }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        {Icon && (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-ink-900 wrap-break-word">
            {title}
          </h2>
          {subtitle && (
            <p className="text-sm text-ink-500 wrap-break-word">{subtitle}</p>
          )}
        </div>
      </div>
      {right && <div className="shrink-0 sm:self-start">{right}</div>}
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  required = false,
  children,
  hint = null,
  helper = null,
  error = null,
  counter = null,
  className = "",
}) {
  return (
    <FormField
      label={label}
      htmlFor={htmlFor}
      required={required}
      hint={hint}
      helper={helper}
      error={error}
      counter={counter}
      className={className}
    >
      {children}
    </FormField>
  );
}

export function Spinner({ className = "w-5 h-5 border-white" }) {
  return (
    <div
      className={`${className} animate-spin rounded-full border-2 border-t-transparent`}
      aria-hidden="true"
    />
  );
}

export function LoadingBlock() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="h-11 w-full animate-pulse rounded-2xl bg-slate-200/70" />
      <div className="h-11 w-full animate-pulse rounded-2xl bg-slate-200/70" />
      <div className="h-11 w-2/3 animate-pulse rounded-2xl bg-slate-200/70" />
    </div>
  );
}

export function ErrorBlock({ message, onRetry, retryLabel }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
      <span>{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="h-10 shrink-0 font-medium underline"
        >
          {retryLabel || t("profile2_retry", "ลองใหม่")}
        </button>
      )}
    </div>
  );
}
