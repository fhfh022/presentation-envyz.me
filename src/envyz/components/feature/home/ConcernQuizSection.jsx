// ConcernQuizSection.jsx — ทางลัดตาม "ปัญหาที่กังวล" + Interactive Guided Quiz 3 ขั้นตอนแนะนำแพ็กเกจ
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Sparkles, ArrowRight, RotateCcw, CheckCircle2, HeartPulse, Smile } from "lucide-react";
import api from "@/lib/api";
import { Container, Section, Button, Price, cx } from "@/components/ui";
import { catalogToService } from "@/components/feature/service/catalogShared";

const QUICK_CONCERNS = [
  { label: "ตรวจสุขภาพประจำปี", href: "/service?group=1", tone: "health" },
  { label: "ลดริ้วรอย · โบท็อกซ์", href: "/service?group=6", tone: "beauty" },
  { label: "ยกกระชับใบหน้า · HIFU", href: "/service?group=7", tone: "beauty" },
  { label: "สิว · รอยสิว · เลเซอร์ผิวใส", href: "/service?group=8", tone: "beauty" },
  { label: "ฟอกสีฟัน · ทำฟัน", href: "/service?group=17", tone: "health" },
  { label: "ออฟฟิศซินโดรม · กายภาพ", href: "/service?group=14", tone: "health" },
  { label: "ตรวจแล็บ · ภูมิแพ้ · วิตามิน", href: "/service?group=4", tone: "health" },
  { label: "ดริปวิตามิน · เวลเนส", href: "/service?group=16", tone: "beauty" },
];

const QUIZ_GOALS = [
  { id: "health", label: "ตรวจสุขภาพ / ดูแลโรค", sub: "ตรวจเลือด วัคซีน กายภาพ ทันตกรรม", Icon: HeartPulse },
  { id: "beauty", label: "ความงาม / ผิวพรรณ", sub: "โบท็อกซ์ ฟิลเลอร์ ยกกระชับ เลเซอร์", Icon: Sparkles },
  { id: "wellness", label: "ฟื้นฟูร่างกาย / เวลเนส", sub: "วิตามินบำบัด นอนหลับ ชะลอวัย", Icon: Smile },
];

const QUIZ_CONCERNS = {
  health: [
    { id: "checkup", label: "ตรวจสุขภาพ / ตรวจเลือดประจำปี", groupId: 1, q: "ตรวจสุขภาพ" },
    { id: "physio", label: "ปวดคอ บ่า ไหล่ / ออฟฟิศซินโดรม", groupId: 14, q: "กายภาพ" },
    { id: "dental", label: "ขูดหินปูน / ฟอกสีฟัน", groupId: 17, q: "ฟัน" },
  ],
  beauty: [
    { id: "lift", label: "หน้าเรียว / ยกกระชับ / ลดริ้วรอย", groupId: 6, q: "" },
    { id: "skin", label: "ผิวกระจ่างใส / ลดฝ้า รอยสิว", groupId: 8, q: "" },
    { id: "filler", label: "เติมเต็มใต้ตา ร่องแก้ม ปรับรูปหน้า", groupId: 5, q: "" },
  ],
  wellness: [
    { id: "iv", label: "ดริปวิตามิน เพิ่มความสดชื่น", groupId: 16, q: "" },
    { id: "elder", label: "ดูแลผู้สูงอายุ / ฟื้นฟูร่างกาย", groupId: 15, q: "" },
    { id: "lab", label: "ตรวจวิตามินและภูมิคุ้มกัน", groupId: 4, q: "" },
  ],
};

const QUIZ_BUDGETS = [
  { id: "low", label: "ไม่เกิน ฿2,500", max: 2500 },
  { id: "mid", label: "฿2,500 – ฿8,000", min: 2500, max: 8000 },
  { id: "any", label: "ทุกช่วงงบประมาณ", max: null },
];

