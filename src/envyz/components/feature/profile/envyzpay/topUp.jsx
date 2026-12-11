// กระเป๋าเงิน envyz (envyz pay) — หน้า /profile/envyzpay/topup (2026-10-12)
// - ยอดจริงจาก GET /wallet · เติมเงิน POST /wallet/topup → QR PromptPay (data URI) + poll GET /orders/:refno ทุก 3 วิ
// - ช่องทางอื่น (บัตร/โมบายแบงก์กิ้ง) → หน้า hosted ของ PaySo ในแท็บใหม่ แล้ว poll ต่อ
// - ยกเลิก → POST /orders/:refno/cancel
// ส่วนล่าง: แต้ม/วงเงินรายคลินิก (ctm_coin/point) — ใช้ได้ที่คลินิกเท่านั้น ไม่ใช่เงินในกระเป๋า
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Info, CheckCircle, XCircle, Loader2, QrCode, ExternalLink, Building2 } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { useSelectedClinic, ClinicSelect, LoadingBlock, ErrorBlock, money, formatDate } from "../records/recordsShared";
import usePoints from "./usePoints";
import { useWallet, notifyWalletChanged, bahtFull } from "./walletShared";
import { Field, getInputCls } from "../profileShared";
import { Button, Card, Badge, EmptyState, cx } from "@/components/ui";
import confirmDialog from "@/components/common/Ui/confirmDialog";
import { goToPayment } from "@/components/feature/cart/orderSession";

const POLL_INTERVAL_MS = 3000;
const PRESETS = [300, 500, 1000, 2000, 5000];
const PENDING_KEY = "envyz:wallet:topup";

function loadPending() {
  try {
    return JSON.parse(sessionStorage.getItem(PENDING_KEY) || "null");
  } catch {
    return null;
  }
}
function savePending(v) {
  try {
    if (v) sessionStorage.setItem(PENDING_KEY, JSON.stringify(v));
    else sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* private mode */
  }
}

