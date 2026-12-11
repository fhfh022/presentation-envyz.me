// accountDeletion.jsx — ส่วน "ลบบัญชี" ท้ายหน้า รหัสผ่านและความปลอดภัย (2026-10-13)
// - GET /profile/account-deletion → {status, requested_at, purge_after, can_delete, blockers[], has_password}
// - สิ่งที่ต้องเคลียร์ก่อน (blockers) แสดงพร้อมลิงก์ไปหน้าที่แก้ได้: กระเป๋าเงิน / ค่าคอมนักแนะนำ / คำสั่งซื้อรอชำระ / นัดหมาย
// - ยืนยัน: เหตุผล (ไม่บังคับ) + รหัสผ่าน (ถ้าบัญชีมีรหัสผ่าน) + พิมพ์ "ลบบัญชี"
//   → POST /profile/account-deletion · สำเร็จ = เซสชันทั้งหมดถูกปิดที่ server แล้ว → ล้างโทเคนในเครื่อง + แจ้งผล
// - ระยะรอ 30 วัน: เข้าสู่ระบบอีกครั้งก่อนวันลบถาวรเพื่อกู้คืนได้ (หน้า login จัดการ code account_pending_deletion)
import React, { useCallback, useEffect, useState } from "react";
import { Trash2, AlertTriangle, ChevronRight, CheckCircle2, Wallet, Megaphone, ShoppingBag, CalendarCheck } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { clearToken, isLoggedIn } from "@/lib/auth";
import { formatBaht, formatDate } from "@/lib/format";
import { ProfileModal } from "../profileShared";
import { Spinner, LoadingBlock, ErrorBlock, Field, getInputClass, secondaryBtn } from "./accountUi";
import { PasswordField } from "@/components/ui";

const CONFIRM_TH = "ลบบัญชี";
const CONFIRM_EN = "DELETE";
const REASON_MAX = 500;

const BLOCKER_META = {
  wallet_balance: { href: "/profile/envyzpay/topup", icon: Wallet, action: ["acctdel_fix_wallet", "ใช้ยอดในกระเป๋าเงินให้หมด"] },
  affiliate_balance: { href: "/profile/affiliate", icon: Megaphone, action: ["acctdel_fix_affiliate", "ถอนหรือแปลงค่าคอมให้หมด"] },
  pending_order: { href: "/profile/transaction", icon: ShoppingBag, action: ["acctdel_fix_order", "ชำระหรือยกเลิกคำสั่งซื้อ"] },
  upcoming_appointment: { href: "/profile/appointment", icon: CalendarCheck, action: ["acctdel_fix_appointment", "ดูนัดหมาย"] },
};

const dangerBtn =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-red-500 px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50";

function BlockerRow({ blocker }) {
  const { t } = useTranslation();
  const meta = BLOCKER_META[blocker.code] || {};
  const Icon = meta.icon || AlertTriangle;
  const detail =
    blocker.amount != null && Number(blocker.amount) > 0
      ? t("acctdel_blocker_amount", { defaultValue: "ยอดคงเหลือ {{amount}}", amount: formatBaht(blocker.amount, { style: "symbol" }) })
      : blocker.count != null && Number(blocker.count) > 0
        ? t("acctdel_blocker_count", { defaultValue: "{{count}} รายการ", count: blocker.count })
        : "";
  const content = (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-ink-900">{blocker.message}</span>
        {(detail || meta.action) && (
          <span className="block text-xs text-ink-500">
            {detail}
            {detail && meta.action ? " · " : ""}
            {meta.action ? t(meta.action[0], meta.action[1]) : ""}
          </span>
        )}
      </span>
      {meta.href && <ChevronRight className="h-4 w-4 shrink-0 text-ink-300" aria-hidden="true" />}
    </>
  );
  return meta.href ? (
    <a href={meta.href} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-amber-200 transition-colors hover:bg-amber-50">
      {content}
    </a>
  ) : (
    <div className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-amber-200">{content}</div>
  );
}