export default function ConcernQuizSection() {
  const { t } = useTranslation();
  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState("health");
  const [concern, setConcern] = useState(null);
  const [budget, setBudget] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (step !== 4 || !concern) return;
    let alive = true;
    setLoading(true);
    api
      .browseServices({
        group_id: concern.groupId,
        price_min: budget?.min,
        price_max: budget?.max ?? undefined,
        per_page: 3,
        sort: "rating",
      })
      .then((d) => {
        if (!alive) return;
        let rows = (d?.result_data || []).map(catalogToService);
        if (rows.length === 0) {
          return api.browseServices({ per_page: 3, sort: "rating" }).then((fallback) => {
            if (alive) setResults((fallback?.result_data || []).map(catalogToService).slice(0, 3));
          });
        }
        setResults(rows.slice(0, 3));
      })
      .catch(() => alive && setResults([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [step, concern, budget]);

  const resetQuiz = () => {
    setStep(1);
    setConcern(null);
    setBudget(null);
    setResults([]);
  };

  return (
    <Section>
      <Container>
        <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-center">
          {/* Left: Concern-Based Quick Entry */}
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-200/80">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {t("concern_eyebrow", "เลือกตามปัญหาที่กังวล")}
            </span>
            <h2 className="mt-2.5 text-2xl font-semibold text-ink-900 sm:text-3xl">
              {t("concern_title", "ไม่แน่ใจว่าควรเลือกบริการไหน?")}
            </h2>
            <p className="mt-2 text-sm text-ink-500 sm:text-base">
              {t(
                "concern_sub",
                "เลือกจากอาการหรือความกังวลของคุณ หรือตอบคำถามสั้นๆ 3 ข้อ เพื่อจับคู่แพ็กเกจและคลินิกที่เหมาะที่สุด"
              )}
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {QUICK_CONCERNS.map((c) => (
                <a
                  key={c.label}
                  href={c.href}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-200/80 bg-white px-3.5 py-2 text-xs font-medium text-ink-700 shadow-2xs transition hover:-translate-y-0.5 hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700 sm:text-sm"
                >
                  <span>{c.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Right: Interactive 3-Step Guided Quiz */}
          <div className="card border-brand-200/80 bg-linear-to-br from-white via-brand-50/35 to-brand-100/25 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-semibold text-brand-700">
                  {step < 4
                    ? t("quiz_stepProgress", "ช่วยเลือกแพ็กเกจ · ขั้นตอน {{step}} / 3", { step })
                    : t("quiz_resultHeader", "แพ็กเกจที่แนะนำสำหรับคุณ")}
                </p>
                <h3 className="text-base font-semibold text-ink-900 sm:text-lg">
                  {step === 1 && t("quiz_q1", "1. วันนี้คุณสนใจดูแลด้านไหนเป็นหลัก?")}
                  {step === 2 && t("quiz_q2", "2. เรื่องที่อยากโฟกัสมากที่สุดคืออะไร?")}
                  {step === 3 && t("quiz_q3", "3. งบประมาณต่อครั้งที่ตั้งไว้?")}
                  {step === 4 && (concern?.label || t("quiz_recommended", "รายการแนะนำ"))}
                </h3>
              </div>
              {step > 1 && (
                <button
                  type="button"
                  onClick={resetQuiz}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("quiz_restart", "เริ่มใหม่")}
                </button>
              )}
            </div>

            {step === 1 && (
              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                {QUIZ_GOALS.map(({ id, label, sub, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setGoal(id);
                      setStep(2);
                    }}
                    className="group flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-brand-400 hover:bg-brand-50/40 hover:shadow-xs"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 group-hover:bg-brand-500 group-hover:text-white">
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <span className="mt-2.5 text-sm font-semibold text-ink-900">{label}</span>
                    <span className="mt-0.5 text-xs text-ink-500">{sub}</span>
                  </button>
                ))}
              </div>
            )}

            {step === 2 && (
              <div className="mt-4 space-y-2">
                {(QUIZ_CONCERNS[goal] || QUIZ_CONCERNS.health).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setConcern(c);
                      setStep(3);
                    }}
                    className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-ink-900 transition hover:border-brand-400 hover:bg-brand-50/40"
                  >
                    <span>{c.label}</span>
                    <ArrowRight className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}

            {step === 3 && (
              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                {QUIZ_BUDGETS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setBudget(b);
                      setStep(4);
                    }}
                    className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-4 text-center text-sm font-semibold text-ink-900 transition hover:border-brand-400 hover:bg-brand-50/50"
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            )}

            {step === 4 && (
              <div className="mt-4 space-y-2.5">
                {loading ? (
                  <div className="space-y-2">
                    <div className="h-16 rounded-2xl skeleton-shimmer" />
                    <div className="h-16 rounded-2xl skeleton-shimmer" />
                  </div>
                ) : results.length > 0 ? (
                  <>
                    {results.map((svc) => (
                      <a
                        key={svc.id}
                        href={`/productdetail/${svc.id}`}
                        className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-2.5 transition hover:border-brand-300 hover:shadow-xs"
                      >
                        <img
                          src={svc.photoUrl || "/images/home-banner-01.webp"}
                          alt=""
                          className="h-14 w-14 shrink-0 rounded-xl object-cover"
                          loading="lazy"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-brand-700">{svc.clinicName}</p>
                          <p className="line-clamp-1 text-sm font-semibold text-ink-900">{svc.name}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <Price value={svc.price} className="text-sm font-bold text-coral-500" />
                          <span className="mt-0.5 flex items-center justify-end gap-0.5 text-[11px] font-medium text-brand-700">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            ดูรายละเอียด
                          </span>
                        </div>
                      </a>
                    ))}
                    <div className="pt-1 text-right">
                      <Button
                        href={`/service?group=${concern?.groupId || ""}${budget?.max ? `&max=${budget.max}` : ""}`}
                        variant="secondary"
                        size="sm"
                      >
                        {t("quiz_seeAllMatches", "ดูผลลัพธ์ทั้งหมดในหมวดนี้")}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="py-4 text-center text-sm text-ink-500">
                    {t("quiz_empty", "ไม่พบบริการในงบประมาณนี้ ลองดูบริการทั้งหมดในหมวด")}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </Container>
    </Section>
  );
}
