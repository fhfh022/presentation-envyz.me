// ฟอร์มเข้าสู่ระบบ (ใช้ทั้งหน้า /login และ modal ใน header) — envyz/api เท่านั้น (2026-10-12)
// อีเมลหรือเบอร์โทร + รหัสผ่าน → POST /auth/loginenvy · LINE / Google (ถ้าตั้งค่า env ไว้)
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import api from "@/lib/api";
import { Button } from "@/components/ui";
import SocialLoginButtons from "./SocialLoginButtons";
import { AuthField, PasswordInput, AuthDivider, FormError, inputClass } from "./AuthShell";
import { finishLogin, loginErrorMessage, currentPath } from "./socialLogin";
import TurnstileWidget from "./TurnstileWidget";
import { getRememberedLogin, setRememberedLogin } from "@/lib/rememberLogin";

// ส่งต่อ ?redirect= ไปหน้าสมัคร — สมัครเสร็จจะกลับหน้าที่ตั้งใจไว้
function registerHref() {
  if (typeof window === "undefined") return "/register";
  const redirect = new URLSearchParams(window.location.search).get("redirect");
  return redirect ? `/register?redirect=${encodeURIComponent(redirect)}` : "/register";
}

// stayOnPage = ล็อกอินแล้วอยู่หน้าเดิม (modal ใน header) · ไม่ส่ง = กลับหน้าแรก/หน้าที่ ?redirect= ระบุ
export default function LoginForm({ stayOnPage = false }) {
  const { t, i18n } = useTranslation();
  const [emailOrTel, setEmailOrTel] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // 🤖 Cloudflare Turnstile (2026-10-18) — ส่งไปกับ loginenvy · ใช้ได้ครั้งเดียว ขอใหม่หลังยิงทุกครั้ง
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [turnstileWaiting, setTurnstileWaiting] = useState(false);
  // "จดจำการเข้าสู่ระบบ" (2026-10-18) — เติมอีเมล/เบอร์ที่จำไว้ + ติ๊กให้ (lib/rememberLogin.js · cookie เฉพาะอีเมล/เบอร์)
  const [remember, setRemember] = useState(false);
  useEffect(() => {
    const saved = getRememberedLogin();
    if (saved) {
      setEmailOrTel((prev) => prev || saved);
      setRemember(true);
    }
  }, []);

  const fallback = stayOnPage ? currentPath() : "/";

  const handleSubmit = async (e) => {
    e.preventDefault();
    const id = emailOrTel.trim();
    if (!id || !password) {
      setError(t("auth_enter_email_or_tel_and_password"));
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    setError("");
    setRememberedLogin(remember ? id : "");
    try {
      await finishLogin(api.loginEnvyz({ co_email_or_tel: id, co_password: password, cf_turnstile_token: turnstileToken }), fallback);
    } catch (err) {
      setError(loginErrorMessage(err, t));
      setSubmitting(false);
      setTurnstileReset((n) => n + 1);
    }
  };

  // passkey แสดงเสมอเมื่อเบราว์เซอร์รองรับ → มีปุ่มช่องทางอื่นเสมอ (2026-10-12)
  const hasSocial = true;
  const redirectPath = stayOnPage ? currentPath() : "";
  const idPrefix = stayOnPage ? "modal-" : "";

  return (
    <form onSubmit={handleSubmit} className="w-full" noValidate>
      {hasSocial && (
        <>
          <SocialLoginButtons redirectPath={redirectPath} onError={setError} />
          <AuthDivider>{t("auth_or_login_with_email_or_tel")}</AuthDivider>
        </>
      )}

      <FormError>{error}</FormError>

      <AuthField id={`${idPrefix}email_or_tel`} label={t("auth_email_or_tel")}>
        <input
          type="text"
          id={`${idPrefix}email_or_tel`}
          name="email_or_tel"
          autoComplete="username"
          className={inputClass(false)}
          placeholder={t("auth_email_or_tel_placeholder")}
          value={emailOrTel}
          onChange={(e) => setEmailOrTel(e.target.value)}
        />
      </AuthField>

      <AuthField id={`${idPrefix}password`} label={t("Password")}>
        <PasswordInput
          id={`${idPrefix}password`}
          name="password"
          autoComplete="current-password"
          value={password}
          placeholder={t("auth_password_placeholder")}
          onChange={(e) => setPassword(e.target.value)}
        />
      </AuthField>

      <div className="-mt-1 mb-5 flex items-center justify-between text-sm">
        <label htmlFor={`${idPrefix}remember`} className="flex cursor-pointer items-center gap-2 text-ink-700 select-none">
          <input
            type="checkbox"
            id={`${idPrefix}remember`}
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-brand-600"
          />
          {t("auth_remember_login", "จดจำการเข้าสู่ระบบ")}
        </label>
        <a href="/forgot-password" className="font-medium text-brand-700 hover:underline">
          {t("Forgot Password?")}
        </a>
      </div>

      <TurnstileWidget onToken={setTurnstileToken} onWaiting={setTurnstileWaiting} resetKey={turnstileReset} language={i18n.language === "en" ? "en" : "th"} />

      <Button type="submit" size="lg" block loading={submitting} disabled={turnstileWaiting && !submitting} className="mt-2">
        {turnstileWaiting && !submitting
          ? t("auth_verifying_not_bot", "กำลังยืนยันว่าไม่ใช่บอท...")
          : submitting
            ? t("auth_please_wait")
            : t("Log In")}
      </Button>

      <p className="mt-6 text-center text-sm text-ink-500">
        {t("Don't have an account yet?")}{" "}
        <a href={registerHref()} className="font-semibold text-brand-700 hover:underline">
          {t("Sign Up")}
        </a>
      </p>
    </form>
  );
}
