// ClinicPicker.jsx — เลือกคลินิกที่จะดู/แก้ข้อมูล (ข้อมูลสุขภาพ/ที่อยู่จัดส่งเป็นของลูกค้าแต่ละคลินิกแยกกัน)
// ใช้ useClinicStore ตัวกลาง · ไม่มีคลินิก = ยังไม่ยืนยันบัตรประชาชน → ชี้ไปแท็บ KYC
import React, { useEffect } from "react";
import { IdCard } from "lucide-react";
import { Button, EmptyState, SelectField } from "@/components/ui";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import { useClinicStore } from "@/store/clinicStore";
import { Field, LoadingBlock, ErrorBlock } from "../accountUi";

export function NoClinicNotice({ onGoKyc }) {
  const { t } = useTranslation();
  const label = t("profile2_verify_citizen", "ยืนยันตัวตนด้วยเลขบัตรประชาชน");
  return (
    <EmptyState
      icon={IdCard}
      title={t("profile2_no_clinic_title", "ยังไม่พบข้อมูลของคุณในคลินิก")}
      description={t(
        "profile2_no_clinic_desc",
        "ยืนยันตัวตนด้วยเลขบัตรประชาชน เพื่อเชื่อมข้อมูลกับคลินิกที่คุณเคยใช้บริการ ข้อมูลการรักษาจะแสดงที่นี่"
      )}
      action={onGoKyc ? <Button onClick={onGoKyc}>{label}</Button> : <Button href="/profile/account?tab=kyc">{label}</Button>}
    />
  );
}

/** render-prop: children(selectClinic) จะถูกเรียกเมื่อมีคลินิกที่เลือกแล้วเท่านั้น */
export default function ClinicPicker({ children, onGoKyc }) {
  const { t } = useTranslation();
  const { clinicItems, selectClinic, isLoading, loaded, error, fetchClinics, setSelectClinic } = useClinicStore();

  useEffect(() => {
    fetchClinics();
  }, [fetchClinics]);

  if (!loaded || isLoading) return <LoadingBlock />;
  if (error && clinicItems.length === 0)
    return <ErrorBlock message={error} onRetry={() => fetchClinics(true)} retryLabel={t("Try again")} />;
  if (clinicItems.length === 0) return <NoClinicNotice onGoKyc={onGoKyc} />;

  return (
    <div className="space-y-6">
      <div className="md:max-w-md">
        <Field label={t("profile2_clinic", "คลินิก")} htmlFor="account-clinic-picker">
          <SelectField
            id="account-clinic-picker"
            value={selectClinic?.shop_id ?? ""}
            onChange={(e) => {
              const next = clinicItems.find((c) => String(c.shop_id) === e.target.value);
              if (next) setSelectClinic(next);
            }}
          >
            {clinicItems.map((c) => (
              <option key={c.shop_id} value={c.shop_id}>
                {c.shop_name}
              </option>
            ))}
          </SelectField>
        </Field>
      </div>
      {selectClinic ? children(selectClinic) : null}
    </div>
  );
}
