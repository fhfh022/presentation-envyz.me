// prereviewCard.jsx — รายการที่ใช้บริการแล้วและยังไม่ได้รีวิว (GET /reviews/eligible) · redesign 2026-10-12
import React from "react";
import { Star, ReceiptText, Building2 } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import { Button, Card } from "@/components/ui";

const PreReviewCard = ({ shopName, service, refno, onViewDetails }) => {
  const { t } = useTranslation();
  return (
    <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="min-w-0">
        <p className="font-semibold text-ink-900">{service}</p>
        <div className="mt-1 flex flex-col gap-1 text-sm text-ink-500 sm:flex-row sm:gap-4">
          {shopName && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <Building2 className="h-4 w-4 shrink-0 text-ink-300" aria-hidden="true" />
              <span className="truncate">{shopName}</span>
            </span>
          )}
          {refno && (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs">
              <ReceiptText className="h-4 w-4 text-ink-300" aria-hidden="true" />
              {refno}
            </span>
          )}
        </div>
      </div>
      <Button size="sm" onClick={onViewDetails} className="shrink-0">
        <Star className="h-4 w-4" aria-hidden="true" />
        {t("review_write", "เขียนรีวิว")}
      </Button>
    </Card>
  );
};

export default PreReviewCard;
