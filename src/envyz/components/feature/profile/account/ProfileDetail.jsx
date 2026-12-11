// ProfileDetail.jsx — ตั้งค่าบัญชี (envyz/api) — เขียนใหม่ 2026-10-12
// เดิมยิง linecrmapi customer/co_profile + updatecustomeronline + ดึงข้อมูลจังหวัดจาก GitHub + ConnectAI
// (ระบบภายนอก) และมีช่องที่ backend ไม่มีจริง (เพศ/วันเกิด/ศาสนา/ที่อยู่ส่วนตัว ฯลฯ) → ตัดทิ้งทั้งหมด
//
// แท็บ (?tab=): info | kyc | health | addresses | family | security (ตะกร้าลิงก์มา ?tab=addresses)
// - info     : คำนำหน้า/ชื่อ/นามสกุล (PUT /profile) + เปลี่ยนเบอร์/อีเมลด้วย OTP ไปยังค่าใหม่
// - kyc      : ยืนยันบัตรประชาชน (POST /auth/onlinesyncenvy) — URL กลาง /profile/account?tab=kyc
// - health   : ข้อมูลสุขภาพต่อคลินิก · addresses : ที่อยู่จัดส่งต่อคลินิก · family : สมาชิกครอบครัว
// - security : เปลี่ยน/ตั้งรหัสผ่าน + วิธีเข้าสู่ระบบที่ผูกไว้
import React, { useState, useEffect, useCallback } from "react";
import { User, Phone, Mail, CreditCard, HeartPulse, MapPinHouse, Users } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import { checkPersonName, isValidEmail, NAME_MAX_LENGTH } from "@/lib/validation";
import KycTab from "./tabs/KycTab";
import HealthTab from "./tabs/HealthTab";
import AddressTab from "./tabs/AddressTab";
import FamilyTab from "./tabs/FamilyTab";
import { SectionHeader, Field, inputClass, getInputClass, primaryBtn, secondaryBtn, linkBtn, Spinner, LoadingBlock, ErrorBlock } from "./accountUi";
import { PillTabs, ProfileModal } from "../profileShared";
import { Card, Badge, OtpField, SelectField, PasswordField } from "@/components/ui";
import { loadMyProfile } from "@/components/common/Header/useAuthState";

const TABS = ["info", "kyc", "health", "addresses", "family"];

const PREFIXES_TH = ["นาย", "นาง", "นางสาว", "เด็กชาย", "เด็กหญิง"];
const PREFIXES_EN = ["Mr.", "Mrs.", "Miss", "Ms."];
const PREFIXES = [...PREFIXES_TH, ...PREFIXES_EN];

function readTab() {
  if (typeof window === "undefined") return "info";
  let tab = new URLSearchParams(window.location.search).get("tab");
  if (tab === "address") tab = "addresses";
  return TABS.includes(tab) ? tab : "info";
}

// ---------- เปลี่ยนเบอร์ / อีเมล (ขอ OTP ไปค่าใหม่ → ยืนยัน) ----------
const MAX_OTP_ATTEMPTS = 5;