function WalletTopup({ onGoHistory }) {
  const { t, i18n } = useTranslation();
  const { wallet, balance, loading: walletLoading, error: walletError, reload } = useWallet();
  const [amountText, setAmountText] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [topup, setTopup] = useState(null); // {refno, amount, qr_image_url, expires_at}
  const [status, setStatus] = useState(""); // pending_payment | paid | failed | expired | cancelled
  const [notice, setNotice] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [checking, setChecking] = useState(false);
  const pollRef = useRef(null);
  // finalRef — ได้สถานะสุดท้ายแล้ว (จ่าย/ยกเลิก/หมดอายุ) → ไม่ให้คำตอบ poll ที่ค้างมาทีหลังพลิกกลับเป็น "รอชำระ" (2026-10-12)
  const finalRef = useRef(false);

  const minTopup = Math.max(100, Number(wallet?.min_topup) || 100);
  const maxTopup = Number(wallet?.max_topup) > 0 ? Math.min(50000, Number(wallet.max_topup)) : 50000;
  const presets = PRESETS.filter((p) => (!minTopup || p >= minTopup) && (!maxTopup || p <= maxTopup));

  const applyStatus = useCallback(
    (s) => {
      if (!s) return;
      if (s.status === "paid") {
        finalRef.current = true;
        clearInterval(pollRef.current);
        setStatus("paid");
        savePending(null);
        reload();
        notifyWalletChanged();
      } else if (s.status === "failed" || s.status === "expired" || s.status === "cancelled") {
        finalRef.current = true;
        clearInterval(pollRef.current);
        setStatus(s.status);
        setNotice(s.failure_reason || "");
        savePending(null);
      } else if (!finalRef.current) {
        setStatus("pending_payment");
      }
    },
    [reload]
  );

  // กลับมาหน้าเดิม (รีเฟรช/เปิดจากแท็บ PaySo) — ดึงรายการเติมเงินที่ค้างอยู่ในแท็บนี้มาแสดงต่อ
  useEffect(() => {
    const p = loadPending();
    if (!p?.refno) return;
    finalRef.current = false;
    setTopup(p);
    setStatus("pending_payment");
    api
      .getOrderStatus(p.refno)
      .then(applyStatus)
      .catch(() => {
        savePending(null);
        setTopup(null);
        setStatus("");
      });
  }, [applyStatus]);

  useEffect(() => {
    if (status !== "pending_payment" || !topup?.refno) return;
    pollRef.current = setInterval(() => {
      api.getOrderStatus(topup.refno).then(applyStatus).catch(() => {});
    }, POLL_INTERVAL_MS);
    return () => clearInterval(pollRef.current);
  }, [status, topup, applyStatus]);

  const amount = Number(amountText);
  const limitMsg = t("wallet_limits", {
    defaultValue: "เติมได้ครั้งละ {{min}} - {{max}} บาท",
    min: minTopup.toLocaleString(),
    max: maxTopup.toLocaleString(),
  });
  const liveRangeError =
    amountText !== "" && (!Number.isFinite(amount) || amount < minTopup || amount > maxTopup) ? limitMsg : "";
  const activeError = formError || liveRangeError;

  const validate = () => {
    if (!amountText || !Number.isFinite(amount) || amount <= 0) return t("wallet_amount_required", "กรุณาระบุจำนวนเงิน");
    if (!Number.isInteger(amount)) return t("wallet_amount_integer", "กรุณาระบุจำนวนเต็มบาท");
    if ((minTopup && amount < minTopup) || (maxTopup && amount > maxTopup)) {
      return limitMsg;
    }
    return "";
  };

  const onTopup = async () => {
    const msg = validate();
    setFormError(msg);
    if (msg) return;
    setCreating(true);
    setNotice("");
    try {
      const res = await api.walletTopup(amount);
      // ไปหน้าชำระเงินกลาง (2026-10-13) — เลือกได้ทุกช่องทาง พร้อมเพย์/บัตร/อื่น ๆ + นับถอยหลัง 5 นาที
      // (เดิมโชว์ QR ในหน้านี้ + ปุ่ม "ช่องทางอื่น" ปุ่มเดียว)
      goToPayment(res, { kind: "topup" });
      return;
    } catch (err) {
      setFormError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const openHosted = () => {
    const url = api.checkoutPageUrl(topup.refno);
    const win = window.open(url, "_blank", "noopener");
    if (!win) window.location.href = url;
    else setNotice(t("wallet_hosted_opened", "เปิดหน้าชำระเงินในแท็บใหม่แล้ว — หน้านี้จะอัปเดตเองเมื่อชำระสำเร็จ"));
  };

  const checkNow = async () => {
    setChecking(true);
    setNotice("");
    try {
      const s = await api.getOrderStatus(topup.refno);
      applyStatus(s);
      if (s.status === "pending_payment") setNotice(t("wallet_not_paid_yet", "ยังไม่ได้รับการชำระเงิน"));
    } catch (err) {
      setNotice(err.message);
    } finally {
      setChecking(false);
    }
  };

  const onCancel = async () => {
    if (!(await confirmDialog({ message: t("wallet_cancel_confirm", "ต้องการยกเลิกรายการเติมเงินนี้ใช่หรือไม่") }))) return;
    setCancelling(true);
    try {
      await api.cancelOrder(topup.refno);
      finalRef.current = true;
      clearInterval(pollRef.current);
      savePending(null);
      setStatus("cancelled");
      setNotice("");
    } catch (err) {
      setNotice(err.message);
    } finally {
      setCancelling(false);
    }
  };

  const reset = () => {
    finalRef.current = false;
    setTopup(null);
    setStatus("");
    setNotice("");
    setAmountText("");
    setFormError("");
  };

  const statusPanel = (tone, Icon, title, extra) => (
    <Card className="flex flex-col items-center p-6 text-center sm:p-8">
      <span className={cx("mb-3 flex h-16 w-16 items-center justify-center rounded-full", tone === "ok" ? "bg-brand-50 text-brand-600" : "bg-red-50 text-red-500")}>
        <Icon className="h-8 w-8" aria-hidden="true" />
      </span>
      <p className="text-xl font-semibold text-ink-900">{title}</p>
      {extra}
    </Card>
  );

  if (status === "paid") {
    return statusPanel(
      "ok",
      CheckCircle,
      t("wallet_topup_success", "เติมเงินสำเร็จ"),
      <>
        {topup?.amount ? <p className="mt-1 text-2xl font-semibold tabular-nums text-brand-600">+{bahtFull(topup.amount)}</p> : null}
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Button onClick={reset}>{t("wallet_topup_again", "เติมเงินอีกครั้ง")}</Button>
          <Button variant="outline" href={onGoHistory ? undefined : "/profile/envyzpay/topup/history"} onClick={onGoHistory}>
            {t("wallet_view_history", "ดูประวัติกระเป๋าเงิน")}
          </Button>
        </div>
      </>
    );
  }

  if (status === "failed" || status === "expired" || status === "cancelled") {
    return statusPanel(
      "bad",
      XCircle,
      status === "cancelled"
        ? t("wallet_topup_cancelled", "ยกเลิกรายการเติมเงินแล้ว")
        : status === "expired"
          ? t("wallet_topup_expired", "รายการเติมเงินหมดอายุ")
          : t("wallet_topup_failed", "เติมเงินไม่สำเร็จ"),
      <>
        {notice ? <p className="mt-1 text-sm text-ink-500">{notice}</p> : null}
        <Button className="mt-5" onClick={reset}>
          {t("wallet_topup_again", "เติมเงินอีกครั้ง")}
        </Button>
      </>
    );
  }

  if (status === "pending_payment" && topup) {
    const exp = topup.expires_at ? formatDate(topup.expires_at, i18n.language, true) : "";
    return (
      <Card className="p-5 sm:p-6">
        <div className="grid items-center gap-6 md:grid-cols-[auto_1fr]">
          <div className="mx-auto rounded-3xl border border-slate-200 bg-white p-3 shadow-xs">
            {topup.qr_image_url ? (
              <img src={topup.qr_image_url} alt="PromptPay QR" className="h-56 w-56 object-contain" />
            ) : (
              <div className="flex h-56 w-56 flex-col items-center justify-center gap-2 px-4 text-center text-xs text-ink-500">
                <QrCode className="h-12 w-12 text-ink-300" aria-hidden="true" />
                {t("wallet_qr_unavailable", "ไม่พบ QR — กด \"ช่องทางอื่น\" เพื่อชำระผ่านหน้า PaySo")}
              </div>
            )}
          </div>
          <div className="text-center md:text-left">
            <Badge tone="amber">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              {t("wallet_polling", "กำลังรอการยืนยันการชำระเงิน")}
            </Badge>
            <p className="mt-3 text-sm text-ink-500">{t("wallet_amount_to_pay", "ยอดที่ต้องชำระ")}</p>
            <p className="text-3xl font-semibold tabular-nums text-ink-900">{bahtFull(topup.amount)}</p>
            <p className="mt-2 text-sm text-ink-500">{t("wallet_scan_qr", "สแกน QR พร้อมเพย์ด้วยแอปธนาคาร ระบบจะตรวจสอบให้อัตโนมัติ")}</p>
            {exp ? (
              <p className="mt-1 text-xs text-ink-500">
                {t("wallet_qr_expires", "QR หมดอายุ")}: {exp !== "-" ? exp : topup.expires_at}
              </p>
            ) : null}
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Button onClick={checkNow} loading={checking}>
                {t("wallet_check_status", "ตรวจสอบสถานะการชำระเงิน")}
              </Button>
              <Button variant="outline" onClick={openHosted}>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                {t("wallet_other_channel", "ช่องทางอื่น (บัตร/โมบายแบงก์กิ้ง)")}
              </Button>
            </div>
            {notice ? <p className="mt-3 text-sm text-ink-700">{notice}</p> : null}
            <button
              type="button"
              onClick={onCancel}
              disabled={cancelling}
              className="mt-4 h-10 text-sm font-medium text-red-600 hover:underline disabled:opacity-60"
            >
              {t("wallet_cancel_topup", "ยกเลิกรายการเติมเงิน")}
            </button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 sm:p-6">
      <h2 className="text-base font-semibold text-ink-900">{t("wallet_choose_amount", "เลือกจำนวนเงินที่ต้องการเติม")}</h2>
      {walletError && !wallet ? (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{walletError}</span>
          <Button size="sm" variant="secondary" onClick={reload}>
            {t("profile2_retry", "ลองใหม่")}
          </Button>
        </div>
      ) : null}
      <div className="mt-3 grid grid-cols-3 gap-2 sm:mt-4 sm:grid-cols-5">
        {presets.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              setAmountText(String(p));
              setFormError("");
            }}
            aria-pressed={amount === p}
            className={cx(
              "h-10.5 rounded-xl border text-sm font-semibold tabular-nums transition-colors sm:h-12 sm:rounded-2xl",
              amount === p ? "border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-500" : "border-slate-200 bg-white text-ink-700 hover:border-brand-300"
            )}
          >
            ฿{p.toLocaleString()}
          </button>
        ))}
      </div>
      <Field
        className="mt-4 sm:mt-5"
        label={t("wallet_custom_amount", "หรือระบุจำนวนเงิน (บาท)")}
        htmlFor="wallet-amount"
        error={activeError}
        helper={limitMsg}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-ink-500">฿</span>
            <input
              id="wallet-amount"
              type="text"
              inputMode="numeric"
              aria-invalid={Boolean(activeError)}
              value={amountText}
              onChange={(e) => {
                setAmountText(e.target.value.replace(/[^\d]/g, "").slice(0, 7));
                setFormError("");
              }}
              placeholder={minTopup ? `${minTopup.toLocaleString()} - ${maxTopup.toLocaleString()}` : "0"}
              className={getInputCls(activeError, { size: "lg", className: "pl-8 text-base tabular-nums" })}
            />
          </div>
          <Button className="w-full shrink-0 sm:w-auto sm:min-w-48" size="lg" onClick={onTopup} loading={creating} disabled={!wallet}>
            {t("wallet_topup_action", "เติมเงิน")}
            {amount >= minTopup && amount <= maxTopup ? ` ${bahtFull(amount)}` : ""}
          </Button>
        </div>
      </Field>
      <p className="mt-3 flex items-start gap-2 text-xs text-ink-500">
        <QrCode className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        {t("wallet_topup_channels_note", "ชำระด้วย QR พร้อมเพย์ หรือเลือกช่องทางอื่น (บัตร/โมบายแบงก์กิ้ง) ในขั้นถัดไป")}
      </p>
    </Card>
  );
}

