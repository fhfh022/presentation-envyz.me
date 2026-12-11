import React, { useEffect, useState } from "react";
import "@/i18n/config";
import { SandboxGuard } from "./sandboxBootstrap";
import RealHeaderBar from "./RealHeaderBar";
import CustomerReviews from "@/components/feature/home/customerReviews";
import ReviewComponent from "@/components/feature/review/reviewComponent";
import AddressTab from "@/components/feature/profile/account/tabs/AddressTab";
import CartRecoveryPrompt from "@/components/common/CartRecoveryPrompt";
import ShoppingCart from "@/components/feature/cart/shoppingCart";
import { Card, Container, OtpField, Button } from "@/components/ui";
import { showToast } from "@/lib/toast";
import useCartStore from "@/store/cartStore";

const TABS = [
  { id: "review", label: "1. รีวิว Marquee & หน้า /review" },
  { id: "address-otp", label: "2. ที่อยู่ไทย 77 จังหวัด & OTP 6 หลัก" },
  { id: "cart-booking", label: "3. เตือนตะกร้าค้าง & กรองสล็อตเวลา/นัดภายหลัง" },
];

export default function PrtExtraPreview() {
  const [tab, setTab] = useState("review");
  const [otp, setOtp] = useState("482");
  const [clinicId, setClinicId] = useState("999002");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t && ["review", "address-otp", "cart-booking"].includes(t)) {
      setTab(t);
    }
    try {
      // Seed abandoned cart activity > 30 mins ago so CartRecoveryPrompt renders immediately
      localStorage.setItem("envyz_cart_last_activity", String(Date.now() - 40 * 60 * 1000));
      localStorage.removeItem("envyz_cart_reminder_dismissed");
    } catch {
      /* ignore */
    }
    useCartStore.getState().fetchCart?.();
  }, []);

  return (
    <SandboxGuard label="PRT Extra Components" includeToast>
      <div className="min-h-screen bg-surface pb-16">
        <RealHeaderBar currentPath={tab === "review" ? "/review" : tab === "address-otp" ? "/profile/account" : "/cart"} />

        <div className="border-b border-slate-200 bg-white/95">
          <Container className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    tab === item.id ? "bg-brand-500 text-white shadow-xs" : "bg-slate-100 text-ink-700 hover:bg-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-ink-500">Branch: PRT · Production Components</span>
          </Container>
        </div>

        {tab === "review" && (
          <div className="space-y-2 pb-10">
            <CustomerReviews />
            <ReviewComponent />
          </div>
        )}

        {tab === "address-otp" && (
          <Container className="py-6 space-y-6">
            <Card className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-ink-900">Unified 6-Digit OtpField + Global ToastHost</h3>
                  <p className="text-xs text-ink-500">
                    ช่องกรอก OTP มาตรฐานเดียวกันทั้งระบบ (รองรับวาง 6 หลัก, Auto-advance และ Toast แจ้งเตือนลอย)
                  </p>
                </div>
                <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                  OtpField.jsx · ToastHost.jsx
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <OtpField
                  id="prt-extra-otp"
                  value={otp}
                  onChange={setOtp}
                  onComplete={(code) => showToast({ message: `ยืนยันรหัส OTP ${code} สำเร็จ (ToastHost)`, tone: "success" })}
                />
                <Button
                  size="sm"
                  onClick={() =>
                    showToast(
                      otp.length === 6
                        ? { message: `ยืนยันรหัส OTP ${otp} สำเร็จ (ToastHost)`, tone: "success" }
                        : { message: "กรุณากรอกรหัส OTP ให้ครบ 6 หลัก", tone: "warning" }
                    )
                  }
                >
                  ยืนยันรหัส OTP
                </Button>
              </div>
            </Card>

            <AddressTab shopId={clinicId} onSelectClinic={setClinicId} />
          </Container>
        )}

        {tab === "cart-booking" && (
          <div>
            <Container className="pt-4">
              <div className="rounded-2xl border border-brand-200 bg-brand-50/70 px-4 py-3 text-xs text-brand-900">
                <strong>หมายเหตุการทดสอบในหน้านี้:</strong> กดปุ่ม <strong>"ระบุวันเวลานัดหมาย"</strong> ในตะกร้าเพื่อเปิด{" "}
                <code>CartAppointmentModal.jsx</code> (กรองช่วงเวลาที่ผ่านไปแล้วของวันนี้ + เลือกแพทย์ + สลับ{" "}
                <strong>"เลือกวันทีหลัง"</strong>) ส่วนการ์ด <strong>CartRecoveryPrompt.jsx</strong> จะลอยแจ้งเตือนอัตโนมัติด้านมุมขวา/ล่างครับ
              </div>
            </Container>
            <ShoppingCart />
            <CartRecoveryPrompt />
          </div>
        )}
      </div>
    </SandboxGuard>
  );
}
