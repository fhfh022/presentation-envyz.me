// walletShared — ของใช้ร่วมของ "กระเป๋าเงิน envyz" (envyz pay) — 2026-10-12
// กระเป๋านี้ = เงินที่ลูกค้าเติมผ่าน PaySo ไว้จ่ายคำสั่งซื้อ envyz (จอง/ตะกร้า) — คนละอย่างกับ
// วงเงิน (ctm_coin) และแต้มของแต่ละคลินิก ที่ใช้ได้เฉพาะที่คลินิกนั้น
// ข้อมูลจริงจาก GET /wallet (api.getWallet) เท่านั้น
import React, { useCallback, useEffect, useState } from "react";
import { Wallet, QrCode, CreditCard, Loader2, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";
import { formatBaht } from "@/lib/format";

// หน้าเดียวกันมีหลาย React island (layout / เนื้อหา) — แจ้งกันด้วย window event เมื่อยอดเปลี่ยน
export const WALLET_EVENT = "envyz:wallet-updated";

export function notifyWalletChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(WALLET_EVENT));
}

export const bahtFull = (n) => formatBaht(n, { style: "symbol", decimals: 2 });

/** ยอดกระเป๋า + เพดานเติมเงิน + หน้าแรกของประวัติ — enabled=false ไม่โหลด (เช่นยังไม่ล็อกอิน) */
export function useWallet({ enabled = true } = {}) {
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!enabled || !isLoggedIn()) return null;
    setLoading(true);
    setError("");
    try {
      const d = await api.getWallet();
      setWallet(d || null);
      return d;
    } catch (err) {
      setError(err?.message || "");
      return null;
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    reload();
    const onChange = () => reload();
    window.addEventListener(WALLET_EVENT, onChange);
    return () => window.removeEventListener(WALLET_EVENT, onChange);
  }, [reload]);

  return {
    wallet,
    balance: wallet ? Number(wallet.balance) || 0 : null,
    loading,
    error,
    reload,
  };
}

export function txnTypeLabel(t, type) {
  switch (type) {
    case "topup":
      return t("wallet_txn_topup", "เติมเงิน");
    case "payment":
      return t("wallet_txn_payment", "ชำระคำสั่งซื้อ");
    case "refund":
      return t("wallet_txn_refund", "คืนเงิน (จองไม่สำเร็จ)");
    case "overpaid":
      return t("wallet_txn_overpaid", "คืนยอดชำระซ้ำ");
    case "adjust":
      return t("wallet_txn_adjust", "ปรับยอด");
    case "affiliate_convert": // แปลงยอดค่าคอมนักแนะนำเข้ากระเป๋า (2026-10-13)
      return t("wallet_txn_affiliate_convert", "แปลงค่าคอมเข้ากระเป๋า");
    default:
      return type || "-";
  }
}

/**
 * ตัวเลือกวิธีชำระก่อนสร้างคำสั่งซื้อ: "promptpay" (QR/บัตร ผ่าน PaySo) หรือ "wallet"
 * amount = ยอดที่ต้องจ่าย (ใช้ตัดสินว่ายอดในกระเป๋าพอไหม — server ตรวจซ้ำเสมอ)
 */
