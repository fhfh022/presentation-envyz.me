import React, { useEffect } from "react";
import {
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  Check,
  LoaderCircle,
  LogOut,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";

// โทนสีและไอคอนตาม semantic — คุมโทน envyz.me (white + brand teal + coral) ไม่ใช้ gradient wash หรือ double ring
const DIALOG_TONES = {
  success: {
    iconBox: "bg-brand-50 text-brand-600",
    confirmBtn: "bg-brand-600 text-white hover:bg-brand-700 focus-visible:outline-brand-600",
    Icon: Check,
  },
  info: {
    iconBox: "bg-brand-50 text-brand-600",
    confirmBtn: "bg-brand-600 text-white hover:bg-brand-700 focus-visible:outline-brand-600",
    Icon: ShieldCheck,
  },
  payment: {
    iconBox: "bg-brand-50 text-brand-600",
    confirmBtn: "bg-brand-600 text-white hover:bg-brand-700 focus-visible:outline-brand-600",
    Icon: Wallet,
  },
  logout: {
    iconBox: "bg-slate-100 text-ink-700",
    confirmBtn: "bg-coral-500 text-white hover:bg-coral-600 focus-visible:outline-coral-500",
    Icon: LogOut,
    confirmKey: "Log Out",
  },
  warning: {
    iconBox: "bg-amber-50 text-amber-600",
    confirmBtn: "bg-coral-500 text-white hover:bg-coral-600 focus-visible:outline-coral-500",
    Icon: AlertCircle,
  },
  delete: {
    iconBox: "bg-coral-500/10 text-coral-600",
    confirmBtn: "bg-coral-500 text-white hover:bg-coral-600 focus-visible:outline-coral-500",
    Icon: Trash2,
    confirmKey: "Delete",
  },
  error: {
    iconBox: "bg-coral-500/10 text-coral-600",
    confirmBtn: "bg-coral-500 text-white hover:bg-coral-600 focus-visible:outline-coral-500",
    Icon: AlertTriangle,
  },
};

const ModernAlertDialog = ({
  isOpen,
  type,
  title,
  message,
  onClose,
  onConfirm,
  typeButton = "confirm",
  isLoanding = false,
  isLoading = false,
  confirmText,
  cancelText,
}) => {
  const { t } = useTranslation();
  const loading = Boolean(isLoanding || isLoading);

  useEffect(() => {
    if (!isOpen) return undefined;
    const scrollY = window.scrollY;
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";

    return () => {
      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.width = "";
      window.scrollTo(0, scrollY);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !loading) onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const tone = DIALOG_TONES[type] || DIALOG_TONES.info;
  const { Icon } = tone;

  const btnBase =
    "inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition active:scale-[0.98] focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-55";
  const secondaryBtn = `${btnBase} border border-slate-200 bg-white text-ink-700 hover:border-slate-300 hover:bg-slate-50 hover:text-ink-900 focus-visible:outline-brand-500`;
  const primaryBtn = `${btnBase} ${tone.confirmBtn}`;
  const resolvedConfirm = confirmText || t(tone.confirmKey || "Confirm");

  return (
    <div
      className="fixed inset-0 z-80 flex items-center justify-center bg-ink-900/40 p-4 backdrop-blur-[2px]"
      onClick={() => !loading && onClose?.()}
      role="presentation"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="modern-alert-title"
        aria-describedby={message ? "modern-alert-desc" : undefined}
        className="relative w-full max-w-[380px] rounded-2xl bg-white p-5 shadow-[0_20px_50px_-12px_rgba(17,28,45,0.22)] ring-1 ring-slate-900/5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone.iconBox}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>

          <div className="min-w-0 flex-1 pr-6">
            <h3 id="modern-alert-title" className="text-base font-semibold leading-snug text-ink-900">
              {title}
            </h3>
            {message ? (
              <p id="modern-alert-desc" className="mt-1 text-sm leading-relaxed text-ink-500">
                {message}
              </p>
            ) : null}
          </div>

          {!loading && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t("Close")}
              className="absolute right-3.5 top-3.5 inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-400 transition-colors hover:bg-slate-100 hover:text-ink-700 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          className={`mt-5 flex items-center gap-2.5 sm:justify-end ${
            loading ? "opacity-75" : ""
          }`}
        >
          {typeButton === "error" ? (
            <button type="button" onClick={onClose} disabled={loading} className={`${secondaryBtn} w-full sm:w-auto sm:min-w-28`}>
              {cancelText || t("Close")}
            </button>
          ) : typeButton === "success" ? (
            <button type="button" onClick={onConfirm} disabled={loading} className={`${primaryBtn} w-full sm:w-auto sm:min-w-28`}>
              {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {confirmText || t("OK")}
            </button>
          ) : typeButton == "confirm" ? (
            <>
              <button type="button" onClick={onClose} disabled={loading} className={`${secondaryBtn} flex-1 sm:flex-initial sm:min-w-24`}>
                {!onConfirm ? cancelText || t("Close") : cancelText || t("Cancel")}
              </button>
              {onConfirm && (
                <button type="button" onClick={onConfirm} disabled={loading} className={`${primaryBtn} flex-1 sm:flex-initial sm:min-w-24`}>
                  {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                  {resolvedConfirm}
                </button>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default ModernAlertDialog;
