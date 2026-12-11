// envyz design system — คอมโพเนนต์พื้นฐานที่ทุกหน้าใช้ร่วมกัน (2026-10-12)
// โทน: พื้นหลัง surface (#f6f8fa) · การ์ดขาวมุมโค้ง 20px เงาบาง · สีหลัก brand (teal #00AD98) · ตัวอักษร ink
// ใช้ร่วมกับ utility ใน src/styles/global.css: container-page · card · card-hover · text-gradient-brand
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, ChevronDown, Eye, EyeOff } from "lucide-react";

const cx = (...c) => c.filter(Boolean).join(" ");

export function Container({ className, children, as: Tag = "div" }) {
  return <Tag className={cx("container-page", className)}>{children}</Tag>;
}

/** หัวข้อส่วน: eyebrow (ป้ายเม็ดยาสี brand) + title + subtitle + action ทางขวา (บน < sm วาง action คู่ eyebrow แถวบนสุดไม่ซ้อนทับแถบแท็บด้านล่าง) */
export function SectionHeader({ eyebrow, title, subtitle, action, align = "left", className, as: H = "h2" }) {
  const inlineMobileAction = Boolean(action && eyebrow && align !== "center");
  return (
    <div className={cx("mb-4 flex flex-col gap-3 sm:mb-5 sm:flex-row sm:items-end sm:justify-between", align === "center" && "sm:flex-col sm:items-center text-center", className)}>
      <div className={cx("min-w-0", align === "center" && "mx-auto max-w-2xl")}>
        {eyebrow && (
          <div className={cx("mb-2 flex items-center gap-2", inlineMobileAction ? "justify-between sm:block" : align === "center" && "justify-center")}>
            <p className="inline-flex items-center rounded-full bg-brand-50 px-3 py-0.5 text-xs font-semibold tracking-wide text-brand-700 ring-1 ring-inset ring-brand-200/80">
              {eyebrow}
            </p>
            {inlineMobileAction && <div className="shrink-0 sm:hidden">{action}</div>}
          </div>
        )}
        <H className="text-2xl font-semibold leading-tight text-ink-900 sm:text-3xl">{title}</H>
        {subtitle && <p className="mt-1.5 text-sm text-ink-500 sm:text-base">{subtitle}</p>}
      </div>
      {action && <div className={cx("shrink-0", inlineMobileAction && "hidden sm:block")}>{action}</div>}
    </div>
  );
}

export function Section({ className, children, id }) {
  return (
    <section id={id} className={cx("py-6 sm:py-9", className)}>
      {children}
    </section>
  );
}

const BUTTON_VARIANTS = {
  primary: "bg-brand-500 text-white hover:bg-brand-600 shadow-sm shadow-brand-500/30",
  secondary: "border border-brand-200 bg-white text-brand-700 shadow-xs hover:border-brand-300 hover:bg-brand-50",
  outline: "border border-slate-300 bg-white text-ink-900 shadow-xs hover:border-brand-400 hover:text-brand-700",
  ghost: "text-ink-700 hover:bg-ink-900/5",
  danger: "bg-red-500 text-white hover:bg-red-600",
};
const BUTTON_SIZES = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-base",
};

/** ปุ่ม — ส่ง href เพื่อเป็นลิงก์ */
export function Button({ variant = "primary", size = "md", href, className, children, disabled, loading, block, ...rest }) {
  const cls = cx(
    "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50",
    BUTTON_VARIANTS[variant],
    BUTTON_SIZES[size],
    block && "w-full",
    className
  );
  const content = (
    <>
      {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />}
      {children}
    </>
  );
  if (href && !disabled) {
    return (
      <a href={href} className={cls} {...rest}>
        {content}
      </a>
    );
  }
  return (
    <button type="button" className={cls} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  );
}

export function Card({ className, children, hover, as: Tag = "div", ...rest }) {
  return (
    <Tag className={cx("card", hover && "card-hover", className)} {...rest}>
      {children}
    </Tag>
  );
}

const BADGE_TONES = {
  brand: "bg-brand-50 text-brand-700 ring-brand-200",
  gray: "bg-slate-100 text-ink-700 ring-slate-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  blue: "bg-sky-50 text-sky-700 ring-sky-200",
};
export function Badge({ tone = "brand", className, children }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset", BADGE_TONES[tone], className)}>
      {children}
    </span>
  );
}

/** หน้าว่าง/ยังไม่มีข้อมูล — icon คือคอมโพเนนต์ lucide (เช่น Inbox) */
export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cx("flex flex-col items-center justify-center rounded-card border border-dashed border-ink-300 bg-white/60 px-6 py-12 text-center", className)}>
      {Icon && (
        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <Icon className="h-7 w-7" aria-hidden="true" />
        </span>
      )}
      {title && <p className="text-base font-semibold text-ink-900">{title}</p>}
      {description && <p className="mt-1 max-w-md text-sm text-ink-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cx("skeleton-shimmer rounded-xl", className)} aria-hidden="true" />;
}

