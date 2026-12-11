// affiliate.jsx — หน้า /profile/affiliate "แนะนำและรับค่าคอม" (นักแนะนำบริการ) · 2026-10-13
// ยังไม่สมัคร → อธิบายโปรแกรม + ฟอร์มสมัคร · pending → รอ admin อนุมัติ · rejected → เหตุผล + สมัครใหม่
// suspended → แจ้งระงับ · approved → แดชบอร์ด (ยอดค่าคอม+ถอน/แปลง · ระดับ · การ์ดยอด · ลิงก์แชร์ · ประวัติ 3 แท็บ)
// ยอดค่าคอมแยกจากกระเป๋าเงิน envyz (มติผู้ใช้ 2026-10-13 รอบ 2): ถอนเข้าบัญชีเดือนละครั้ง ≤50% ขั้นต่ำ 100 · แปลงเข้ากระเป๋าได้ทุกเมื่อ
// สมัครต้องยืนยันตัวตน (KYC 2026-10-13 รอบ 3): ชื่อตามบัตร · เลขบัตร (checksum) · เบอร์ · เซลฟี · รูปบัตร (ย่อในเบราว์เซอร์ ≤3MB)
// API: GET /affiliate/me · POST /affiliate/apply|withdraw|convert · GET /affiliate/commissions|ledger|withdrawals?before_id= (keyset)
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Megaphone,
  Clock,
  Wallet,
  CalendarRange,
  ShoppingBag,
  Copy,
  Check,
  Link2,
  ShieldAlert,
  XCircle,
  Hourglass,
  TrendingUp,
  ReceiptText,
  Banknote,
  ArrowRightLeft,
  PiggyBank,
  Camera,
  ImagePlus,
  RefreshCw,
  Lock,
  IdCard,
  PencilLine,
} from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { compressImage } from "@/lib/imageResize";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { Badge, Button, Card, EmptyState, Skeleton, cx } from "@/components/ui";
import { ProfilePage, Field, PillTabs, ProfileModal, inputCls, getInputCls, useUrlTab } from "../profileShared";
import { Pager, paginateItems } from "../records/recordsShared";
import { bahtFull, notifyWalletChanged } from "../envyzpay/walletShared";
import {
  DEFAULT_TIERS,
  DEFAULT_CAP,
  DEFAULT_CONFIRM_DAYS,
  loadMyAffiliate,
  ratePercent,
  shareLink,
  tierLabel,
} from "./affiliateShared";

const PAGE_SIZE = 20;
const NOTE_MAX = 500;

const TIER_TONE = { starter: "gray", silver: "blue", gold: "amber", platinum: "brand" };

