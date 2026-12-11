// HealthTab.jsx — ข้อมูลสุขภาพต่อคลินิก (GET/PUT /profile/health?shop_id=) — ต้นแบบ envyz/app/app/profile/health.js
import React, { useEffect, useState, useCallback } from "react";
import { HeartPulse } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import ClinicPicker from "./ClinicPicker";
import { SectionHeader, Field, getInputClass, primaryBtn, secondaryBtn, Spinner, LoadingBlock, ErrorBlock } from "../accountUi";
import { SelectField } from "@/components/ui";

const EMPTY = {
  ctm_allergic: "",
  ctm_disease: "",
  ctm_mental_health: "",
  ctm_health_comment: "",
  ctm_blood: "",
  ctm_weight: "",
  ctm_height: "",
};
const BLOOD_TYPES = ["A", "B", "AB", "O"];
const WEIGHT_MIN = 1;
const WEIGHT_MAX = 300;
const HEIGHT_MIN = 30;
const HEIGHT_MAX = 250;
const HEALTH_TEXT_MAX_LEN = 500;
const HEALTH_TEXT_FIELDS = ["ctm_allergic", "ctm_disease", "ctm_mental_health", "ctm_health_comment"];

// แปลงอักขระ 4-byte UTF-8 (เช่น อีโมจิ 😷) เป็นรหัส &#x...; ก่อนส่งไปฐานข้อมูลคลินิกที่เป็น utf8mb3 (ป้องกัน Error 3988) และแปลงกลับตอนแสดงผล
function encodeUtf8mb3Safe(str) {
  return Array.from(String(str || ""))
    .map((ch) => {
      const cp = ch.codePointAt(0);
      return cp > 0xffff ? `&#x${cp.toString(16)};` : ch;
    })
    .join("");
}

function decodeUtf8mb3Safe(str) {
  return String(str || "").replace(/&#x([0-9a-fA-F]{4,6});/g, (_, hex) => {
    const cp = parseInt(hex, 16);
    return Number.isFinite(cp) && cp > 0xffff ? String.fromCodePoint(cp) : _;
  });
}

function toForm(d) {
  return {
    ctm_allergic: decodeUtf8mb3Safe(d?.ctm_allergic || ""),
    ctm_disease: decodeUtf8mb3Safe(d?.ctm_disease || ""),
    ctm_mental_health: decodeUtf8mb3Safe(d?.ctm_mental_health || ""),
    ctm_health_comment: decodeUtf8mb3Safe(d?.ctm_health_comment || ""),
    ctm_blood: d?.ctm_blood || "",
    ctm_weight: d?.ctm_weight ? String(d.ctm_weight) : "",
    ctm_height: d?.ctm_height ? String(d.ctm_height) : "",
  };
}