function ConfirmDeleteModal({ open, onClose, hasPassword, onDone }) {
  const { t, i18n } = useTranslation();
  const [reason, setReason] = useState("");
  const [password, setPassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [errorField, setErrorField] = useState("");
  const [blockers, setBlockers] = useState([]);

  useEffect(() => {
    if (open) {
      setReason("");
      setPassword("");
      setConfirmText("");
      setError("");
      setErrorField("");
      setBlockers([]);
    }
  }, [open]);

  const typed = confirmText.trim();
  const confirmOk = typed === CONFIRM_TH || typed === CONFIRM_EN;
  const canSubmit = confirmOk && (!hasPassword || password) && !submitting;

  const submit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");
    setErrorField("");
    setBlockers([]);
    try {
      const res = await api.requestAccountDeletion({
        reason: reason.trim().slice(0, REASON_MAX),
        confirm_text: typed,
        password: hasPassword ? password : undefined,
      });
      onDone(res);
    } catch (err) {
      switch (err?.code) {
        case "password_invalid":
          setErrorField("password");
          setError(t("acctdel_err_password", "รหัสผ่านไม่ถูกต้อง"));
          break;
        case "confirm_required":
          setErrorField("confirm");
          setError(t("acctdel_err_confirm", "กรุณาพิมพ์คำว่า “ลบบัญชี” เพื่อยืนยัน"));
          break;
        case "blocked":
          setBlockers(err.data?.data?.blockers || err.data?.blockers || []);
          setError(err.message || t("acctdel_err_blocked", "ยังมีรายการที่ต้องจัดการก่อนลบบัญชี"));
          break;
        case "already_scheduled":
          onDone(null);
          return;
        default:
          setError(err?.message || t("An error occurred, Please try again"));
      }
      setSubmitting(false);
    }
  };

  return (
    <ProfileModal
      open={open}
      onClose={submitting ? undefined : onClose}
      size="md"
      title={t("acctdel_confirm_title", "ยืนยันการลบบัญชี")}
      subtitle={t("acctdel_confirm_subtitle", "บัญชีจะถูกลบถาวรหลัง 30 วัน และระหว่างนี้จะใช้งานไม่ได้")}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className={secondaryBtn} onClick={onClose} disabled={submitting}>
            {t("Cancel")}
          </button>
          <button type="button" className={dangerBtn} onClick={submit} disabled={!canSubmit}>
            {submitting && <Spinner />}
            {t("acctdel_confirm_btn", "ลบบัญชีของฉัน")}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {error && (
          <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {blockers.length > 0 && (
          <div className="space-y-2">
            {blockers.map((b, i) => (
              <BlockerRow key={`${b.code}-${i}`} blocker={b} />
            ))}
          </div>
        )}
        <Field
          label={t("acctdel_reason_label", "เหตุผลที่ลบบัญชี (ไม่บังคับ)")}
          htmlFor="acctdel-reason"
          counter={`${reason.length}/${REASON_MAX}`}
        >
          <textarea
            id="acctdel-reason"
            rows={3}
            maxLength={REASON_MAX}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t("acctdel_reason_placeholder", "บอกเราได้ว่าอะไรที่ทำให้คุณอยากลบบัญชี")}
            className={getInputClass(false, { multiline: true })}
          />
        </Field>
        {hasPassword && (
          <Field
            label={t("acctdel_password_label", "รหัสผ่านปัจจุบัน")}
            htmlFor="acctdel-password"
            required
          >
            <PasswordField
              id="acctdel-password"
              autoComplete="current-password"
              error={errorField === "password"}
              placeholder={t("Enter current password")}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorField === "password") setErrorField("");
              }}
            />
          </Field>
        )}
        <Field
          label={t("acctdel_type_label", "พิมพ์คำว่า “ลบบัญชี” เพื่อยืนยัน")}
          htmlFor="acctdel-confirm"
          required
          helper={i18n.language?.startsWith("en") ? t("acctdel_type_hint_en", "หรือพิมพ์ DELETE") : null}
        >
          <input
            id="acctdel-confirm"
            type="text"
            autoComplete="off"
            aria-invalid={errorField === "confirm"}
            value={confirmText}
            onChange={(e) => {
              setConfirmText(e.target.value);
              if (errorField === "confirm") setErrorField("");
            }}
            placeholder={i18n.language?.startsWith("en") ? CONFIRM_EN : CONFIRM_TH}
            className={getInputClass(errorField === "confirm")}
          />
        </Field>
      </div>
    </ProfileModal>
  );
}

