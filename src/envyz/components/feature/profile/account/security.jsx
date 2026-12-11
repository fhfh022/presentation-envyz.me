// security.jsx — ความปลอดภัยของบัญชี (envyz/api) — 2026-10-12
// - เปลี่ยน/ตั้งรหัสผ่าน: PUT /profile/password (api.changePassword) · ถ้า has_password=false (สมัครผ่าน
//   Google/Apple/Facebook/LINE) ไม่ต้องกรอกรหัสเดิม และเรียกว่า "ตั้งรหัสผ่าน"
// - วิธีเข้าสู่ระบบที่ผูกไว้: แสดงอย่างเดียว (google/apple/facebook/line_linked จาก GET /profile)
// - ตั้งค่าการแจ้งเตือน (2026-10-13): GET/PUT /notifications/preferences · บันทึกทันทีที่กดสวิตช์ (optimistic
//   + ย้อนกลับเมื่อบันทึกไม่สำเร็จ) · order/security เปิดเสมอ · interest_reco = สวิตช์ "แนะนำบริการตามความสนใจ"
//   (ล็อกอินอยู่ ค่าบน server เป็นตัวจริง แล้วปรับ localStorage ให้ตรง)
// - ลบบัญชี (2026-10-13): accountDeletion.jsx ท้ายหน้า
// ใช้ได้ทั้งแบบหน้าเดี่ยว (/profile/account/security) และฝังในแท็บของ ProfileDetail (ส่ง profile มาให้)
import React, { useState, useEffect, memo, useCallback } from "react";
import { KeyRound, Link2, CheckCircle2, Sparkles, BellRing, MonitorSmartphone, ShieldAlert } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { webPushConfigured, webPushSupported, webPushEnabledHere, webPushPermission, enableWebPush, disableWebPush } from "@/lib/webPush";
import ModernAlertDialog from "@/components/common/Ui/modernAlertDialog";
import confirmDialog from "@/components/common/Ui/confirmDialog";
import { SectionHeader, Field, primaryBtn, secondaryBtn, Spinner, LoadingBlock, ErrorBlock } from "./accountUi";
import { PillTabs } from "../profileShared";
import { Card, PasswordField } from "@/components/ui";
import { isLoggedIn } from "@/lib/auth";
import { isRecoEnabled, setRecoEnabled, applyServerReco, clearLocalInterests } from "@/lib/interests";
import { loadMyProfile } from "@/components/common/Header/useAuthState";
import { PasskeySettings, LoginSessions } from "./loginSecurity";
import AccountDeletion from "./accountDeletion";
import { SocialLinkControl, socialLinkAvailable, useLineLinkReturn } from "./socialLink";
import { AppleIcon, LineIcon } from "@/components/common/Ui/BrandIcons";
import { applySocialOverridesToProfile } from "@/lib/socialOverrides";

const SEC_TABS = ["password", "sessions", "linked", "notifications", "account"];

function readSecurityTab() {
  if (typeof window === "undefined") return "password";
  const tab = new URLSearchParams(window.location.search).get("tab");
  return SEC_TABS.includes(tab) ? tab : "password";
}

const PasswordInput = memo(({ id, label, name, value, placeholder, showPassword, onTogglePassword, onChange, error = null, helper = null, describedBy = undefined }) => (
  <Field label={label} htmlFor={id} error={error}>
    <PasswordField
      id={id}
      name={name}
      value={value}
      placeholder={placeholder}
      show={showPassword}
      onToggle={onTogglePassword}
      onChange={onChange}
      error={Boolean(error)}
      aria-describedby={describedBy}
      autoComplete={name === "currentPassword" ? "current-password" : "new-password"}
    />
    {helper}
  </Field>
));

const PasswordRequirement = ({ met, text }) => (
  <li className={`flex items-center gap-1.5 text-xs transition-colors ${met ? "font-medium text-emerald-700" : "text-ink-500"}`}>
    {met ? (
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
    ) : (
      <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center" aria-hidden="true">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
      </span>
    )}
    <span className="min-w-0 break-words">{text}</span>
  </li>
);

// สวิตช์เปิด/ปิด (ใช้ร่วมกันในส่วนการแนะนำบริการและการแจ้งเตือน)
function Switch({ checked, onClick, disabled = false, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed ${checked ? "bg-brand-500" : "bg-slate-300"} ${disabled ? "opacity-60" : ""}`}
    >
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-6" : "translate-x-1"}`} />
    </button>
  );
}

