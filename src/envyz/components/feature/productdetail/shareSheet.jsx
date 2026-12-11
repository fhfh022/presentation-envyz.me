import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { X, Copy, Check } from "lucide-react";
import { showToast } from "@/lib/toast";

// หน้าต่างแชร์ลิงก์ (ออกแบบใหม่ 2026-10-12) (Facebook/LINE/X/WhatsApp/Email/คัดลอก) — ใช้ร่วมหน้า รายละเอียดบริการ และ หน้าคลินิก
// url = ลิงก์ที่จะแชร์ (ไม่ส่ง = หน้าปัจจุบัน) · hint = ข้อความเสริมใต้หัวเรื่อง (เช่น ค่าคอมนักแนะนำ 2026-10-13)
const ShareSheet = ({ isOpen, onClose, title, image, url, hint }) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const currentURL = url || window.location.href;
  const encodedURL = encodeURIComponent(currentURL);
  const encodedText = encodeURIComponent(
    `${t("catalog_shareText", "แนะนำบริการนี้บน envyz.me")}: ${title || ""}`
  );

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(currentURL);
      setCopied(true);
      showToast({
        message: t("copied_link", "คัดลอกลิงก์แล้ว"),
        tone: "success",
        duration: 2600,
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard ไม่อนุญาต — ผู้ใช้คัดลอกจากช่องลิงก์เองได้ */
    }
  };

  const shareButtons = [
    {
      name: "Facebook",
      icon: (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      ),
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodedURL}`,
    },
    {
      name: "LINE",
      icon: (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
          <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.628-.629.628M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
        </svg>
      ),
      url: `https://social-plugins.line.me/lineit/share?url=${encodedURL}`,
    },
    {
      name: "X (Twitter)",
      icon: (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
      url: `https://twitter.com/intent/tweet?url=${encodedURL}&text=${encodedText}`,
    },
    {
      name: "WhatsApp",
      icon: (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488" />
        </svg>
      ),
      url: `https://wa.me/?text=${encodedText}%20${encodedURL}`,
    },
    {
      name: "Email",
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
          <polyline points="22,6 12,13 2,6" />
        </svg>
      ),
      url: `mailto:?subject=${encodedText}&body=${encodedURL}`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-70 flex items-end justify-center bg-ink-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 id="share-title" className="text-lg font-semibold text-ink-900">
              {t("catalog_share", "แชร์")}
            </h2>
            <p className="text-sm text-ink-500">{t("catalog_shareSub", "แบ่งปันให้เพื่อน ๆ ได้เลย")}</p>
            {hint ? <p className="mt-1 text-sm font-medium text-brand-700">{hint}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("catalog_close", "ปิด")}
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <div className="mb-5 flex items-center gap-3 rounded-2xl bg-surface p-3">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-brand-50">
              {image && <img src={image} alt="" aria-hidden="true" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-ink-900">{title}</p>
              <p className="mt-0.5 text-xs text-ink-500">{t("catalog_shareHint", "เลือกช่องทางที่ต้องการแชร์")}</p>
            </div>
          </div>

          <div className="mb-5 grid grid-cols-3 gap-2">
            {shareButtons.map((button) => (
              <a
                key={button.name}
                href={button.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-surface p-3 text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
              >
                {button.icon}
                <span className="text-xs font-medium">{button.name}</span>
              </a>
            ))}
          </div>

          <p className="mb-2 text-sm font-medium text-ink-700">{t("catalog_copyLink", "หรือคัดลอกลิงก์")}</p>
          <div className="flex gap-2">
            <input
              readOnly
              value={currentURL}
              onFocus={(e) => e.target.select()}
              aria-label={t("catalog_copyLink", "หรือคัดลอกลิงก์")}
              className="h-11 min-w-0 flex-1 rounded-2xl border border-ink-300 bg-surface px-3 text-sm text-ink-700 outline-none"
            />
            <button
              type="button"
              onClick={copyToClipboard}
              aria-label={t("catalog_copy", "คัดลอก")}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition-colors ${
                copied ? "bg-emerald-500" : "bg-brand-500 hover:bg-brand-600"
              }`}
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>
          {copied && (
            <p className="mt-2 text-xs text-emerald-600" role="status">
              {t("catalog_linkCopied", "คัดลอกลิงก์เรียบร้อยแล้ว")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShareSheet;
