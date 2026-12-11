// หน้าสมัครสมาชิก — envyz/api (2026-10-12)
// ขั้น 1: ข้อมูลผู้ใช้ → POST /auth/registerenvy (ส่ง OTP ทาง SMS) · ขั้น 2: OTP → POST /auth/otponline → ได้ token เลย
import React, { useState, useEffect, useRef } from "react";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { ArrowLeft, CheckCircle2, MessageSquareText } from "lucide-react";
import api from "@/lib/api";
import { setToken, redirectAfterLogin, isLoggedIn } from "@/lib/auth";
import { checkPersonName, isValidEmail, NAME_MAX_LENGTH } from "@/lib/validation";
import TurnstileWidget from "./components/TurnstileWidget";
import { Button, SelectField } from "@/components/ui";
import { AuthShell, AuthField, PasswordInput, OtpInputs, FormError, LegalNote, AuthDivider, inputClass } from "./components/AuthShell";
import SocialLoginButtons from "./components/SocialLoginButtons";
import { resolveLoginPayload } from "./components/socialLogin";
import { syncGuestDataAfterLogin } from "@/components/feature/service/catalogShared";

const PREFIX_TH = [
  "ไม่ระบุ",
  "นางสาว",
  "นาง",
  "นาย",
  "เด็กหญิง",
  "เด็กชาย",
  "พระสงฆ์",
  "บาทหลวง",
  "หม่อมหลวง",
  "หม่อมราชวงศ์",
  "หม่อมเจ้า",
  "ศาสตราจารย์เกียรติคุณ (กิตติคุณ)",
  "ศาสตราจารย์",
  "ผู้ช่วยศาสตราจารย์",
  "รองศาสตราจารย์",
];
const PREFIX_EN = [
  "Unspecified",
  "Miss",
  "Mrs.",
  "Mr.",
  "Master",
  "Buddhist Monk",
  "Priest",
  "Mom Luang",
  "Mom Rajawong",
  "Mom Chao",
  "Emeritus Professor",
  "Professor",
  "Assistant Professor",
  "Associate Professor",
];

