// ปุ่ม "เข้าสู่ระบบด้วย Passkey" (WebAuthn · discoverable) → /auth/passkey/begin + finish · 2026-10-12
// แสดงเมื่อเบราว์เซอร์รองรับ · ต้องเพิ่ม passkey ที่หน้า โปรไฟล์ → ความปลอดภัย ก่อนถึงจะใช้ได้
import React, { useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";
import { Fingerprint } from "lucide-react";
import "@/i18n/config";
import api from "@/lib/api";
import { passkeySupported, getPasskey, isPasskeyCancel } from "@/lib/webauthn";
import { finishLogin, loginErrorMessage } from "./socialLogin";
import SocialButton from "./socialButton";

export default function LoginWithPasskey({ redirectPath = "", onError }) {
  const { t } = useTranslation();
  const [supported, setSupported] = useState(false);
  const [loading, setLoading] = useState(false);
  useEffect(() => setSupported(passkeySupported()), []);
  if (!supported) return null;

  const fail = (msg) => (onError ? onError(msg) : toast.error(msg));
  const handleClick = async () => {
    setLoading(true);
    try {
      const begin = await api.passkeyLoginBegin();
      const credential = await getPasskey(begin.options);
      await finishLogin(api.passkeyLoginFinish(begin.challenge_id, credential), redirectPath || "/");
    } catch (err) {
      if (!isPasskeyCancel(err)) fail(loginErrorMessage(err, t));
      setLoading(false);
    }
  };

  return (
    <SocialButton
      tone="brand"
      onClick={handleClick}
      disabled={loading}
      icon={<Fingerprint className="h-5 w-5" aria-hidden="true" />}
      label={loading ? t("auth_please_wait") : t("auth_login_with_passkey", "เข้าสู่ระบบด้วย Passkey")}
    />
  );
}
