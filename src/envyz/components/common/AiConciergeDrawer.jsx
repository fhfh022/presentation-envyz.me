// AiConciergeDrawer.jsx — ผู้ช่วย AI แนะนำแพ็กเกจ (Phase 3 Interactive Prototype Drawer)
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Sparkles, X, Send, ArrowRight, Bot, LoaderCircle } from "lucide-react";
import api from "@/lib/api";
import { Price } from "@/components/ui";
import { catalogToService } from "@/components/feature/service/catalogShared";

const QUICK_PROMPTS = [
  { id: "checkup", label: "ตรวจสุขภาพงบไม่เกิน ฿3,000", q: "ตรวจสุขภาพ", max: 3000 },
  { id: "lifting", label: "ยกกระชับ HIFU / Botox ต่างกันยังไง?", groupId: 6 },
  { id: "dental", label: "แนะนำฟอกสีฟัน / ขูดหินปูน", groupId: 17 },
  { id: "physio", label: "ปวดคอ บ่า ไหล่ ออฟฟิศซินโดรม", groupId: 14 },
];

function buildAnswer(text) {
  const s = text.toLowerCase();
  if (s.includes("hifu") || s.includes("ulthera") || s.includes("botox") || s.includes("ยกกระชับ")) {
    return {
      reply:
        "โบท็อกซ์เหมาะสำหรับลดริ้วรอยจากการแสดงสีหน้าและลดกราม ส่วน HIFU / Ultraformer จะเน้นยกกระชับชั้น SMAS และเก็บกรอบหน้าให้ชัดขึ้น สามารถทำควบคู่กันได้ครับ ด้านล่างคือบริการยอดนิยมที่จองคิวออนไลน์ได้ทันที:",
      params: { group_id: 6, per_page: 3, sort: "rating" },
    };
  }
  if (s.includes("ฟัน") || s.includes("dental") || s.includes("ขูดหินปูน")) {
    return {
      reply: "แนะนำโปรแกรมขูดหินปูนและฟอกสีฟันจากคลินิกทันตกรรมที่ได้คะแนนรีวิวสูงบน envyz.me ครับ:",
      params: { group_id: 17, per_page: 3, sort: "rating" },
    };
  }
  if (s.includes("ปวด") || s.includes("ออฟฟิศ") || s.includes("กายภาพ")) {
    return {
      reply: "สำหรับอาการปวดคอ บ่า ไหล่เรื้อรัง แนะนำโปรแกรมกายภาพบำบัดด้วยคลื่นกระแทก (Shockwave) หรือ PMS เพื่อคลายกล้ามเนื้อลึกครับ:",
      params: { group_id: 14, per_page: 3, sort: "rating" },
    };
  }
  return {
    reply: "คัดเลือกแพ็กเกจตรวจสุขภาพและบริการคุ้มค่าตามความต้องการของคุณมาให้แล้วครับ สามารถกดดูรายละเอียดและสล็อตเวลาว่างจริงได้เลย:",
    params: { price_max: 3000, per_page: 3, sort: "rating" },
  };
}

export default function AiConciergeDrawer({ open, onClose }) {
  const { t } = useTranslation();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "สวัสดีครับ! ผมคือผู้ช่วย envyz AI อยากให้ช่วยแนะนำแพ็กเกจตรวจสุขภาพ ความงาม หรือเช็กงบประมาณแบบไหน ลองเลือกหัวข้อด้านล่างหรือพิมพ์ถามได้เลยครับ",
      services: [],
    },
  ]);

  if (!open) return null;

  const ask = async (promptText, overrideParams = null) => {
    const clean = String(promptText || "").trim();
    if (!clean || busy) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text: clean }]);
    setBusy(true);

    const plan = buildAnswer(clean);
    const params = overrideParams || plan.params;
    let services = [];
    try {
      const res = await api.browseServices(params);
      services = (res?.result_data || []).map(catalogToService).slice(0, 3);
      if (services.length === 0) {
        const fb = await api.browseServices({ per_page: 3, sort: "rating" });
        services = (fb?.result_data || []).map(catalogToService).slice(0, 3);
      }
    } catch {
      services = [];
    }

    setMessages((m) => [...m, { role: "assistant", text: plan.reply, services }]);
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-70 flex justify-end bg-ink-900/40 backdrop-blur-2xs" role="dialog" aria-modal="true" aria-label="AI Concierge">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-linear-to-r from-brand-600 to-brand-500 px-4 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/20">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                {t("ai_concierge_title", "envyz AI Concierge")}
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px]">Beta</span>
              </p>
              <p className="text-[11px] text-white/85">{t("ai_concierge_sub", "ผู้ช่วยแนะนำบริการและคลินิกที่เหมาะกับคุณ")}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("catalog_close", "ปิด")}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto bg-surface/60 p-4">
          {messages.map((msg, idx) => (
            <div key={idx} className={msg.role === "user" ? "flex justify-end" : "space-y-2"}>
              <div
                className={
                  msg.role === "user"
                    ? "max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-500 px-3.5 py-2.5 text-sm text-white shadow-xs"
                    : "max-w-[92%] rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ink-900 shadow-2xs"
                }
              >
                {msg.text}
              </div>

              {msg.services?.length > 0 && (
                <div className="space-y-2 pl-1">
                  {msg.services.map((svc) => (
                    <a
                      key={svc.id}
                      href={`/productdetail/${svc.id}`}
                      className="flex items-center gap-2.5 rounded-2xl border border-brand-100 bg-white p-2.5 shadow-2xs transition hover:border-brand-400"
                    >
                      <img
                        src={svc.photoUrl || "/images/home-banner-01.webp"}
                        alt=""
                        className="h-12 w-12 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-medium text-brand-700">{svc.clinicName}</p>
                        <p className="line-clamp-1 text-xs font-semibold text-ink-900">{svc.name}</p>
                        <Price value={svc.price} className="text-xs font-bold text-coral-500" />
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}

          {busy && (
            <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs text-ink-500">
              <LoaderCircle className="h-3.5 w-3.5 animate-spin text-brand-600" />
              กำลังค้นหาแพ็กเกจที่เหมาะสม...
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 bg-white p-3">
          <div className="no-scrollbar mb-2.5 flex gap-1.5 overflow-x-auto pb-1">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  ask(p.label, {
                    ...(p.q ? { search: p.q } : {}),
                    ...(p.groupId ? { group_id: p.groupId } : {}),
                    ...(p.max ? { price_max: p.max } : {}),
                    per_page: 3,
                  })
                }
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-brand-200 bg-brand-50/70 px-3 py-1 text-xs font-medium text-brand-700 hover:bg-brand-100"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {p.label}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("ai_concierge_placeholder", "พิมพ์คำถาม เช่น ตรวจสุขภาพ งบ 2,000...")}
              className="h-10 min-w-0 flex-1 rounded-full border border-slate-200 bg-surface px-4 text-sm text-ink-900 outline-none focus:border-brand-400 focus:bg-white"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label={t("ai_concierge_send", "ส่งข้อความ")}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white transition hover:bg-brand-600 disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