/** หัวหน้า (page title) สำหรับหน้าย่อย เช่น โปรไฟล์/ตะกร้า/นโยบาย */
export function PageHeader({ title, subtitle, breadcrumbs, action, className }) {
  const { t } = useTranslation();
  return (
    <div className={cx("mb-6", className)}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label={t("breadcrumb_label", "เส้นทางนำทาง")} className="mb-2 text-sm text-ink-500">
          <ol className="flex flex-wrap items-center gap-1.5">
            {breadcrumbs.map((b, i) => (
              <li key={i} className="flex items-center gap-1.5">
                {i > 0 && <span aria-hidden="true">/</span>}
                {b.href ? (
                  <a href={b.href} className="hover:text-brand-600">
                    {b.label}
                  </a>
                ) : (
                  <span className="text-ink-700">{b.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink-900 sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 text-ink-500">{subtitle}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}

/** ราคาไทย — แสดง ฿ + คั่นหลักพัน */
export function Price({ value, className }) {
  const n = Number(value || 0);
  return <span className={cx("font-semibold text-brand-700", className)}>฿{n.toLocaleString("th-TH", { maximumFractionDigits: 2 })}</span>;
}

const FIELD_SIZES = {
  sm: "h-9 px-3 text-sm",
  compact: "h-10 px-3.5 text-sm",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-4 text-sm",
};

/** คลาสมาตรฐานของช่องกรอกทั้งเว็บ (input / select / textarea) */
export function fieldClass({ error = false, size = "md", multiline = false, pill = false, className = "" } = {}) {
  return cx(
    "border bg-white text-ink-900 shadow-xs outline-hidden transition-colors placeholder:text-slate-400",
    pill ? "w-auto rounded-full" : "w-full rounded-2xl",
    multiline ? "h-auto px-4 py-3 text-sm leading-relaxed" : FIELD_SIZES[size] || FIELD_SIZES.md,
    error
      ? "border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
      : "border-slate-200 hover:border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20",
    "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-ink-500 disabled:hover:border-slate-200",
    className
  );
}

/** ช่องกรอกมาตรฐานพร้อม label / error / helper / ตัวนับตัวอักษรชิดขวาคงที่ */
export function FormField({ label, htmlFor, required = false, helper, hint, error, counter, children, className }) {
  const note = helper ?? hint;
  const hasFooter = Boolean(error || note || counter);
  return (
    <div className={cx("space-y-1.5", className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-sm font-medium text-ink-700">
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
      )}
      {children}
      {hasFooter && (
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {error ? (
              <p id={htmlFor ? `${htmlFor}-error` : undefined} className="flex items-start gap-1 text-xs text-red-600">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </p>
            ) : note ? (
              <p className="text-xs text-ink-500">{note}</p>
            ) : null}
          </div>
          {counter ? <p className="ml-auto shrink-0 text-xs tabular-nums text-ink-500">{counter}</p> : null}
        </div>
      )}
    </div>
  );
}

/** ช่องเลือก (<select>) มาตรฐานพร้อมลูกศร custom ที่เว้นระยะเท่ากันทุกเบราว์เซอร์ */
export function SelectField({ error = false, size = "md", pill = false, wrapperClassName = "", className = "", children, ...rest }) {
  return (
    <div className={cx("relative", pill ? "inline-flex items-center" : "w-full", wrapperClassName)}>
      <select
        aria-invalid={error ? true : undefined}
        className={cx(
          fieldClass({ error, size, pill }),
          "appearance-none",
          pill ? "pl-4 pr-9" : "pr-10",
          className
        )}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown
        className={cx(
          "pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500",
          pill ? "right-3" : "right-3.5"
        )}
        aria-hidden="true"
      />
    </div>
  );
}

/** ช่องรหัสผ่านพร้อมปุ่มแสดง/ซ่อนมาตรฐาน (รองรับทั้งควบคุม state เองและส่ง show/onToggle มา) */
export function PasswordField({ id, error = false, size = "md", show, onToggle, className = "", "aria-describedby": ariaDescribedBy, ...rest }) {
  const { t } = useTranslation();
  const [innerShow, setInnerShow] = useState(false);
  const controlled = typeof show === "boolean" && typeof onToggle === "function";
  const visible = controlled ? show : innerShow;
  const toggle = controlled ? onToggle : () => setInnerShow((s) => !s);
  const describedBy = [ariaDescribedBy, error && id ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cx(fieldClass({ error, size }), "pr-11", className)}
        {...rest}
      />
      <button
        type="button"
        onClick={toggle}
        className={cx(
          "absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-ink-900/5 hover:text-ink-900",
          size === "lg" ? "h-10 w-10" : "h-9 w-9"
        )}
        aria-label={visible ? t("auth_hide_password", "ซ่อนรหัสผ่าน") : t("auth_show_password", "แสดงรหัสผ่าน")}
      >
        {visible ? <EyeOff className="h-4.5 w-4.5" aria-hidden="true" /> : <Eye className="h-4.5 w-4.5" aria-hidden="true" />}
      </button>
    </div>
  );
}

/** ช่องกรอกรหัส OTP แยกหลัก (รองรับทั้ง string และ array, วางรหัสทั้งชุด, SMS autofill, ลูกศร/Backspace) */
export function OtpField({
  id,
  length = 6,
  value = "",
  onChange,
  onComplete,
  inputRefs,
  disabled = false,
  error = false,
  size = "md",
  autoFocus = false,
  className = "",
}) {
  const { t } = useTranslation();
  const localRefs = useRef([]);
  const refs = inputRefs || localRefs;
  const isArray = Array.isArray(value);
  const digits = isArray
    ? Array.from({ length }, (_, i) => String(value[i] ?? "").replace(/\D/g, "").slice(-1))
    : Array.from({ length }, (_, i) => String(value ?? "").replace(/\D/g, "")[i] || "");

  useEffect(() => {
    if (!autoFocus || disabled) return;
    const firstEmpty = digits.findIndex((d) => !d);
    const target = firstEmpty >= 0 ? firstEmpty : length - 1;
    refs.current[target]?.focus();
  }, [autoFocus]);

  const emit = (next) => {
    onChange?.(isArray ? next : next.join(""));
    if (next.every((d) => d) && onComplete) onComplete(next.join(""));
  };

  const applyDigits = (startIdx, raw) => {
    const clean = String(raw || "").replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[startIdx] = "";
      emit(next);
      return;
    }
    const next = [...digits];
    if (clean.length >= length) {
      for (let i = 0; i < length; i++) next[i] = clean[i] || "";
      emit(next);
      refs.current[length - 1]?.focus();
      return;
    }
    for (let i = 0; i < clean.length && startIdx + i < length; i++) {
      next[startIdx + i] = clean[i];
    }
    emit(next);
    const focusIdx = Math.min(startIdx + clean.length, length - 1);
    refs.current[focusIdx]?.focus();
  };

  const handlePaste = (e) => {
    const pasted = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    e.preventDefault();
    const next = Array.from({ length }, (_, i) => pasted[i] || "");
    emit(next);
    refs.current[Math.min(pasted.length, length - 1)]?.focus();
  };

  const boxSize =
    size === "lg"
      ? "h-13 max-w-13 rounded-2xl text-xl sm:h-14 sm:max-w-14"
      : size === "sm"
        ? "h-10 max-w-10 rounded-xl text-base sm:h-11 sm:max-w-11"
        : "h-11 max-w-11 rounded-2xl text-lg sm:h-12 sm:max-w-12";

  return (
    <div className={cx("flex items-center gap-1.5 sm:gap-2", className)} onPaste={handlePaste} role="group" aria-label={t("OTP code", "รหัส OTP")}>
      {digits.map((digit, idx) => (
        <input
          key={idx}
          id={idx === 0 ? id : undefined}
          ref={(el) => {
            refs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          maxLength={idx === 0 ? length : 1}
          value={digit}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-label={t("auth_otp_digit", "รหัส OTP หลักที่ {{n}}", { n: idx + 1 })}
          onFocus={(e) => e.target.select()}
          onChange={(e) => applyDigits(idx, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              if (digits[idx]) {
                e.preventDefault();
                const next = [...digits];
                next[idx] = "";
                emit(next);
              } else if (idx > 0) {
                e.preventDefault();
                const next = [...digits];
                next[idx - 1] = "";
                emit(next);
                refs.current[idx - 1]?.focus();
              }
            } else if (e.key === "ArrowLeft" && idx > 0) {
              e.preventDefault();
              refs.current[idx - 1]?.focus();
            } else if (e.key === "ArrowRight" && idx < length - 1) {
              e.preventDefault();
              refs.current[idx + 1]?.focus();
            }
          }}
          className={cx(
            "w-full min-w-0 border bg-white text-center font-semibold tabular-nums text-ink-900 shadow-xs outline-hidden transition-colors",
            "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-ink-500 disabled:opacity-60",
            boxSize,
            error
              ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/15"
              : digit
                ? "border-brand-300 bg-brand-50/20 hover:border-brand-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                : "border-slate-200 hover:border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
          )}
        />
      ))}
    </div>
  );
}

export { cx };