function ContactChange({ kind, current, hasPassword, onChanged, onGoSecurity }) {
  const { t } = useTranslation();
  const isTel = kind === "tel";
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const storageKey = `envyz_contact_otp_${kind}`;
  const clearStoredOtp = () => {
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
  };
  const saveStoredOtp = (targetVal, expiresAt) => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ value: targetVal, expiresAt, current: current || "" }));
    } catch {
      /* ignore */
    }
  };

  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState(0);
  const [otpAttempts, setOtpAttempts] = useState(0);
  const [otpLocked, setOtpLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  // กู้คืนสถานะ OTP ที่ยังไม่หมดอายุหลังรีเฟรชหน้า (F5) — เก็บเฉพาะค่าเป้าหมายและเวลาหมดอายุ ไม่เก็บรหัสผ่าน
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved?.value && Number(saved?.expiresAt) > Date.now() && (saved.current || "") === (current || "")) {
        setValue(saved.value);
        setOtpSent(true);
        setOtpExpiresAt(Number(saved.expiresAt));
      } else {
        sessionStorage.removeItem(storageKey);
      }
    } catch {
      /* ignore */
    }
  }, [storageKey, current]);

  const reset = () => {
    clearStoredOtp();
    setOpen(false);
    setValue("");
    setOtp("");
    setPassword("");
    setOtpSent(false);
    setOtpExpiresAt(0);
    setOtpAttempts(0);
    setOtpLocked(false);
    setMessage({ type: "", text: "" });
  };

  // เมื่อ OTP หมดอายุครบ 5 นาที → รีเซ็ตสถานะกลับเป็นปุ่ม "เปลี่ยน" เดิมอัตโนมัติ
  useEffect(() => {
    if (!otpSent || !otpExpiresAt) return undefined;
    const msLeft = otpExpiresAt - Date.now();
    const expire = () => {
      clearStoredOtp();
      setOtpSent(false);
      setOtpExpiresAt(0);
      setOtp("");
      setPassword("");
      setOtpAttempts(0);
      setOtpLocked(false);
      setMessage({
        type: "error",
        text: t("acc_err_otp_expired", "รหัส OTP หมดอายุแล้ว (5 นาที) กรุณาขอรหัสใหม่"),
      });
    };
    if (msLeft <= 0) {
      expire();
      return undefined;
    }
    const timer = window.setTimeout(expire, msLeft);
    return () => window.clearTimeout(timer);
  }, [otpSent, otpExpiresAt, t]);

  // ปิดหน้าต่างโดยคงสถานะ OTP ที่ส่งไปแล้วไว้ (ผู้ใช้สลับไปดูอีเมล/SMS หรือปิดแล้วกลับมาเปิดใหม่จะได้กรอก OTP ต่อได้เลย)
  const closeModal = () => {
    if (busy) return;
    if (otpSent) {
      setOpen(false);
    } else {
      reset();
    }
  };

  const editTarget = () => {
    if (busy) return;
    clearStoredOtp();
    setOtpSent(false);
    setOtpExpiresAt(0);
    setOtp("");
    setPassword("");
    setOtpAttempts(0);
    setOtpLocked(false);
    setMessage({ type: "", text: "" });
  };

  const trimmedVal = value.trim();
  const isSameAsCurrent = isTel
    ? !!current && trimmedVal === String(current).trim()
    : !!current && trimmedVal.toLowerCase() === String(current).trim().toLowerCase();
  const formatValid = isTel ? /^0\d{8,9}$/.test(trimmedVal) : isValidEmail(trimmedVal);
  const valueValid = formatValid && !isSameAsCurrent;

  const requestOtp = async () => {
    if (!formatValid) {
      setMessage({
        type: "error",
        text: isTel
          ? t("Please enter a correct your phone number", "กรุณากรอกเบอร์ให้ถูกต้อง 10 หลัก")
          : t("Please enter a valid email address", "กรุณากรอกอีเมลให้ถูกต้อง"),
      });
      return;
    }
    if (isSameAsCurrent) {
      setMessage({
        type: "error",
        text: isTel
          ? t("acc_err_same_tel", "เบอร์โทรศัพท์ซ้ำกับเบอร์เดิมที่ใช้อยู่")
          : t("acc_err_same_email", "อีเมลซ้ำกับอีเมลเดิมที่ใช้อยู่"),
      });
      return;
    }
    setBusy(true);
    setMessage({ type: "", text: "" });
    try {
      if (isTel) await api.requestTelChangeOtp(trimmedVal);
      else await api.requestEmailChangeOtp(trimmedVal);
      const expiresAt = Date.now() + 5 * 60 * 1000;
      saveStoredOtp(trimmedVal, expiresAt);
      setOtpSent(true);
      setOtpExpiresAt(expiresAt);
      setOtp("");
      setOtpAttempts(0);
      setOtpLocked(false);
      setMessage({ type: "success", text: isTel ? t("OTP has been sent to the new phone number") : t("OTP has been sent to the new email") });
    } catch (err) {
      setMessage({ type: "error", text: err?.message || t("Unable to send OTP") });
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (otpLocked) {
      setMessage({
        type: "error",
        text: t("acc_err_otp_locked", "กรอก OTP ผิดเกินกำหนด รหัสนี้ถูกยกเลิกแล้ว กรุณาขอรหัสใหม่"),
      });
      return;
    }
    setBusy(true);
    setMessage({ type: "", text: "" });
    try {
      const profile = isTel
        ? await api.verifyTelChange(trimmedVal, otp.trim())
        : await api.verifyEmailChange(trimmedVal, otp.trim(), password);
      onChanged?.(profile);
      reset();
      toast.success(isTel ? t("acc_tel_updated", "เปลี่ยนเบอร์โทรศัพท์เรียบร้อยแล้ว") : t("acc_email_updated", "เปลี่ยนอีเมลเรียบร้อยแล้ว"));
    } catch (err) {
      const nextAttempts = otpAttempts + 1;
      setOtpAttempts(nextAttempts);
      if (nextAttempts >= MAX_OTP_ATTEMPTS || err?.code === "otp_locked" || err?.code === "otp_restart") {
        setOtpLocked(true);
        setOtp("");
        setMessage({
          type: "error",
          text: t("acc_err_otp_locked", "กรอก OTP ผิดเกินกำหนด รหัสนี้ถูกยกเลิกแล้ว กรุณาขอรหัสใหม่"),
        });
      } else {
        setMessage({ type: "error", text: err?.message || t("Invalid OTP") });
      }
    } finally {
      setBusy(false);
    }
  };

  // เปลี่ยนอีเมลต้องยืนยันรหัสผ่านปัจจุบัน (รหัสผ่านผูกกับอีเมล) → บัญชีที่ยังไม่มีรหัสผ่านต้องตั้งก่อน
  const needPasswordFirst = !isTel && !hasPassword;
  const newValError =
    !otpSent && trimmedVal.length > 0 && !formatValid
      ? isTel
        ? t("Please enter a correct your phone number", "กรุณากรอกเบอร์ให้ถูกต้อง 10 หลัก")
        : t("Please enter a valid email address", "กรุณากรอกอีเมลให้ถูกต้อง")
      : !otpSent && trimmedVal.length > 0 && formatValid && isSameAsCurrent
        ? isTel
          ? t("acc_err_same_tel", "เบอร์โทรศัพท์ซ้ำกับเบอร์เดิมที่ใช้อยู่")
          : t("acc_err_same_email", "อีเมลซ้ำกับอีเมลเดิมที่ใช้อยู่")
        : "";
  const idPrefix = `acc-contact-${kind}`;
  const modalTitle = isTel
    ? current
      ? t("acc_change_tel_title", "เปลี่ยนเบอร์โทรศัพท์")
      : t("acc_add_tel_title", "เพิ่มเบอร์โทรศัพท์")
    : current
      ? t("acc_change_email_title", "เปลี่ยนอีเมล")
      : t("acc_add_email_title", "เพิ่มอีเมล");
  const modalSubtitle = current ? t("acc_current_value", "ปัจจุบัน: {{value}}", { value: current }) : undefined;

  return (
    <>
      <div className="flex items-center gap-2">
        <input
          id={`${idPrefix}-current`}
          type="text"
          value={current || ""}
          placeholder={t("Unspecified")}
          disabled
          className={`${inputClass} min-w-0 flex-1`}
        />
        <button
          type="button"
          className={`${otpSent ? primaryBtn : secondaryBtn} shrink-0 px-4`}
          onClick={() => setOpen(true)}
        >
          {otpSent ? t("acc_enter_otp_resume", "กรอก OTP") : current ? t("Change") : t("Add")}
        </button>
      </div>

      <ProfileModal
        open={open}
        onClose={closeModal}
        title={modalTitle}
        subtitle={modalSubtitle}
        size="md"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={secondaryBtn} onClick={closeModal} disabled={busy}>
              {otpSent ? t("Close", "ปิด") : t("Cancel")}
            </button>
            {!needPasswordFirst &&
              (otpSent ? (
                <>
                  <button type="button" className={secondaryBtn} onClick={requestOtp} disabled={busy}>
                    {t("Resend OTP")}
                  </button>
                  <button
                    type="button"
                    className={primaryBtn}
                    onClick={verify}
                    disabled={busy || otpLocked || otp.length < 4 || (!isTel && !password)}
                  >
                    {busy && <Spinner />}
                    {t("Confirm")}
                  </button>
                </>
              ) : (
                <button type="button" className={primaryBtn} onClick={requestOtp} disabled={busy || !valueValid}>
                  {busy && <Spinner />}
                  {t("Send OTP")}
                </button>
              ))}
          </div>
        }
      >
        <div className="space-y-4">
          {needPasswordFirst ? (
            <p className="text-sm leading-relaxed text-ink-700">
              {t("To change your email, please set a password first")}{" "}
              <button
                type="button"
                className={linkBtn}
                onClick={() => {
                  reset();
                  onGoSecurity?.();
                }}
              >
                {t("Set password")}
              </button>
            </p>
          ) : (
            <>
              <Field
                label={isTel ? t("New phone number") : t("New email")}
                htmlFor={`${idPrefix}-new`}
                required
                error={newValError}
              >
                <div className="relative flex items-center gap-2">
                  <input
                    id={`${idPrefix}-new`}
                    type={isTel ? "tel" : "email"}
                    inputMode={isTel ? "numeric" : "email"}
                    autoFocus={!otpSent}
                    aria-invalid={Boolean(newValError)}
                    className={getInputClass(newValError, { className: `min-w-0 flex-1 ${isTel ? "tabular-nums" : ""}` })}
                    placeholder={isTel ? "0812345678" : "name@example.com"}
                    value={value}
                    disabled={otpSent}
                    onChange={(e) => {
                      setValue(isTel ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value);
                      if (message.type === "error") setMessage({ type: "", text: "" });
                    }}
                  />
                  {otpSent && (
                    <button
                      type="button"
                      onClick={editTarget}
                      disabled={busy}
                      className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-brand-700 transition hover:bg-brand-50 disabled:opacity-50"
                    >
                      {t("Edit", "แก้ไข")}
                    </button>
                  )}
                </div>
              </Field>
              {otpSent && (
                <>
                  <Field label={t("OTP code")} htmlFor={`${idPrefix}-otp`} required>
                    <OtpField
                      id={`${idPrefix}-otp`}
                      value={otp}
                      disabled={otpLocked || busy}
                      error={message.type === "error"}
                      autoFocus
                      onChange={(val) => {
                        setOtp(val);
                        if (message.type === "error") setMessage({ type: "", text: "" });
                      }}
                    />
                  </Field>
                  {!isTel && (
                    <Field label={t("Current password")} htmlFor={`${idPrefix}-pw`} required>
                      <PasswordField
                        id={`${idPrefix}-pw`}
                        autoComplete="current-password"
                        placeholder={t("Enter current password")}
                        value={password}
                        disabled={otpLocked}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </Field>
                  )}
                </>
              )}
            </>
          )}
          {message.text && (
            <p
              role={message.type === "error" ? "alert" : "status"}
              className={`rounded-2xl px-3.5 py-2.5 text-sm ${
                message.type === "error" ? "bg-red-50 text-red-700" : "bg-brand-50 text-brand-800"
              }`}
            >
              {message.text}
            </p>
          )}
        </div>
      </ProfileModal>
    </>
  );
}

