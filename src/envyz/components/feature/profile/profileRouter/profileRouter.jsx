// หน้าภาพรวมบัญชี /profile — redesign 2026-10-12 เป็นแดชบอร์ด
// ข้อมูลจริงเท่านั้น: GET /profile (ชื่อ) · GET /profile/membership (ระดับ/แต้ม/วงเงินคลินิก) · GET /wallet (ยอดกระเป๋า)
// หน้านี้ไม่ได้ห่อด้วย ProfileSidebarLayouts ใน .astro → ห่อเองที่นี่ (desktop มี sidebar · มือถือมีเมนูจัดกลุ่มด้านล่าง)
import React, { useEffect, useState } from "react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import { Wallet, Star, Coins, ChevronRight, CalendarCheck, Package, FlaskConical, Plus, LogOut } from "lucide-react";
import api from "@/lib/api";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import { logout, profileDisplayName } from "@/components/common/Header/useAuthState";
import ModernAlertDialog from "@/components/common/Ui/modernAlertDialog";
import ProfileSidebarLayout from "@/components/layouts/profileSidebarLayouts";
import { Card, Skeleton, Button, cx } from "@/components/ui";
import { PROFILE_NAV, Avatar, tierOf } from "../profileShared";
import { useWallet, bahtFull } from "../envyzpay/walletShared";
import { levelName, levelProgress } from "../records/membership";
import { money } from "../records/recordsShared";
import { loadMyProfile } from "@/components/common/Header/useAuthState";
import { loadMyMembership } from "@/components/feature/profile/profileShared";

function StatTile({ icon: Icon, label, value, hint, href, loading }) {
  return (
    <a href={href} className="card card-hover group flex flex-col gap-2 p-3 sm:gap-3 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-600 sm:h-10 sm:w-10 sm:rounded-2xl">
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600 sm:h-4 sm:w-4" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-[11px] text-ink-500 sm:text-sm">{label}</p>
        {loading ? (
          <Skeleton className="mt-1 h-5 w-16 sm:h-7 sm:w-24" />
        ) : (
          <p className="truncate text-sm font-semibold tabular-nums text-ink-900 sm:text-2xl">{value}</p>
        )}
        {hint && <p className="mt-0.5 hidden text-xs text-ink-500 sm:block">{hint}</p>}
      </div>
    </a>
  );
}

