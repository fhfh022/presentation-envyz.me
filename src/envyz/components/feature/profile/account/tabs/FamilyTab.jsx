// FamilyTab.jsx — สมาชิกครอบครัว (GET/POST/DELETE /family-members + /:id/verify + /:id/resend-otp)
// ต้นแบบ envyz/app/app/profile/family.js — เพิ่มแล้วระบบส่ง OTP ไปเบอร์ของสมาชิก ต้องยืนยันก่อนใช้งาน
import React, { useEffect, useState, useCallback } from "react";
import { Users, Phone, Plus, Pencil, Trash2, BadgeCheck, Clock } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { ProfileModal } from "../../profileShared";
import { getTokenClaims } from "@/lib/auth";
import {
  checkPersonName,
  formatThaiPhone,
  isValidThaiCitizenId,
  isValidThaiPhone,
  NAME_MAX_LENGTH,
} from "@/lib/validation";
import { OtpField, SelectField } from "@/components/ui";
import ModernAlertDialog from "@/components/common/Ui/modernAlertDialog";
import { SectionHeader, Field, inputClass, getInputClass, primaryBtn, secondaryBtn, linkBtn, Spinner, LoadingBlock, ErrorBlock } from "../accountUi";

const EMPTY = { member_name: "", member_citizen_id: "", member_tel: "", relationship: "" };
const RELATIONSHIP_MAX_LENGTH = 60;
const OTHER_REL = "__other__";

const RELATIONSHIP_OPTIONS = [
  { value: "บิดา", key: "fam_rel_father", th: "บิดา" },
  { value: "มารดา", key: "fam_rel_mother", th: "มารดา" },
  { value: "คู่สมรส", key: "fam_rel_spouse", th: "คู่สมรส" },
  { value: "บุตร", key: "fam_rel_child", th: "บุตร" },
  { value: "พี่/น้อง", key: "fam_rel_sibling", th: "พี่/น้อง" },
  { value: "ปู่/ย่า/ตา/ยาย", key: "fam_rel_grandparent", th: "ปู่/ย่า/ตา/ยาย" },
  { value: "หลาน", key: "fam_rel_grandchild", th: "หลาน" },
  { value: "ญาติ", key: "fam_rel_relative", th: "ญาติ" },
];

const PRESET_REL_VALUES = new Set(RELATIONSHIP_OPTIONS.map((o) => o.value));

function RelationshipField({ id, value, onChange }) {
  const { t } = useTranslation();
  const [customMode, setCustomMode] = useState(() => Boolean(value) && !PRESET_REL_VALUES.has(value));

  useEffect(() => {
    if (value && !PRESET_REL_VALUES.has(value)) setCustomMode(true);
    else if (value && PRESET_REL_VALUES.has(value)) setCustomMode(false);
  }, [value]);

  const selectValue = customMode ? OTHER_REL : PRESET_REL_VALUES.has(value) ? value : "";

  const handleSelect = (e) => {
    const next = e.target.value;
    if (next === OTHER_REL) {
      setCustomMode(true);
      onChange(PRESET_REL_VALUES.has(value) ? "" : value);
    } else {
      setCustomMode(false);
      onChange(next);
    }
  };

  return (
    <Field
      label={t("Relationship")}
      htmlFor={id}
      counter={customMode ? `${value.length}/${RELATIONSHIP_MAX_LENGTH}` : null}
    >
      <div className="space-y-2">
        <SelectField id={id} value={selectValue} onChange={handleSelect}>
          <option value="">{t("fam_rel_placeholder", "เลือกความสัมพันธ์")}</option>
          {RELATIONSHIP_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {t(opt.key, opt.th)}
            </option>
          ))}
          <option value={OTHER_REL}>{t("fam_rel_other", "อื่น ๆ (ระบุ)")}</option>
        </SelectField>
        {customMode ? (
          <input
            id={`${id}-custom`}
            aria-label={t("fam_rel_other_placeholder", "ระบุความสัมพันธ์")}
            className={inputClass}
            maxLength={RELATIONSHIP_MAX_LENGTH}
            value={value}
            onChange={(e) => onChange(e.target.value.slice(0, RELATIONSHIP_MAX_LENGTH))}
            placeholder={t("fam_rel_other_placeholder", "ระบุความสัมพันธ์ เช่น ผู้ดูแล, น้า")}
          />
        ) : null}
      </div>
    </Field>
  );
}