function ProgramInfo({ tiers, cap, confirmDays }) {
  const { t } = useTranslation();
  return (
    <Card className="space-y-3.5 p-4 sm:space-y-4 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 sm:h-11 sm:w-11">
          <Megaphone className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-ink-900 sm:text-lg">{t("aff_program_title", "แชร์บริการที่ชอบ รับค่าคอม")}</h2>
          <p className="mt-1 text-xs text-ink-500 sm:text-sm">
            {t(
              "aff_program_desc",
              "แชร์ลิงก์บริการบน envyz.me ให้เพื่อน เมื่อมีคนจองหรือซื้อผ่านลิงก์ของคุณ คุณจะได้รับค่าคอมมิชชันตามระดับของคุณ"
            )}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-100">
        <table className="w-full text-xs sm:text-sm">
          <thead className="bg-surface text-left text-ink-500">
            <tr>
              <th className="whitespace-nowrap px-2.5 py-2 font-medium sm:px-4 sm:py-2.5">{t("aff_col_tier", "ระดับ")}</th>
              <th className="px-2.5 py-2 font-medium sm:px-4 sm:py-2.5">{t("aff_col_sales", "ยอดขายผ่านลิงก์ต่อเดือน")}</th>
              <th className="whitespace-nowrap px-2.5 py-2 text-right font-medium sm:px-4 sm:py-2.5">{t("aff_col_rate", "ค่าคอม")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tiers.map((tier, i) => {
              const next = tiers[i + 1];
              return (
                <tr key={tier.key}>
                  <td className="px-2.5 py-2 sm:px-4 sm:py-2.5">
                    <Badge tone={TIER_TONE[tier.key] || "gray"}>{tierLabel(t, tier.key)}</Badge>
                  </td>
                  <td className="px-2.5 py-2 tabular-nums text-ink-700 sm:px-4 sm:py-2.5">
                    {next ? (
                      `${bahtFull(tier.min)} – ${bahtFull(next.min - 1)}`
                    ) : (
                      <span className="whitespace-nowrap">
                        {t("aff_sales_from", { defaultValue: "{{amount}} ขึ้นไป", amount: bahtFull(tier.min) })}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 text-right font-semibold tabular-nums text-brand-700 sm:px-4 sm:py-2.5">
                    {ratePercent(tier.rate)}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="space-y-1.5 text-xs leading-relaxed text-ink-700 sm:text-sm">
        <li>• {t("aff_rule_confirm", { defaultValue: "ค่าคอมยืนยันหลังชำระเงิน {{days}} วัน แล้วเข้ายอดค่าคอมของคุณ (แยกจากกระเป๋าเงิน envyz)", days: confirmDays })}</li>
        <li>• {t("aff_rule_withdraw", "ถอนเข้าบัญชีธนาคารได้เดือนละ 1 ครั้ง ไม่เกิน 50% ของยอด (ขั้นต่ำ ฿100) หรือแปลงเข้ากระเป๋าเงิน envyz ได้ทุกเมื่อ")}</li>
        <li>• {t("aff_rule_cap", { defaultValue: "ค่าคอมสูงสุด {{cap}} ต่อคำสั่งซื้อ", cap: bahtFull(cap) })}</li>
        <li>• {t("aff_rule_tier", "ระดับประเมินใหม่ทุกวันที่ 1 จากยอดขายเดือนก่อน (ลดได้ครั้งละไม่เกิน 1 ระดับ) · ผู้สมัครใหม่เริ่มที่ Starter")}</li>
        <li>• {t("aff_rule_excl", "ไม่นับการเติมเงิน การซื้อให้ตัวเอง และคำสั่งซื้อที่คืนเงิน/จองไม่สำเร็จ")}</li>
      </ul>
    </Card>
  );
}

// ---------- KYC ตอนสมัคร (2026-10-13 รอบ 3) ----------
const NAME_MAX = 150;
const CITIZEN_GROUPS = [1, 4, 5, 2, 1];

const onlyDigits = (v) => String(v || "").replace(/\D/g, "");

/** 1234567890123 → 1-2345-67890-12-3 (พิมพ์ไม่ครบก็จัดกลุ่มเท่าที่มี) */
function formatCitizen(v) {
  const d = onlyDigits(v).slice(0, 13);
  const parts = [];
  let i = 0;
  for (const n of CITIZEN_GROUPS) {
    if (i >= d.length) break;
    parts.push(d.slice(i, i + n));
    i += n;
  }
  return parts.join("-");
}

/** checksum บัตรประชาชนไทย: sum d_i*(13-i) i=0..11 · check = (11 - sum%11) % 10 */
function isValidCitizen(v) {
  const d = onlyDigits(v);
  if (d.length !== 13) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(d[i]) * (13 - i);
  return (11 - (sum % 11)) % 10 === Number(d[12]);
}

/** ปิดบังเลขบัตร เหลือหลักแรก + 3 หลักท้าย เช่น 1-xxxx-xxxxx-23-4 */
function maskCitizen(v) {
  const d = onlyDigits(v);
  if (d.length !== 13) return v || "-";
  const s = d.replace(/\d/g, (c, i) => (i === 0 || i >= 10 ? c : "x"));
  const parts = [];
  let i = 0;
  for (const n of CITIZEN_GROUPS) {
    parts.push(s.slice(i, i + n));
    i += n;
  }
  return parts.join("-");
}

const isValidTel = (v) => /^0\d{8,9}$/.test(onlyDigits(v));

/** ช่องรูป: ถ่าย/เลือกไฟล์ + ตัวอย่าง + ถ่ายใหม่ */
function PhotoField({ id, label, hint, capture, value, onChange, error }) {
  const { t } = useTranslation();
  const galleryRef = useRef(null);
  const cameraRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [localErr, setLocalErr] = useState("");

  const pickGallery = () => galleryRef.current?.click();
  const pickCamera = () => cameraRef.current?.click();
  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // เลือกไฟล์เดิมซ้ำได้
    if (!file) return;
    setBusy(true);
    setLocalErr("");
    try {
      onChange(await compressImage(file));
    } catch (err) {
      setLocalErr(
        err?.message === "image_too_large"
          ? t("aff_err_image_too_large", "รูปใหญ่เกิน 3MB กรุณาถ่ายใหม่")
          : t("aff_err_image_invalid", "ไฟล์รูปไม่ถูกต้อง (รองรับ JPG/PNG/WEBP)")
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Field label={label} htmlFor={id} required error={localErr || error} helper={hint}>
      <input
        ref={galleryRef}
        id={id}
        type="file"
        accept="image/*"
        onChange={onFile}
        className="sr-only"
        tabIndex={-1}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture={capture}
        onChange={onFile}
        className="sr-only"
        tabIndex={-1}
      />
      {value ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-3">
          <img src={value} alt={label} className="h-28 w-full rounded-2xl border border-slate-200 bg-surface object-contain sm:h-44 sm:max-w-xs" />
          <div className="grid grid-cols-2 gap-1.5 sm:hidden">
            <Button size="sm" variant="outline" onClick={pickCamera} loading={busy} className="px-2 text-xs">
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              {t("aff_kyc_camera", "ถ่ายรูป")}
            </Button>
            <Button size="sm" variant="outline" onClick={pickGallery} loading={busy} className="px-2 text-xs">
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              {t("aff_kyc_gallery", "เลือกรูป")}
            </Button>
          </div>
          <div className="hidden sm:block">
            <Button size="sm" variant="outline" onClick={pickGallery} loading={busy}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {t("aff_kyc_retake", "ถ่าย/เลือกใหม่")}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex h-28 w-full flex-col justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-200 bg-surface p-2 sm:hidden">
            <button
              type="button"
              onClick={pickCamera}
              disabled={busy}
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-brand-50 text-xs font-medium text-brand-700 transition hover:bg-brand-100 disabled:opacity-60"
            >
              <Camera className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {busy ? t("aff_kyc_processing", "กำลังเตรียมรูป…") : t("aff_kyc_camera", "ถ่ายรูป")}
            </button>
            <button
              type="button"
              onClick={pickGallery}
              disabled={busy}
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-ink-700 transition hover:border-brand-300 hover:text-brand-700 disabled:opacity-60"
            >
              <ImagePlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {t("aff_kyc_gallery", "เลือกรูป")}
            </button>
          </div>
          <button
            type="button"
            onClick={pickGallery}
            disabled={busy}
            className="hidden h-36 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 bg-surface px-2 text-center text-sm text-ink-500 transition hover:border-brand-400 hover:text-brand-700 disabled:opacity-60 sm:flex"
          >
            <Camera className="h-6 w-6" aria-hidden="true" />
            {busy ? t("aff_kyc_processing", "กำลังเตรียมรูป…") : t("aff_kyc_take", "ถ่ายรูปหรือเลือกจากเครื่อง")}
          </button>
        </>
      )}
    </Field>
  );
}

/**
 * ฟอร์มสมัคร + KYC · mode: "new" | "reapply" (ถูกปฏิเสธ) | "edit" (รออนุมัติ แก้ข้อมูล)
 * initial = affiliate เดิม (เติม kyc_* / apply_note ให้) · รูปต้องส่งใหม่ทุกครั้ง (server แทนที่ทั้งชุด)
 */
function ApplyForm({ onApplied, mode = "new", initial, onCancel, inModal = false }) {
  const { t } = useTranslation();
  const [note, setNote] = useState(() => String(initial?.apply_note || "").slice(0, NOTE_MAX));
  const [fullName, setFullName] = useState(initial?.kyc_full_name || "");
  const [citizen, setCitizen] = useState(() => {
    const d = onlyDigits(initial?.kyc_citizen_id);
    return d.length === 13 ? formatCitizen(d) : "";
  });
  const [tel, setTel] = useState(onlyDigits(initial?.kyc_tel));
  const [selfie, setSelfie] = useState("");
  const [idCard, setIdCard] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // เติมจากโปรไฟล์ (เฉพาะช่องที่ยังว่าง)
  useEffect(() => {
    let alive = true;
    api
      .getMyProfile({ silent: true })
      .then((p) => {
        if (!alive || !p) return;
        const name = [p.co_fname, p.co_lname].filter(Boolean).join(" ").trim();
        if (name) setFullName((v) => v || name);
        const ptel = onlyDigits(p.co_tel);
        if (ptel) setTel((v) => v || ptel);
        const pcid = onlyDigits(p.co_citizen_id);
        if (pcid.length === 13) setCitizen((v) => v || formatCitizen(pcid));
      })
      .catch(() => {
        /* ไม่มีโปรไฟล์ก็กรอกเอง */
      });
    return () => {
      alive = false;
    };
  }, []);

  const validate = () => {
    const e = {};
    if (!fullName.trim()) e.fullName = t("aff_err_name_required", "กรุณากรอกชื่อ-นามสกุลตามบัตรประชาชน");
    if (!isValidCitizen(citizen)) e.citizen = t("aff_err_citizen_invalid", "เลขบัตรประชาชนไม่ถูกต้อง");
    if (!isValidTel(tel)) e.tel = t("aff_err_tel_invalid", "เบอร์โทรไม่ถูกต้อง (เช่น 0812345678)");
    if (!note.trim()) e.note = t("aff_apply_note_required", "กรุณาระบุช่องทางที่จะแนะนำ");
    else if (note.length > NOTE_MAX) e.note = t("aff_apply_note_max", "กรุณากรอกไม่เกิน 500 ตัวอักษร");
    if (!selfie) e.selfie = t("aff_err_selfie_required", "กรุณาถ่ายรูปหน้าตัวเอง");
    if (!idCard) e.idCard = t("aff_err_idcard_required", "กรุณาถ่ายรูปหน้าบัตรประชาชน");
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      setError(t("aff_kyc_fix_fields", "กรุณาตรวจสอบข้อมูลที่ไฮไลต์"));
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.applyAffiliate({
        apply_note: note.trim().slice(0, NOTE_MAX),
        full_name: fullName.trim(),
        citizen_id: onlyDigits(citizen),
        tel: onlyDigits(tel),
        selfie_image: selfie,
        id_card_image: idCard,
      });
      toast.success(mode === "edit" ? t("aff_kyc_save_success", "อัปเดตข้อมูลการสมัครแล้ว") : t("aff_apply_success", "ส่งใบสมัครเรียบร้อยแล้ว"));
      onApplied();
    } catch (err) {
      const code = err?.code;
      if (code === "name_required") setErrors({ fullName: affErrorText(t, err) });
      else if (code === "citizen_invalid" || code === "citizen_taken") setErrors({ citizen: affErrorText(t, err) });
      else if (code === "tel_invalid") setErrors({ tel: affErrorText(t, err) });
      setError(affErrorText(t, err, t("aff_apply_failed", "สมัครไม่สำเร็จ กรุณาลองใหม่")));
    } finally {
      setSaving(false);
    }
  };

  const title =
    mode === "edit"
      ? t("aff_kyc_edit_title", "แก้ไขข้อมูลการสมัคร")
      : mode === "reapply"
        ? t("aff_reapply_title", "สมัครอีกครั้ง")
        : t("aff_apply_title", "สมัครเป็นนักแนะนำบริการ");

  const formBody = (
    <>
      {!inModal ? (
        <div>
          <h2 className="text-lg font-semibold text-ink-900">{title}</h2>
          <p className="mt-1 text-sm text-ink-500">
            {t("aff_kyc_intro", "ยืนยันตัวตนด้วยข้อมูลตามบัตรประชาชน รูปหน้าตัวเอง และรูปหน้าบัตร")}
          </p>
        </div>
      ) : null}

      <div className="flex items-start gap-2.5 rounded-2xl bg-brand-50 px-4 py-3 text-xs text-brand-800">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>{t("aff_kyc_privacy", "ข้อมูลและรูปใช้เพื่อยืนยันตัวตนและการจ่ายค่าคอมเท่านั้น เก็บเป็นความลับตาม PDPA")}</p>
      </div>

      <Field label={t("aff_kyc_full_name", "ชื่อ-นามสกุล (ตามบัตรประชาชน)")} htmlFor="aff-name" required error={errors.fullName}>
        <input
          id="aff-name"
          value={fullName}
          maxLength={NAME_MAX}
          aria-invalid={Boolean(errors.fullName)}
          onChange={(e) => {
            setFullName(e.target.value);
            if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }));
          }}
          autoComplete="name"
          className={getInputCls(errors.fullName)}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("aff_kyc_citizen", "เลขบัตรประชาชน")} htmlFor="aff-cid" required error={errors.citizen}>
          <input
            id="aff-cid"
            value={citizen}
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={Boolean(errors.citizen)}
            placeholder="1-2345-67890-12-3"
            onChange={(e) => {
              setCitizen(formatCitizen(e.target.value));
              if (errors.citizen) setErrors((p) => ({ ...p, citizen: undefined }));
            }}
            onBlur={() =>
              setErrors((p) => ({
                ...p,
                citizen: citizen && !isValidCitizen(citizen) ? t("aff_err_citizen_invalid", "เลขบัตรประชาชนไม่ถูกต้อง") : undefined,
              }))
            }
            className={getInputCls(errors.citizen, { className: "font-mono tabular-nums" })}
          />
        </Field>
        <Field label={t("aff_kyc_tel", "เบอร์โทรศัพท์")} htmlFor="aff-tel" required error={errors.tel}>
          <input
            id="aff-tel"
            type="tel"
            value={tel}
            inputMode="numeric"
            maxLength={10}
            autoComplete="tel"
            aria-invalid={Boolean(errors.tel)}
            placeholder="0812345678"
            onChange={(e) => {
              setTel(onlyDigits(e.target.value).slice(0, 10));
              if (errors.tel) setErrors((p) => ({ ...p, tel: undefined }));
            }}
            className={getInputCls(errors.tel, { className: "tabular-nums" })}
          />
        </Field>
      </div>

      <Field
        label={t("aff_apply_note_label", "ช่องทางที่จะแนะนำ")}
        htmlFor="aff-note"
        required
        error={errors.note}
        counter={`${note.length}/${NOTE_MAX}`}
      >
        <textarea
          id="aff-note"
          rows={3}
          maxLength={NOTE_MAX}
          aria-invalid={Boolean(errors.note)}
          value={note}
          onChange={(e) => {
            setNote(e.target.value.slice(0, NOTE_MAX));
            if (errors.note) setErrors((p) => ({ ...p, note: undefined }));
          }}
          placeholder={t("aff_apply_note_ph", "ช่องทางที่จะแนะนำ เช่น IG/TikTok/Facebook/LINE")}
          className={getInputCls(errors.note, { multiline: true })}
        />
      </Field>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        <PhotoField
          id="aff-selfie"
          label={t("aff_kyc_selfie", "รูปหน้าตัวเอง (เซลฟี)")}
          hint={t("aff_kyc_selfie_hint", "เห็นใบหน้าชัดเจน ไม่สวมแว่นดำ/หน้ากาก")}
          capture="user"
          value={selfie}
          onChange={(v) => {
            setSelfie(v);
            setErrors((p) => ({ ...p, selfie: undefined }));
          }}
          error={errors.selfie}
        />
        <PhotoField
          id="aff-idcard"
          label={t("aff_kyc_idcard", "รูปหน้าบัตรประชาชน")}
          hint={t("aff_kyc_idcard_hint", "ถ่ายให้เห็นตัวอักษรครบทั้งใบ ไม่สะท้อนแสง")}
          capture="environment"
          value={idCard}
          onChange={(v) => {
            setIdCard(v);
            setErrors((p) => ({ ...p, idCard: undefined }));
          }}
          error={errors.idCard}
        />
      </div>
      {mode !== "new" ? (
        <p className="text-xs text-ink-500">{t("aff_kyc_reupload_note", "ส่งข้อมูลใหม่ต้องแนบรูปทั้ง 2 รูปอีกครั้ง — ใบสมัครจะกลับไปรอตรวจสอบ")}</p>
      ) : null}

      <p className="text-xs text-ink-500">{t("aff_apply_hint", "ทีมงาน envyz จะตรวจสอบและอนุมัติ — แจ้งผลในหน้านี้")}</p>
      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="submit" loading={saving} block className="sm:w-auto">
          {mode === "edit" ? t("aff_kyc_save", "บันทึกและส่งตรวจสอบใหม่") : t("aff_apply_submit", "ส่งใบสมัคร")}
        </Button>
        {onCancel ? (
          <Button variant="ghost" onClick={onCancel} disabled={saving}>
            {t("aff_cancel", "ยกเลิก")}
          </Button>
        ) : null}
      </div>
    </>
  );

  if (inModal) {
    return (
      <form onSubmit={submit} noValidate className="space-y-3.5 sm:space-y-4">
        {formBody}
      </form>
    );
  }

  return (
    <Card as="form" onSubmit={submit} noValidate className="space-y-4 p-4 sm:p-6">
      {formBody}
    </Card>
  );
}

function CollapsibleNote({ text }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (!text) return null;
  const long = String(text).length > 120;
  return (
    <div className="mt-1.5">
      <p className={cx("break-words text-xs opacity-85", long && !open && "line-clamp-3")}>{text}</p>
      {long ? (
        <button type="button" onClick={() => setOpen((v) => !v)} className="mt-1 text-xs font-semibold underline">
          {open ? t("common_showLess", "ย่อลง") : t("common_readMore", "อ่านเพิ่มเติม")}
        </button>
      ) : null}
    </div>
  );
}

/** สรุปข้อมูล KYC ที่ส่งแล้ว (เลขบัตรปิดบัง) */
function KycSummary({ aff, action }) {
  const { t, i18n } = useTranslation();
  if (!aff?.kyc_full_name && !aff?.kyc_citizen_id) return null;
  const rows = [
    [t("aff_kyc_full_name", "ชื่อ-นามสกุล (ตามบัตรประชาชน)"), aff.kyc_full_name || "-"],
    [t("aff_kyc_citizen", "เลขบัตรประชาชน"), <span className="font-mono">{maskCitizen(aff.kyc_citizen_id)}</span>],
    [t("aff_kyc_tel", "เบอร์โทรศัพท์"), aff.kyc_tel || "-"],
    [t("aff_kyc_submitted_at", "ส่งข้อมูลเมื่อ"), aff.kyc_submitted_at ? formatDate(aff.kyc_submitted_at, i18n.language, true) : "-"],
  ];
  return (
    <Card className="space-y-3 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex min-w-0 items-center gap-2 text-sm font-semibold text-ink-900 sm:text-base">
          <IdCard className="h-4.5 w-4.5 shrink-0 text-brand-600 sm:h-5 sm:w-5" aria-hidden="true" />
          <span className="truncate">{t("aff_kyc_summary_title", "ข้อมูลยืนยันตัวตน")}</span>
        </h2>
        {action}
      </div>
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {rows.map(([k, v], i) => (
          <div key={i} className="min-w-0">
            <dt className="text-xs text-ink-500">{k}</dt>
            <dd className="truncate text-ink-900">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="flex items-center gap-1.5 text-xs text-ink-500">
        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
        {t("aff_kyc_privacy", "ข้อมูลและรูปใช้เพื่อยืนยันตัวตนและการจ่ายค่าคอมเท่านั้น เก็บเป็นความลับตาม PDPA")}
      </p>
    </Card>
  );
}

function StatusNotice({ icon: Icon, tone, title, children }) {
  const tones = {
    amber: "bg-amber-50 text-amber-800",
    red: "bg-red-50 text-red-800",
  };
  return (
    <div className={cx("flex items-start gap-3 rounded-2xl px-4 py-3.5", tones[tone])}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 text-sm">
        <p className="font-semibold">{title}</p>
        {children ? <div className="mt-0.5">{children}</div> : null}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-sm text-ink-500">
        <Icon className="h-4 w-4 text-brand-600" aria-hidden="true" />
        {label}
      </div>
      <p className="mt-1.5 text-xl font-semibold tabular-nums text-ink-900">{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-ink-500">{sub}</p> : null}
    </Card>
  );
}

function CopyRow({ label, value }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard ไม่อนุญาต — คัดลอกจากช่องเองได้ */
    }
  };
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-ink-700">{label}</p>
      <div className="flex gap-2">
        <input
          readOnly
          value={value}
          onFocus={(e) => e.target.select()}
          className="h-11 min-w-0 flex-1 rounded-2xl border border-slate-200 bg-surface px-4 font-mono text-sm text-ink-900"
          aria-label={label}
        />
        <Button variant={copied ? "secondary" : "outline"} onClick={copy} aria-live="polite">
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {copied ? t("aff_copied", "คัดลอกแล้ว") : t("aff_copy", "คัดลอก")}
        </Button>
      </div>
    </div>
  );
}

const STATUS_BADGE = {
  pending: { tone: "amber", key: ["aff_cstatus_pending", "รอยืนยัน"] },
  review: { tone: "amber", key: ["aff_cstatus_review", "รอตรวจสอบ"] },
  paid: { tone: "green", key: ["aff_cstatus_paid", "เข้ายอดค่าคอมแล้ว"] },
  cancelled: { tone: "red", key: ["aff_cstatus_cancelled", "ยกเลิก"] },
};

// แปลง error code ของ API เป็นข้อความตามภาษา (ไม่มี code = ข้อความจาก API)
function affErrorText(t, err, fallback) {
  switch (err?.code || err?.data?.data?.code) {
    case "name_required":
      return t("aff_err_name_required", "กรุณากรอกชื่อ-นามสกุลตามบัตรประชาชน");
    case "citizen_invalid":
      return t("aff_err_citizen_invalid", "เลขบัตรประชาชนไม่ถูกต้อง");
    case "citizen_taken":
      return t("aff_err_citizen_taken", "เลขบัตรประชาชนนี้ใช้สมัครนักแนะนำไปแล้ว (1 เลขบัตร = 1 บัญชี)");
    case "tel_invalid":
      return t("aff_err_tel_invalid", "เบอร์โทรไม่ถูกต้อง (เช่น 0812345678)");
    case "image_required":
      return t("aff_err_image_required", "กรุณาแนบรูปหน้าตัวเองและรูปหน้าบัตรประชาชน");
    case "image_invalid":
      return t("aff_err_image_invalid", "ไฟล์รูปไม่ถูกต้อง (รองรับ JPG/PNG/WEBP)");
    case "image_too_large":
      return t("aff_err_image_too_large", "รูปใหญ่เกิน 3MB กรุณาถ่ายใหม่");
    case "already_applied":
      return t("aff_err_already_applied", "บัญชีนี้สมัครและได้รับการพิจารณาแล้ว — แก้ไขข้อมูลไม่ได้");
    case "withdraw_monthly_limit":
      return t("aff_err_monthly", "เดือนนี้ถอนไปแล้ว — ถอนได้เดือนละ 1 ครั้ง");
    case "withdraw_over_limit":
      return t("aff_err_over", "ยอดถอนเกิน 50% ของยอดค่าคอม");
    case "withdraw_min":
      return t("aff_err_min", "ยอดถอนขั้นต่ำ ฿100");
    case "bank_required":
      return t("aff_err_bank", "กรุณากรอกข้อมูลบัญชีธนาคารให้ครบ");
    case "not_approved":
      return t("aff_err_not_approved", "บัญชีนักแนะนำยังไม่ได้รับอนุมัติ");
    case "insufficient_affiliate_balance":
      return t("aff_err_insufficient", "ยอดค่าคอมไม่พอ");
    case "invalid_amount":
      return t("aff_err_amount", "จำนวนเงินไม่ถูกต้อง");
    default:
      return err?.message || fallback || t("aff_err_generic", "ทำรายการไม่สำเร็จ กรุณาลองใหม่");
  }
}

function withdrawReasonText(t, reason) {
  switch (reason) {
    case "already_this_month":
      return t("aff_wd_reason_month", "เดือนนี้ถอนไปแล้ว — ถอนได้อีกครั้งเดือนหน้า");
    case "zero_balance":
      return t("aff_wd_reason_zero", "ยังไม่มียอดค่าคอมให้ถอน");
    case "below_min":
      return t("aff_wd_reason_min", "ยอดที่ถอนได้ (50%) ยังไม่ถึงขั้นต่ำ ฿100");
    case "not_approved":
      return t("aff_err_not_approved", "บัญชีนักแนะนำยังไม่ได้รับอนุมัติ");
    default:
      return reason || "";
  }
}

const floor2 = (n) => Math.floor((Number(n) || 0) * 100) / 100;

function AmountInput({ id, value, onChange, max, error = false }) {
  const { t } = useTranslation();
  return (
    <div className="flex gap-2">
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        max={max}
        aria-invalid={Boolean(error)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={getInputCls(error, {
          className:
            "tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
        })}
      />
      <Button variant="secondary" onClick={() => onChange(String(floor2(max)))} disabled={!(max > 0)}>
        {t("aff_amount_max", "สูงสุด")}
      </Button>
    </div>
  );
}

function WithdrawModal({ open, onClose, aff, withdraw, onDone }) {
  const { t } = useTranslation();
  const max = floor2(withdraw?.max_amount);
  const min = Number(withdraw?.min_amount) || 100;
  const [amount, setAmount] = useState("");
  const [bankName, setBankName] = useState("");
  const [accNo, setAccNo] = useState("");
  const [accName, setAccName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setAmount(max > 0 ? String(max) : "");
    setBankName(aff?.bank_name || "");
    setAccNo(aff?.bank_account_no || "");
    setAccName(aff?.bank_account_name || "");
    setError("");
  }, [open, aff, max]);

  const submit = async () => {
    const n = floor2(amount);
    if (!(n >= min)) return setError(t("aff_err_min", "ยอดถอนขั้นต่ำ ฿100"));
    if (n > max) return setError(t("aff_err_over", "ยอดถอนเกิน 50% ของยอดค่าคอม"));
    if (!bankName.trim() || !accNo.trim() || !accName.trim()) return setError(t("aff_err_bank", "กรุณากรอกข้อมูลบัญชีธนาคารให้ครบ"));
    setSaving(true);
    setError("");
    try {
      await api.withdrawAffiliate({
        amount: n,
        bank_name: bankName.trim(),
        bank_account_no: accNo.trim(),
        bank_account_name: accName.trim(),
      });
      onDone();
    } catch (err) {
      setError(affErrorText(t, err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProfileModal
      open={open}
      onClose={onClose}
      size="md"
      title={t("aff_withdraw_title", "ถอนเข้าบัญชีธนาคาร")}
      subtitle={t("aff_withdraw_rule", { defaultValue: "ถอนได้เดือนละ 1 ครั้ง ไม่เกิน 50% ของยอด · ขั้นต่ำ {{min}}", min: bahtFull(min) })}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {t("aff_cancel", "ยกเลิก")}
          </Button>
          <Button onClick={submit} loading={saving}>
            {t("aff_withdraw_submit", "ยืนยันถอน")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field
          label={t("aff_amount", "จำนวนเงิน")}
          htmlFor="aff-wd-amount"
          helper={t("aff_withdraw_max", { defaultValue: "ถอนได้สูงสุด {{max}}", max: bahtFull(max) })}
        >
          <AmountInput id="aff-wd-amount" value={amount} onChange={setAmount} max={max} />
        </Field>
        <Field label={t("aff_bank_name", "ธนาคาร")} htmlFor="aff-bank" required>
          <input id="aff-bank" value={bankName} onChange={(e) => setBankName(e.target.value)} maxLength={100} className={inputCls} placeholder={t("aff_bank_name_ph", "เช่น กสิกรไทย")} />
        </Field>
        <Field label={t("aff_bank_acc_no", "เลขที่บัญชี")} htmlFor="aff-acc-no" required>
          <input id="aff-acc-no" value={accNo} onChange={(e) => setAccNo(e.target.value)} maxLength={30} inputMode="numeric" className={cx(inputCls, "font-mono")} />
        </Field>
        <Field label={t("aff_bank_acc_name", "ชื่อบัญชี")} htmlFor="aff-acc-name" required>
          <input id="aff-acc-name" value={accName} onChange={(e) => setAccName(e.target.value)} maxLength={150} className={inputCls} />
        </Field>
        <p className="text-xs text-ink-500">{t("aff_withdraw_note", "ยอดจะถูกกันไว้ทันที ทีมงานโอนให้ภายหลัง หากไม่อนุมัติ ยอดจะคืนเข้ายอดค่าคอม")}</p>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </div>
    </ProfileModal>
  );
}

function ConvertModal({ open, onClose, balance, onDone }) {
  const { t } = useTranslation();
  const max = floor2(balance);
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setAmount(max > 0 ? String(max) : "");
    setError("");
  }, [open, max]);

  const submit = async () => {
    const n = floor2(amount);
    if (!(n > 0)) return setError(t("aff_err_amount", "จำนวนเงินไม่ถูกต้อง"));
    if (n > max) return setError(t("aff_err_insufficient", "ยอดค่าคอมไม่พอ"));
    setSaving(true);
    setError("");
    try {
      await api.convertAffiliate(n);
      notifyWalletChanged();
      onDone();
    } catch (err) {
      setError(affErrorText(t, err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProfileModal
      open={open}
      onClose={onClose}
      size="md"
      title={t("aff_convert_title", "แปลงเข้ากระเป๋า envyz")}
      subtitle={t("aff_convert_desc", "ย้ายยอดค่าคอมเข้ากระเป๋าเงิน envyz เพื่อใช้จองหรือซื้อบริการ")}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {t("aff_cancel", "ยกเลิก")}
          </Button>
          <Button onClick={submit} loading={saving}>
            {t("aff_convert_submit", "ยืนยันแปลง")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field
          label={t("aff_amount", "จำนวนเงิน")}
          htmlFor="aff-cv-amount"
          error={error}
          helper={t("aff_convert_max", { defaultValue: "ยอดค่าคอมคงเหลือ {{max}}", max: bahtFull(max) })}
        >
          <AmountInput
            id="aff-cv-amount"
            error={Boolean(error)}
            value={amount}
            onChange={(v) => {
              setAmount(v);
              setError("");
            }}
            max={max}
          />
        </Field>
      </div>
    </ProfileModal>
  );
}

function BalanceCard({ data, onChanged }) {
  const { t } = useTranslation();
  const aff = data.affiliate || {};
  const withdraw = data.withdraw || {};
  const balance = Number(aff.balance) || 0;
  const [modal, setModal] = useState(null); // "withdraw" | "convert"
  const [done, setDone] = useState("");

  const finish = (msgText) => {
    setModal(null);
    setDone(msgText);
    onChanged?.();
  };

  const thisMonth = withdraw.this_month;
  return (
    <Card className="space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-sm text-ink-500">
            <PiggyBank className="h-4 w-4 text-brand-600" aria-hidden="true" />
            {t("aff_balance", "ยอดค่าคอมคงเหลือ")}
          </p>
          <p className="mt-1 text-3xl font-semibold tabular-nums text-brand-700">{bahtFull(balance)}</p>
          <p className="mt-0.5 text-xs text-ink-500">{t("aff_balance_note", "แยกจากกระเป๋าเงิน envyz — ถอนเข้าบัญชีหรือแปลงเข้ากระเป๋าได้")}</p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Button onClick={() => setModal("withdraw")} disabled={!withdraw.allowed}>
            <Banknote className="h-4 w-4" aria-hidden="true" />
            {t("aff_withdraw_btn", "ถอนเข้าบัญชี")}
          </Button>
          <Button variant="outline" onClick={() => setModal("convert")} disabled={!(balance > 0)}>
            <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
            {t("aff_convert_btn", "แปลงเข้ากระเป๋า envyz")}
          </Button>
        </div>
      </div>
      <div className="rounded-2xl bg-surface px-4 py-3 text-sm text-ink-700">
        {withdraw.allowed
          ? t("aff_withdraw_available", {
              defaultValue: "เดือนนี้ถอนได้สูงสุด {{max}} (50% ของยอด · เดือนละ 1 ครั้ง)",
              max: bahtFull(withdraw.max_amount),
            })
          : withdrawReasonText(t, withdraw.reason)}
        {thisMonth ? (
          <span className="mt-1 block text-xs text-ink-500">
            {t("aff_withdraw_this_month", {
              defaultValue: "คำขอถอนเดือนนี้: {{amount}} · {{status}}",
              amount: bahtFull(thisMonth.amount),
              status: t(WD_STATUS[thisMonth.status]?.key[0] || thisMonth.status, WD_STATUS[thisMonth.status]?.key[1] || thisMonth.status),
            })}
          </span>
        ) : null}
      </div>
      {done ? <p className="text-sm text-emerald-700" role="status">{done}</p> : null}

      <WithdrawModal
        open={modal === "withdraw"}
        onClose={() => setModal(null)}
        aff={aff}
        withdraw={withdraw}
        onDone={() => finish(t("aff_withdraw_done", "ส่งคำขอถอนแล้ว ทีมงานจะโอนเข้าบัญชีของคุณ"))}
      />
      <ConvertModal
        open={modal === "convert"}
        onClose={() => setModal(null)}
        balance={balance}
        onDone={() => finish(t("aff_convert_done", "แปลงเข้ากระเป๋าเงิน envyz แล้ว"))}
      />
    </Card>
  );
}

const WD_STATUS = {
  requested: { tone: "amber", key: ["aff_wstatus_requested", "รอโอน"] },
  transferred: { tone: "green", key: ["aff_wstatus_transferred", "โอนแล้ว"] },
  rejected: { tone: "red", key: ["aff_wstatus_rejected", "ไม่อนุมัติ (คืนยอดแล้ว)"] },
};

function ledgerLabel(t, type) {
  switch (type) {
    case "commission":
      return t("aff_ledger_commission", "ค่าคอมเข้ายอด");
    case "withdraw":
      return t("aff_ledger_withdraw", "ถอนเข้าบัญชี");
    case "withdraw_reversal":
      return t("aff_ledger_withdraw_reversal", "คืนยอดถอน (ไม่อนุมัติ)");
    case "convert":
      return t("aff_ledger_convert", "แปลงเข้ากระเป๋า envyz");
    case "adjust":
      return t("aff_ledger_adjust", "ปรับยอด");
    default:
      return type || "-";
  }
}

/** รายการแบบ keyset (before_id = id ตัวสุดท้าย) — fetcher(beforeId) → {items} */
function useKeysetList(fetcher, refreshKey) {
  const { t } = useTranslation();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(
    async (beforeId) => {
      beforeId ? setLoadingMore(true) : setLoading(true);
      setError("");
      try {
        const d = await fetcher(beforeId);
        const list = d?.items || [];
        setRows((prev) => (beforeId ? [...prev, ...list.filter((r) => !prev.some((p) => p.id === r.id))] : list));
        setHasMore(list.length >= PAGE_SIZE);
      } catch (err) {
        setError(err?.message || t("profile2_load_failed", "โหลดข้อมูลไม่สำเร็จ"));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [fetcher, t]
  );

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  return { rows, loading, loadingMore, hasMore, error, reload: () => load(), loadMore: () => load(rows[rows.length - 1]?.id) };
}

function KeysetList({ list, emptyIcon, emptyTitle, emptyDesc, renderRow }) {
  const { t } = useTranslation();
  const { rows, loading, loadingMore, hasMore, error, reload, loadMore } = list;
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (rows.length === 0) setPage(1);
  }, [rows.length]);

  if (loading) {
    return (
      <div className="space-y-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }
  if (rows.length === 0) {
    return error ? (
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
        <span>{error}</span>
        <Button size="sm" variant="secondary" onClick={reload}>
          {t("profile2_retry", "ลองใหม่")}
        </Button>
      </div>
    ) : (
      <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDesc} />
    );
  }
  const perPage = 10;
  const paged = paginateItems(rows, page, perPage);
  return (
    <>
      <Card className="overflow-hidden">
        <ul className="divide-y divide-slate-100">{paged.items.map(renderRow)}</ul>
      </Card>
      {error ? <p className="text-center text-sm text-red-600">{error}</p> : null}
      <Pager page={paged.page} total={paged.total} perPage={perPage} onChange={setPage} scrollTop={false} />
      {hasMore && paged.page >= paged.totalPages ? (
        <div className="text-center">
          <Button variant="outline" onClick={loadMore} loading={loadingMore}>
            {t("wallet_load_more", "โหลดเพิ่ม")}
          </Button>
        </div>
      ) : null}
    </>
  );
}

const fetchCommissions = (beforeId) => api.listAffiliateCommissions(beforeId, PAGE_SIZE);
const fetchLedger = (beforeId) => api.listAffiliateLedger(beforeId);
const fetchWithdrawals = (beforeId) => api.listAffiliateWithdrawals(beforeId);

function CommissionList({ refreshKey }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const list = useKeysetList(fetchCommissions, refreshKey);
  return (
    <KeysetList
      list={list}
      emptyIcon={ReceiptText}
      emptyTitle={t("aff_history_empty", "ยังไม่มีค่าคอม")}
      emptyDesc={t("aff_history_empty_desc", "แชร์ลิงก์ของคุณ เมื่อมีคนจองหรือซื้อผ่านลิงก์ รายการจะขึ้นที่นี่")}
      renderRow={(r) => {
        const st = STATUS_BADGE[r.status] || { tone: "gray", key: [r.status, r.status] };
        return (
          <li key={r.id} className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink-900">{r.item_name || r.refno || "-"}</p>
              <p className="truncate text-xs text-ink-500">
                {formatDate(r.created_at, lang, true)}
                {r.refno ? ` · ${r.refno}` : ""}
              </p>
              <p className="text-xs text-ink-500">
                {t("aff_order_amount", { defaultValue: "ยอดออเดอร์ {{amount}}", amount: bahtFull(r.order_amount) })} · {ratePercent(r.rate)}%
              </p>
              {r.status === "pending" && r.confirm_after ? (
                <p className="text-xs text-amber-700">
                  {t("aff_confirm_after", { defaultValue: "ยืนยันประมาณ {{date}}", date: formatDate(r.confirm_after, lang) })}
                </p>
              ) : null}
              {r.status === "cancelled" && r.cancel_reason ? <p className="text-xs text-red-600">{r.cancel_reason}</p> : null}
            </div>
            <div className="shrink-0 space-y-1 text-right">
              <p className={cx("text-base font-semibold tabular-nums", r.status === "cancelled" ? "text-ink-300 line-through" : "text-emerald-600")}>
                +{bahtFull(r.amount)}
              </p>
              <Badge tone={st.tone}>{t(st.key[0], st.key[1])}</Badge>
            </div>
          </li>
        );
      }}
    />
  );
}

function LedgerList({ refreshKey }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const list = useKeysetList(fetchLedger, refreshKey);
  return (
    <KeysetList
      list={list}
      emptyIcon={PiggyBank}
      emptyTitle={t("aff_ledger_empty", "ยังไม่มีความเคลื่อนไหวของยอดค่าคอม")}
      renderRow={(r) => {
        const amt = Number(r.amount) || 0;
        const plus = amt >= 0;
        return (
          <li key={r.id} className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink-900">{ledgerLabel(t, r.entry_type)}</p>
              <p className="truncate text-xs text-ink-500">{formatDate(r.created_at, lang, true)}</p>
              {r.note ? <p className="truncate text-xs text-ink-300">{r.note}</p> : null}
            </div>
            <div className="shrink-0 text-right">
              <p className={cx("text-base font-semibold tabular-nums", plus ? "text-emerald-600" : "text-red-500")}>
                {plus ? "+" : "−"}
                {bahtFull(Math.abs(amt))}
              </p>
              <p className="text-xs text-ink-500">
                {t("wallet_balance_after", "คงเหลือ")} {bahtFull(r.balance_after)}
              </p>
            </div>
          </li>
        );
      }}
    />
  );
}

function WithdrawalList({ refreshKey }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const list = useKeysetList(fetchWithdrawals, refreshKey);
  return (
    <KeysetList
      list={list}
      emptyIcon={Banknote}
      emptyTitle={t("aff_wd_empty", "ยังไม่มีคำขอถอน")}
      renderRow={(r) => {
        const st = WD_STATUS[r.status] || { tone: "gray", key: [r.status, r.status] };
        return (
          <li key={r.id} className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink-900">
                {r.bank_name} · <span className="font-mono">{r.bank_account_no}</span>
              </p>
              <p className="truncate text-xs text-ink-500">{r.bank_account_name}</p>
              <p className="truncate text-xs text-ink-500">
                {formatDate(r.created_at, lang, true)}
                {r.processed_at ? ` → ${formatDate(r.processed_at, lang, true)}` : ""}
              </p>
              {r.admin_note ? <p className="text-xs text-ink-700">{r.admin_note}</p> : null}
            </div>
            <div className="shrink-0 space-y-1 text-right">
              <p className="text-base font-semibold tabular-nums text-ink-900">{bahtFull(r.amount)}</p>
              <Badge tone={st.tone}>{t(st.key[0], st.key[1])}</Badge>
            </div>
          </li>
        );
      }}
    />
  );
}

function HistoryTabs({ refreshKey }) {
  const { t } = useTranslation();
  const [tab, setTab] = useUrlTab("commissions", ["commissions", "ledger", "withdrawals"]);
  const tabs = [
    { id: "commissions", label: t("aff_tab_commissions", "ค่าคอม") },
    { id: "ledger", label: t("aff_tab_ledger", "ความเคลื่อนไหวยอด") },
    { id: "withdrawals", label: t("aff_tab_withdrawals", "การถอน") },
  ];
  return (
    <section className="space-y-3" aria-labelledby="aff-history-title">
      <h2 id="aff-history-title" className="text-lg font-semibold text-ink-900">
        {t("aff_history_title", "ประวัติ")}
      </h2>
      <PillTabs items={tabs} value={tab} onChange={setTab} ariaLabel={t("aff_history_title", "ประวัติ")} />
      {tab === "commissions" ? <CommissionList refreshKey={refreshKey} /> : null}
      {tab === "ledger" ? <LedgerList refreshKey={refreshKey} /> : null}
      {tab === "withdrawals" ? <WithdrawalList refreshKey={refreshKey} /> : null}
    </section>
  );
}

function Dashboard({ data, tiers, onChanged, refreshKey }) {
  const { t } = useTranslation();
  const aff = data.affiliate;
  const s = data.summary || {};
  const rate = ratePercent(data.rate);
  const monthSales = Number(s.month_sales) || 0;

  // ระดับเดือนหน้า (ประเมินจากยอดเดือนนี้) + ระดับถัดไปที่ยังไม่ถึง
  const { projected, next } = useMemo(() => {
    let projected = tiers[0];
    let next = null;
    for (const tier of tiers) {
      if (monthSales >= tier.min) projected = tier;
      else if (!next) next = tier;
    }
    return { projected, next };
  }, [tiers, monthSales]);
  const progress = next ? Math.min(100, Math.round((monthSales / next.min) * 100)) : 100;

  return (
    <div className="space-y-5">
      <BalanceCard data={data} onChanged={onChanged} />

      <Card className="space-y-4 bg-linear-to-br from-brand-50 via-white to-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-ink-500">{t("aff_current_tier", "ระดับปัจจุบัน")}</p>
            <div className="mt-1 flex items-center gap-2">
              <Badge tone={TIER_TONE[aff.tier] || "gray"} className="px-3 py-1 text-sm">
                {tierLabel(t, aff.tier)}
              </Badge>
              <span className="text-2xl font-semibold text-brand-700">{rate}%</span>
            </div>
          </div>
          <TrendingUp className="h-8 w-8 text-brand-400" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-ink-700">
              {t("aff_month_sales", "ยอดขายผ่านลิงก์เดือนนี้")}: <span className="font-semibold tabular-nums">{bahtFull(monthSales)}</span>
            </span>
            {next ? <span className="tabular-nums text-ink-500">{bahtFull(next.min)}</span> : null}
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
            <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-xs text-ink-500">
            {next
              ? t("aff_progress_next", {
                  defaultValue: "อีก {{amount}} เพื่อขึ้นระดับ {{tier}} ({{rate}}%) ในเดือนหน้า",
                  amount: bahtFull(next.min - monthSales),
                  tier: tierLabel(t, next.key),
                  rate: ratePercent(next.rate),
                })
              : t("aff_progress_top", "คุณอยู่ในเกณฑ์ระดับสูงสุดแล้ว")}
            {" · "}
            {t("aff_progress_projected", {
              defaultValue: "ระดับเดือนหน้าตามยอดตอนนี้: {{tier}}",
              tier: tierLabel(t, projected?.key),
            })}
          </p>
          <p className="text-xs text-ink-300">{t("aff_progress_note", "ระดับประเมินใหม่ทุกวันที่ 1 จากยอดขายที่ยืนยันแล้วของเดือนก่อน")}</p>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Hourglass} label={t("aff_stat_pending", "ค่าคอมรอยืนยัน")} value={bahtFull(s.pending_amount)} />
        <StatCard icon={Wallet} label={t("aff_stat_paid", "ได้รับสะสม")} value={bahtFull(s.paid_amount)} />
        <StatCard icon={CalendarRange} label={t("aff_stat_paid_month", "ได้รับเดือนนี้")} value={bahtFull(s.paid_this_month)} />
        <StatCard
          icon={ShoppingBag}
          label={t("aff_stat_orders_month", "ออเดอร์เดือนนี้")}
          value={Number(s.month_orders) || 0}
          sub={t("aff_stat_orders_total", { defaultValue: "ทั้งหมด {{count}} ออเดอร์", count: Number(s.total_orders) || 0 })}
        />
      </div>

      <Card className="space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Link2 className="h-5 w-5 text-brand-600" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-ink-900">{t("aff_share_title", "โค้ดและลิงก์ของฉัน")}</h2>
        </div>
        <CopyRow label={t("aff_my_code", "โค้ดแนะนำ")} value={aff.code || ""} />
        <CopyRow label={t("aff_share_link", "ลิงก์แชร์")} value={shareLink(aff.code)} />
        <p className="text-xs text-ink-500">
          {t("aff_share_hint", "แชร์ลิงก์นี้ หรือกด \"แชร์\" ในหน้าบริการใดก็ได้ — ลิงก์จะมีโค้ดของคุณให้อัตโนมัติ (จำไว้ 7 วัน คลิกล่าสุดนับ)")}
        </p>
      </Card>

      <HistoryTabs refreshKey={refreshKey} />

      <KycSummary aff={aff} />
    </div>
  );
}

const Affiliate = () => {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reapplying, setReapplying] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(async (force = false) => {
    setLoading(true);
    setError("");
    try {
      setData((await loadMyAffiliate(force)) || {});
    } catch (err) {
      setError(err?.message || t("profile2_load_failed", "โหลดข้อมูลไม่สำเร็จ"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (!isLoggedIn()) {
      redirectToLogin();
      return;
    }
    load();
  }, [load]);

  const tiers = data?.tiers?.length ? [...data.tiers].sort((a, b) => a.min - b.min) : DEFAULT_TIERS;
  const cap = data?.cap || DEFAULT_CAP;
  const confirmDays = data?.confirm_days || DEFAULT_CONFIRM_DAYS;
  const aff = data?.affiliate || null;
  // หลังถอน/แปลง: โหลด /affiliate/me ใหม่แบบเงียบ (ไม่โชว์ skeleton) + รีเฟรชประวัติ
  const onDashChanged = async () => {
    try {
      setData((await loadMyAffiliate(true)) || {});
    } catch {
      /* ใช้ข้อมูลเดิมไปก่อน */
    }
    setRefreshKey((k) => k + 1);
  };
  const onApplied = () => {
    setReapplying(false);
    load(true);
  };

  let body = null;
  if (loading) {
    body = (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full rounded-card" />
        <Skeleton className="h-56 w-full rounded-card" />
      </div>
    );
  } else if (error) {
    body = (
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
        <span>{error}</span>
        <Button size="sm" variant="secondary" onClick={() => load(true)}>
          {t("profile2_retry", "ลองใหม่")}
        </Button>
      </div>
    );
  } else if (!aff) {
    body = (
      <div className="space-y-5">
        <ProgramInfo tiers={tiers} cap={cap} confirmDays={confirmDays} />
        <ApplyForm onApplied={onApplied} />
      </div>
    );
  } else if (aff.status === "pending") {
    body = (
      <div className="space-y-5">
        <StatusNotice icon={Clock} tone="amber" title={t("aff_pending_title", "รอ admin อนุมัติ")}>
          {t("aff_pending_desc", "เราได้รับใบสมัครของคุณแล้ว ทีมงานจะตรวจสอบและแจ้งผลในหน้านี้")}
          <CollapsibleNote text={aff.apply_note} />
        </StatusNotice>
        <KycSummary
          aff={aff}
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={() => setReapplying(true)}
              className="h-8 shrink-0 px-2.5 text-xs sm:h-9 sm:px-3 sm:text-sm"
            >
              <PencilLine className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              {t("aff_kyc_edit_title", "แก้ไขข้อมูลการสมัคร")}
            </Button>
          }
        />
        {!aff.kyc_full_name && !aff.kyc_citizen_id ? (
          <Button variant="outline" onClick={() => setReapplying(true)}>
            <PencilLine className="h-4 w-4" aria-hidden="true" />
            {t("aff_kyc_edit_title", "แก้ไขข้อมูลการสมัคร")}
          </Button>
        ) : null}
        <ProgramInfo tiers={tiers} cap={cap} confirmDays={confirmDays} />
      </div>
    );
  } else if (aff.status === "rejected") {
    body = (
      <div className="space-y-5">
        <StatusNotice icon={XCircle} tone="red" title={t("aff_rejected_title", "ใบสมัครไม่ผ่านการอนุมัติ")}>
          {aff.review_note ? (
            <p>
              {t("aff_review_note", "เหตุผล")}: {aff.review_note}
            </p>
          ) : null}
        </StatusNotice>
        <Button onClick={() => setReapplying(true)}>{t("aff_reapply_title", "สมัครอีกครั้ง")}</Button>
        <ProgramInfo tiers={tiers} cap={cap} confirmDays={confirmDays} />
      </div>
    );
  } else if (aff.status === "suspended") {
    body = (
      <StatusNotice icon={ShieldAlert} tone="red" title={t("aff_suspended_title", "บัญชีนักแนะนำถูกระงับ")}>
        {t("aff_suspended_desc", "ลิงก์แนะนำของคุณจะไม่ได้รับค่าคอมชั่วคราว หากมีข้อสงสัยกรุณาติดต่อทีมงาน envyz")}
        {aff.review_note ? (
          <p className="mt-1">
            {t("aff_review_note", "เหตุผล")}: {aff.review_note}
          </p>
        ) : null}
      </StatusNotice>
    );
  } else {
    body = <Dashboard data={data} tiers={tiers} refreshKey={refreshKey} onChanged={onDashChanged} />;
  }

  const canEditModal = aff?.status === "pending" || aff?.status === "rejected";

  return (
    <ProfilePage
      title={t("pnav_group_affiliate", "แนะนำและรับค่าคอม")}
      subtitle={t("aff_subtitle", "แชร์บริการบน envyz.me รับค่าคอม 3–6% · ถอนเข้าบัญชีหรือแปลงเข้ากระเป๋าได้")}
    >
      {body}

      <ProfileModal
        open={reapplying && canEditModal}
        onClose={() => setReapplying(false)}
        size="lg"
        title={aff?.status === "pending" ? t("aff_kyc_edit_title", "แก้ไขข้อมูลการสมัคร") : t("aff_reapply_title", "สมัครอีกครั้ง")}
        subtitle={t("aff_kyc_intro", "ยืนยันตัวตนด้วยข้อมูลตามบัตรประชาชน รูปหน้าตัวเอง และรูปหน้าบัตร")}
      >
        {canEditModal ? (
          <ApplyForm
            inModal
            mode={aff.status === "pending" ? "edit" : "reapply"}
            initial={aff}
            onApplied={onApplied}
            onCancel={() => setReapplying(false)}
          />
        ) : null}
      </ProfileModal>
    </ProfilePage>
  );
};

export default Affiliate;
