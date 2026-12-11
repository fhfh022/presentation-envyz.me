// การ์ดเอกสาร 1 ใบ (ใบแจ้งหนี้ค้างชำระ / ใบเสร็จ) — tone: "unpaid" (แดง) | "paid" (เขียว) · redesign 2026-10-12
import React from "react";
import { Calendar, Building2, ReceiptText, FileWarning } from "lucide-react";
import { Badge, Button, Card, cx } from "@/components/ui";

function BillCard({ title, statusLabel, tone = "paid", dateLabel, clinicName, amount, amountLabel, extra, actionLabel, onViewDetails }) {
  const unpaid = tone === "unpaid";
  const Icon = unpaid ? FileWarning : ReceiptText;
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start gap-3 sm:gap-4">
        <span className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl", unpaid ? "bg-red-50 text-red-500" : "bg-brand-50 text-brand-600")}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-sm font-semibold text-ink-900 sm:text-base">{title}</p>
            {statusLabel && <Badge tone={unpaid ? "red" : "green"}>{statusLabel}</Badge>}
          </div>
          <div className="mt-1.5 flex flex-col gap-1 text-sm text-ink-500 sm:flex-row sm:flex-wrap sm:gap-x-4">
            {dateLabel && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-ink-300" aria-hidden="true" />
                {dateLabel}
              </span>
            )}
            {clinicName && (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <Building2 className="h-4 w-4 shrink-0 text-ink-300" aria-hidden="true" />
                <span className="truncate">{clinicName}</span>
              </span>
            )}
          </div>
          {extra && <div className="mt-2">{extra}</div>}
        </div>
        <div className="hidden shrink-0 flex-col items-end gap-2 sm:flex">
          {amountLabel && <span className="text-xs text-ink-500">{amountLabel}</span>}
          <span className={cx("text-lg font-semibold tabular-nums", unpaid ? "text-red-600" : "text-ink-900")}>฿{amount}</span>
          {onViewDetails && (
            <Button size="sm" variant="secondary" onClick={onViewDetails}>
              {actionLabel}
            </Button>
          )}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:hidden">
        <div>
          {amountLabel && <p className="text-xs text-ink-500">{amountLabel}</p>}
          <p className={cx("text-lg font-semibold tabular-nums", unpaid ? "text-red-600" : "text-ink-900")}>฿{amount}</p>
        </div>
        {onViewDetails && (
          <Button size="sm" variant="secondary" onClick={onViewDetails}>
            {actionLabel}
          </Button>
        )}
      </div>
    </Card>
  );
}

export default BillCard;