const ProfileRouter = () => {
  const { t } = useTranslation();
  const [profile, setProfile] = useState(null);
  const [membership, setMembership] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { balance, loading: walletLoading } = useWallet();

  useEffect(() => {
    let cancelled = false;
    const checkAndLoad = (force = false) => {
      if (!isLoggedIn()) {
        setProfile(null);
        setMembership(null);
        redirectToLogin();
        return;
      }
      (async () => {
        try {
          // โปรไฟล์ต้องมา · ระดับสมาชิกโหลดไม่ได้ก็ยังแสดงหน้าได้
          const [p, m] = await Promise.all([loadMyProfile(force), loadMyMembership(force).catch(() => null)]);
          if (cancelled) return;
          setProfile(p);
          setMembership(m);
        } catch {
          /* token error → api.js พาไปหน้า login เอง */
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
    };
    checkAndLoad();
    const onAuth = () => checkAndLoad(true);
    const onPageShow = () => checkAndLoad(true);
    window.addEventListener("envyz:auth", onAuth);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      cancelled = true;
      window.removeEventListener("envyz:auth", onAuth);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  const name = profileDisplayName(profile);
  const tier = tierOf(membership?.level);
  const progress = levelProgress(membership);

  const quick = [
    { href: "/profile/envyzpay/topup", icon: Plus, label: t("pdash_q_topup", "เติมเงิน") },
    { href: "/profile/appointment", icon: CalendarCheck, label: t("pdash_q_appointment", "นัดหมาย") },
    { href: "/profile/remaining", icon: Package, label: t("pdash_q_courses", "คอร์สคงเหลือ") },
    { href: "/profile/labresult", icon: FlaskConical, label: t("pdash_q_lab", "ผลแล็บ") },
  ];

  return (
    <ProfileSidebarLayout>
      <div className="space-y-4 sm:space-y-5">
        {/* ทักทาย + ระดับสมาชิก */}
        <Card className="relative overflow-hidden p-4 sm:p-6">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-100/60 blur-2xl" aria-hidden="true" />
          <div className="relative flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
            <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
              {loading ? (
                <Skeleton className="h-14 w-14 shrink-0 rounded-full sm:h-20 sm:w-20" />
              ) : (
                <Avatar name={name} size="lg" className="h-14 w-14 text-lg ring-brand-50 sm:h-20 sm:w-20 sm:text-2xl" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs text-ink-500 sm:text-sm">{t("pdash_hello", "สวัสดี")}</p>
                {loading ? (
                  <Skeleton className="mt-1 h-6 w-36 sm:h-7 sm:w-44" />
                ) : (
                  <h1 className="truncate text-lg font-semibold text-ink-900 sm:text-2xl" title={name || ""}>
                    {name || t("pnav_my_account", "บัญชีของฉัน")}
                  </h1>
                )}
                <p className="truncate text-xs text-ink-500 sm:text-sm">{profile?.co_email || profile?.co_tel || ""}</p>
              </div>
            </div>
            <a
              href="/profile/envyzmember"
              className="flex shrink-0 items-center gap-3 rounded-2xl bg-slate-50 p-2.5 ring-1 ring-inset ring-slate-200 transition-colors hover:bg-brand-50 sm:w-72 sm:p-3"
            >
              <img src={tier.img} alt={t("member_badge_alt", { defaultValue: "ตราสมาชิกระดับ {{level}}", level: tier.name })} className="h-11 w-11 shrink-0 object-contain" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink-900">{loading ? "…" : `${tier.name} Member`}</p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${loading ? 0 : progress}%` }} />
                </div>
                <p className="mt-1 truncate text-xs text-ink-500">
                  {membership?.next_level
                    ? `${t("profile2_member_to_next", "ซื้ออีก")} ฿${money(membership.to_next_level)} ${t("profile2_member_to_reach", "เพื่อเป็น")} ${levelName(membership.next_level)}`
                    : membership
                      ? t("profile2_member_top_level", "คุณอยู่ระดับสูงสุดแล้ว")
                      : t("pdash_member_hint", "ดูระดับสมาชิกและสิทธิประโยชน์")}
                </p>
              </div>
            </a>
          </div>
        </Card>

        {/* ตัวเลขสำคัญ */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <StatTile
            icon={Wallet}
            label={t("pnav_wallet", "กระเป๋าเงิน envyz")}
            value={balance === null ? "-" : bahtFull(balance)}
            hint={t("pdash_wallet_hint", "ใช้จ่ายค่าจองและสินค้าบน envyz")}
            href="/profile/envyzpay/topup"
            loading={walletLoading && balance === null}
          />
          <StatTile
            icon={Star}
            label={t("pnav_points", "แต้มสะสม")}
            value={(Number(membership?.total_points) || 0).toLocaleString("th-TH")}
            hint={t("pdash_points_hint", "รวมทุกคลินิก")}
            href="/profile/envyzmember"
            loading={loading}
          />
          <StatTile
            icon={Coins}
            label={t("pdash_clinic_credit", "วงเงินคลินิก")}
            value={`฿${money(membership?.total_coins)}`}
            hint={t("pdash_credit_hint", "ใช้ได้ที่คลินิกนั้น ๆ")}
            href="/profile/clinic"
            loading={loading}
          />
        </div>

        {/* ทางลัด */}
        <Card className="p-4 sm:p-5">
          <h2 className="mb-3 text-base font-semibold text-ink-900">{t("pdash_quick", "ทางลัด")}</h2>
          <div className="grid grid-cols-4 gap-2">
            {quick.map((q) => (
              <a key={q.href} href={q.href} className="group flex flex-col items-center gap-2 rounded-2xl p-2 text-center transition-colors hover:bg-brand-50">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-500 group-hover:text-white">
                  <q.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-ink-700 sm:text-sm">{q.label}</span>
              </a>
            ))}
          </div>
        </Card>

        {/* เมนูทั้งหมด (มือถือ — desktop อยู่ใน sidebar) */}
        <div className="space-y-4 lg:hidden">
          {PROFILE_NAV.map((group) => {
            const items = group.items.filter((i) => i.href !== "/profile");
            return (
              <Card key={group.id} className="p-2">
                <p className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-ink-500">{t(...group.label)}</p>
                <ul>
                  {items.map((item) => (
                    <li key={item.href}>
                      <a href={item.href} className="flex h-12 items-center gap-3 rounded-xl px-3 text-sm text-ink-900 transition-colors hover:bg-slate-50">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                          <item.icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="flex-1">{t(...item.label)}</span>
                        <ChevronRight className="h-4 w-4 text-ink-300" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
          <Button variant="outline" block className={cx("text-red-600 hover:border-red-300 hover:text-red-700")} onClick={() => setConfirmOpen(true)}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {t("pnav_logout", "ออกจากระบบ")}
          </Button>
        </div>
      </div>

      <ModernAlertDialog
        isOpen={confirmOpen}
        item=""
        type="logout"
        title={t("pnav_logout", "ออกจากระบบ")}
        message={t("pnav_logout_confirm", "ต้องการออกจากระบบใช่หรือไม่")}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          logout();
        }}
      />
    </ProfileSidebarLayout>
  );
};

export default ProfileRouter;
