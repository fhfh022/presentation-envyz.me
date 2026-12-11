// Pagination — ตัวแบ่งหน้าแบบตัวเลข (ใช้ร่วมทุกรายการ catalog) — 2026-10-12
// props: currentPage (เริ่ม 1), totalPages, onPageChange(page)
//        variant: "numbers" (ค่าเริ่มต้น · ปุ่มเลขหน้า) | "compact" (ก่อน · 3 / 10 · ถัดไป — ใช้ในหน้าโปรไฟล์ผ่าน Pager)
// ตัวกลางตัวเดียวของทั้งเว็บ (2026-10-12 ยุบ Pager ใน recordsShared และ paginationV2 มาใช้ตัวนี้)
import React from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx } from "@/components/ui";

export function pageList(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, "…", total];
  if (current >= total - 3) return [1, "…", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "…", current - 1, current, current + 1, "…", total];
}

const Pagination = ({ currentPage = 1, totalPages = 1, onPageChange, className, variant = "numbers" }) => {
  const { t } = useTranslation();
  if (totalPages <= 1) return null;
  // กันหน้าที่เกินช่วง (เช่น total ลดลงหลังกรอง) — ปุ่มยังกดกลับมาในช่วงได้
  const go = (p) => {
    const next = Math.min(Math.max(1, p), totalPages);
    if (next !== currentPage) onPageChange?.(next);
  };
  if (variant === "compact") {
    const cbtn =
      "flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-ink-700 transition hover:border-brand-400 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40";
    return (
      <nav className={cx("flex items-center justify-center gap-3 py-4", className)} aria-label={t("profile2_pagination", "เลื่อนหน้า")}>
        <button type="button" disabled={currentPage <= 1} onClick={() => go(currentPage - 1)} className={cbtn} aria-label={t("profile2_prev_page", "หน้าก่อนหน้า")}>
          <ChevronLeft className="h-5 w-5" />
        </button>
        <span className="min-w-16 text-center text-sm tabular-nums text-ink-500">
          {currentPage} / {totalPages}
        </span>
        <button type="button" disabled={currentPage >= totalPages} onClick={() => go(currentPage + 1)} className={cbtn} aria-label={t("profile2_next_page", "หน้าถัดไป")}>
          <ChevronRight className="h-5 w-5" />
        </button>
      </nav>
    );
  }
  const btn =
    "flex h-9 min-w-9 sm:h-10 sm:min-w-10 items-center justify-center rounded-full border px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40";
  const idleBtn = "border-slate-200 bg-white text-ink-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700";
  const activeBtn = "border-brand-500 bg-brand-500 text-white shadow-sm shadow-brand-500/30";
  return (
    <nav aria-label={t("catalog_pagination", "เปลี่ยนหน้า")} className={cx("mt-8 flex items-center justify-center gap-1.5", className)}>
      <button
        type="button"
        onClick={() => go(currentPage - 1)}
        disabled={currentPage <= 1}
        aria-label={t("catalog_prevPage", "หน้าก่อน")}
        className={cx(btn, idleBtn, "px-0 w-9 sm:w-10")}
      >
        <ChevronLeft className="h-4.5 w-4.5" />
      </button>
      {pageList(currentPage, totalPages).map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="hidden h-10 min-w-7 items-center justify-center text-ink-500 sm:flex">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => go(p)}
            aria-current={p === currentPage ? "page" : undefined}
            className={cx(
              btn,
              p === currentPage ? activeBtn : idleBtn,
              Math.abs(p - currentPage) > 1 && p !== 1 && p !== totalPages && "hidden sm:flex"
            )}
          >
            {p}
          </button>
        )
      )}
      <button
        type="button"
        onClick={() => go(currentPage + 1)}
        disabled={currentPage >= totalPages}
        aria-label={t("catalog_nextPage", "หน้าถัดไป")}
        className={cx(btn, idleBtn, "px-0 w-9 sm:w-10")}
      >
        <ChevronRight className="h-4.5 w-4.5" />
      </button>
    </nav>
  );
};

export default Pagination;