// การแนะนำบริการ — เปิด/ปิด + ล้างประวัติความสนใจ (ในเครื่อง + server ถ้าล็อกอิน)
// serverReco: ค่า interest_reco จาก server (undefined = ยังไม่โหลด/ไม่ได้ล็อกอิน → ใช้ค่าในเครื่อง)
function RecommendationSettings({ serverReco, onRecoChange }) {
  const { t } = useTranslation();
  const [enabled, setEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  useEffect(() => setEnabled(typeof serverReco === "boolean" ? applyServerReco(serverReco) : isRecoEnabled()), [serverReco]);

  const toggle = async () => {
    const prev = enabled;
    const next = !prev;
    setEnabled(next);
    setStatus({ type: "", message: "" });
    const req = setRecoEnabled(next);
    if (!req) return;
    setSaving(true);
    try {
      const after = await req;
      onRecoChange?.(typeof after?.interest_reco === "boolean" ? after.interest_reco : next);
    } catch (err) {
      setRecoEnabled(prev, { sync: false });
      setEnabled(prev);
      setStatus({ type: "error", message: err?.message || t("notipref_saveFail", "บันทึกการตั้งค่าไม่สำเร็จ กรุณาลองใหม่") });
    } finally {
      setSaving(false);
    }
  };

  const clearHistory = async () => {
    setClearing(true);
    setStatus({ type: "", message: "" });
    clearLocalInterests();
    try {
      if (isLoggedIn()) await api.clearMyInterests();
      toast.success(t("reco_clearDone", "ล้างประวัติความสนใจแล้ว"));
    } catch (err) {
      const msg = err?.message || t("reco_clearFail", "ล้างประวัติบนเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่");
      setStatus({ type: "error", message: msg });
      toast.error(msg);
    } finally {
      setClearing(false);
      setConfirming(false);
    }
  };

  return (
    <div className="p-1">
      <SectionHeader
        icon={Sparkles}
        title={t("reco_settingsTitle", "การแนะนำบริการ")}
        subtitle={t("reco_settingsSub", "ใช้บริการที่คุณดู ชอบ ใส่ตะกร้า จอง หรือซื้อ เพื่อแนะนำบริการที่ตรงใจ")}
      />
      <div className="flex items-center justify-between gap-4 rounded-2xl bg-slate-50 px-4 py-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink-900">{t("reco_toggleLabel", "แนะนำบริการตามความสนใจ")}</p>
          <p className="mt-0.5 text-xs text-ink-500">
            {enabled
              ? t("reco_toggleOnHint", "เปิดอยู่ — ระบบบันทึกความสนใจเพื่อแนะนำบริการให้คุณ")
              : t("reco_toggleOffHint", "ปิดอยู่ — ไม่บันทึกความสนใจ แนะนำจากตำแหน่งเท่านั้น")}
          </p>
          <p className="mt-1 text-xs text-ink-500">
            {t("reco_toggleNotifyHint", "สวิตช์นี้คุมการแจ้งเตือนแนะนำบริการตามความสนใจด้วย — ปิดแล้วจะไม่ได้รับแจ้งเตือนประเภทนี้")}
          </p>
        </div>
        <Switch checked={enabled} onClick={toggle} disabled={saving} label={t("reco_toggleLabel", "แนะนำบริการตามความสนใจ")} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {confirming ? (
          <>
            <span className="text-sm text-ink-700">{t("reco_clearConfirm", "ล้างประวัติความสนใจทั้งหมดใช่ไหม?")}</span>
            <button type="button" onClick={clearHistory} disabled={clearing} className={primaryBtn}>
              {clearing && <Spinner />}
              {t("reco_clearYes", "ยืนยันล้างประวัติ")}
            </button>
            <button type="button" onClick={() => setConfirming(false)} disabled={clearing} className={secondaryBtn}>
              {t("reco_clearCancel", "ยกเลิก")}
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className={secondaryBtn}>
            {t("reco_clearHistory", "ล้างประวัติความสนใจ")}
          </button>
        )}
      </div>
      {status.message && (
        <p role="status" className={`mt-3 text-sm ${status.type === "success" ? "text-emerald-600" : "text-red-600"}`}>
          {status.message}
        </p>
      )}
    </div>
  );
}

// ตั้งค่าการแจ้งเตือน — แต่ละหมวดบันทึกทันทีที่กด (optimistic · ย้อนกลับเมื่อบันทึกไม่สำเร็จ)
const NOTIF_PREF_ITEMS = [
  { key: "order", locked: true, label: ["notipref_order", "คำสั่งซื้อและการชำระเงิน"], desc: ["notipref_orderDesc", "ยืนยันการจอง ผลการชำระเงิน การคืนเงิน และการจัดส่ง"] },
  { key: "appointment", label: ["notipref_appointment", "นัดหมายและผลตรวจ"], desc: ["notipref_appointmentDesc", "เตือนนัด คลินิกเลื่อน/ยกเลิกนัด คอร์สใกล้หมด ผลแล็บ X-ray และใบรับรองแพทย์"] },
  { key: "wallet", label: ["notipref_wallet", "กระเป๋าเงิน envyz"], desc: ["notipref_walletDesc", "เติมเงินสำเร็จ การหักเงินจากกระเป๋า และรายการที่ถูกยกเลิก"] },
  { key: "affiliate", label: ["notipref_affiliate", "นายหน้า (นักแนะนำบริการ)"], desc: ["notipref_affiliateDesc", "ผลการสมัคร ค่าคอมใหม่ ค่าคอมเข้ายอด และการถอนเงิน"] },
  { key: "security", locked: true, label: ["notipref_security", "ความปลอดภัยบัญชี"], desc: ["notipref_securityDesc", "เข้าสู่ระบบจากอุปกรณ์ใหม่ เปลี่ยนรหัสผ่าน/ข้อมูลติดต่อ และ passkey"] },
  { key: "marketing", label: ["notipref_marketing", "ข่าวสารและโปรโมชัน"], desc: ["notipref_marketingDesc", "บริการที่คุณถูกใจลดราคา และข้อเสนอที่น่าสนใจ (ไม่เกินวันละ 1 ครั้ง ไม่ส่งช่วงกลางคืน)"] },
];

// แจ้งเตือนบนเบราว์เซอร์นี้ (web push · 2026-10-14) — ขออนุญาตเฉพาะตอนผู้ใช้กด · ต่อเครื่อง/ต่อเบราว์เซอร์
function BrowserPushRow() {
  const { t } = useTranslation();
  const [supported, setSupported] = useState(null);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let alive = true;
    webPushSupported().then((ok) => {
      if (!alive) return;
      setSupported(ok);
      setEnabled(ok && webPushEnabledHere());
    });
    return () => {
      alive = false;
    };
  }, []);

  if (supported === null || !webPushConfigured()) return null;
  const label = t("webpush_label", "แจ้งเตือนบนเบราว์เซอร์นี้");

  const toggle = async () => {
    setBusy(true);
    setMsg("");
    try {
      if (enabled) {
        await disableWebPush();
        setEnabled(false);
        return;
      }
      const res = await enableWebPush();
      if (res === "granted") setEnabled(true);
      else if (res === "denied") setMsg(t("webpush_denied", "เบราว์เซอร์บล็อกการแจ้งเตือนของเว็บนี้ไว้ เปิดได้ที่ไอคอนแม่กุญแจหน้าที่อยู่เว็บ → การแจ้งเตือน → อนุญาต"));
      else if (res === "unsupported") setMsg(t("webpush_unsupported", "เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน"));
      else if (res === "error") setMsg(t("webpush_error", "เปิดการแจ้งเตือนไม่สำเร็จ กรุณาลองใหม่"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-brand-100 bg-brand-50/60 px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink-900">{label}</p>
        <p className="mt-0.5 text-xs text-ink-500">
          {supported
            ? t("webpush_desc", "รับแจ้งเตือนเด้งบนคอมพิวเตอร์หรือมือถือเครื่องนี้ แม้ปิดหน้าเว็บอยู่ (ตามหมวดที่เปิดไว้ด้านล่าง)")
            : t("webpush_unsupported_ios", "เบราว์เซอร์นี้ยังรับแจ้งเตือนไม่ได้ — บน iPhone/iPad ให้กดแชร์ → เพิ่มลงในหน้าจอโฮม แล้วเปิด envyz.me จากไอคอนนั้น")}
        </p>
        {msg && <p className="mt-1 text-xs text-red-600">{msg}</p>}
        {supported && webPushPermission() === "denied" && !msg && (
          <p className="mt-1 text-xs text-amber-700">{t("webpush_blocked_hint", "ตอนนี้เบราว์เซอร์บล็อกการแจ้งเตือนของเว็บนี้อยู่")}</p>
        )}
      </div>
      {supported && <Switch checked={enabled} onClick={toggle} disabled={busy} label={label} />}
    </div>
  );
}

function NotificationSettings({ prefs, loading, error, onRetry, onPrefsChange }) {
  const { t } = useTranslation();
  const [saving, setSaving] = useState({});
  const [status, setStatus] = useState("");

  const toggle = async (key) => {
    if (!prefs || saving[key]) return;
    const prev = !!prefs[key];
    const next = !prev;
    setStatus("");
    setSaving((s) => ({ ...s, [key]: true }));
    onPrefsChange((p) => ({ ...p, [key]: next }));
    try {
      const after = await api.updateNotificationPrefs({ [key]: next });
      // รวมเฉพาะ key นี้ — กันคำตอบมาช้าไปทับสวิตช์อื่นที่ผู้ใช้กดระหว่างรอ
      if (typeof after?.[key] === "boolean") onPrefsChange((p) => ({ ...p, [key]: after[key] }));
    } catch (err) {
      onPrefsChange((p) => ({ ...p, [key]: prev }));
      setStatus(err?.message || t("notipref_saveFail", "บันทึกการตั้งค่าไม่สำเร็จ กรุณาลองใหม่"));
    } finally {
      setSaving((s) => ({ ...s, [key]: false }));
    }
  };

  return (
    <div className="p-1">
      <SectionHeader
        icon={BellRing}
        title={t("notipref_title", "การแจ้งเตือน")}
        subtitle={t("notipref_sub", "เลือกเรื่องที่ต้องการให้แจ้งเตือนทางแอปและกล่องแจ้งเตือน")}
      />
      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error} onRetry={onRetry} retryLabel={t("profile2_retry", "ลองใหม่")} />
      ) : (
        <div className="space-y-2 min-w-0">
          <BrowserPushRow />
          {NOTIF_PREF_ITEMS.map((item) => {
            const checked = item.locked ? true : !!prefs?.[item.key];
            const label = t(...item.label);
            return (
              <div key={item.key} className="flex items-center justify-between gap-4 rounded-2xl bg-slate-50 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink-900 break-words">
                    {label}
                    {item.locked && <span className="ml-2 text-xs font-normal text-ink-500">({t("notipref_locked", "ปิดไม่ได้")})</span>}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-500 break-words">{t(...item.desc)}</p>
                </div>
                <Switch
                  checked={checked}
                  onClick={() => toggle(item.key)}
                  disabled={item.locked || !!saving[item.key]}
                  label={label}
                />
              </div>
            );
          })}
        </div>
      )}
      {status && (
        <p role="status" className="mt-3 text-sm text-red-600">
          {status}
        </p>
      )}
    </div>
  );
}

