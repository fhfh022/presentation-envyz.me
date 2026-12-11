// ลืมรหัสผ่าน — envyz/api (2026-10-12)
// ขั้น 1: อีเมลหรือเบอร์โทร → POST /auth/forgotpassword (ส่ง OTP ทาง SMS ไปเบอร์ที่ผูกไว้ · ตอบสำเร็จเสมอกันเดาบัญชี)
// ขั้น 2: OTP + รหัสผ่านใหม่ในคราวเดียว → POST /auth/resetpassword → กลับหน้าเข้าสู่ระบบ
import React, { useState, useRef, useEffect } from "react";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { ArrowLeft, CheckCircle2, MessageSquareText } from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui";
import { AuthShell, AuthField, PasswordInput, OtpInputs, FormError, inputClass } from "./components/AuthShell";

export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [hasMounted, setHasMounted] = useState(false);
  const [emailOrTel, setEmailOrTel] = useState("");
  const [otp, setOtp] = useState(Array(6).fill(""));
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState("email");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const inputRefs = useRef([]);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    if (step === "otp") inputRefs.current[0]?.focus();
  }, [step]);

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    const id = emailOrTel.trim();
    if (!id) {
      setError(t("auth_enter_email_or_tel"));
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await api.forgotPassword({ co_email_or_tel: id });
      setOtp(Array(6).fill(""));
      setStep("otp");
    } catch (err) {
      setError(err?.message || t("An error occurred, Please try again"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (otp.some((d) => !d)) return setError(t("Please enter the full 6-digit OTP"));
    if (newPassword.length < 6) return setError(t("The password must contain a minimum of 6 characters"));
    if (!/[a-zA-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      return setError(t("auth_password_rule", "อย่างน้อย 6 ตัว ประกอบด้วยตัวอักษรและตัวเลข"));
    }
    if (newPassword !== confirmPassword) return setError(t("Passwords do not match"));
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await api.resetPassword({ co_email_or_tel: emailOrTel.trim(), otp: otp.join(""), new_password: newPassword });
      setDone(true);
      toast.success(t("Password successfully changed"));
      setTimeout(() => {
        window.location.href = "/login";
      }, 1800);
    } catch (err) {
      setError(err?.message || t("Password cannot be changed"));
      setOtp(Array(6).fill(""));
      inputRefs.current[0]?.focus();
      setSubmitting(false);
    }
  };

  const restart = () => {
    setOtp(Array(6).fill(""));
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setStep("email");
  };

  if (!hasMounted) return <div className="min-h-[70vh]" />;

  const backToLogin = (
    <p className="text-center text-sm">
      <a href="/login" className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t("auth_back_to_login")}
      </a>
    </p>
  );

  if (done) {
    return (
      <AuthShell title={t("Password successfully changed")} footer={backToLogin}>
        <div className="flex flex-col items-center rounded-card bg-brand-50 px-6 py-10 text-center">
          <CheckCircle2 className="h-12 w-12 text-brand-600" aria-hidden="true" />
          <p className="mt-3 text-sm text-ink-700">
            {t("auth_reset_done", "ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว กำลังพาคุณไปหน้าเข้าสู่ระบบ...")}
          </p>
        </div>
      </AuthShell>
    );
  }

  if (step === "otp") {
    return (
      <AuthShell
        title={t("auth_reset_title", "ตั้งรหัสผ่านใหม่")}
        subtitle={t("auth_forgot_otp_sent")}
        footer={backToLogin}
      >
        <form onSubmit={handleReset} noValidate>
          <FormError>{error}</FormError>
          <div className="mb-2 flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800">
            <MessageSquareText className="h-5 w-5 shrink-0" aria-hidden="true" />
            {t("auth_reset_otp_label", "กรอกรหัส OTP 6 หลักจาก SMS")}
          </div>
          <div className="mb-6 mt-4">
            <OtpInputs value={otp} onChange={setOtp} inputRefs={inputRefs} />
          </div>
          <AuthField
            id="fp-new"
            label={t("auth_new_password", "รหัสผ่านใหม่")}
            hint={t("auth_password_rule", "อย่างน้อย 6 ตัว ประกอบด้วยตัวอักษรและตัวเลข")}
          >
            <PasswordInput
              id="fp-new"
              autoComplete="new-password"
              placeholder={t("Please enter your new password")}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </AuthField>
          <AuthField id="fp-confirm" label={t("Verify Password")}>
            <PasswordInput
              id="fp-confirm"
              autoComplete="new-password"
              placeholder={t("auth_confirm_password_placeholder", "กรอกรหัสผ่านอีกครั้ง")}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </AuthField>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row-reverse">
            <Button type="submit" size="lg" className="sm:flex-1" loading={submitting}>
              {submitting ? t("auth_please_wait") : t("auth_reset_cta", "บันทึกรหัสผ่านใหม่")}
            </Button>
            <Button variant="outline" size="lg" onClick={restart}>
              {t("auth_resend_otp", "ส่งรหัสใหม่")}
            </Button>
          </div>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t("auth_forgot_title", "ลืมรหัสผ่าน")}
      subtitle={t("auth_forgot_hint")}
      footer={backToLogin}
    >
      <form onSubmit={handleForgotPassword} noValidate>
        <FormError>{error}</FormError>
        <AuthField id="fp-id" label={t("auth_email_or_tel")}>
          <input
            id="fp-id"
            type="text"
            autoComplete="username"
            className={inputClass(false)}
            placeholder={t("auth_email_or_tel_placeholder")}
            value={emailOrTel}
            onChange={(e) => setEmailOrTel(e.target.value)}
          />
        </AuthField>
        <Button type="submit" size="lg" block loading={submitting}>
          {submitting ? t("auth_please_wait") : t("auth_send_otp", "ส่งรหัส OTP")}
        </Button>
      </form>
    </AuthShell>
  );
}
