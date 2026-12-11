// CardBrandVisual.jsx — แสดงโลโก้แบรนด์บัตรเครดิต/เดบิต และการ์ดจิ๋ว (Mini Swatch) ใช้ร่วมกันระหว่างหน้าบัตรที่บันทึกไว้และหน้าชำระเงิน
import { getCardColorway } from "@/lib/savedCardsOverrides";

function normalizeBrand(brand) {
  return String(brand || "CARD").toUpperCase();
}

/**
 * ป้ายแบรนด์บัตร (รองรับทั้งพื้นหลังเข้มบนหน้าบัตรจริง `dark` และพื้นหลังสว่าง `light`)
 */
export function CardBrandBadge({ brand, variant = "dark" }) {
  const b = normalizeBrand(brand);

  if (variant === "light") {
    const colorway = getCardColorway(b);
    const label = b.includes("MASTER")
      ? "MASTERCARD"
      : b.includes("UNION")
        ? "UNIONPAY"
        : b;

    return (
      <span
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide ring-1 ${colorway.pill}`}
      >
        {b.includes("MASTER") && (
          <span className="inline-flex items-center" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
            <span className="-ml-1 h-2.5 w-2.5 rounded-full bg-amber-400 opacity-90" />
          </span>
        )}
        {b.includes("UNION") && (
          <span className="inline-flex items-center gap-0.5" aria-hidden="true">
            <span className="h-2.5 w-1 rounded-xs bg-red-600" />
            <span className="h-2.5 w-1 rounded-xs bg-blue-700" />
            <span className="h-2.5 w-1 rounded-xs bg-teal-600" />
          </span>
        )}
        <span className={b.includes("VISA") ? "font-extrabold italic" : ""}>{label}</span>
      </span>
    );
  }

  if (b.includes("VISA")) {
    return (
      <span className="inline-flex shrink-0 items-center rounded-md bg-white/15 px-2.5 py-1 text-xs font-extrabold italic tracking-wider text-white ring-1 ring-white/25">
        VISA
      </span>
    );
  }
  if (b.includes("MASTER")) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-xs font-bold tracking-wide text-white ring-1 ring-white/25">
        <span className="inline-flex items-center" aria-hidden="true">
          <span className="h-3 w-3 rounded-full bg-red-500 opacity-90" />
          <span className="-ml-1.5 h-3 w-3 rounded-full bg-amber-400 opacity-90" />
        </span>
        MASTERCARD
      </span>
    );
  }
  if (b.includes("JCB")) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-xs font-bold tracking-wider text-white ring-1 ring-white/25">
        <span className="inline-flex items-center gap-0.5" aria-hidden="true">
          <span className="h-2.5 w-1 rounded-xs bg-blue-400" />
          <span className="h-2.5 w-1 rounded-xs bg-red-500" />
          <span className="h-2.5 w-1 rounded-xs bg-emerald-400" />
        </span>
        JCB
      </span>
    );
  }
  if (b.includes("AMEX")) {
    return (
      <span className="inline-flex shrink-0 items-center rounded-md bg-white/15 px-2.5 py-1 text-xs font-black tracking-wider text-white ring-1 ring-white/25">
        AMEX
      </span>
    );
  }
  if (b.includes("UNION")) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-xs font-bold tracking-wide text-white ring-1 ring-white/25">
        <span className="inline-flex items-center gap-0.5" aria-hidden="true">
          <span className="h-2.5 w-1 rounded-xs bg-red-500" />
          <span className="h-2.5 w-1 rounded-xs bg-blue-400" />
          <span className="h-2.5 w-1 rounded-xs bg-teal-400" />
        </span>
        UNIONPAY
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-white ring-1 ring-white/25">
      {b}
    </span>
  );
}

/**
 * รูปบัตรจำลองขนาดเล็ก (Mini Card Swatch) สำหรับรายการเลือกบัตรในหน้าชำระเงิน
 */
export function CardMiniSwatch({ brand, expired = false }) {
  const b = normalizeBrand(brand);
  const colorway = getCardColorway(b, expired);

  return (
    <span
      className={`relative flex h-7 w-11 shrink-0 flex-col justify-between overflow-hidden rounded-md p-1 text-white shadow-xs ${colorway.bg} ${colorway.border}`}
      aria-hidden="true"
    >
      <span className={`h-1.5 w-2.5 rounded-[2px] bg-linear-to-br ${colorway.chip}`} />
      <span className="flex items-end justify-end leading-none">
        {b.includes("MASTER") ? (
          <span className="inline-flex items-center">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500 opacity-95" />
            <span className="-ml-1 h-2.5 w-2.5 rounded-full bg-amber-400 opacity-95" />
          </span>
        ) : b.includes("VISA") ? (
          <span className="text-[8px] font-black italic tracking-tighter">VISA</span>
        ) : b.includes("JCB") ? (
          <span className="text-[8px] font-extrabold tracking-tight">JCB</span>
        ) : b.includes("AMEX") ? (
          <span className="text-[7px] font-black tracking-tighter">AMEX</span>
        ) : b.includes("UNION") ? (
          <span className="inline-flex items-center gap-0.5">
            <span className="h-2 w-1 rounded-[1px] bg-red-400" />
            <span className="h-2 w-1 rounded-[1px] bg-sky-400" />
            <span className="h-2 w-1 rounded-[1px] bg-emerald-400" />
          </span>
        ) : (
          <span className="text-[7px] font-bold">CARD</span>
        )}
      </span>
    </span>
  );
}