// ---------- ข้อมูลส่วนตัว ----------
function InfoTab({ profile, onProfileChange, onGoTab }) {
  const { t, i18n } = useTranslation();
  const orderedPrefixes = i18n.language?.startsWith("en") ? [...PREFIXES_EN, ...PREFIXES_TH] : PREFIXES;
  const toForm = (p) => ({ co_prefix: p?.co_prefix || "", co_fname: p?.co_fname || "", co_lname: p?.co_lname || "" });
  const [form, setForm] = useState(toForm(profile));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    setForm(toForm(profile));
  }, [profile]);

  const original = toForm(profile);
  const modified = JSON.stringify(form) !== JSON.stringify(original);
  const fnameCheck = checkPersonName(form.co_fname);
  const lnameCheck = checkPersonName(form.co_lname);
  const fnameErr =
    form.co_fname.trim() && !fnameCheck.valid
      ? fnameCheck.reason === "too_long"
        ? t("auth_err_name_too_long", "ต้องมีความยาวไม่เกิน 60 ตัวอักษร")
        : t("auth_err_first_name_invalid", "กรุณากรอกชื่อเป็นตัวอักษรเท่านั้น (ห้ามมีตัวเลขหรืออักขระพิเศษ)")
      : "";
  const lnameErr =
    form.co_lname.trim() && !lnameCheck.valid
      ? lnameCheck.reason === "too_long"
        ? t("auth_err_name_too_long", "ต้องมีความยาวไม่เกิน 60 ตัวอักษร")
        : t("auth_err_last_name_invalid", "กรุณากรอกนามสกุลเป็นตัวอักษรเท่านั้น (ห้ามมีตัวเลขหรืออักขระพิเศษ)")
      : "";
  const valid = fnameCheck.valid && lnameCheck.valid;
  const set = (name) => (e) => {
    setForm((prev) => ({ ...prev, [name]: e.target.value }));
    if (message.text) setMessage({ type: "", text: "" });
  };

  const save = async () => {
    if (!fnameCheck.valid || !lnameCheck.valid) {
      setMessage({
        type: "error",
        text: fnameErr || lnameErr || t("auth_err_first_name_invalid", "กรุณากรอกชื่อ-นามสกุลให้ถูกต้อง"),
      });
      return;
    }
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      const updated = await api.updateMyProfile({
        co_prefix: form.co_prefix.trim(),
        co_fname: form.co_fname.trim(),
        co_lname: form.co_lname.trim(),
      });
      onProfileChange(updated);
      window.dispatchEvent(new Event("envyz:auth"));
      toast.success(t("Your information has been saved successfully"));
    } catch (err) {
      const msg = err?.message || t("Unable to save");
      setMessage({ type: "error", text: msg });
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <SectionHeader icon={User} title={t("Basic information")} subtitle={t("Your personal information")} />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[10rem_1fr_1fr]">
          <Field label={t("Prefix")} htmlFor="acc-prefix">
            <SelectField id="acc-prefix" value={form.co_prefix} onChange={set("co_prefix")}>
              <option value="">{t("Unspecified")}</option>
              {orderedPrefixes.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
              {form.co_prefix && !PREFIXES.includes(form.co_prefix) && <option value={form.co_prefix}>{form.co_prefix}</option>}
            </SelectField>
          </Field>
          <Field label={t("First name")} htmlFor="acc-fname" required error={fnameErr}>
            <input
              id="acc-fname"
              className={getInputClass(fnameErr)}
              aria-invalid={Boolean(fnameErr)}
              maxLength={NAME_MAX_LENGTH}
              placeholder={t("auth_first_name_placeholder", "ชื่อจริง")}
              value={form.co_fname}
              onChange={set("co_fname")}
            />
          </Field>
          <Field label={t("Last name")} htmlFor="acc-lname" required error={lnameErr}>
            <input
              id="acc-lname"
              className={getInputClass(lnameErr)}
              aria-invalid={Boolean(lnameErr)}
              maxLength={NAME_MAX_LENGTH}
              placeholder={t("auth_last_name_placeholder", "นามสกุล")}
              value={form.co_lname}
              onChange={set("co_lname")}
            />
          </Field>
        </div>
        {message.text && message.type === "error" && <p className="mt-3 text-sm text-red-600">{message.text}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" disabled={!modified || saving} onClick={() => setForm(original)} className={secondaryBtn}>
            {t("Cancel")}
          </button>
          <button type="button" disabled={!modified || !valid || saving} onClick={save} className={primaryBtn}>
            {saving && <Spinner />}
            {t("Save")}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="acc-contact-tel-current" className="mb-1.5 flex items-center gap-2 text-sm font-medium text-ink-700">
            <Phone className="h-4 w-4 text-ink-500" aria-hidden="true" /> {t("Phone Number")}
          </label>
          <ContactChange kind="tel" current={profile?.co_tel} hasPassword={profile?.has_password} onChanged={onProfileChange} />
        </div>
        <div>
          <label htmlFor="acc-contact-email-current" className="mb-1.5 flex items-center gap-2 text-sm font-medium text-ink-700">
            <Mail className="h-4 w-4 text-ink-500" aria-hidden="true" /> {t("Email")}
          </label>
          <ContactChange
            kind="email"
            current={profile?.co_email}
            hasPassword={profile?.has_password}
            onChanged={onProfileChange}
            onGoSecurity={() => {
              window.location.href = "/profile/account/security";
            }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-xs">
            <CreditCard className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-medium text-ink-900">{t("acc_tab_kyc", "ยืนยันตัวตน")}</p>
            <div className="mt-0.5">
              {profile?.citizen_verified ? (
                <Badge tone="green">
                  {t("Identity verified")} · {profile?.citizen_id_masked || ""}
                </Badge>
              ) : (
                <Badge tone="amber">{t("Not verified yet")}</Badge>
              )}
            </div>
          </div>
        </div>
        {!profile?.citizen_verified && (
          <button type="button" onClick={() => onGoTab("kyc")} className={primaryBtn}>
            {t("Verify identity")}
          </button>
        )}
      </div>
    </div>
  );
}

const ProfileDetail = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState("info");
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // force=true หลังยืนยันตัวตน (ต้องได้ข้อมูลใหม่) · ครั้งแรกใช้ cache ร่วมกับ header
  const loadProfile = useCallback(async (force = false) => {
    setError("");
    try {
      setProfile(await loadMyProfile(force === true));
    } catch (err) {
      setError(err?.message || t("Failed to load data"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    const rawTab = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("tab") : "";
    if (rawTab === "security" || rawTab === "password") {
      window.location.replace("/profile/account/security");
      return undefined;
    }
    const checkAndLoad = (force = false) => {
      if (!isLoggedIn()) {
        setProfile(null);
        redirectToLogin();
        return;
      }
      loadProfile(force);
    };
    setTab(readTab());
    checkAndLoad();
    const onPop = () => setTab(readTab());
    const onAuth = () => checkAndLoad(true);
    const onPageShow = () => checkAndLoad(true);
    window.addEventListener("popstate", onPop);
    window.addEventListener("envyz:auth", onAuth);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("envyz:auth", onAuth);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [loadProfile]);

  const goTab = (next) => {
    setTab(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (next === "info") url.searchParams.delete("tab");
      else url.searchParams.set("tab", next);
      window.history.pushState({}, "", url);
    }
  };

  const tabItems = [
    { id: "info", label: t("acc_tab_info", "ข้อมูลส่วนตัว"), icon: User },
    { id: "kyc", label: t("acc_tab_kyc", "ยืนยันตัวตน"), icon: CreditCard },
    { id: "health", label: t("acc_tab_health", "ข้อมูลสุขภาพ"), icon: HeartPulse },
    { id: "addresses", label: t("acc_tab_addresses", "ที่อยู่จัดส่ง"), icon: MapPinHouse },
    { id: "family", label: t("acc_tab_family", "สมาชิกครอบครัว"), icon: Users },
  ];

  return (
    <div className="space-y-5">
      <PillTabs items={tabItems} value={tab} onChange={goTab} ariaLabel={t("pnav_account", "ข้อมูลส่วนตัว")} />
      <Card className="p-4 sm:p-6">
        {loading ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorBlock message={error} onRetry={loadProfile} retryLabel={t("profile2_retry", "ลองใหม่")} />
        ) : (
          <>
            {tab === "info" && <InfoTab profile={profile} onProfileChange={setProfile} onGoTab={goTab} />}
            {tab === "kyc" && <KycTab profile={profile} onVerified={() => loadProfile(true)} />}
            {tab === "health" && <HealthTab profile={profile} onGoKyc={() => goTab("kyc")} />}
            {tab === "addresses" && <AddressTab profile={profile} onGoKyc={() => goTab("kyc")} />}
            {tab === "family" && <FamilyTab profile={profile} />}
          </>
        )}
      </Card>
    </div>
  );
};

export default ProfileDetail;
