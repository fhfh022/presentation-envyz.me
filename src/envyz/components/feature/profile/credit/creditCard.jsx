// creditCard.jsx — บัตรที่บันทึกไว้ (GET /payment-methods · DELETE /payment-methods/:id + savedCardsOverrides)
// บันทึกบัตรใหม่ทำได้ระหว่างชำระเงินเท่านั้น · แสดงเฉพาะเลขบัตรปกปิด 4 ตัวท้าย ประเภทบัตร วันหมดอายุ และป้ายบัตรหลัก/หมดอายุ
import { useState, useEffect, useCallback } from "react";
import { CreditCard, Trash2, ShieldCheck, CheckCircle2, Star, AlertCircle, Plus, Lock } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import ModernAlertDialog from "@/components/common/Ui/modernAlertDialog";
import { ProfileModal, ProfilePage } from "../profileShared";
import { Button, EmptyState, Skeleton } from "@/components/ui";
import { loadMyProfile } from "@/components/common/Header/useAuthState";
import { isCardExpired, detectCardBrand, parseCardExpiry, validateCardNumber, getCardColorway, getCardLast4, formatCardNumberInput } from "@/lib/savedCardsOverrides";
import { CardBrandBadge } from "./CardBrandVisual";

// แสดงเฉพาะเลขปกปิด 4 ตัวท้ายเสมอ (PCI-DSS safe)
const formatMaskedCardNo = (no, last4, brand) => {
  const tail = getCardLast4({ card_no: no, last4 });
  if (!tail) return "•••• •••• •••• ••••";
  if (String(brand || "").toUpperCase().includes("AMEX")) {
    return `•••• •••••• •${tail}`;
  }
  return `•••• •••• •••• ${tail}`;
};

function SavedCard({ card, defaultHolder, onDelete, onSetDefault, deleting }) {
  const { t } = useTranslation();
  const expired = isCardExpired(card);
  const displayHolder = card.holder_name || defaultHolder || "-";
  const displayExpiry = card.expiry || (card.exp_month && card.exp_year ? `${card.exp_month}/${card.exp_year}` : "-");
  const colorway = getCardColorway(card.card_type, expired);

  return (
    <div className="relative flex flex-col">
      <div
        className={`relative aspect-[1.586] w-full overflow-hidden rounded-card p-5 text-white shadow-lg transition duration-200 hover:shadow-xl ${colorway.bg} ${
          card.is_default ? "ring-2 ring-emerald-400/70 shadow-emerald-950/25" : colorway.border
        }`}
      >
        {/* Ambient Glows */}
        <div className={`pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full ${colorway.accent} blur-2xl`} aria-hidden="true" />
        <div className={`pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full ${colorway.accentSecondary} blur-xl`} aria-hidden="true" />

        <div className="relative flex h-full flex-col justify-between">
          {/* Header Row: Chip on Left | Badges & Brand on Right (Never wraps) */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`h-7 w-10 shrink-0 rounded-md bg-linear-to-br ${colorway.chip} shadow-inner ring-1 ring-black/25`}
                aria-hidden="true"
              />
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {card.is_default && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200 ring-1 ring-emerald-300/40 backdrop-blur-xs">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {t("credit_default_badge", "บัตรหลัก")}
                </span>
              )}
              {expired && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-red-100 ring-1 ring-red-300/50 backdrop-blur-xs">
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  {t("credit_expired_badge", "หมดอายุ")}
                </span>
              )}
              <CardBrandBadge brand={card.card_type || t("credit_card", "บัตร")} />
            </div>
          </div>

          {/* Masked Card Number */}
          <p className="font-mono text-base tracking-widest drop-shadow-sm sm:text-lg">
            {formatMaskedCardNo(card.card_no, card.last4, card.card_type)}
          </p>

          {/* Card Footer: Holder & Expiry */}
          <div className="flex items-end justify-between gap-3 text-xs">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] text-white/60">{t("credit_holder", "ชื่อผู้ถือบัตร")}</p>
              <p className="truncate text-xs font-semibold tracking-wide uppercase sm:text-sm">{displayHolder}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[10px] text-white/60">{t("credit_expiry", "วันหมดอายุ")}</p>
              <p className="font-mono text-xs font-bold tracking-wider sm:text-sm">{displayExpiry}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        {!card.is_default ? (
          <Button
            variant="outline"
            size="sm"
            className="min-w-0 flex-1 text-xs"
            onClick={onSetDefault}
            disabled={deleting}
          >
            <Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            {t("credit_set_default", "ตั้งเป็นบัตรหลัก")}
          </Button>
        ) : (
          <span className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {t("credit_default_badge", "บัตรหลัก")}
          </span>
        )}
        <Button
          variant="outline"
          size="sm"
          className="min-w-0 flex-1 text-xs text-red-600 hover:border-red-300 hover:text-red-700"
          onClick={onDelete}
          disabled={deleting}
          loading={deleting}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          {t("credit_delete", "ลบบัตรนี้")}
        </Button>
      </div>
    </div>
  );
}

