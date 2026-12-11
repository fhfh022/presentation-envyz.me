// FloatingConsultFab.jsx — ปุ่มลอยปรึกษา LINE OA + ผู้ช่วย AI มุมขวาล่าง (หลบ BottomNav บนมือถือและไม่ทับ ProductDetail Sticky Bar)
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { Bot, MessageCircle, ExternalLink, Copy, Check, X } from "lucide-react";
import { LINE_OA_ID, LINE_OA_URL } from "@/lib/appLinks";
import AiConciergeDrawer from "@/components/common/AiConciergeDrawer";

export default function FloatingConsultFab() {
  const { t } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [contextTitle, setContextTitle] = useState("");
  const [isPdpMobile, setIsPdpMobile] = useState(false);

  useEffect(() => {
    setMounted(true);
    const path = window.location.pathname || "";
    setIsPdpMobile(path.startsWith("/productdetail/"));
    const cleanTitle = (document.title || "").replace(/\s*\|\s*envyz\.me.*$/i, "").trim();
    setContextTitle(cleanTitle);
  }, []);

  if (!mounted) return null;

  const inquiryText = contextTitle
    ? `สวัสดีครับ สนใจสอบถามข้อมูลเพิ่มเติมเกี่ยวกับ "${contextTitle}" (${window.location.href})`
    : `สวัสดีครับ สนใจปรึกษาและจองบริการผ่าน envyz.me`;

  const copyInquiry = () => {
    try {
      navigator.clipboard?.writeText(inquiryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  return (
    <>
      <div
        className={`fixed right-3 z-45 flex flex-col items-end gap-2 md:bottom-5 md:right-5 ${
          isPdpMobile ? "bottom-22" : "bottom-20"
        }`}
      >
        {popoverOpen && (
          <div className="mb-1 w-72 rounded-2xl border border-emerald-200 bg-white p-3.5 shadow-2xl sm:w-80">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-emerald-700">
                  {t("consult_popover_title", "ปรึกษาทีมงานก่อนจองคิว")}
                </p>
                <p className="text-[11px] text-ink-500">LINE Official: {LINE_OA_ID}</p>
              </div>
              <button
                type="button"
                onClick={() => setPopoverOpen(false)}
                className="rounded-full p-1 text-ink-500 hover:bg-slate-100 hover:text-ink-700"
                aria-label={t("catalog_close", "ปิด")}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-2 rounded-xl bg-surface p-2 text-[11px] leading-relaxed text-ink-700 line-clamp-3">
              {inquiryText}
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={copyInquiry}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-50"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? t("consult_copied", "คัดลอกแล้ว") : t("consult_copy", "คัดลอกข้อความ")}
              </button>
              <a
                href={LINE_OA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#06C755] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#05b24c]"
              >
                {t("consult_openLine", "เปิด LINE")}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPopoverOpen(false);
              setAiOpen(true);
            }}
            title={t("ai_fab_label", "ผู้ช่วย AI")}
            aria-label={t("ai_concierge_title", "envyz AI Concierge")}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-200 bg-white/95 text-brand-700 shadow-lg backdrop-blur transition hover:-translate-y-0.5 hover:bg-brand-50"
          >
            <Bot className="h-4.5 w-4.5 text-brand-600" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setPopoverOpen((v) => !v)}
            aria-expanded={popoverOpen}
            aria-label={t("consult_fab_aria", "ปรึกษาก่อนจองผ่าน LINE")}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#06C755] px-3.5 text-xs font-semibold text-white shadow-lg shadow-emerald-900/20 transition hover:-translate-y-0.5 hover:bg-[#05b24c] sm:text-sm"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>{t("consult_fab_label", "ปรึกษาก่อนจอง")}</span>
          </button>
        </div>
      </div>

      <AiConciergeDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
    </>
  );
}