export default function RegisterForm() {
  const { t, i18n } = useTranslation();
  const [hasMounted, setHasMounted] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState("form");
  const [otp, setOtp] = useState(Array(6).fill(""));
  const [otpStatus, setOtpStatus] = useState(""); // "" | "checking" | "ok" | "error"
  const [otpMessage, setOtpMessage] = useState("");
  const [formError, setFormError] = useState("");
  const inputRefs = useRef([]);
  const [form, setForm] = useState({
    prefix: "",
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  // 🤖 honeypot (2026-10-18) — ช่องซ่อน คนไม่เห็นจึงว่างเสมอ · บอทที่กรอกทุกช่องใส่ค่ามา → API ปฏิเสธ
  const [website, setWebsite] = useState("");
  // 🤖 Cloudflare Turnstile (2026-10-18) — token ส่งไปกับ registerenvy · ใช้ได้ครั้งเดียว ขอใหม่หลังยิงทุกครั้ง
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [turnstileWaiting, setTurnstileWaiting] = useState(false);

  const prefixOptions = i18n.language === "en" ? [...PREFIX_EN, ...PREFIX_TH] : [...PREFIX_TH, ...PREFIX_EN];

  useEffect(() => {
    // ล็อกอินอยู่แล้วไม่ต้องสมัคร (2026-10-18) — กลับหน้าที่ตั้งใจไว้ / หน้าแรก
    if (isLoggedIn()) {
      redirectAfterLogin("/");
      return;
    }
    setHasMounted(true);
  }, []);

  useEffect(() => {
    if (step === "otp") inputRefs.current[0]?.focus();
  }, [step]);

  const validate = () => {
    const e = {};
    const fnameCheck = checkPersonName(form.firstName);
    if (!fnameCheck.valid) {
      if (fnameCheck.reason === "empty") e.firstName = t("auth_err_first_name", "กรุณากรอกชื่อ");
      else if (fnameCheck.reason === "too_long") e.firstName = t("auth_err_name_too_long", "ชื่อต้องมีความยาวไม่เกิน 60 ตัวอักษร");
      else e.firstName = t("auth_err_first_name_invalid", "กรุณากรอกชื่อเป็นตัวอักษรเท่านั้น (ห้ามมีตัวเลขหรืออักขระพิเศษ)");
    }
    const lnameCheck = checkPersonName(form.lastName);
    if (!lnameCheck.valid) {
      if (lnameCheck.reason === "empty") e.lastName = t("auth_err_last_name", "กรุณากรอกนามสกุล");
      else if (lnameCheck.reason === "too_long") e.lastName = t("auth_err_name_too_long", "นามสกุลต้องมีความยาวไม่เกิน 60 ตัวอักษร");
      else e.lastName = t("auth_err_last_name_invalid", "กรุณากรอกนามสกุลเป็นตัวอักษรเท่านั้น (ห้ามมีตัวเลขหรืออักขระพิเศษ)");
    }
    if (!/^0[0-9]{9}$/.test(form.phone)) e.phone = t("auth_err_phone", "กรุณากรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 0");
    if (!isValidEmail(form.email)) e.email = t("Please enter a valid email address");
    if (form.password.length < 6) e.password = t("The password must contain a minimum of 6 characters");
    else if (!/(?=.*[0-9])(?=.*[a-zA-Z])/.test(form.password)) e.password = t("Password must be alphanumeric");
    if (form.password !== form.confirmPassword) e.confirmPassword = t("Passwords do not match");
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;
    if (name === "phone") value = value.replace(/\D/g, "").slice(0, 10);
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  // ยืนยัน OTP หลังสมัคร → ได้ access token เลย (ไม่ต้องล็อกอินซ้ำ)
  const verifyOtp = async (code) => {
    if (otpStatus === "checking") return;
    setOtpStatus("checking");
    try {
      const data = await resolveLoginPayload(api.otponline({ co_email: form.email.trim(), co_tel: form.phone, otp: code }));
      setOtpStatus("ok");
      setToken(data.access_token);
      await syncGuestDataAfterLogin();
      redirectAfterLogin("/");
    } catch (err) {
      setOtpStatus("error");
      setOtpMessage(err?.message || "");
      setOtp(Array(6).fill(""));
      inputRefs.current[0]?.focus();
    }
  };

  // ข้อความ error ของ registerenvy เป็นภาษาอังกฤษ → แปลงเป็นข้อความที่ผู้ใช้อ่านเข้าใจ
  const registerErrorMessage = (err) => {
    const msg = err?.message || "";
    if (/tel has Customers/i.test(msg)) return t("This phone number is already in use, Please enter a different number");
    if (/email has Customers/i.test(msg))
      return t("This email is already registered, Please enter a different email address");
    if (/SMS Send Error/i.test(msg)) return t("auth_sms_send_failed");
    return msg || t("An error occurred");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate() || isSubmitting) return;
    setIsSubmitting(true);
    setFormError("");
    try {
      await api.registerEnvyz({
        co_email: form.email.trim(),
        co_password: form.password,
        co_fname: form.firstName.trim(),
        co_lname: form.lastName.trim(),
        co_tel: form.phone,
        co_prefix: form.prefix || "ไม่ระบุ",
        website,
        cf_turnstile_token: turnstileToken,
      });
      setOtp(Array(6).fill(""));
      setOtpStatus("");
      setStep("otp");
    } catch (err) {
      const msg = registerErrorMessage(err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
      setTurnstileReset((n) => n + 1);
    }
  };

  if (!hasMounted) return <div className="min-h-[70vh]" />;

  const maskedPhone = form.phone.replace(/(\d{3})\d{3}(\d{4})/, "$1-xxx-$2");

  if (step === "otp") {
    return (
      <AuthShell
        title={t("auth_otp_title", "ยืนยันเบอร์โทรศัพท์")}
        subtitle={
          <>
            {t("auth_otp_sent_to", "เราส่งรหัส OTP 6 หลักไปที่")} <span className="font-semibold text-ink-900">{maskedPhone}</span>
          </>
        }
      >
        <div className="mb-6 flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800">
          <MessageSquareText className="h-5 w-5 shrink-0" aria-hidden="true" />
          {t("auth_otp_hint", "กรอกรหัสจาก SMS ระบบจะยืนยันให้อัตโนมัติเมื่อกรอกครบ")}
        </div>
        <OtpInputs
          value={otp}
          onChange={setOtp}
          inputRefs={inputRefs}
          onComplete={verifyOtp}
          disabled={otpStatus === "checking" || otpStatus === "ok"}
          error={otpStatus === "error"}
        />
        <div className="mt-5 min-h-6 text-sm" aria-live="polite">
          {otpStatus === "checking" && <p className="text-ink-500">{t("auth_please_wait")}</p>}
          {otpStatus === "error" && (
            <p className="text-red-600">
              {otpMessage || t("Something went wrong with the OTP verification, Please try again")}
            </p>
          )}
          {otpStatus === "ok" && (
            <p className="flex items-center gap-1.5 font-medium text-brand-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {t("auth_otp_success", "ยืนยันสำเร็จ กำลังพาคุณเข้าสู่ระบบ...")}
            </p>
          )}
        </div>
        <Button variant="ghost" className="mt-4 -ml-3" onClick={() => setStep("form")}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("auth_edit_info", "แก้ไขข้อมูลการสมัคร")}
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t("auth_register_title", "สร้างบัญชี envyz.me")}
      subtitle={t("auth_register_subtitle", "สมัครฟรี ใช้เวลาไม่ถึงนาที แล้วเริ่มจองคอร์สกับคลินิกที่คุณเลือกได้เลย")}
      footer={
        <div className="space-y-4">
          <p className="text-center text-sm text-ink-500">
            {t("Already have an account?")}{" "}
            <a href="/login" className="font-semibold text-brand-700 hover:underline">
              {t("Sign In")}
            </a>
          </p>
          <LegalNote action="register" />
        </div>
      }
    >
      {/* สมัครด้วยบัญชีภายนอก (2026-10-12) — ยังไม่มีบัญชี = สร้างให้อัตโนมัติ · passkey ไม่แสดงที่นี่ (ต้องมีบัญชีก่อน) */}
      <SocialLoginButtons onError={setFormError} showPasskey={false} />
      <AuthDivider>{t("auth_or_register_with_email", "หรือสมัครด้วยอีเมล / เบอร์โทร")}</AuthDivider>

      <form onSubmit={handleSubmit} noValidate>
        <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", top: "auto", width: 1, height: 1, overflow: "hidden" }}>
          <label htmlFor="website">Website</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </div>
        <FormError>{formError}</FormError>

        <AuthField id="reg-prefix" label={t("Title")}>
          <SelectField id="reg-prefix" name="prefix" size="lg" wrapperClassName="sm:max-w-[13rem]" value={form.prefix} onChange={handleChange}>
            <option value="">{t("auth_prefix_unspecified", "ไม่ระบุ")}</option>
            {prefixOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </SelectField>
        </AuthField>

        <div className="grid grid-cols-1 gap-x-3 sm:grid-cols-2">
          <AuthField id="reg-fname" label={t("First Name")} error={errors.firstName}>
            <input
              id="reg-fname"
              name="firstName"
              type="text"
              autoComplete="given-name"
              maxLength={NAME_MAX_LENGTH}
              value={form.firstName}
              onChange={handleChange}
              className={inputClass(!!errors.firstName)}
              placeholder={t("auth_first_name_placeholder", "ชื่อจริง")}
              aria-invalid={!!errors.firstName}
            />
          </AuthField>
          <AuthField id="reg-lname" label={t("Last Name")} error={errors.lastName}>
            <input
              id="reg-lname"
              name="lastName"
              type="text"
              autoComplete="family-name"
              maxLength={NAME_MAX_LENGTH}
              value={form.lastName}
              onChange={handleChange}
              className={inputClass(!!errors.lastName)}
              placeholder={t("auth_last_name_placeholder", "นามสกุล")}
              aria-invalid={!!errors.lastName}
            />
          </AuthField>
        </div>

        <AuthField
          id="reg-phone"
          label={t("Phone Number")}
          error={errors.phone}
          hint={t("auth_phone_hint", "ใช้รับรหัส OTP ยืนยันการสมัคร")}
        >
          <input
            id="reg-phone"
            name="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            maxLength={10}
            value={form.phone}
            onChange={handleChange}
            className={inputClass(!!errors.phone)}
            placeholder="08x-xxx-xxxx"
            aria-invalid={!!errors.phone}
          />
        </AuthField>

        <AuthField id="reg-email" label={t("Email")} error={errors.email}>
          <input
            id="reg-email"
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            className={inputClass(!!errors.email)}
            placeholder="name@example.com"
            aria-invalid={!!errors.email}
          />
        </AuthField>

        <AuthField
          id="reg-password"
          label={t("Password")}
          error={errors.password}
          hint={t("auth_password_rule", "อย่างน้อย 6 ตัว ประกอบด้วยตัวอักษรและตัวเลข")}
        >
          <PasswordInput
            id="reg-password"
            name="password"
            autoComplete="new-password"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
            placeholder={t("auth_password_placeholder")}
          />
        </AuthField>

        <AuthField id="reg-confirm" label={t("Verify Password")} error={errors.confirmPassword}>
          <PasswordInput
            id="reg-confirm"
            name="confirmPassword"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
            placeholder={t("auth_confirm_password_placeholder", "กรอกรหัสผ่านอีกครั้ง")}
          />
        </AuthField>

        <TurnstileWidget onToken={setTurnstileToken} onWaiting={setTurnstileWaiting} resetKey={turnstileReset} language={i18n.language === "en" ? "en" : "th"} />

        <Button type="submit" size="lg" block loading={isSubmitting} disabled={turnstileWaiting && !isSubmitting} className="mt-2">
          {turnstileWaiting && !isSubmitting
            ? t("auth_verifying_not_bot", "กำลังยืนยันว่าไม่ใช่บอท...")
            : isSubmitting
              ? t("auth_please_wait")
              : t("auth_register_cta", "สมัครสมาชิกและรับรหัส OTP")}
        </Button>
      </form>
    </AuthShell>
  );
}
