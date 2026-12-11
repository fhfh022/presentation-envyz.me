// หน้ารับกลับจาก LINE Login (LIFF redirect) — envyz/api เท่านั้น (2026-10-12)
// liff.init → ถ้าล็อกอิน LINE แล้ว: getIDToken → POST /auth/loginline → setToken → กลับหน้าที่ตั้งใจไว้
// ไม่สำเร็จ = แสดงข้อความ + ปุ่มลองใหม่ (ไม่เก็บโปรไฟล์ LINE ลงเครื่องแล้ว)
import React, { useEffect, useState } from "react";
import liff from "@line/liff";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { Button } from "@/components/ui";
import { LIFF_ID, lineRedirectUri, loginWithLineIdToken, loginErrorMessage } from "./socialLogin";

const CallbackURL = () => {
  const { t } = useTranslation();
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!LIFF_ID) {
        setError(t("auth_line_not_configured"));
        return;
      }
      try {
        await liff.init({ liffId: LIFF_ID });
        if (!liff.isLoggedIn()) {
          setError(t("auth_line_not_logged_in"));
          return;
        }
        const idToken = liff.getIDToken();
        if (!idToken) {
          setError(t("auth_line_no_id_token"));
          return;
        }
        await loginWithLineIdToken(idToken);
      } catch (err) {
        if (!cancelled) setError(loginErrorMessage(err, t));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [t]);

  // ลองใหม่: ล็อกเอาต์ LINE ก่อน (กัน id token เก่าค้าง) แล้วล็อกอินใหม่
  const retry = async () => {
    setError("");
    try {
      await liff.init({ liffId: LIFF_ID });
      if (liff.isLoggedIn()) liff.logout();
      liff.login({ redirectUri: lineRedirectUri() });
    } catch (err) {
      setError(loginErrorMessage(err, t));
    }
  };

  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-12">
      <div className="card w-full max-w-md px-6 py-10 text-center sm:px-10">
        <img src="/images/line.png" alt="" aria-hidden="true" className="mx-auto mb-5 h-12 w-12" />
        {!error ? (
          <div aria-live="polite">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
            <h1 className="text-lg font-semibold text-ink-900">{t("auth_line_signing_in")}</h1>
            <p className="mt-1 text-sm text-ink-500">{t("auth_line_wait_hint", "ระบบกำลังยืนยันตัวตนกับ LINE ใช้เวลาไม่กี่วินาที")}</p>
          </div>
        ) : (
          <>
            <h1 className="text-lg font-semibold text-ink-900">{t("auth_line_failed_title", "เข้าสู่ระบบด้วย LINE ไม่สำเร็จ")}</h1>
            <p role="alert" className="mx-auto mt-2 max-w-sm text-sm text-red-600">
              {error}
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              {LIFF_ID && (
                <Button onClick={retry}>{t("auth_try_again")}</Button>
              )}
              <Button href="/login" variant="outline">
                {t("auth_back_to_login")}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CallbackURL;
