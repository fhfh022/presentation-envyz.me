// หน้าเข้าสู่ระบบ — envyz/api เท่านั้น (2026-10-12)
// อีเมลหรือเบอร์โทร + รหัสผ่าน → POST /auth/loginenvy · LINE (LIFF) → /auth/loginline · Google → /auth/logingoogle
// สำเร็จ = เก็บแค่ access token (setToken) แล้วกลับหน้าที่ตั้งใจไว้ (?redirect=)
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import LoginForm from "./components/LoginForm";
import { AuthShell, LegalNote } from "./components/AuthShell";
import { isLoggedIn, redirectAfterLogin } from "@/lib/auth";

export default function SignInPage() {
  const { t } = useTranslation();
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    // ล็อกอินอยู่แล้ว (2026-10-18) — ไม่ต้องแสดงหน้าเข้าสู่ระบบซ้ำ
    if (isLoggedIn()) {
      redirectAfterLogin("/");
      return;
    }
    setHasMounted(true);
  }, []);

  if (!hasMounted) return <div className="min-h-[70vh]" />;

  return (
    <AuthShell
      title={t("auth_login_title", "ยินดีต้อนรับกลับมา")}
      subtitle={t("auth_login_subtitle", "เข้าสู่ระบบเพื่อจองคอร์ส ดูนัดหมาย และชำระเงินกับคลินิกที่คุณชอบ")}
      footer={<LegalNote action="login" />}
    >
      <LoginForm />
    </AuthShell>
  );
}