function AddCardModal({ isOpen, onClose, onSuccess, defaultHolder }) {
  const { t } = useTranslation();
  const [cardNumber, setCardNumber] = useState("");
  const [holderName, setHolderName] = useState(defaultHolder || "");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setCardNumber("");
      setHolderName(defaultHolder || "");
      setExpiry("");
      setCvv("");
      setIsDefault(false);
      setError("");
    }
  }, [isOpen, defaultHolder]);

  const rawDigits = cardNumber.replace(/\D/g, "");
  const brand = detectCardBrand(rawDigits);

  const handleCardNoChange = (e) => {
    setCardNumber(formatCardNumberInput(e.target.value));
    if (error) setError("");
  };

  const handleExpiryChange = (e) => {
    let raw = e.target.value.replace(/\D/g, "").slice(0, 4);
    if (raw.length >= 3) {
      raw = `${raw.slice(0, 2)}/${raw.slice(2)}`;
    }
    setExpiry(raw);
    if (error) setError("");
  };

  const handleCvvChange = (e) => {
    const raw = e.target.value.replace(/\D/g, "").slice(0, 4);
    setCvv(raw);
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cardCheck = validateCardNumber(rawDigits);
    if (!cardCheck.valid) {
      setError(
        cardCheck.reason === "INVALID_LUHN"
          ? t("credit_err_luhn", "หมายเลขบัตรไม่ถูกต้องตามหลักสากล (กรุณาตรวจสอบตัวเลขอีกครั้ง)")
          : t("credit_err_card_no", cardCheck.message)
      );
      return;
    }
    if (!holderName.trim()) {
      setError(t("credit_err_holder", "กรุณาระบุชื่อผู้ถือบัตร"));
      return;
    }
    const { month, year } = parseCardExpiry(expiry);
    if (!month || month < 1 || month > 12 || !year) {
      setError(t("credit_err_expiry", "กรุณาระบุวันหมดอายุให้ถูกต้อง (ดด/ปป)"));
      return;
    }
    if (isCardExpired({ expiry })) {
      setError(t("credit_err_expired", "บัตรนี้หมดอายุแล้ว ไม่สามารถเพิ่มได้"));
      return;
    }
    if (cvv.length < 3) {
      setError(t("credit_err_cvv", "กรุณาระบุรหัส CVV 3-4 หลัก"));
      return;
    }

    setSaving(true);
    setError("");
    try {
      await api.savePaymentMethod({
        cardNumber: rawDigits,
        holderName: holderName.trim(),
        expiry,
        isDefault,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(err?.message || t("credit_save_failed", "บันทึกบัตรไม่สำเร็จ"));
    } finally {
      setSaving(false);
    }
  };

  const previewColorway = getCardColorway(brand);

  return (
    <ProfileModal
      open={isOpen}
      onClose={onClose}
      size="md"
      title={t("credit_add_modal_title", "เพิ่มบัตรเครดิต / เดบิต")}
      subtitle={t("credit_add_modal_sub", "บันทึกบัตรเพื่อใช้ชำระเงินได้อย่างสะดวกรวดเร็ว")}
      footer={
        <div className="flex gap-2.5">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
            {t("common_cancel", "ยกเลิก")}
          </Button>
          <Button type="submit" form="add-card-form" variant="primary" className="flex-1" loading={saving} disabled={saving}>
            {t("credit_save_btn", "บันทึกบัตร")}
          </Button>
        </div>
      }
    >
      {/* Live Card Preview */}
      <div className={`relative mb-4 aspect-[1.586] w-full overflow-hidden rounded-2xl p-4 text-white shadow-md transition-all duration-300 ${previewColorway.bg} ${previewColorway.border}`}>
        <div className={`pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full ${previewColorway.accent} blur-xl`} aria-hidden="true" />
        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className={`h-6 w-8 shrink-0 rounded-md bg-linear-to-br ${previewColorway.chip} shadow-inner ring-1 ring-black/20`} />
            <div className="flex shrink-0 items-center gap-1.5">
              {isDefault && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 ring-1 ring-emerald-300/40">
                  <CheckCircle2 className="h-2.5 w-2.5" />
                  {t("credit_default_badge", "บัตรหลัก")}
                </span>
              )}
              <CardBrandBadge brand={brand} />
            </div>
          </div>
          <div className="font-mono text-base tracking-widest">
            {cardNumber || "•••• •••• •••• ••••"}
          </div>
          <div className="flex items-end justify-between text-xs">
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] text-white/60">{t("credit_holder", "ชื่อผู้ถือบัตร")}</span>
              <span className="block truncate font-medium uppercase tracking-wider">{holderName || "CARDHOLDER NAME"}</span>
            </div>
            <div className="text-right">
              <span className="block text-[10px] text-white/60">{t("credit_expiry", "วันหมดอายุ")}</span>
              <span className="font-mono font-semibold">{expiry || "MM/YY"}</span>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-600">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form id="add-card-form" onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink-700">
            {t("credit_number_label", "หมายเลขบัตร")} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              inputMode="numeric"
              value={cardNumber}
              onChange={handleCardNoChange}
              placeholder="1234 5678 9012 3456"
              className="w-full rounded-xl border border-line bg-white py-2.5 pl-3.5 pr-28 font-mono text-sm tracking-wide text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              maxLength={23}
            />
            {rawDigits.length > 0 && (
              <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                <CardBrandBadge brand={brand} variant="light" />
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-ink-700">
            {t("credit_holder_label", "ชื่อที่ปรากฏบนบัตร")} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={holderName}
            onChange={(e) => {
              setHolderName(e.target.value);
              if (error) setError("");
            }}
            placeholder="e.g. SOMCHAI JAIDEE"
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm uppercase text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-700">
              {t("credit_expiry_label", "วันหมดอายุ (MM/YY)")} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={expiry}
              onChange={handleExpiryChange}
              placeholder="MM/YY"
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 font-mono text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              maxLength={5}
            />
          </div>
          <div>
            <label className="mb-1 flex items-center justify-between text-xs font-semibold text-ink-700">
              <span>{t("credit_cvv_label", "รหัส CVV")} <span className="text-red-500">*</span></span>
              <span className="text-[10px] font-normal text-ink-500">{t("credit_cvv_hint", "หลังบัตร 3 หลัก")}</span>
            </label>
            <div className="relative">
              <input
                type="password"
                inputMode="numeric"
                value={cvv}
                onChange={handleCvvChange}
                placeholder="•••"
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 font-mono text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                maxLength={4}
              />
              <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-ink-500">
                <Lock className="h-3.5 w-3.5" />
              </div>
            </div>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-ink-700">
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
          />
          <span>{t("credit_set_as_default_checkbox", "ตั้งเป็นบัตรหลักสำหรับการชำระเงิน")}</span>
        </label>

        <div className="flex items-center gap-2 rounded-xl bg-ink-50 px-3 py-2 text-[11px] text-ink-500">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{t("credit_pci_notice", "จัดเก็บปลอดภัยตามมาตรฐานสากล PCI-DSS ระบบจะไม่เก็บรหัส CVV")}</span>
        </div>
      </form>
    </ProfileModal>
  );
}

const Creditcard = () => {
  const { t } = useTranslation();
  const [cards, setCards] = useState([]);
  const [holder, setHolder] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [confirmCard, setConfirmCard] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [list, profile] = await Promise.all([api.listPaymentMethods(), loadMyProfile().catch(() => null)]);
      setCards(list || []);
      if (profile) setHolder(`${profile.co_fname || ""} ${profile.co_lname || ""}`.trim());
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
    const onAuth = () => {
      if (!isLoggedIn()) {
        setCards([]);
        redirectToLogin();
      } else {
        load();
      }
    };
    window.addEventListener("envyz:auth", onAuth);
    return () => window.removeEventListener("envyz:auth", onAuth);
  }, [load]);

  const handleSetDefault = async (cardId) => {
    try {
      await api.setDefaultPaymentMethod(cardId);
      setCards((prev) =>
        prev.map((c) => ({
          ...c,
          is_default: String(c.id) === String(cardId),
        }))
      );
    } catch (err) {
      setError(err?.message || t("profile2_load_failed", "ดำเนินการไม่สำเร็จ"));
    }
  };

  const doDelete = async () => {
    const card = confirmCard;
    setConfirmCard(null);
    if (!card) return;
    setDeletingId(card.id);
    try {
      await api.deletePaymentMethod(card.id);
      setCards((prev) => {
        const remaining = prev.filter((c) => String(c.id) !== String(card.id));
        if (remaining.length > 0 && !remaining.some((c) => c.is_default)) {
          remaining[0] = { ...remaining[0], is_default: true };
        }
        return remaining;
      });
    } catch (err) {
      setError(err?.message || t("credit_delete_failed", "ลบบัตรไม่สำเร็จ"));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <ProfilePage
      title={t("pnav_cards", "บัตรที่บันทึกไว้")}
      subtitle={t("credit_subtitle", "บัตรเครดิต/เดบิตที่บันทึกไว้เพื่อชำระเงินได้เร็วขึ้น")}
      action={
        cards.length > 0 ? (
          <Button
            onClick={() => setIsAddModalOpen(true)}
            className="w-full gap-1.5 sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("credit_add_card", "เพิ่มบัตร")}
          </Button>
        ) : null
      }
    >
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={load}>
            {t("profile2_retry", "ลองใหม่")}
          </Button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="aspect-[1.586] w-full rounded-card" />
          ))}
        </div>
      ) : cards.length === 0 ? (
        !error && (
          <EmptyState
            icon={CreditCard}
            title={t("credit_empty", "ยังไม่มีบัตรที่บันทึกไว้")}
            description={t("credit_empty_desc", "คุณสามารถเพิ่มบัตรที่บันทึกไว้เพื่อชำระเงินได้รวดเร็วขึ้น หรือเลือกบันทึกตอนชำระเงิน")}
            action={
              <Button onClick={() => setIsAddModalOpen(true)} className="gap-1.5">
                <Plus className="h-4 w-4" aria-hidden="true" />
                {t("credit_add_card", "เพิ่มบัตร")}
              </Button>
            }
          />
        )
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map((card) => (
              <SavedCard
                key={card.id}
                card={card}
                defaultHolder={holder}
                deleting={deletingId === card.id}
                onSetDefault={() => handleSetDefault(card.id)}
                onDelete={() => setConfirmCard(card)}
              />
            ))}
          </div>
          <p className="flex items-start gap-2 text-sm text-ink-500">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
            {t("credit_note", "ข้อมูลบัตรจัดเก็บโดยผู้ให้บริการชำระเงินตามมาตรฐาน PCI-DSS envyz เห็นเฉพาะเลขบัตรบางส่วน")}
          </p>
        </>
      )}

      <AddCardModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={load}
        defaultHolder={holder}
      />

      <ModernAlertDialog
        isOpen={!!confirmCard}
        type="delete"
        title={t("credit_delete", "ลบบัตรนี้")}
        message={t("credit_delete_confirm", "ต้องการลบบัตรที่บันทึกไว้ใบนี้ใช่หรือไม่")}
        onClose={() => setConfirmCard(null)}
        onConfirm={doDelete}
      />
    </ProfilePage>
  );
};

export default Creditcard;