export function PayMethodPicker({ value, onChange, amount, balance, loading, className = "" }) {
  const { t } = useTranslation();
  const enough = balance !== null && balance + 0.0001 >= (Number(amount) || 0);
  const walletDisabled = loading || balance === null || !enough;

  const row = (key, Icon, title, sub, disabled, extra) => {
    const active = value === key;
    return (
      <label
        key={key}
        className={`flex min-h-16 items-center gap-3 rounded-2xl border bg-white p-3.5 transition-all ${
          disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
        } ${
          active
            ? "border-brand-500 bg-brand-50/60 ring-4 ring-brand-100"
            : "border-ink-300/70 hover:border-brand-300"
        }`}
      >
        <input
          type="radio"
          className="sr-only"
          name="envyz-pay-method"
          checked={active}
          disabled={disabled}
          onChange={() => !disabled && onChange(key)}
        />
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            active ? "bg-brand-500 text-white" : "bg-brand-50 text-brand-700"
          }`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-ink-900">{title}</p>
          {sub ? <p className="text-xs text-ink-500">{sub}</p> : null}
          {extra}
        </div>
        <span
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
            active ? "border-brand-500" : "border-ink-300"
          }`}
          aria-hidden="true"
        >
          {active && <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />}
        </span>
      </label>
    );
  };

  return (
    <fieldset className={`space-y-2.5 ${className}`}>
      <legend className="mb-2 text-sm font-medium text-ink-700">{t("wallet_pay_method", "วิธีชำระเงิน")}</legend>
      {row(
        "promptpay",
        QrCode,
        t("wallet_method_qr", "พร้อมเพย์ (QR)"),
        t("wallet_method_qr_sub", "สแกนจ่ายด้วยแอปธนาคาร"),
        false
      )}
      {/* บัตรแยกเป็นตัวเลือกของตัวเอง (2026-10-13 — เดิมรวมกับพร้อมเพย์ ลูกค้าหาไม่เจอ) · ตัดบัตรจริงที่หน้า PaySo
          ฝั่ง server สร้างออเดอร์แบบเดียวกับพร้อมเพย์ — ต่างแค่หน้าชำระเงินเปิดมาที่ปุ่มบัตรเลย */}
      {row(
        "card",
        CreditCard,
        t("wallet_method_card", "บัตรเครดิต/เดบิต"),
        t("wallet_method_card_sub", "Visa / Mastercard / JCB · บัตรที่บันทึกไว้"),
        false
      )}
      {row(
        "wallet",
        Wallet,
        t("wallet_method_wallet", "กระเป๋า envyz"),
        loading ? (
          <span className="inline-flex items-center gap-1">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            {t("wallet_loading_balance", "กำลังโหลดยอด...")}
          </span>
        ) : balance !== null ? (
          <span>
            {t("wallet_balance_short", "คงเหลือ")} <span className="font-medium text-brand-700">{bahtFull(balance)}</span>
          </span>
        ) : (
          t("wallet_login_to_use", "เข้าสู่ระบบเพื่อใช้กระเป๋าเงิน")
        ),
        walletDisabled,
        !loading && balance !== null && !enough ? (
          <p className="mt-0.5 text-xs text-red-600">
            {t("wallet_insufficient", "ยอดไม่พอ")} ·{" "}
            <a
              href="/profile/envyzpay/topup"
              className="font-medium text-brand-700 underline"
              onClick={(e) => e.stopPropagation()}
            >
              {t("wallet_go_topup", "เติมเงิน")}
            </a>
          </p>
        ) : null
      )}
    </fieldset>
  );
}

/**
 * คำนวณการใช้แต้มสะสมของคลินิกแทนเงินสดตามอัตรา use_rate
 */
export function calcPointsRedemption(pointsData, baseAmount, enabled = false, customPoints = null) {
  const pointBalance = Math.max(0, Math.floor(Number(pointsData?.point_balance) || 0));
  const useRate = Number(pointsData?.use_rate) > 0 ? Number(pointsData.use_rate) : pointBalance > 0 ? 1 : 0;
  const totalBaht = Math.max(0, Number(baseAmount) || 0);
  const maxDiscountBaht = useRate > 0 ? Math.min(Math.floor(totalBaht), Math.floor(pointBalance / useRate)) : 0;
  const maxUsablePoints = maxDiscountBaht * useRate;
  const canRedeem = pointBalance > 0 && useRate > 0 && maxUsablePoints > 0;

  if (!enabled || !canRedeem) {
    return {
      pointBalance,
      useRate,
      canRedeem,
      maxUsablePoints,
      maxDiscountBaht,
      pointsToUse: 0,
      discountBaht: 0,
      netAmount: totalBaht,
      remainingPoints: pointBalance,
    };
  }

  const requested = customPoints == null || customPoints === "" ? maxUsablePoints : Math.floor(Number(customPoints) || 0);
  const clamped = Math.min(maxUsablePoints, Math.max(useRate, requested));
  const pointsToUse = Math.floor(clamped / useRate) * useRate;
  const discountBaht = Math.floor(pointsToUse / useRate);
  const netAmount = Math.max(0, totalBaht - discountBaht);
  const remainingPoints = Math.max(0, pointBalance - pointsToUse);

  return {
    pointBalance,
    useRate,
    canRedeem,
    maxUsablePoints,
    maxDiscountBaht,
    pointsToUse,
    discountBaht,
    netAmount,
    remainingPoints,
  };
}

/**
 * กล่องแสดงแต้มสะสมของคลินิกและเลือกใช้แต้มสะสมแทนเงินสด
 */
