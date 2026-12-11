import { CreditCard, Wallet, Crown, User, Bell, CalendarCheck } from "lucide-react";
// เมนูผู้ใช้ใน header — ทุกลิงก์ต้องมีหน้าอยู่จริงใน src/pages/profile/** (ตรวจ 2026-10-12)
// label = key i18n · fallback = ข้อความไทยตั้งต้นเมื่อยังไม่มีคำแปล
export const UserDropDownItems = [
  { icon: <User />, label: "My Account", fallback: "บัญชีของฉัน", link: "/profile" },
  { icon: <CalendarCheck />, label: "Appointment", fallback: "นัดหมาย", link: "/profile/appointment" },
  { icon: <Wallet />, label: "menu_wallet", fallback: "กระเป๋าเงิน envyz", link: "/profile/envyzpay/topup" },
  { icon: <Crown />, label: "Membership Card", fallback: "บัตรสมาชิก", link: "/profile/envyzmember" },
  { icon: <CreditCard />, label: "My credit cards", fallback: "บัตรเครดิตของฉัน", link: "/profile/credit" },
  { icon: <Bell />, label: "auth_menu_notifications", fallback: "การแจ้งเตือน", link: "/profile/notifications" },
];