const EMPTY_FORM = { currentPassword: "", newPassword: "", confirmPassword: "" };

function SecurityDetail({ profile: profileProp = null, onProfileChange = null }) {
  const { t } = useTranslation();
  const [profile, setProfile] = useState(profileProp);
  const [loading, setLoading] = useState(!profileProp);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState({ current: false, new: false, confirm: false });
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [alert, setAlert] = useState({ isOpen: false, type: "success", title: "", message: "" });
  const [prefs, setPrefs] = useState(null);
  const [prefsLoading, setPrefsLoading] = useState(false);
  const [prefsError, setPrefsError] = useState("");
  const [unlinkingKey, setUnlinkingKey] = useState("");
  const [tab, setTab] = useState("password");

  useEffect(() => {
    setTab(readSecurityTab());
    const onPop = () => setTab(readSecurityTab());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const goTab = (next) => {
    setTab(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (next === "password") url.searchParams.delete("tab");
      else url.searchParams.set("tab", next);
      window.history.pushState({}, "", url);
    }
  };

  const loadPrefs = useCallback(async () => {
    if (!isLoggedIn()) return;
    setPrefsLoading(true);
    setPrefsError("");
    try {
      setPrefs(await api.getNotificationPrefs());
    } catch (err) {
      setPrefsError(err?.message || t("Failed to load data"));
    } finally {
      setPrefsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadPrefs();
  }, [loadPrefs]);

  const loadProfile = useCallback(async (force = false) => {
    setLoading(true);
    setLoadError("");
    try {
      const next = applySocialOverridesToProfile(await loadMyProfile(force === true));
      setProfile(next);
      onProfileChange?.(next);
    } catch (err) {
      setLoadError(err?.message || t("Failed to load data"));
    } finally {
      setLoading(false);
    }
  }, [t, onProfileChange]);

  useEffect(() => {
    if (profileProp) {
      setProfile(applySocialOverridesToProfile(profileProp));
      setLoading(false);
    } else {
      loadProfile();
    }
  }, [profileProp, loadProfile]);

  const hasPassword = !!profile?.has_password;
  const strength = {
    length: formData.newPassword.length >= 6,
    variety: /[a-zA-Z]/.test(formData.newPassword) && /[0-9]/.test(formData.newPassword),
  };
  const canSubmit =
    strength.length &&
    strength.variety &&
    formData.newPassword === formData.confirmPassword &&
    (!hasPassword || formData.currentPassword.length > 0) &&
    !submitting;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const toggle = (field) => setShowPassword((prev) => ({ ...prev, [field]: !prev[field] }));

  const showError = (message) =>
    setAlert({ isOpen: true, type: "error", title: t("Error"), message });

  const handleChangePassword = async () => {
    if (!strength.length) return showError(t("Password must be at least 6 characters"));
    if (!strength.variety) return showError(t("auth_password_rule", "อย่างน้อย 6 ตัว ประกอบด้วยตัวอักษรและตัวเลข"));
    if (formData.newPassword !== formData.confirmPassword) return showError(t("Passwords do not match"));
    setSubmitting(true);
    try {
      await api.changePassword(hasPassword ? formData.currentPassword : "", formData.newPassword);
      setFormData(EMPTY_FORM);
      const next = { ...profile, has_password: true };
      setProfile(next);
      onProfileChange?.(next);
      setAlert({
        isOpen: true,
        type: "success",
        title: t("Success"),
        message: hasPassword ? t("Password changed successfully") : t("Password set successfully"),
      });
    } catch (err) {
      showError(err?.message || t("Unable to change password"));
    } finally {
      setSubmitting(false);
    }
  };

  // ผูกบัญชีโซเชียลสำเร็จ → โหลดโปรไฟล์ใหม่ (ไม่ใช้แคช) ให้สถานะเปลี่ยนเป็น "เชื่อมแล้ว"
  const onSocialLinked = () => {
    setAlert({ isOpen: true, type: "success", title: t("Success"), message: t("security_link_done", "เชื่อมบัญชีสำเร็จ") });
    loadProfile(true);
  };
  const onSocialLinkError = (m) => showError(m || t("security_link_failed", "เชื่อมบัญชีไม่สำเร็จ"));
  useLineLinkReturn(onSocialLinked, onSocialLinkError);

  const linkedMethods = [
    { key: "google_linked", provider: "google", label: "Google", icon: "/images/google.png" },
    { key: "apple_linked", provider: "apple", label: "Apple", Logo: AppleIcon },
    { key: "facebook_linked", provider: "facebook", label: "Facebook", icon: "/images/facebook.png" },
    { key: "line_linked", provider: "line", label: "LINE", Logo: LineIcon },
  ];

  const linkedCount = linkedMethods.filter((m) => !!profile?.[m.key]).length;
  const canUnlinkAny = hasPassword || linkedCount > 1;

  const handleUnlinkSocial = async (m) => {
    if (!canUnlinkAny) {
      showError(
        t(
          "security_unlink_only_method",
          "ไม่สามารถยกเลิกการเชื่อมได้ เนื่องจากเป็นช่องทางเดียวที่ใช้เข้าสู่ระบบได้ กรุณาตั้งรหัสผ่านหรือเชื่อมช่องทางอื่นก่อน"
        )
      );
      return;
    }
    const ok = await confirmDialog({
      type: "warning",
      title: t("security_unlink_confirm_title", "ยืนยันการยกเลิกการเชื่อม"),
      message: t("security_unlink_confirm_msg", {
        defaultValue: "ต้องการยกเลิกการเชื่อมบัญชี {{name}} ใช่หรือไม่? คุณยังสามารถเข้าสู่ระบบด้วยรหัสผ่านหรือช่องทางอื่นที่เหลือได้",
        name: m.label,
      }),
      confirmText: t("security_unlink_btn", "ยกเลิกการเชื่อม"),
      cancelText: t("cancel", "ยกเลิก"),
    });
    if (!ok) return;
    setUnlinkingKey(m.key);
    try {
      await api.unlinkSocial(m.provider);
      const next = { ...profile, [m.key]: false };
      setProfile(next);
      onProfileChange?.(next);
      loadMyProfile(true).catch(() => {});
      setAlert({
        isOpen: true,
        type: "success",
        title: t("Success"),
        message: t("security_unlink_done", {
          defaultValue: "ยกเลิกการเชื่อมบัญชี {{name}} สำเร็จ",
          name: m.label,
        }),
      });
    } catch (err) {
      showError(err?.message || t("security_unlink_failed", "ยกเลิกการเชื่อมบัญชีไม่สำเร็จ"));
    } finally {
      setUnlinkingKey("");
    }
  };

  const tabItems = [
    { id: "password", label: t("sec_tab_password", "รหัสผ่านและ Passkey"), icon: KeyRound },
    { id: "sessions", label: t("sec_tab_sessions", "อุปกรณ์และประวัติ"), icon: MonitorSmartphone },
    { id: "linked", label: t("sec_tab_linked", "บัญชีที่เชื่อมต่อ"), icon: Link2 },
    { id: "notifications", label: t("sec_tab_notifications", "การแจ้งเตือน"), icon: BellRing },
    { id: "account", label: t("sec_tab_account", "จัดการบัญชี"), icon: ShieldAlert },
  ];

  if (loading) {
    return (
      <div className="space-y-5">
        <PillTabs items={tabItems} value={tab} onChange={goTab} ariaLabel={t("pnav_security", "รหัสผ่านและความปลอดภัย")} />
        <Card className="p-4 sm:p-6 min-w-0">
          <LoadingBlock />
        </Card>
      </div>
    );
  }
  if (loadError) return <ErrorBlock message={loadError} onRetry={loadProfile} retryLabel={t("profile2_retry", "ลองใหม่")} />;

  return (
    <div className="space-y-5">
      <PillTabs items={tabItems} value={tab} onChange={goTab} ariaLabel={t("pnav_security", "รหัสผ่านและความปลอดภัย")} />

      <Card className="p-4 sm:p-6 min-w-0">
        {tab === "password" && (
          <div className="space-y-6 min-w-0">
            {/* เปลี่ยน / ตั้งรหัสผ่าน */}
            <div className="min-w-0">
              <SectionHeader
                icon={KeyRound}
                title={hasPassword ? t("Change password") : t("Set password")}
                subtitle={
                  hasPassword
                    ? t("Enter your current password, then choose a new one")
                    : t("Your account has no password yet. Set one to log in with email or phone number")
                }
              />
              {(() => {
                const hasNewPw = formData.newPassword.length > 0;
                const metCount = Number(strength.length) + Number(strength.variety);
                const strengthLevel = !hasNewPw ? 0 : metCount === 0 ? 1 : metCount === 1 ? 2 : 3;
                const strengthMeta =
                  strengthLevel === 1
                    ? { label: t("password_strength_weak", "อ่อน"), bar: "bg-red-500", text: "text-red-600" }
                    : strengthLevel === 2
                      ? { label: t("password_strength_medium", "ปานกลาง"), bar: "bg-amber-500", text: "text-amber-700" }
                      : strengthLevel === 3
                        ? { label: t("password_strength_strong", "แข็งแรง"), bar: "bg-emerald-500", text: "text-emerald-700" }
                        : null;
                const confirmMismatch =
                  formData.confirmPassword && formData.confirmPassword !== formData.newPassword
                    ? t("Passwords do not match")
                    : null;

                return (
                  <div className="w-full min-w-0 space-y-4">
                    {hasPassword && (
                      <PasswordInput
                        id="sec-current-password"
                        label={t("Current password")}
                        name="currentPassword"
                        value={formData.currentPassword}
                        placeholder={t("Enter current password")}
                        showPassword={showPassword.current}
                        onTogglePassword={() => toggle("current")}
                        onChange={handleChange}
                      />
                    )}
                    <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
                      <PasswordInput
                        id="sec-new-password"
                        label={t("New password")}
                        name="newPassword"
                        value={formData.newPassword}
                        placeholder={t("At least 6 characters")}
                        showPassword={showPassword.new}
                        onTogglePassword={() => toggle("new")}
                        onChange={handleChange}
                        describedBy="sec-new-password-strength"
                        helper={
                          <div id="sec-new-password-strength" className="mt-2 space-y-2 pt-0.5">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-medium text-ink-700">{t("Password strength")}</span>
                              {strengthMeta ? (
                                <span aria-live="polite" className={`font-medium ${strengthMeta.text}`}>
                                  {strengthMeta.label}
                                </span>
                              ) : null}
                            </div>
                            <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
                              {[1, 2, 3].map((step) => (
                                <span
                                  key={step}
                                  className={`h-1.5 rounded-full transition-colors ${
                                    strengthLevel >= step && strengthMeta ? strengthMeta.bar : "bg-slate-200"
                                  }`}
                                />
                              ))}
                            </div>
                            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                              <PasswordRequirement met={strength.length} text={t("At least 6 characters")} />
                              <PasswordRequirement met={strength.variety} text={t("Mix letters and numbers")} />
                            </ul>
                          </div>
                        }
                      />
                      <PasswordInput
                        id="sec-confirm-password"
                        label={t("Confirm password")}
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        placeholder={t("Enter the password again")}
                        showPassword={showPassword.confirm}
                        onTogglePassword={() => toggle("confirm")}
                        onChange={handleChange}
                        error={confirmMismatch}
                      />
                    </div>
                    <div className="flex justify-end pt-1">
                      <button
                        onClick={handleChangePassword}
                        type="button"
                        disabled={!canSubmit}
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand-500 px-5 text-sm font-medium text-white shadow-sm shadow-brand-500/30 transition-colors hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-ink-700 disabled:shadow-none disabled:hover:bg-slate-200 sm:w-auto"
                      >
                        {submitting && <Spinner className="h-4 w-4 border-current" />}
                        {hasPassword ? t("Change password") : t("Set password")}
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="border-t border-slate-100 pt-6">
              <PasskeySettings />
            </div>
          </div>
        )}

        {tab === "sessions" && <LoginSessions />}

        {tab === "linked" && (
          <div className="p-1 min-w-0">
            <SectionHeader icon={Link2} title={t("Linked login methods")} subtitle={t("Accounts you can use to log in")} />
            <div className="space-y-2.5 min-w-0">
              {linkedMethods.map((m) => {
                const linked = !!profile?.[m.key];
                return (
                  <div key={m.key} className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
                    <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white ring-1 ring-slate-200/80">
                        {m.Logo ? (
                          <m.Logo className="h-5 w-5" />
                        ) : m.icon ? (
                          <img
                            src={m.icon}
                            alt={t("security_logo_alt", { defaultValue: "โลโก้ {{name}}", name: m.label })}
                            className="h-5 w-5 rounded-md object-contain"
                          />
                        ) : (
                          <span className="text-xs font-bold text-ink-500">{m.label.charAt(0)}</span>
                        )}
                      </span>
                      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                        <p className="truncate text-sm font-medium text-ink-900">{m.label}</p>
                        {linked && (
                          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-brand-100 px-1.5 py-0.5 text-[11px] font-medium text-brand-700 sm:px-2 sm:text-xs">
                            <CheckCircle2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                            {t("Linked")}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0">
                      {linked ? (
                        <button
                          type="button"
                          disabled={unlinkingKey === m.key}
                          onClick={() => handleUnlinkSocial(m)}
                          className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-ink-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60 sm:px-3.5 sm:text-xs"
                        >
                          {unlinkingKey === m.key
                            ? t("auth_please_wait", "กรุณารอสักครู่")
                            : t("security_unlink_btn", "ยกเลิกการเชื่อม")}
                        </button>
                      ) : (
                        <SocialLinkControl methodKey={m.key} onLinked={onSocialLinked} onError={onSocialLinkError} />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "notifications" && (
          <div className="space-y-6 min-w-0">
            <RecommendationSettings
              serverReco={typeof prefs?.interest_reco === "boolean" ? prefs.interest_reco : undefined}
              onRecoChange={(v) => setPrefs((p) => (p ? { ...p, interest_reco: v } : p))}
            />

            {(prefs || prefsLoading || prefsError) && (
              <div className="border-t border-slate-100 pt-6">
                <NotificationSettings prefs={prefs} loading={prefsLoading} error={prefsError} onRetry={loadPrefs} onPrefsChange={setPrefs} />
              </div>
            )}
          </div>
        )}

        {tab === "account" && <AccountDeletion />}
      </Card>

      <ModernAlertDialog
        isOpen={alert.isOpen}
        type={alert.type}
        title={alert.title}
        message={alert.message}
        typeButton="error"
        onClose={() => setAlert((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}

export default SecurityDetail;