export function ClinicPointsRedeemBox({
  pointsData,
  loading = false,
  baseAmount = 0,
  enabled = false,
  onToggle,
  customPoints = null,
  onChangePoints,
  className = "",
  actionButton = null,
}) {
  const { t } = useTranslation();
  const info = calcPointsRedemption(pointsData, baseAmount, enabled, customPoints);
  const { pointBalance, useRate, canRedeem, maxUsablePoints, pointsToUse, discountBaht, remainingPoints } = info;

  return (
    <div className={`rounded-2xl border border-ink-300/70 bg-white p-3.5 sm:p-4 ${className}`}>
      <div className="flex items-start justify-between gap-2.5 sm:gap-3">
        <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 sm:h-10 sm:w-10">
            <Star className="h-4.5 w-4.5 sm:h-5 sm:w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium leading-snug text-ink-900 sm:text-sm">
              {t("wallet_use_clinic_points", "สามารถใช้แต้มสะสมของคลินิกเป็นส่วนลดได้")}
            </p>
            <p className="mt-0.5 text-xs text-ink-500">
              {loading ? (
                <span className="inline-flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  {t("wallet_loading_points", "กำลังโหลดแต้มสะสม...")}
                </span>
              ) : (
                <>
                  {t("profile2_points_balance", "แต้มคงเหลือ")}{" "}
                  <span className="font-semibold text-amber-700">
                    {pointBalance.toLocaleString()} {t("profile2_point_unit", "แต้ม")}
                  </span>
                </>
              )}
            </p>
            {!loading ? (
              <p className={`mt-0.5 text-xs text-ink-500 ${!canRedeem ? "hidden sm:block" : ""}`}>
                {useRate > 0
                  ? t("profile2_points_use_rate", {
                      defaultValue: "ใช้แต้มเป็นส่วนลดได้ {{rate}} แต้ม ต่อ 1 บาท",
                      rate: useRate,
                    })
                  : pointBalance <= 0
                    ? t("wallet_no_points_available", "ยังไม่มีแต้มสะสมสำหรับคลินิกนี้")
                    : t("profile2_points_no_use", "คลินิกนี้ยังไม่เปิดให้ใช้แต้มเป็นส่วนลด")}
              </p>
            ) : null}
          </div>
        </div>

        <label className={`inline-flex shrink-0 items-center gap-2 ${canRedeem ? "cursor-pointer" : "cursor-not-allowed opacity-50"}`}>
          <input
            type="checkbox"
            className="h-4 w-4 rounded accent-brand-600"
            checked={enabled && canRedeem}
            disabled={!canRedeem}
            onChange={(e) => {
              if (!canRedeem) return;
              const next = e.target.checked;
              onToggle?.(next);
              if (next && (customPoints == null || customPoints === "")) {
                onChangePoints?.(maxUsablePoints);
              }
            }}
          />
          <span className="text-xs font-medium text-ink-900">{t("wallet_redeem_toggle", "ใช้เป็นส่วนลด")}</span>
        </label>
      </div>

      {enabled && canRedeem ? (
        <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-2">
            <label htmlFor="redeem-points-input" className="shrink-0 whitespace-nowrap text-xs font-medium text-ink-700">
              {t("wallet_points_to_use", "จำนวนแต้มที่ใช้")}
            </label>
            <input
              id="redeem-points-input"
              type="text"
              inputMode="numeric"
              value={customPoints == null ? String(pointsToUse) : String(customPoints)}
              onChange={(e) => {
                const digits = e.target.value.replace(/[^\d]/g, "");
                if (!digits) {
                  onChangePoints?.(useRate);
                  return;
                }
                const n = Math.min(maxUsablePoints, Math.max(useRate, Number(digits)));
                onChangePoints?.(n);
              }}
              className="h-9 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-right text-sm font-medium tabular-nums text-ink-900 focus:border-brand-400 focus:outline-hidden"
            />
            <button
              type="button"
              onClick={() => onChangePoints?.(maxUsablePoints)}
              className="h-9 shrink-0 whitespace-nowrap rounded-xl bg-brand-50 px-2.5 text-xs font-medium text-brand-700 hover:bg-brand-100"
            >
              {t("aff_amount_max", "สูงสุด")} ({maxUsablePoints.toLocaleString()})
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-50/70 px-3 py-2 text-xs">
            <span className="font-medium text-brand-800">
              {t("wallet_points_discount_label", "ส่วนลดจากแต้มสะสม")}: −{bahtFull(discountBaht)}
            </span>
            <span className="text-ink-600">
              {t("wallet_points_after_use", "แต้มคงเหลือหลังใช้")}:{" "}
              <strong className="font-semibold text-ink-900">
                {remainingPoints.toLocaleString()} {t("profile2_point_unit", "แต้ม")}
              </strong>
            </span>
          </div>
          {actionButton}
        </div>
      ) : null}
    </div>
  );
}