const formatIdCard = (digits) => {
  const d = String(digits || "").replace(/\D/g, "").slice(0, 13);
  const parts = [d.slice(0, 1), d.slice(1, 5), d.slice(5, 10), d.slice(10, 12), d.slice(12, 13)];
  return parts.filter(Boolean).join("-");
};

function matchesMaskedCitizenId(full13, masked) {
  if (!/^\d{13}$/.test(full13) || !masked) return false;
  const pattern = String(masked).replace(/[\s-]/g, "");
  if (pattern.length !== 13) return false;
  let visibleDigits = 0;
  for (let i = 0; i < 13; i++) {
    const ch = pattern[i];
    if (/\d/.test(ch)) {
      visibleDigits++;
      if (ch !== full13[i]) return false;
    }
  }
  return visibleDigits >= 4;
}

export default function FamilyTab({ profile }) {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [otpFor, setOtpFor] = useState(null);
  const [otp, setOtp] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [notice, setNotice] = useState({ type: "", text: "" });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems((await api.listFamilyMembers()) || []);
    } catch (err) {
      setError(err?.message || t("Failed to load data"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const claims = getTokenClaims();
  const ownCitizenId = String(
    profile?.citizen_id || profile?.co_citizen_id || claims?.citizen_id || claims?.co_citizen_id || ""
  ).replace(/\D/g, "");
  const ownTel = String(profile?.co_tel || profile?.tel || claims?.tel || claims?.co_tel || "").replace(/\D/g, "");

  const cid = form.member_citizen_id;
  const tel = form.member_tel;

  const cidChecksumValid = isValidThaiCitizenId(cid);
  const isOwnCitizenId =
    cid.length === 13 &&
    ((ownCitizenId.length === 13 && cid === ownCitizenId) ||
      (!ownCitizenId && profile?.citizen_verified && matchesMaskedCitizenId(cid, profile?.citizen_id_masked)));
  const isDupMemberCitizen =
    cid.length === 13 &&
    items.some((m) => String(m.member_citizen_id || m.citizen_id || "").replace(/\D/g, "") === cid);

  let cidError = "";
  if (cid.length > 0 && cid.length < 13) {
    cidError = t("fam_err_citizen_len", "กรุณากรอกเลขบัตรประชาชนให้ครบ 13 หลัก");
  } else if (cid.length === 13 && !cidChecksumValid) {
    cidError = t("Invalid citizen ID", "เลขบัตรประชาชนไม่ถูกต้อง");
  } else if (isOwnCitizenId) {
    cidError = t("fam_err_citizen_own", "ไม่สามารถเพิ่มเลขบัตรประชาชนของบัญชีตนเองได้");
  } else if (isDupMemberCitizen) {
    cidError = t("fam_err_citizen_dup", "เลขบัตรประชาชนนี้ถูกเพิ่มในสมาชิกครอบครัวแล้ว");
  }

  const telFormatValid = isValidThaiPhone(tel);
  const isOwnTel = tel.length === 10 && ownTel.length === 10 && tel === ownTel;
  const isDupMemberTel =
    tel.length === 10 && items.some((m) => String(m.member_tel || "").replace(/\D/g, "") === tel);

  let telError = "";
  if (tel.length > 0 && !telFormatValid) {
    telError = t("Please enter a correct your phone number", "กรุณากรอกเบอร์ให้ถูกต้อง 10 หลัก");
  } else if (isOwnTel) {
    telError = t("fam_err_tel_own", "ไม่สามารถใช้เบอร์โทรศัพท์เดียวกับบัญชีของตนเองได้");
  } else if (isDupMemberTel) {
    telError = t("fam_err_tel_dup", "เบอร์โทรศัพท์นี้ถูกใช้กับสมาชิกครอบครัวคนอื่นแล้ว");
  }

  const set = (name, maxLen) => (e) => {
    const val = maxLen ? e.target.value.slice(0, maxLen) : e.target.value;
    setForm((prev) => ({ ...prev, [name]: val }));
  };

  const addNameCheck = checkPersonName(form.member_name, { maxLen: NAME_MAX_LENGTH });
  const addNameErr =
    form.member_name.trim() && !addNameCheck.valid
      ? addNameCheck.reason === "too_long"
        ? t("auth_err_name_too_long", "ต้องมีความยาวไม่เกิน 60 ตัวอักษร")
        : t("fam_err_name_invalid", "กรุณากรอกชื่อ-นามสกุลเป็นตัวอักษรเท่านั้น (ห้ามมีตัวเลขหรืออักขระพิเศษ)")
      : "";

  const formValid = Boolean(
    addNameCheck.valid &&
      cidChecksumValid &&
      !isOwnCitizenId &&
      !isDupMemberCitizen &&
      telFormatValid &&
      !isOwnTel &&
      !isDupMemberTel
  );

  const add = async () => {
    if (!formValid) return;
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      const created = await api.addFamilyMember({
        member_name: form.member_name.trim(),
        member_citizen_id: form.member_citizen_id,
        member_tel: form.member_tel.trim(),
        relationship: form.relationship.trim(),
      });
      setAdding(false);
      setForm(EMPTY);
      await load();
      if (created?.id) {
        setOtpFor(created.id);
        setOtp("");
      }
      toast.success(t("OTP has been sent to the member's phone"));
    } catch (err) {
      const msg = err?.message || t("Unable to save");
      setNotice({ type: "error", text: msg });
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (m) => {
    setAdding(false);
    setEditingId(m.id);
    setEditForm({
      member_name: String(m.member_name || "").trim(),
      relationship: String(m.relationship || "").trim(),
      member_citizen_id: String(m.member_citizen_id || m.citizen_id || ""),
      member_tel: String(m.member_tel || ""),
    });
    setNotice({ type: "", text: "" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm(EMPTY);
  };

  const editNameCheck = checkPersonName(editForm.member_name, { maxLen: NAME_MAX_LENGTH });
  const editNameErr =
    editForm.member_name.trim() && !editNameCheck.valid
      ? editNameCheck.reason === "too_long"
        ? t("auth_err_name_too_long", "ต้องมีความยาวไม่เกิน 60 ตัวอักษร")
        : t("fam_err_name_invalid", "กรุณากรอกชื่อ-นามสกุลเป็นตัวอักษรเท่านั้น (ห้ามมีตัวเลขหรืออักขระพิเศษ)")
      : "";

  const editValid = Boolean(editNameCheck.valid);

  const saveEdit = async () => {
    if (!editingId || !editValid) return;
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      await api.updateFamilyMember(editingId, {
        member_name: editForm.member_name.trim(),
        relationship: editForm.relationship.trim(),
      });
      setEditingId(null);
      setEditForm(EMPTY);
      await load();
      toast.success(t("Saved successfully"));
    } catch (err) {
      const msg = err?.message || t("Unable to save");
      setNotice({ type: "error", text: msg });
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const verify = async (id) => {
    setBusyId(id);
    setNotice({ type: "", text: "" });
    try {
      await api.verifyFamilyMemberOtp(id, otp.trim());
      setOtpFor(null);
      setOtp("");
      toast.success(t("Member verified"));
      await load();
    } catch (err) {
      const msg = err?.message || t("Invalid OTP");
      setNotice({ type: "error", text: msg });
      toast.error(msg);
    } finally {
      setBusyId(null);
    }
  };

  const resend = async (id) => {
    setBusyId(id);
    setNotice({ type: "", text: "" });
    try {
      await api.resendFamilyMemberOtp(id);
      setOtpFor(id);
      toast.success(t("OTP has been sent to the member's phone"));
    } catch (err) {
      const msg = err?.message || t("Unable to send OTP");
      setNotice({ type: "error", text: msg });
      toast.error(msg);
    } finally {
      setBusyId(null);
    }
  };

  const doDelete = async () => {
    const id = confirmDelete;
    setConfirmDelete(null);
    if (!id) return;
    setBusyId(id);
    try {
      await api.deleteFamilyMember(id);
      await load();
    } catch (err) {
      setNotice({ type: "error", text: err?.message || t("Unable to delete") });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader icon={Users} title={t("Family members")} subtitle={t("Add family members to book and manage services for them")} />

      {notice.text && <p className={`text-sm ${notice.type === "error" ? "text-red-600" : "text-brand-600"}`}>{notice.text}</p>}

      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error} onRetry={load} retryLabel={t("Try again")} />
      ) : (
        <div className="space-y-3">
          {items.length === 0 && (
            <div className="p-6 rounded-2xl bg-slate-50 text-center text-sm text-ink-500">{t("No family members yet")}</div>
          )}
          {items.map((m) => (
            <div key={m.id} className="p-4 rounded-2xl border border-slate-100 bg-white space-y-3">
                <div className="flex justify-between items-start gap-2.5 sm:gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="min-w-0 break-words font-semibold text-ink-900">{m.member_name}</p>
                      {m.is_verified ? (
                        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700">
                          <BadgeCheck className="w-3 h-3 shrink-0" /> {t("Verified")}
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                          <Clock className="w-3 h-3 shrink-0" /> {t("Pending verification")}
                        </span>
                      )}
                    </div>
                    {m.relationship && (
                      <p className="text-sm text-ink-500">
                        {(() => {
                          const opt = RELATIONSHIP_OPTIONS.find((o) => o.value === m.relationship);
                          return opt ? t(opt.key, opt.th) : m.relationship;
                        })()}
                      </p>
                    )}
                    {m.member_tel && (
                      <p className="inline-flex items-center gap-1.5 text-sm tabular-nums text-ink-500">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-ink-300" aria-hidden="true" />
                        <span>{formatThaiPhone(m.member_tel) || m.member_tel}</span>
                      </p>
                    )}
                  </div>
                  <div className="flex items-start gap-1">
                    <button
                      type="button"
                      title={t("Edit")}
                      disabled={busyId === m.id}
                      onClick={() => startEdit(m)}
                      className="p-2 rounded-xl text-ink-500 hover:bg-brand-50 hover:text-brand-600"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title={t("Delete")}
                      disabled={busyId === m.id}
                      onClick={() => setConfirmDelete(m.id)}
                      className="p-2 rounded-xl text-ink-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {!m.is_verified && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setOtpFor(m.id);
                        setOtp("");
                      }}
                      className="inline-flex h-9 items-center justify-center rounded-full bg-brand-500 px-4 text-xs font-medium text-white shadow-xs transition hover:bg-brand-600 active:scale-95"
                    >
                      {t("Enter OTP", "กรอก OTP")}
                    </button>
                    <button
                      type="button"
                      className="inline-flex h-9 items-center justify-center rounded-full border border-slate-200 bg-white px-3.5 text-xs font-medium text-ink-700 transition hover:border-brand-300 hover:text-brand-700 disabled:opacity-50"
                      disabled={busyId === m.id}
                      onClick={() => resend(m.id)}
                    >
                      {t("Resend OTP", "ส่ง OTP อีกครั้ง")}
                    </button>
                  </div>
                )}
              </div>
          ))}

          <button type="button" className={primaryBtn} onClick={() => setAdding(true)}>
            <Plus className="w-4 h-4" />
            {t("Add member")}
          </button>
        </div>
      )}

      {(() => {
        const otpMember = items.find((m) => m.id === otpFor) || null;
        const otpBusy = Boolean(otpMember && busyId === otpMember.id);
        return (
          <ProfileModal
            open={Boolean(otpMember)}
            onClose={() => !otpBusy && setOtpFor(null)}
            title={t("fam_otp_modal_title", "ยืนยันสมาชิกครอบครัว")}
            subtitle={
              otpMember
                ? `${otpMember.member_name}${otpMember.member_tel ? ` · ${formatThaiPhone(otpMember.member_tel) || otpMember.member_tel}` : ""}`
                : undefined
            }
            size="md"
            footer={
              otpMember ? (
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" className={secondaryBtn} disabled={otpBusy} onClick={() => setOtpFor(null)}>
                    {t("Close", "ปิด")}
                  </button>
                  <button type="button" className={secondaryBtn} disabled={otpBusy} onClick={() => resend(otpMember.id)}>
                    {t("Resend OTP", "ส่ง OTP อีกครั้ง")}
                  </button>
                  <button
                    type="button"
                    className={primaryBtn}
                    disabled={otp.length < 4 || otpBusy}
                    onClick={() => verify(otpMember.id)}
                  >
                    {otpBusy && <Spinner />}
                    {t("Confirm")}
                  </button>
                </div>
              ) : null
            }
          >
            {otpMember && (
              <div className="space-y-3">
                <p className="text-sm text-ink-600">
                  {t("fam_otp_modal_hint", "กรอกรหัส OTP ที่ส่งไปยังเบอร์โทรศัพท์ของสมาชิกเพื่อเปิดใช้งานการจองแทน")}
                </p>
                <Field label={t("OTP code", "รหัส OTP")} htmlFor="fam-modal-otp" required>
                  <OtpField
                    id="fam-modal-otp"
                    value={otp}
                    disabled={otpBusy}
                    autoFocus
                    onChange={setOtp}
                  />
                </Field>
              </div>
            )}
          </ProfileModal>
        );
      })()}

      <ProfileModal
        open={adding}
        onClose={() => {
          if (saving) return;
          setAdding(false);
          setForm(EMPTY);
        }}
        title={t("Add member", "เพิ่มสมาชิกครอบครัว")}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className={secondaryBtn}
              disabled={saving}
              onClick={() => {
                setAdding(false);
                setForm(EMPTY);
              }}
            >
              {t("Cancel")}
            </button>
            <button type="button" className={primaryBtn} disabled={!formValid || saving} onClick={add}>
              {saving && <Spinner />}
              {t("Add member")}
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field
            label={t("Full name")}
            htmlFor="fam-add-name"
            required
            error={addNameErr || null}
            counter={`${form.member_name.length}/${NAME_MAX_LENGTH}`}
          >
            <input
              id="fam-add-name"
              className={getInputClass(Boolean(addNameErr))}
              aria-invalid={Boolean(addNameErr)}
              maxLength={NAME_MAX_LENGTH}
              placeholder={t("Full name")}
              value={form.member_name}
              onChange={set("member_name", NAME_MAX_LENGTH)}
            />
          </Field>
          <RelationshipField
            id="fam-add-rel"
            value={form.relationship}
            onChange={(val) => setForm((prev) => ({ ...prev, relationship: val }))}
          />
          <Field label={t("Citizen ID")} htmlFor="fam-add-cid" required error={cidError}>
            <input
              id="fam-add-cid"
              className={getInputClass(cidError, { className: "font-mono tabular-nums" })}
              aria-invalid={Boolean(cidError)}
              inputMode="numeric"
              placeholder="x-xxxx-xxxxx-xx-x"
              value={formatIdCard(form.member_citizen_id)}
              onChange={(e) => setForm((prev) => ({ ...prev, member_citizen_id: e.target.value.replace(/\D/g, "").slice(0, 13) }))}
            />
          </Field>
          <Field label={t("Phone Number")} htmlFor="fam-add-tel" required hint={t("OTP will be sent to this number")} error={telError}>
            <input
              id="fam-add-tel"
              type="tel"
              className={getInputClass(telError, { className: "tabular-nums" })}
              aria-invalid={Boolean(telError)}
              inputMode="tel"
              maxLength={12}
              placeholder="081-234-5678"
              value={formatThaiPhone(form.member_tel)}
              onChange={(e) => setForm((prev) => ({ ...prev, member_tel: e.target.value.replace(/\D/g, "").slice(0, 10) }))}
            />
          </Field>
        </div>
      </ProfileModal>

      <ProfileModal
        open={Boolean(editingId)}
        onClose={() => !saving && cancelEdit()}
        title={t("Edit member", "แก้ไขข้อมูลสมาชิก")}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className={secondaryBtn} disabled={saving} onClick={cancelEdit}>
              {t("Cancel")}
            </button>
            <button type="button" className={primaryBtn} disabled={!editValid || saving} onClick={saveEdit}>
              {saving && <Spinner />}
              {t("Save")}
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field
            label={t("Full name")}
            htmlFor="fam-edit-name"
            required
            error={editNameErr || null}
            counter={`${editForm.member_name.length}/${NAME_MAX_LENGTH}`}
          >
            <input
              id="fam-edit-name"
              className={getInputClass(Boolean(editNameErr))}
              aria-invalid={Boolean(editNameErr)}
              maxLength={NAME_MAX_LENGTH}
              placeholder={t("Full name")}
              value={editForm.member_name}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, member_name: e.target.value.slice(0, NAME_MAX_LENGTH) }))
              }
            />
          </Field>
          <RelationshipField
            id="fam-edit-rel"
            value={editForm.relationship}
            onChange={(val) => setEditForm((prev) => ({ ...prev, relationship: val }))}
          />
          {editForm.member_citizen_id && (
            <Field label={t("Citizen ID")} htmlFor="fam-edit-cid">
              <input
                id="fam-edit-cid"
                className={`${inputClass} font-mono tabular-nums`}
                value={/^\d{13}$/.test(editForm.member_citizen_id) ? formatIdCard(editForm.member_citizen_id) : editForm.member_citizen_id}
                disabled
              />
            </Field>
          )}
          {editForm.member_tel && (
            <Field label={t("Phone Number")} htmlFor="fam-edit-tel">
              <input
                id="fam-edit-tel"
                className={`${inputClass} tabular-nums`}
                value={formatThaiPhone(editForm.member_tel) || editForm.member_tel}
                disabled
              />
            </Field>
          )}
        </div>
      </ProfileModal>

      <ModernAlertDialog
        isOpen={!!confirmDelete}
        type="delete"
        title={t("Delete member")}
        message={t("Do you want to remove this family member?")}
        onClose={() => setConfirmDelete(null)}
        onConfirm={doDelete}
      />
    </div>
  );
}
