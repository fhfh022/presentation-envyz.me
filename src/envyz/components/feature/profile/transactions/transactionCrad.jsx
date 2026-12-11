// รายการคำสั่งซื้อจัดกลุ่มตามเดือน (ข้อมูลจาก ObjMyBooking ของ envyz/api)
// กดแถว → หน้ารายละเอียด /profile/orders/<refno> (2026-10-13 แทน popup เดิม)
import React from "react";
import { Building2, CalendarCheck, ChevronRight, Clock, ShoppingBag } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatDate, money } from "../records/recordsShared";
import { ORDER_STATUS_TONE, orderStatusLabel } from "../orderStatus";
import { Badge, Card, cx } from "@/components/ui";

// สถานะ/ป้าย ใช้ตัวกลาง ../orderStatus.js (2026-10-12) — re-export orderStatusLabel ให้ไฟล์อื่นที่ import จากที่นี่
export { orderStatusLabel };
const STATUS_TONE = ORDER_STATUS_TONE;

const ICON_TONE = {
  paid: "bg-emerald-50 text-emerald-600",
  pending_payment: "bg-amber-50 text-amber-600",
  failed: "bg-red-50 text-red-500",
  refunded: "bg-sky-50 text-sky-600",
  expired: "bg-slate-100 text-ink-500",
};

function TransactionCrad({ data, monthLabels = [], onSelect }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const isEn = lang?.startsWith("en");

  const groupTitle = (key) => {
    if (key === "nodate") return t("profile2_tx_purchase", "สั่งซื้อสินค้า/บริการ (ไม่มีวันนัด)");
    const y = Number(key.slice(0, 4));
    const m = Number(key.slice(5, 7));
    const yearLabel = Number.isFinite(y) ? (isEn ? y : y + 543) : key.slice(0, 4);
    return `${monthLabels[m - 1] || key.slice(5, 7)} ${yearLabel}`;
  };

  return (
    <div className="space-y-5">
      {Object.entries(data).map(([key, orders]) => (
        <section key={key}>
          <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
            <h2 className="text-sm font-semibold text-ink-700">{groupTitle(key)}</h2>
            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium tabular-nums text-ink-500">
              {t("profile2_tx_items_count", "{{count}} รายการ", { count: orders.length })}
            </span>
          </div>
          <Card className="overflow-hidden">
            <ul className="divide-y divide-slate-100">
              {orders.map((o) => {
                const isBooking = o.order_type === "booking" || (o.order_type !== "cart" && Boolean(o.datetime));
                const Icon = isBooking ? CalendarCheck : ShoppingBag;
                const mutedPrice = o.order_status === "expired" || o.order_status === "failed";
                return (
                  <li key={o.refno}>
                    <a
                      href={`/profile/orders/${encodeURIComponent(o.refno)}`}
                      onClick={(e) => {
                        if (!onSelect) return;
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                        e.preventDefault();
                        onSelect(o);
                      }}
                      className="group flex w-full items-center gap-3 px-3.5 py-3.5 text-left transition-colors hover:bg-slate-50/90 focus-visible:bg-slate-50 focus-visible:outline-hidden sm:gap-4 sm:px-5 sm:py-4"
                    >
                      <span
                        className={cx(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl sm:h-11 sm:w-11",
                          ICON_TONE[o.order_status] || "bg-brand-50 text-brand-600"
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>

                      <span className="min-w-0 flex-1 space-y-1">
                        <span className="block truncate text-sm font-semibold text-ink-900 sm:text-[15px]">
                          {o.service_name || "-"}
                        </span>
                        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-ink-500">
                          <span className="inline-flex min-w-0 items-center gap-1">
                            <Building2 className="h-3.5 w-3.5 shrink-0 text-ink-300" aria-hidden="true" />
                            <span className="truncate">{o.shop_name || "-"}</span>
                          </span>
                          {o.datetime ? (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 shrink-0 text-ink-300" aria-hidden="true" />
                              <span>{formatDate(o.datetime, lang, true)}</span>
                            </span>
                          ) : null}
                        </span>
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5">
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-ink-700">
                            {isBooking
                              ? t("profile2_tx_type_booking", "จองบริการ")
                              : t("profile2_tx_type_cart", "ซื้อสินค้า/บริการ")}
                          </span>
                          {o.refno ? (
                            <span className="truncate font-mono text-[11px] text-ink-500">#{o.refno}</span>
                          ) : null}
                        </span>
                      </span>

                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <span
                          className={cx(
                            "text-sm font-semibold tabular-nums sm:text-base",
                            mutedPrice ? "text-ink-700" : "text-ink-900"
                          )}
                        >
                          ฿{money(o.amount)}
                        </span>
                        {Number(o.points_used) > 0 ? (
                          <span className="text-[11px] font-medium text-amber-700">
                            {t("wallet_used_points_short", "ใช้แต้ม {{points}} แต้ม (−฿{{discount}})", {
                              points: Number(o.points_used).toLocaleString(),
                              discount: money(o.points_discount || o.points_used),
                            })}
                          </span>
                        ) : null}
                        <Badge tone={STATUS_TONE[o.order_status] || "gray"}>{orderStatusLabel(t, o.order_status)}</Badge>
                      </span>

                      <ChevronRight
                        className="hidden h-4 w-4 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600 sm:block"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                );
              })}
            </ul>
          </Card>
        </section>
      ))}
    </div>
  );
}

export default TransactionCrad;
