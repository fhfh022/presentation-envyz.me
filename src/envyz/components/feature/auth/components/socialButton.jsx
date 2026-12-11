// socialButton.jsx — ปุ่มเข้าสู่ระบบช่องทางภายนอกหน้าตาเดียวกัน (Facebook / Apple / passkey · 2026-10-12)
import React from "react";

export default function SocialButton({ onClick, disabled, icon, label, tone = "light", className = "" }) {
  const tones = {
    light: "bg-white text-ink-900 ring-1 ring-inset ring-slate-300 hover:bg-slate-50",
    dark: "bg-black text-white hover:bg-ink-900",
    facebook: "bg-[#1877F2] text-white hover:bg-[#166fe0]",
    brand: "bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-200 hover:bg-brand-100",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex h-10 w-full items-center justify-center gap-2.5 rounded-full px-5 text-sm font-medium shadow-sm transition disabled:opacity-60 ${tones[tone]} ${className}`}
    >
      {icon}
      {label}
    </button>
  );
}