// แต้มสะสม/วงเงินคลินิก — เติม/สะสมที่คลินิก และใช้ได้เฉพาะคลินิกนั้น (แยกจากกระเป๋าเงิน envyz)
function ClinicPointsSection() {
  const { t } = useTranslation();
  const clinic = useSelectedClinic();
  const { clinicItems, selectClinic, setSelectClinic, shopId, isLoading } = clinic;
  const { data, loading, error, reload } = usePoints(shopId);

  const earnCats = data
    ? [
        [t("profile2_item_check", "ตรวจ"), data.earn_from_checking],
        [t("profile2_item_course", "คอร์ส"), data.earn_from_course],
        [t("profile2_item_product", "สินค้า"), data.earn_from_product],
      ]
    : [];

  return (
    <section className="space-y-3 sm:space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-ink-900 sm:text-lg">{t("wallet_clinic_points_title2", "แต้มสะสมและวงเงินคลินิก")}</h2>
          <p className="mt-1 flex items-start gap-1.5 text-xs text-ink-500 sm:text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {t("wallet_clinic_points_note", "วงเงินและแต้มเติม/สะสมที่คลินิก และใช้ได้เฉพาะคลินิกนั้น ๆ — แยกจากกระเป๋าเงิน envyz ด้านบน")}
          </p>
        </div>
        <div className="hidden sm:block">
          <ClinicSelect clinic={clinic} />
        </div>
      </div>

      {isLoading ? (
        <LoadingBlock rows={2} />
      ) : clinicItems.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={t("wallet_no_clinic", "ยังไม่มีคลินิกที่เป็นสมาชิก")}
          description={t("wallet_no_clinic_desc", "ยืนยันตัวตนด้วยเลขบัตรประชาชน เพื่อดูแต้มสะสมและวงเงินคลินิกของคุณ")}
          action={<Button href="/profile/account?tab=kyc">{t("profile2_verify_citizen", "ยืนยันตัวตนด้วยเลขบัตรประชาชน")}</Button>}
        />
      ) : (
        <>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0">
            {clinicItems.map((c) => {
              const active = c.shop_id === selectClinic?.shop_id;
              return (
                <button
                  key={c.shop_id}
                  type="button"
                  onClick={() => setSelectClinic(c)}
                  aria-pressed={active}
                  className={cx(
                    "flex min-w-[228px] shrink-0 items-center gap-2.5 rounded-2xl border bg-white p-2.5 text-left transition-colors sm:min-w-0 sm:gap-3 sm:p-3",
                    active ? "border-brand-500 ring-1 ring-brand-500" : "border-slate-200 hover:border-brand-300"
                  )}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 sm:h-10 sm:w-10 sm:rounded-2xl">
                    <Building2 className="h-4.5 w-4.5 sm:h-5 sm:w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink-900">{c.shop_name}</span>
                    <span className="block truncate text-xs text-ink-500">
                      {t("pdash_clinic_credit", "วงเงินคลินิก")} ฿{money(c.coin)} · {(Number(c.point) || 0).toLocaleString()} {t("profile2_point_unit", "แต้ม")}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {loading ? (
            <LoadingBlock rows={2} />
          ) : error ? (
            <ErrorBlock message={error} onRetry={reload} />
          ) : data ? (
            <Card className="p-4 sm:p-5">
              <h3 className="mb-3 text-sm font-semibold text-ink-900 sm:mb-4 sm:text-base">
                {t("profile2_points_rules", "เงื่อนไขแต้มสะสม")} · <span className="text-brand-700">{selectClinic?.shop_name}</span>
              </h3>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <div className="rounded-2xl bg-brand-50 p-3 sm:p-4">
                  <p className="text-xs text-brand-700 sm:text-sm">{t("profile2_points_balance", "แต้มคงเหลือ")}</p>
                  <p className="mt-0.5 text-xl font-semibold tabular-nums text-brand-700 sm:text-2xl">{(Number(data.point_balance) || 0).toLocaleString()}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3 sm:p-4">
                  <p className="text-xs text-ink-500 sm:text-sm">{t("profile2_wallet_coin_balance2", "วงเงินคลินิกคงเหลือ")}</p>
                  <p className="mt-0.5 text-xl font-semibold tabular-nums text-ink-900 sm:text-2xl">฿{money(data.coin_balance)}</p>
                </div>
              </div>
              <div className="mt-2.5 grid gap-2.5 sm:mt-3 sm:grid-cols-2 sm:gap-3">
                <div className="rounded-2xl border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-xs text-ink-500 sm:text-sm">{t("profile2_points_earn", "การได้รับแต้ม")}</p>
                  {data.give_rate > 0 ? (
                    <>
                      <p className="mt-1 text-sm font-medium text-ink-900 sm:text-base">
                        {t("profile2_points_give_rate", { defaultValue: "ทุก ๆ {{rate}} บาท ได้ 1 แต้ม", rate: data.give_rate })}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5 sm:gap-2">
                        {earnCats.map(([label, on]) => (
                          <Badge key={label} tone={on ? "green" : "gray"}>
                            {on ? <CheckCircle className="h-3 w-3" aria-hidden="true" /> : <XCircle className="h-3 w-3" aria-hidden="true" />}
                            {label}
                          </Badge>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="mt-1 text-sm text-ink-700 sm:text-base">{t("profile2_points_no_earn", "คลินิกนี้ยังไม่เปิดสะสมแต้ม")}</p>
                  )}
                </div>
                <div className="rounded-2xl border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-xs text-ink-500 sm:text-sm">{t("profile2_points_use", "การใช้แต้ม")}</p>
                  <p className="mt-1 text-sm font-medium text-ink-900 sm:text-base">
                    {data.use_rate > 0
                      ? t("profile2_points_use_rate", { defaultValue: "ใช้แต้มเป็นส่วนลดได้ {{rate}} แต้ม ต่อ 1 บาท", rate: data.use_rate })
                      : t("profile2_points_no_use", "คลินิกนี้ยังไม่เปิดให้ใช้แต้มเป็นส่วนลด")}
                  </p>
                </div>
              </div>
            </Card>
          ) : null}
        </>
      )}
    </section>
  );
}

const TopupSystem = ({ onGoHistory } = {}) => (
  <div className="space-y-6 sm:space-y-8">
    <WalletTopup onGoHistory={onGoHistory} />
    <ClinicPointsSection />
  </div>
);

export default TopupSystem;
