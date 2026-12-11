// KycTab.jsx — ยืนยันตัวตนด้วยเลขบัตรประชาชน (POST /auth/onlinesyncenvy) — ต้นแบบ envyz/app/app/profile/kyc.js
// - ผูกสำเร็จได้ access_token ใหม่ (มี citizen_id/customer_id/shop_id) → setToken ทับของเดิมทันที
// - บัตรตรงหลายคลินิก → API ตอบ code "shop_id_required" + รายชื่อคลินิกใน data → ให้เลือกแล้วส่งซ้ำ
// - สำเร็จแล้วโหลดรายชื่อคลินิกใหม่ (useClinicStore.fetchClinics(true))
// - 🔒 2026-10-18: 2 ขั้น — ส่งเลขบัตร → API ส่ง OTP ไปเบอร์ที่คลินิกบันทึกไว้ (data.otp_required) → กรอก OTP แล้วส่งซ้ำพร้อม otp
import React, { useState } from "react";
import { ShieldCheck, ShieldAlert, CreditCard } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { setToken } from "@/lib/auth";
import { useClinicStore } from "@/store/clinicStore";
import { OtpField } from "@/components/ui";
import { SectionHeader, Field, getInputClass, primaryBtn, Spinner } from "../accountUi";
import ModernAlertDialog from "@/components/common/Ui/modernAlertDialog";

const formatIdCard = (digits) => {
  const d = digits.slice(0, 13);
  const parts = [d.slice(0, 1), d.slice(1, 5), d.slice(5, 10), d.slice(10, 12), d.slice(12, 13)];
  return parts.filter(Boolean).join("-");
};