function HealthForm({ shopId, tokenKey }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(EMPTY);
  const [original, setOriginal] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setMessage({ type: "", text: "" });
    setForm(EMPTY);
    setOriginal(EMPTY);
    try {
      const f = toForm(await api.getMyHealthInfo(shopId));
      setForm(f);
      setOriginal(f);
    } catch (err) {
      setError(err?.message || t("Failed to load data"));
    } finally {
      setLoading(false);
    }
  }, [shopId, tokenKey, t]);

  useEffect(() => {
    load();
  }, [load]);

  const modified = JSON.stringify(form) !== JSON.stringify(original);
  const set = (name) => (e) => {
    setForm((prev) => ({ ...prev, [name]: e.target.value }));
    if (message.text) setMessage({ type: "", text: "" });
  };

  const weightRaw = String(form.ctm_weight ?? "").trim();
  const heightRaw = String(form.ctm_height ?? "").trim();
  const weightVal = weightRaw === "" ? null : Number(weightRaw);
  const heightVal = heightRaw === "" ? null : Number(heightRaw);

  const weightInvalid =
    weightVal !== null && (!Number.isFinite(weightVal) || weightVal < WEIGHT_MIN || weightVal > WEIGHT_MAX);
  const heightInvalid =
    heightVal !== null && (!Number.isFinite(heightVal) || heightVal < HEIGHT_MIN || heightVal > HEIGHT_MAX);
  const textTooLong = HEALTH_TEXT_FIELDS.some((k) => String(form[k] || "").length > HEALTH_TEXT_MAX_LEN);
  const formValid = !weightInvalid && !heightInvalid && !textTooLong;

  const weightErr = weightInvalid
    ? t("health_err_weight_range", `กรุณากรอกน้ำหนักระหว่าง ${WEIGHT_MIN} – ${WEIGHT_MAX} กก.`)
    : "";
  const heightErr = heightInvalid
    ? t("health_err_height_range", `กรุณากรอกส่วนสูงระหว่าง ${HEIGHT_MIN} – ${HEIGHT_MAX} ซม.`)
    : "";

  const save = async () => {
    if (!formValid) {
      setMessage({
        type: "error",
        text:
          weightErr ||
          heightErr ||
          t("health_err_text_too_long", `ข้อความต้องไม่เกิน ${HEALTH_TEXT_MAX_LEN} ตัวอักษร`),
      });
      return;
    }
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      const data = await api.updateMyHealthInfo({
        shop_id: Number(shopId),
        ctm_allergic: encodeUtf8mb3Safe(form.ctm_allergic.trim()),
        ctm_disease: encodeUtf8mb3Safe(form.ctm_disease.trim()),
        ctm_mental_health: encodeUtf8mb3Safe(form.ctm_mental_health.trim()),
        ctm_health_comment: encodeUtf8mb3Safe(form.ctm_health_comment.trim()),
        ctm_blood: form.ctm_blood,
        ctm_weight: weightVal !== null ? Math.round(weightVal * 10) / 10 : 0,
        ctm_height: heightVal !== null ? Math.round(heightVal * 10) / 10 : 0,
      });
      const f = data ? toForm(data) : form;
      setForm(f);
      setOriginal(f);
      toast.success(t("Health information saved"));
    } catch (err) {
      const msg = err?.message || t("Unable to save");
      setMessage({ type: "error", text: msg });
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingBlock />;
  if (error) return <ErrorBlock message={error} onRetry={load} retryLabel={t("Try again")} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field label={t("Blood type")} htmlFor="health-blood">
          <SelectField id="health-blood" value={form.ctm_blood} onChange={set("ctm_blood")}>
            <option value="">{t("Unspecified")}</option>
            {BLOOD_TYPES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
            {form.ctm_blood && !BLOOD_TYPES.includes(form.ctm_blood) && <option value={form.ctm_blood}>{form.ctm_blood}</option>}
          </SelectField>
        </Field>
        <Field label={t("Weight (kg)")} htmlFor="health-weight" hint={`${WEIGHT_MIN} – ${WEIGHT_MAX} kg`} error={weightErr}>
          <div className="relative">
            <input
              id="health-weight"
              type="number"
              inputMode="decimal"
              min={WEIGHT_MIN}
              max={WEIGHT_MAX}
              step="0.1"
              aria-invalid={weightInvalid}
              className={getInputClass(weightInvalid, {
                className:
                  "pr-12 tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
              })}
              value={form.ctm_weight}
              onChange={set("ctm_weight")}
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-ink-500">kg</span>
          </div>
        </Field>
        <Field label={t("Height (cm)")} htmlFor="health-height" hint={`${HEIGHT_MIN} – ${HEIGHT_MAX} cm`} error={heightErr}>
          <div className="relative">
            <input
              id="health-height"
              type="number"
              inputMode="decimal"
              min={HEIGHT_MIN}
              max={HEIGHT_MAX}
              step="0.1"
              aria-invalid={heightInvalid}
              className={getInputClass(heightInvalid, {
                className:
                  "pr-12 tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
              })}
              value={form.ctm_height}
              onChange={set("ctm_height")}
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-ink-500">cm</span>
          </div>
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label={t("Drug allergies")} htmlFor="health-allergic" counter={`${form.ctm_allergic.length}/${HEALTH_TEXT_MAX_LEN}`}>
          <textarea
            id="health-allergic"
            rows={3}
            maxLength={HEALTH_TEXT_MAX_LEN}
            className={getInputClass(false, { multiline: true })}
            value={form.ctm_allergic}
            onChange={set("ctm_allergic")}
            placeholder={t("e.g. Penicillin")}
          />
        </Field>
        <Field label={t("Underlying diseases")} htmlFor="health-disease" counter={`${form.ctm_disease.length}/${HEALTH_TEXT_MAX_LEN}`}>
          <textarea
            id="health-disease"
            rows={3}
            maxLength={HEALTH_TEXT_MAX_LEN}
            className={getInputClass(false, { multiline: true })}
            value={form.ctm_disease}
            onChange={set("ctm_disease")}
          />
        </Field>
        <Field label={t("Mental health")} htmlFor="health-mental" counter={`${form.ctm_mental_health.length}/${HEALTH_TEXT_MAX_LEN}`}>
          <textarea
            id="health-mental"
            rows={3}
            maxLength={HEALTH_TEXT_MAX_LEN}
            className={getInputClass(false, { multiline: true })}
            value={form.ctm_mental_health}
            onChange={set("ctm_mental_health")}
          />
        </Field>
        <Field label={t("Other health notes")} htmlFor="health-comment" counter={`${form.ctm_health_comment.length}/${HEALTH_TEXT_MAX_LEN}`}>
          <textarea
            id="health-comment"
            rows={3}
            maxLength={HEALTH_TEXT_MAX_LEN}
            className={getInputClass(false, { multiline: true })}
            value={form.ctm_health_comment}
            onChange={set("ctm_health_comment")}
          />
        </Field>
      </div>
      {message.text && message.type === "error" && (
        <p className="text-sm text-red-600">{message.text}</p>
      )}
      <div className="flex justify-end gap-2">
        <button type="button" disabled={!modified || saving} onClick={() => setForm(original)} className={secondaryBtn}>
          {t("Cancel")}
        </button>
        <button type="button" disabled={!modified || !formValid || saving} onClick={save} className={primaryBtn}>
          {saving && <Spinner />}
          {t("Save")}
        </button>
      </div>
    </div>
  );
}

export default function HealthTab({ onGoKyc, profile }) {
  const { t } = useTranslation();
  const tokenKey = profile?.id || profile?.co_email || profile?.co_tel || "";
  return (
    <div className="space-y-6">
      <SectionHeader icon={HeartPulse} title={t("Health information")} subtitle={t("Health information is kept separately by each clinic")} />
      <ClinicPicker onGoKyc={onGoKyc}>
        {(clinic) => <HealthForm key={`${tokenKey}-${clinic.shop_id}`} shopId={clinic.shop_id} tokenKey={tokenKey} />}
      </ClinicPicker>
    </div>
  );
}
