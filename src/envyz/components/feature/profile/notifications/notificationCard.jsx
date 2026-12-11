// notificationCard.jsx — แจ้งเตือน 1 รายการ (envyz_notifications) · redesign 2026-10-12
// 2026-10-13: กดเนื้อหา = onOpen (อ่านแล้ว + ไปหน้าตาม link) · ป้ายหมวด + โทนสีไอคอนตาม category
import React from "react";
import {
  Bell,
  CalendarCheck,
  CalendarX,
  Check,
  CheckCircle2,
  FileBadge,
  FlaskConical,
  Gift,
  KeyRound,
  MessageSquare,
  Scan,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Ticket,
  Timer,
  Wallet,
  XCircle,
} from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import { cx } from "@/components/ui";
import { notificationCategory, notificationIconKey } from "@/lib/notificationLinks";

const ICON_BY_KEY = {
  order: ShoppingBag,
  appointment: CalendarCheck,
  appt_cancel: CalendarX,
  wallet: Wallet,
  affiliate: Gift,
  security: ShieldAlert,
  shield_ok: ShieldCheck,
  key: KeyRound,
  marketing: Sparkles,
  promo: Tag,
  timer: Timer,
  cancel: XCircle,
  success: CheckCircle2,
  review: Star,
  lab: FlaskConical,
  xray: Scan,
  cert: FileBadge,
  complaint: MessageSquare,
  course: Ticket,
  default: Bell,
};

export function NotificationIcon({ category, type, link, title, body, className = "h-5 w-5" }) {
  const Icon = ICON_BY_KEY[notificationIconKey({ category, type, link, title, body })] || Bell;
  return <Icon className={className} aria-hidden="true" />;
}

function NotificationCard({ title, description, date, isRead, refno, category, type, link, clickable = false, onOpen, onMarkRead }) {
  const { t } = useTranslation();
  const cat = notificationCategory(category);
  const Body = clickable ? "button" : "div";
  return (
    <li className={cx("flex items-start gap-3 px-4 py-4 sm:px-5", !isRead && "bg-brand-50/50")}>
      <span className={cx("relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl", isRead ? "bg-slate-100 text-ink-300" : cat?.tone || "bg-brand-100 text-brand-700")}>
        <NotificationIcon category={category} type={type} link={link} title={title} body={description} />
        {!isRead && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-coral-500 ring-2 ring-white" aria-hidden="true" />}
      </span>
      <Body
        {...(clickable ? { type: "button", onClick: onOpen } : {})}
        className={cx("min-w-0 flex-1 text-left", clickable && "cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-brand-500")}
      >
        <span className={cx("block text-sm text-ink-900", isRead ? "font-medium" : "font-semibold")}>
          {title}
          {!isRead && <span className="sr-only"> ({t("noti_unread", "ยังไม่อ่าน")})</span>}
        </span>
        {description && <span className="mt-0.5 block line-clamp-3 whitespace-pre-line text-sm text-ink-500">{description}</span>}
        <span className="mt-1.5 block text-xs text-ink-500">
          {cat && <span className="mr-1.5 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-ink-700">{t(...cat.label)}</span>}
          <span>{date}</span>
          {refno && (
            <span className="mt-0.5 block truncate font-mono text-[11px] text-ink-500 sm:mt-0 sm:inline sm:text-xs">
              <span className="hidden sm:inline"> · </span>
              {refno}
            </span>
          )}
        </span>
      </Body>
      {!isRead && (
        <button
          type="button"
          onClick={onMarkRead}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{t("noti_mark_read", "ทำเครื่องหมายว่าอ่านแล้ว")}</span>
          <span className="sm:hidden">{t("noti_read", "อ่านแล้ว")}</span>
        </button>
      )}
    </li>
  );
}

export default NotificationCard;