const isValidCitizenId = (id) => {
  if (!/^\d{13}$/.test(id)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(id.charAt(i)) * (13 - i);
  return (11 - (sum % 11)) % 10 === Number(id.charAt(12));
};

export default function KycTab({ profile, onVerified }) {
  const { t } = useTranslation();
  const [citizenId, setCitizenId] = useState("");
  const [shopChoices, setShopChoices] = useState([]);
  const [needsShop, setNeedsShop] = useState(false);
  const [shopId, setShopId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [otpSent, setOtpSent] = useState(null); // { tel_masked, shop_name } หลังส่ง OTP แล้ว
  const [otp, setOtp] = useState("");

  const verified = !!profile?.citizen_verified;
  const [unlinking, setUnlinking] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(false);

  // ยกเลิกการเชื่อมเลขบัตร (2026-10-18) — POST /auth/onlineunsyncenvy ได้โทเคนใหม่ที่ไม่ผูกคลินิก
  // ยืนยันด้วย ModernAlertDialog ของเว็บ (เดิม window.confirm ของเบราว์เซอร์)
  const unlink = async () => {
    setUnlinking(true);
    setError("");
    try {
      const data = await api.onlineUnsyncEnvy();
      if (data?.access_token) setToken(data.access_token);
      await useClinicStore.getState().fetchClinics(true);
      setSuccess(t("Citizen ID unlinked"));
      await onVerified?.();
    } catch (err) {
      setError(err?.message || t("Unable to unlink"));
    } finally {
      setUnlinking(false);
      setConfirmUnlink(false);
    }
  };
  const idValid = isValidCitizenId(citizenId);

  const submit = async () => {
    if (!idValid || (needsShop && !shopId) || (otpSent && otp.length !== 6)) return;
    setSubmitting(true);
    setError("");
    try {
      const payload = { co_citizen_id: citizenId };
      if (needsShop && shopId) payload.shop_id = Number(shopId);
      if (otpSent) payload.otp = otp;
      const data = await api.onlineSyncEnvy(payload);
      if (data?.otp_required) {
        setOtpSent({ tel_masked: data.tel_masked, shop_name: data.shop_name });
        setOtp("");
        return;
      }
      if (data?.access_token) setToken(data.access_token);
      setOtpSent(null);
      setOtp("");
      await useClinicStore.getState().fetchClinics(true);
      setCitizenId("");
      setNeedsShop(false);
      setShopChoices([]);
      setShopId(null);
      setSuccess(t("Identity verified. Your clinic data is now linked"));
      await onVerified?.();
    } catch (err) {
      if (err?.code === "otp_restart" || err?.code === "otp_locked") {
        setOtpSent(null);
        setOtp("");
        setError(err?.message || t("Unable to verify identity"));
      } else if (err?.code === "shop_id_required") {
        setNeedsShop(true);
        setShopChoices(Array.isArray(err.data?.data) ? err.data.data : []);
        setError(t("This citizen ID is registered with several clinics. Please choose one"));
      } else if (/This citizen has/i.test(err?.message || "")) {
        setError(t("This citizen ID is already linked to another envyz account"));
      } else if (/Customer Invalid|Error Get Customer/i.test(err?.message || "")) {
        setError(t("No clinic customer record was found for this citizen ID"));
      } else {
        setError(err?.message || t("Unable to verify identity"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader icon={CreditCard} title={t("Identity verification")} subtitle={t("Link your account with clinics using your citizen ID")} />

      <div className={`flex flex-col items-center text-center rounded-2xl p-6 ${verified ? "bg-brand-50" : "bg-amber-50"}`}>
        <div className={`mb-3 h-16 w-16 rounded-full flex items-center justify-center ${verified ? "bg-brand-500" : "bg-amber-500"}`}>
          {verified ? <ShieldCheck className="w-8 h-8 text-white" /> : <ShieldAlert className="w-8 h-8 text-white" />}
        </div>
        <p className="text-lg font-semibold text-ink-900">{verified ? t("Identity verified") : t("Not verified yet")}</p>
        <p className="text-sm text-ink-500 mt-1">
          {verified
            ? t("Your account is linked with your clinic records")
            : t("Verify your citizen ID to see your courses, points, lab results and bills from the clinics")}
        </p>
        {verified && profile?.citizen_id_masked && (
          <span className="mt-3 px-3 py-1 rounded-full bg-white text-sm font-medium text-ink-700">
            {t("Citizen ID")}: {profile.citizen_id_masked}
          </span>
        )}
        {verified && (
          <button type="button" onClick={() => setConfirmUnlink(true)} disabled={unlinking} className="mt-4 text-sm font-medium text-red-600 hover:underline disabled:opacity-50">
            {unlinking ? t("Unlinking...") : t("Unlink citizen ID")}
          </button>
        )}
      </div>

      {success && <div className="p-3 rounded-xl bg-brand-50 text-sm text-brand-700">{success}</div>}

      {!verified && (
        <div className="grid gap-5 md:max-w-md">
          <Field
            label={t("Citizen ID")}
            htmlFor="kyc-citizen-id"
            required
            hint={t("13 digits")}
            error={citizenId.length === 13 && !idValid ? t("Invalid citizen ID") : null}
          >
            <input
              id="kyc-citizen-id"
              type="text"
              inputMode="numeric"
              aria-invalid={citizenId.length === 13 && !idValid}
              value={formatIdCard(citizenId)}
              placeholder="x-xxxx-xxxxx-xx-x"
              onChange={(e) => {
                setCitizenId(e.target.value.replace(/\D/g, "").slice(0, 13));
                setError("");
                setOtpSent(null);
                setOtp("");
              }}
              className={getInputClass(citizenId.length === 13 && !idValid, { className: "font-mono tabular-nums" })}
            />
          </Field>

          {needsShop && (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-ink-700">{t("Choose clinic")}</p>
              {shopChoices.length === 0 ? (
                <p className="text-sm text-amber-600">{t("No clinic list was returned. Please try again")}</p>
              ) : (
                shopChoices.map((s) => (
                  <label
                    key={s.shop_id}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition-colors ${
                      shopId === s.shop_id ? "border-brand-500 bg-brand-50" : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="kyc_shop"
                      className="h-4 w-4 accent-brand-600"
                      checked={shopId === s.shop_id}
                      onChange={() => setShopId(s.shop_id)}
                    />
                    <span className="text-sm font-medium text-ink-900">{s.shop_name}</span>
                  </label>
                ))
              )}
            </div>
          )}

          {otpSent && (
            <Field
              label={t("OTP code")}
              htmlFor="kyc-otp"
              required
              hint={t("Sent to the phone number registered with the clinic") + (otpSent.tel_masked ? ` (${otpSent.tel_masked})` : "")}
            >
              <OtpField
                id="kyc-otp"
                value={otp}
                disabled={submitting}
                error={Boolean(error)}
                autoFocus
                onChange={(val) => {
                  setOtp(val);
                  setError("");
                }}
              />
            </Field>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div>
            <button type="button" onClick={submit} disabled={!idValid || (needsShop && !shopId) || (otpSent && otp.length !== 6) || submitting} className={primaryBtn}>
              {submitting && <Spinner />}
              {otpSent ? t("Confirm OTP") : t("Send OTP")}
            </button>
          </div>
        </div>
      )}
      <ModernAlertDialog
        isOpen={confirmUnlink}
        type="warning"
        title={t("Unlink citizen ID")}
        message={t("Unlink your citizen ID from clinic records?")}
        onClose={() => !unlinking && setConfirmUnlink(false)}
        onConfirm={unlink}
        isLoanding={unlinking}
      />
    </div>
  );
}
