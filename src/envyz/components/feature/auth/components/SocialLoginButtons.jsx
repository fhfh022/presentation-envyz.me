// SocialLoginButtons — ปุ่มเข้าสู่ระบบ/สมัครทุกช่องทางในชุดเดียว (หน้า login · หน้าสมัคร · modal ใน header) · 2026-10-12
// ช่องทางที่ยังไม่ได้ตั้งค่า env จะไม่แสดง · Google/Facebook/Apple/LINE ยังไม่มีบัญชี = สมัครให้อัตโนมัติ
import React from "react";
import LoginWithLine from "./LoginWithLine";
import LoginWithGoogle from "./LoginWithGoogle";
import LoginWithFacebook from "./LoginWithFacebook";
import LoginWithApple from "./LoginWithApple";
import LoginWithPasskey from "./LoginWithPasskey";

export default function SocialLoginButtons({ redirectPath = "", onError, showPasskey = true }) {
  return (
    // กว้างสูงสุด 400px = เพดานความกว้างของปุ่ม Google (Google วาดปุ่มเองใน iframe ขยายเกินไม่ได้)
    // → ทุกปุ่มกว้างเท่ากัน และสูง 40px เท่าปุ่ม Google ขนาด large (2026-10-12)
    <div className="peer mx-auto grid w-full max-w-100 grid-cols-1 gap-3 empty:hidden">
      {showPasskey && <LoginWithPasskey redirectPath={redirectPath} onError={onError} />}
      <LoginWithLine redirectPath={redirectPath} onError={onError} />
      <LoginWithGoogle redirectPath={redirectPath} onError={onError} />
      <LoginWithFacebook redirectPath={redirectPath} onError={onError} />
      <LoginWithApple redirectPath={redirectPath} onError={onError} />
    </div>
  );
}