export default function AccountDeletion() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith("en") ? "en" : "th";
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(null); // {purge_after} หลังส่งคำขอสำเร็จ
  const [authed, setAuthed] = useState(null); // null = ยังไม่ mount (SSR) · false = ไม่แสดง

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setInfo(await api.getAccountDeletion());
    } catch (err) {
      setError(err?.message || t("acctdel_load_failed", "โหลดข้อมูลการลบบัญชีไม่สำเร็จ"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    const ok = isLoggedIn();
    setAuthed(ok);
    if (ok) load();
  }, [load]);

  const onDone = (res) => {
    setOpen(false);
    setDone({ purge_after: res?.purge_after || info?.purge_after || "" });
    // server ปิดทุกเซสชันแล้ว → ล้างโทเคนในเครื่อง (ไม่เรียก /auth/logout เพราะโทเคนใช้ไม่ได้แล้ว)
    clearToken();
  };

  if (done) {
    return (
      <div className="rounded-card border border-red-100 bg-red-50/60 p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-ink-900">{t("acctdel_done_title", "ได้รับคำขอลบบัญชีแล้ว")}</h2>
            <p className="text-sm text-ink-700">
              {done.purge_after
                ? t("acctdel_done_message", {
                    defaultValue: "บัญชีของคุณจะถูกลบถาวรวันที่ {{date}} และคุณได้ออกจากระบบทุกอุปกรณ์แล้ว หากเปลี่ยนใจ ให้เข้าสู่ระบบอีกครั้งก่อนวันดังกล่าวเพื่อกู้คืนบัญชี",
                    date: formatDate(done.purge_after, lang),
                  })
                : t("acctdel_done_message_nodate", "บัญชีของคุณจะถูกลบถาวรภายใน 30 วัน และคุณได้ออกจากระบบทุกอุปกรณ์แล้ว หากเปลี่ยนใจ ให้เข้าสู่ระบบอีกครั้งภายใน 30 วันเพื่อกู้คืนบัญชี")}
            </p>
            <a href="/" className="inline-flex text-sm font-medium text-brand-700 hover:underline">
              {t("acctdel_go_home", "กลับหน้าแรก")}
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (!authed) return null;

  const blockers = info?.blockers || [];
  const scheduled = info?.status === "scheduled";
  const canDelete = !!info?.can_delete && blockers.length === 0 && !scheduled;

  return (
    <div className="rounded-card border border-red-200 bg-red-50/40 p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600">
          <Trash2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-red-700">{t("acctdel_title", "ลบบัญชี")}</h2>
          <p className="text-sm text-ink-500">{t("acctdel_subtitle", "ลบบัญชี envyz และข้อมูลส่วนตัวของคุณอย่างถาวร")}</p>
        </div>
      </div>

      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error} onRetry={load} />
      ) : (
        <div className="space-y-4">
          {scheduled && (
            <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
              {t("acctdel_already_scheduled", {
                defaultValue: "บัญชีนี้มีคำขอลบอยู่แล้ว จะลบถาวรวันที่ {{date}}",
                date: formatDate(info?.purge_after, lang),
              })}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
              <p className="mb-2 text-sm font-semibold text-ink-900">{t("acctdel_deleted_title", "สิ่งที่จะถูกลบ")}</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-ink-700">
                <li>{t("acctdel_deleted_1", "ชื่อ อีเมล เบอร์โทร ที่อยู่ และบัญชีที่ผูกไว้ (LINE/Google/Apple/Facebook)")}</li>
                <li>{t("acctdel_deleted_2", "รายการโปรด ตะกร้า ความสนใจ และการแจ้งเตือน")}</li>
                <li>{t("acctdel_deleted_3", "สมาชิกครอบครัว passkey และอุปกรณ์ที่เข้าสู่ระบบ")}</li>
                <li>{t("acctdel_deleted_4", "เอกสารยืนยันตัวตนของนักแนะนำบริการ และข้อมูลบัญชีธนาคาร")}</li>
                <li>{t("acctdel_deleted_5", "ค่าคอมมิชชันที่ยังอยู่ในช่วงรอยืนยัน 7 วัน ณ วันที่ขอลบ จะถูกยกเลิก")}</li>
              </ul>
            </div>
            <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
              <p className="mb-2 text-sm font-semibold text-ink-900">{t("acctdel_kept_title", "สิ่งที่ยังเก็บไว้")}</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-ink-700">
                <li>{t("acctdel_kept_1", "ประวัติคำสั่งซื้อ การชำระเงิน และรายการเดินบัญชี ตามที่กฎหมายบัญชีและภาษีกำหนด (ไม่ผูกกับตัวตนของคุณแล้ว)")}</li>
                <li>{t("acctdel_kept_3", "รีวิวที่คุณเขียนยังแสดงต่อ แต่จะไม่แสดงชื่อของคุณ")}</li>
                <li>{t("acctdel_kept_2", "เวชระเบียนและประวัติการรักษาที่คลินิก — คลินิกเป็นผู้ดูแลข้อมูลตามกฎหมาย ติดต่อคลินิกโดยตรงหากต้องการขอสำเนาหรือใช้สิทธิ์อื่น")}</li>
              </ul>
            </div>
          </div>

          <p className="text-sm text-ink-700">
            {t("acctdel_grace_info", {
              defaultValue:
                "หลังส่งคำขอ คุณจะออกจากระบบทุกอุปกรณ์และหยุดรับการแจ้งเตือนทันที บัญชีจะถูกลบถาวรเมื่อครบ {{days}} วัน หากเปลี่ยนใจ ให้เข้าสู่ระบบอีกครั้งภายใน {{days}} วันเพื่อกู้คืนบัญชี",
              days: Number(info?.grace_days) > 0 ? info.grace_days : 30,
            })}
          </p>

          {blockers.length > 0 && (
            <div className="space-y-2 rounded-2xl bg-amber-50/70 p-4 ring-1 ring-amber-200">
              <p className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                {t("acctdel_blockers_title", "จัดการรายการต่อไปนี้ก่อน จึงจะลบบัญชีได้")}
              </p>
              {blockers.map((b, i) => (
                <BlockerRow key={`${b.code}-${i}`} blocker={b} />
              ))}
            </div>
          )}

          {!scheduled && (
            <div className="flex justify-end">
              <button type="button" className={dangerBtn} disabled={!canDelete} onClick={() => setOpen(true)}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                {t("acctdel_start_btn", "ขอลบบัญชี")}
              </button>
            </div>
          )}
        </div>
      )}

      <ConfirmDeleteModal open={open} onClose={() => setOpen(false)} hasPassword={!!info?.has_password} onDone={onDone} />
    </div>
  );
}
