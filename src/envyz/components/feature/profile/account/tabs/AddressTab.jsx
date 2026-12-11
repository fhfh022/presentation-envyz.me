// AddressTab.jsx — ที่อยู่จัดส่งต่อคลินิก (GET/POST/PUT/DELETE /profile/addresses + /:id/default)
// ต้นแบบ envyz/app/app/profile/addresses.js · ที่อยู่เป็นของลูกค้าในคลินิกนั้น (customers per-shop)
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import {
  ChevronDown,
  MapPinHouse,
  MapPin,
  Phone,
  Plus,
  Pencil,
  Trash2,
  Star,
} from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { ProfileModal } from "../../profileShared";
import {
  checkPersonName,
  formatThaiPhone,
  isValidThaiPhoneOrLandline,
  NAME_MAX_LENGTH,
} from "@/lib/validation";
import {
  loadThaiAddressData,
  resolveThaiAddressMatch,
  searchThaiItems,
} from "@/lib/thaiAddress";
import ModernAlertDialog from "@/components/common/Ui/modernAlertDialog";
import ClinicPicker from "./ClinicPicker";
import {
  SectionHeader,
  Field,
  inputClass,
  getInputClass,
  primaryBtn,
  secondaryBtn,
  Spinner,
  LoadingBlock,
  ErrorBlock,
} from "../accountUi";

const ADDRESS_MAX_LENGTH = 250;
const SUBAREA_MAX_LENGTH = 100;
const REMARK_MAX_LENGTH = 200;

const EMPTY = {
  receiver_name: "",
  receiver_tel: "",
  address: "",
  district: "",
  amphoe: "",
  province: "",
  zipcode: "",
  remark: "",
  is_default: 0,
};

const normalizeInitialAddress = (raw) => ({
  ...EMPTY,
  ...raw,
  receiver_name: String(raw?.receiver_name || "").trim(),
  receiver_tel: String(raw?.receiver_tel || "")
    .replace(/\D/g, "")
    .slice(0, 10),
  address: String(raw?.address || "").trim(),
  district: String(raw?.district || "").trim(),
  amphoe: String(raw?.amphoe || "").trim(),
  province: String(raw?.province || "").trim(),
  zipcode: String(raw?.zipcode || "")
    .replace(/\D/g, "")
    .slice(0, 5),
  remark: String(raw?.remark || "").trim(),
});

const formatAddress = (a) =>
  [a.address, a.district, a.amphoe, a.province, a.zipcode]
    .map((x) => (x ? String(x).trim() : ""))
    .filter(Boolean)
    .join(" ");

function AddressCombobox({
  id,
  value,
  onChange,
  onSelect,
  options,
  hasData,
  placeholder,
  maxLength,
  ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target))
        setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [value, open]);

  const showMenu = open && hasData && options.length > 0;

  const choose = (opt) => {
    onSelect(opt);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!showMenu) {
      if (e.key === "ArrowDown" && hasData && options.length > 0) {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + options.length) % options.length);
    } else if (e.key === "Enter" && options[activeIdx]) {
      e.preventDefault();
      choose(options[activeIdx]);
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-expanded={showMenu}
        aria-autocomplete="list"
        aria-controls={showMenu ? `${id}-listbox` : undefined}
        autoComplete="off"
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onFocus={() => hasData && setOpen(true)}
        onChange={(e) => {
          onChange(e);
          if (hasData) setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className={`${inputClass} ${hasData ? "pr-10" : ""}`}
      />
      {hasData ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label={ariaLabel}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setOpen((prev) => {
              const next = !prev;
              if (next) inputRef.current?.focus();
              return next;
            });
          }}
          className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-slate-100 hover:text-ink-900"
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform ${showMenu ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
      ) : null}
      {showMenu ? (
        <div
          id={`${id}-listbox`}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-56 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          {options.map((opt, idx) => {
            const highlighted = idx === activeIdx;
            return (
              <button
                key={opt.key}
                type="button"
                role="option"
                aria-selected={opt.selected}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(opt);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                  opt.selected
                    ? "bg-brand-50 font-medium text-brand-700"
                    : highlighted
                      ? "bg-slate-100 text-ink-900"
                      : "text-ink-700 hover:bg-slate-50"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {opt.sub ? (
                  <span className="shrink-0 truncate text-xs text-ink-500">
                    {opt.sub}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function AddressForm({ initial, onCancel, onSubmit, saving }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(() => normalizeInitialAddress(initial));
  const [geo, setGeo] = useState(null);
  const [geoFailed, setGeoFailed] = useState(false);
  const [zipMenuOpen, setZipMenuOpen] = useState(false);
  const zipWrapRef = useRef(null);

  useEffect(() => {
    let alive = true;
    loadThaiAddressData()
      .then((index) => {
        if (!alive) return;
        setGeo(index);
        setForm((prev) => {
          if (!prev.province && !prev.amphoe && !prev.district) return prev;
          const matched = resolveThaiAddressMatch(index, prev);
          if (
            matched.province === prev.province &&
            matched.amphoe === prev.amphoe &&
            matched.district === prev.district
          ) {
            return prev;
          }
          return { ...prev, ...matched };
        });
      })
      .catch(() => {
        if (alive) setGeoFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!zipMenuOpen) return undefined;
    const onPointerDown = (e) => {
      if (zipWrapRef.current && !zipWrapRef.current.contains(e.target))
        setZipMenuOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setZipMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [zipMenuOpen]);

  const set = (name, maxLen) => (e) => {
    const val = maxLen ? e.target.value.slice(0, maxLen) : e.target.value;
    setForm((prev) => ({ ...prev, [name]: val }));
  };
  const setDigits = (name, maxLen) => (e) => {
    const val = e.target.value.replace(/\D/g, "").slice(0, maxLen);
    setForm((prev) => ({ ...prev, [name]: val }));
  };

  const useDropdowns = Boolean(geo) && !geoFailed;

  const districtOptions = useMemo(() => {
    if (!geo) return [];
    const scoped =
      form.province && form.amphoe
        ? geo.tambonsByKey.get(`${form.province}|${form.amphoe}`) || []
        : [];
    const scopedItems = scoped.map((x) => ({
      district: x.district,
      amphoe: form.amphoe,
      province: form.province,
      zipcode: x.zipcode,
    }));
    const q = form.district.trim();
    // ถ้าเลือกอำเภอ/จังหวัดไว้แล้ว และคำค้นตรงกับตำบลในอำเภอนั้น (หรือยังว่าง/ตรงชื่อเต็มอยู่แล้ว) ให้แสดงรายการของอำเภอนั้นก่อน
    const exactScoped = scopedItems.some((x) => x.district === q);
    const inScoped =
      scopedItems.length > 0
        ? searchThaiItems(
            scopedItems,
            exactScoped ? "" : q,
            (x) => x.district,
            50,
          )
        : [];
    const list =
      inScoped.length > 0
        ? inScoped
        : q
          ? searchThaiItems(geo.allTambons, q, (x) => x.district, 40)
          : form.province && geo.amphoesByProvince.has(form.province)
            ? searchThaiItems(
                geo.allTambons.filter((x) => x.province === form.province),
                "",
                (x) => x.district,
                40,
              )
            : geo.allTambons.slice(0, 40);
    return list.map((x) => ({
      key: `${x.province}|${x.amphoe}|${x.district}`,
      label: x.district,
      sub:
        scopedItems.length > 0 && inScoped.length > 0
          ? x.zipcode
          : `${x.amphoe} · ${x.province}`,
      selected:
        x.district === form.district &&
        x.amphoe === form.amphoe &&
        x.province === form.province,
      raw: x,
    }));
  }, [geo, form.province, form.amphoe, form.district]);

  const amphoeOptions = useMemo(() => {
    if (!geo) return [];
    const scoped = form.province
      ? geo.amphoesByProvince.get(form.province) || []
      : [];
    const scopedItems = scoped.map((a) => ({
      amphoe: a,
      province: form.province,
    }));
    const q = form.amphoe.trim();
    const exactScoped = scopedItems.some((x) => x.amphoe === q);
    const inScoped =
      scopedItems.length > 0
        ? searchThaiItems(
            scopedItems,
            exactScoped ? "" : q,
            (x) => x.amphoe,
            60,
          )
        : [];
    const list =
      inScoped.length > 0
        ? inScoped
        : q
          ? searchThaiItems(geo.allAmphoes, q, (x) => x.amphoe, 40)
          : geo.allAmphoes.slice(0, 40);
    return list.map((x) => ({
      key: `${x.province}|${x.amphoe}`,
      label: x.amphoe,
      sub: scopedItems.length > 0 && inScoped.length > 0 ? "" : x.province,
      selected: x.amphoe === form.amphoe && x.province === form.province,
      raw: x,
    }));
  }, [geo, form.province, form.amphoe]);

  const provinceOptions = useMemo(() => {
    if (!geo) return [];
    const q = form.province.trim();
    const exact = geo.provinceSet.has(q);
    const list = searchThaiItems(geo.provinces, exact ? "" : q, (p) => p, 80);
    return list.map((p) => ({
      key: p,
      label: p,
      sub: "",
      selected: p === form.province,
      raw: p,
    }));
  }, [geo, form.province]);

  const zipMatches = useMemo(
    () =>
      geo && form.zipcode.length === 5
        ? geo.byZipcode.get(form.zipcode) || []
        : [],
    [geo, form.zipcode],
  );

  const onSelectDistrict = (opt) => {
    const x = opt.raw;
    setZipMenuOpen(false);
    setForm((prev) => ({
      ...prev,
      district: x.district,
      amphoe: x.amphoe,
      province: x.province,
      zipcode: x.zipcode || prev.zipcode,
    }));
  };

  const onSelectAmphoe = (opt) => {
    const x = opt.raw;
    setZipMenuOpen(false);
    setForm((prev) => {
      const changed = prev.amphoe !== x.amphoe || prev.province !== x.province;
      return {
        ...prev,
        amphoe: x.amphoe,
        province: x.province,
        district: changed ? "" : prev.district,
        zipcode: changed ? "" : prev.zipcode,
      };
    });
  };

  const onSelectProvince = (opt) => {
    const nextProvince = opt.raw;
    setZipMenuOpen(false);
    setForm((prev) => {
      const changed = prev.province !== nextProvince;
      return {
        ...prev,
        province: nextProvince,
        amphoe: changed ? "" : prev.amphoe,
        district: changed ? "" : prev.district,
        zipcode: changed ? "" : prev.zipcode,
      };
    });
  };

  const onZipChange = (e) => {
    const val = e.target.value.replace(/\D/g, "").slice(0, 5);
    if (!geo || val.length < 5) {
      setZipMenuOpen(false);
      setForm((prev) => ({ ...prev, zipcode: val }));
      return;
    }
    const matches = geo.byZipcode.get(val) || [];
    if (matches.length === 1) {
      const m = matches[0];
      setZipMenuOpen(false);
      setForm((prev) => ({
        ...prev,
        province: m.province,
        amphoe: m.amphoe,
        district: m.district,
        zipcode: val,
      }));
      return;
    }
    if (matches.length > 1) {
      const uniqProvinces = [...new Set(matches.map((m) => m.province))];
      const uniqAmphoes = [...new Set(matches.map((m) => m.amphoe))];
      setForm((prev) => ({
        ...prev,
        zipcode: val,
        province: uniqProvinces.length === 1 ? uniqProvinces[0] : prev.province,
        amphoe:
          uniqProvinces.length === 1 && uniqAmphoes.length === 1
            ? uniqAmphoes[0]
            : prev.amphoe,
        district: matches.some(
          (m) =>
            m.province === prev.province &&
            m.amphoe === prev.amphoe &&
            m.district === prev.district,
        )
          ? prev.district
          : "",
      }));
      setZipMenuOpen(true);
      return;
    }
    setZipMenuOpen(false);
    setForm((prev) => ({ ...prev, zipcode: val }));
  };

  const pickZipMatch = (m) => {
    setForm((prev) => ({
      ...prev,
      province: m.province,
      amphoe: m.amphoe,
      district: m.district,
      zipcode: m.zipcode,
    }));
    setZipMenuOpen(false);
  };

  const nameTrim = form.receiver_name.trim();
  const addrTrim = form.address.trim();
  const telTrim = form.receiver_tel.trim();
  const zipTrim = form.zipcode.trim();

  const nameCheck = checkPersonName(form.receiver_name, { maxLen: NAME_MAX_LENGTH });
  const nameErr =
    nameTrim && !nameCheck.valid
      ? nameCheck.reason === "too_long"
        ? t("auth_err_name_too_long", "ต้องมีความยาวไม่เกิน 60 ตัวอักษร")
        : t(
            "addr_err_name_invalid",
            "กรุณากรอกชื่อผู้รับเป็นตัวอักษรเท่านั้น (ห้ามมีตัวเลขหรืออักขระพิเศษ)",
          )
      : "";
  const telValid = telTrim === "" || isValidThaiPhoneOrLandline(telTrim);
  const zipValid = zipTrim === "" || /^\d{5}$/.test(zipTrim);
  const lengthValid =
    nameTrim.length <= NAME_MAX_LENGTH &&
    addrTrim.length <= ADDRESS_MAX_LENGTH &&
    form.district.trim().length <= SUBAREA_MAX_LENGTH &&
    form.amphoe.trim().length <= SUBAREA_MAX_LENGTH &&
    form.province.trim().length <= SUBAREA_MAX_LENGTH &&
    form.remark.trim().length <= REMARK_MAX_LENGTH;

  const valid = Boolean(
    nameCheck.valid && addrTrim && telValid && zipValid && lengthValid,
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field
          label={t("Receiver name")}
          htmlFor="addr-name"
          required
          error={nameErr || null}
          counter={`${form.receiver_name.length}/${NAME_MAX_LENGTH}`}
        >
          <input
            id="addr-name"
            className={getInputClass(Boolean(nameErr))}
            aria-invalid={Boolean(nameErr)}
            autoComplete="name"
            maxLength={NAME_MAX_LENGTH}
            placeholder={t("addr_receiver_placeholder", "ชื่อ-นามสกุลผู้รับ")}
            value={form.receiver_name}
            onChange={set("receiver_name", NAME_MAX_LENGTH)}
          />
        </Field>
        <Field
          label={t("Phone Number")}
          htmlFor="addr-tel"
          error={
            !telValid
              ? t(
                  "Please enter a correct your phone number",
                  "กรุณากรอกเบอร์ให้ถูกต้อง 10 หลัก",
                )
              : null
          }
        >
          <input
            id="addr-tel"
            type="tel"
            className={getInputClass(!telValid, { className: "tabular-nums" })}
            aria-invalid={!telValid}
            inputMode="tel"
            autoComplete="tel-national"
            maxLength={12}
            value={formatThaiPhone(form.receiver_tel)}
            onChange={setDigits("receiver_tel", 10)}
            placeholder="081-234-5678"
          />
        </Field>
      </div>
      <Field
        label={t("Address")}
        htmlFor="addr-line"
        required
        counter={`${form.address.length}/${ADDRESS_MAX_LENGTH}`}
      >
        <textarea
          id="addr-line"
          rows={2}
          className={getInputClass(false, { multiline: true })}
          maxLength={ADDRESS_MAX_LENGTH}
          value={form.address}
          onChange={set("address", ADDRESS_MAX_LENGTH)}
          placeholder={t("House no., building, street")}
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t("Province")} htmlFor="addr-province">
          <AddressCombobox
            id="addr-province"
            value={form.province}
            onChange={set("province", SUBAREA_MAX_LENGTH)}
            onSelect={onSelectProvince}
            options={provinceOptions}
            hasData={useDropdowns}
            maxLength={SUBAREA_MAX_LENGTH}
            placeholder={t("addr_select_province", "เลือกจังหวัด")}
            ariaLabel={t("addr_select_province", "เลือกจังหวัด")}
          />
        </Field>
        <Field label={t("District")} htmlFor="addr-amphoe">
          <AddressCombobox
            id="addr-amphoe"
            value={form.amphoe}
            onChange={set("amphoe", SUBAREA_MAX_LENGTH)}
            onSelect={onSelectAmphoe}
            options={amphoeOptions}
            hasData={useDropdowns}
            maxLength={SUBAREA_MAX_LENGTH}
            placeholder={t("addr_select_amphoe", "เลือกอำเภอ/เขต")}
            ariaLabel={t("addr_select_amphoe", "เลือกอำเภอ/เขต")}
          />
        </Field>
        <Field label={t("Sub-district")} htmlFor="addr-district">
          <AddressCombobox
            id="addr-district"
            value={form.district}
            onChange={set("district", SUBAREA_MAX_LENGTH)}
            onSelect={onSelectDistrict}
            options={districtOptions}
            hasData={useDropdowns}
            maxLength={SUBAREA_MAX_LENGTH}
            placeholder={t("addr_select_district", "เลือกตำบล/แขวง")}
            ariaLabel={t("addr_select_district", "เลือกตำบล/แขวง")}
          />
        </Field>

        <Field
          label={t("Postal code")}
          htmlFor="addr-zip"
          hint={
            useDropdowns
              ? t("addr_zip_hint", "พิมพ์ 5 หลักเพื่อเติมพื้นที่อัตโนมัติ")
              : null
          }
          error={
            !zipValid
              ? t("addr_err_zipcode", "กรุณากรอกรหัสไปรษณีย์เป็นตัวเลข 5 หลัก")
              : null
          }
        >
          <div ref={zipWrapRef} className="relative">
            <input
              id="addr-zip"
              className={getInputClass(!zipValid, {
                className: "tabular-nums",
              })}
              aria-invalid={!zipValid}
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={5}
              placeholder="10110"
              value={form.zipcode}
              onChange={onZipChange}
              onFocus={() => {
                if (zipMatches.length > 1) setZipMenuOpen(true);
              }}
            />
            {zipMenuOpen && zipMatches.length > 1 ? (
              <div
                role="listbox"
                aria-label={t(
                  "addr_zip_pick",
                  "เลือกพื้นที่ที่ตรงกับรหัสไปรษณีย์นี้",
                )}
                className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-56 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg"
              >
                <p className="px-2.5 py-1 text-[11px] font-medium text-ink-500">
                  {t("addr_zip_pick", "เลือกพื้นที่ที่ตรงกับรหัสไปรษณีย์นี้")}
                </p>
                {zipMatches.map((m) => {
                  const active =
                    m.province === form.province &&
                    m.amphoe === form.amphoe &&
                    m.district === form.district;
                  return (
                    <button
                      key={`${m.province}-${m.amphoe}-${m.district}`}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        pickZipMatch(m);
                      }}
                      className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                        active
                          ? "bg-brand-50 font-medium text-brand-700"
                          : "text-ink-700 hover:bg-slate-50"
                      }`}
                    >
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0 text-brand-500"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {m.district} · {m.amphoe} · {m.province}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </Field>
      </div>
      <Field
        label={t("Note")}
        htmlFor="addr-remark"
        counter={`${form.remark.length}/${REMARK_MAX_LENGTH}`}
      >
        <input
          id="addr-remark"
          className={inputClass}
          maxLength={REMARK_MAX_LENGTH}
          value={form.remark}
          onChange={set("remark", REMARK_MAX_LENGTH)}
        />
      </Field>
      {!initial.id && (
        <label
          htmlFor="addr-default"
          className="flex cursor-pointer items-center gap-2 text-sm text-ink-700 select-none"
        >
          <input
            id="addr-default"
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 accent-brand-600"
            checked={form.is_default === 1}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                is_default: e.target.checked ? 1 : 0,
              }))
            }
          />
          {t("Set as default address")}
        </label>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className={secondaryBtn}
          disabled={saving}
        >
          {t("Cancel")}
        </button>
        <button
          type="button"
          onClick={() => valid && onSubmit(form)}
          className={primaryBtn}
          disabled={!valid || saving}
        >
          {saving && <Spinner />}
          {t("Save")}
        </button>
      </div>
    </div>
  );
}

function AddressList({ shopId, profile }) {
  const { t } = useTranslation();
  const defaultDraft = useMemo(() => {
    const fullName = [profile?.co_fname, profile?.co_lname]
      .map((s) => String(s || "").trim())
      .filter(Boolean)
      .join(" ")
      .slice(0, NAME_MAX_LENGTH);
    const tel = String(profile?.co_tel || "")
      .replace(/\D/g, "")
      .slice(0, 10);
    return {
      ...EMPTY,
      receiver_name: checkPersonName(fullName).valid ? fullName : "",
      receiver_tel: isValidThaiPhoneOrLandline(tel) ? tel : "",
    };
  }, [profile]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // null | EMPTY | address
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [notice, setNotice] = useState({ type: "", text: "" });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems((await api.listMyAddresses(shopId)) || []);
    } catch (err) {
      setError(err?.message || t("Failed to load data"));
    } finally {
      setLoading(false);
    }
  }, [shopId, t]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (form) => {
    setSaving(true);
    setNotice({ type: "", text: "" });
    const payload = {
      shop_id: Number(shopId),
      receiver_name: form.receiver_name.trim(),
      receiver_tel: form.receiver_tel.trim(),
      address: form.address.trim(),
      district: form.district.trim(),
      amphoe: form.amphoe.trim(),
      province: form.province.trim(),
      zipcode: form.zipcode.trim(),
      remark: form.remark.trim(),
      is_default: form.is_default ? 1 : 0,
    };
    try {
      if (form.id) await api.updateMyAddress(form.id, payload);
      else await api.createMyAddress(payload);
      setEditing(null);
      await load();
      toast.success(t("Saved successfully", "บันทึกที่อยู่เรียบร้อยแล้ว"));
    } catch (err) {
      const msg = err?.message || t("Unable to save");
      setNotice({ type: "error", text: msg });
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const setDefault = async (id) => {
    setBusyId(id);
    setNotice({ type: "", text: "" });
    try {
      await api.setDefaultMyAddress(id, Number(shopId));
      await load();
      toast.success(t("acc_default_address_saved", "ตั้งเป็นที่อยู่หลักแล้ว"));
    } catch (err) {
      const msg = err?.message || t("Unable to save");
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
    setNotice({ type: "", text: "" });
    try {
      await api.deleteMyAddress(id, Number(shopId));
      await load();
      toast.success(t("acc_address_deleted", "ลบที่อยู่แล้ว"));
    } catch (err) {
      const msg = err?.message || t("Unable to delete");
      setNotice({ type: "error", text: msg });
      toast.error(msg);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingBlock />;
  if (error)
    return (
      <ErrorBlock message={error} onRetry={load} retryLabel={t("Try again")} />
    );

  return (
    <div className="space-y-4">
      {notice.text && (
        <p
          className={`text-sm ${notice.type === "error" ? "text-red-600" : "text-brand-600"}`}
        >
          {notice.text}
        </p>
      )}

      {items.length === 0 && (
        <div className="p-6 rounded-2xl bg-slate-50 text-center text-sm text-ink-500">
          {t("No shipping address yet")}
        </div>
      )}

      {items.map((a) => (
        <div
          key={a.id}
          className={`p-4 rounded-2xl border-2 bg-white ${a.is_default ? "border-brand-400" : "border-slate-100"}`}
        >
          <div className="flex justify-between gap-2.5 sm:gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="min-w-0 break-words font-semibold text-ink-900">
                  {a.receiver_name}
                </p>
                {a.is_default === 1 && (
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700">
                    {t("Default")}
                  </span>
                )}
              </div>
              {a.receiver_tel && (
                <p className="inline-flex items-center gap-1.5 text-sm tabular-nums text-ink-500">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-ink-300" aria-hidden="true" />
                  <span>{formatThaiPhone(a.receiver_tel) || a.receiver_tel}</span>
                </p>
              )}
              <p className="text-sm text-ink-500">{formatAddress(a)}</p>
              {a.remark && <p className="text-xs text-ink-500">{a.remark}</p>}
            </div>
            <div className="flex items-start gap-1">
              {a.is_default !== 1 && (
                <button
                  type="button"
                  title={t("Set as default address")}
                  disabled={busyId === a.id}
                  onClick={() => setDefault(a.id)}
                  className="p-2 rounded-xl text-ink-500 hover:bg-brand-50 hover:text-brand-600"
                >
                  <Star className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                title={t("Edit")}
                onClick={() => setEditing({ ...EMPTY, ...a })}
                className="p-2 rounded-xl text-ink-500 hover:bg-brand-50 hover:text-brand-600"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                title={t("Delete")}
                disabled={busyId === a.id}
                onClick={() => setConfirmDelete(a.id)}
                className="p-2 rounded-xl text-ink-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={() => setEditing({ ...defaultDraft, is_default: items.length === 0 ? 1 : 0 })}
        className={primaryBtn}
      >
        <Plus className="w-4 h-4" />
        {t("Add address")}
      </button>

      <ProfileModal
        open={Boolean(editing)}
        onClose={() => !saving && setEditing(null)}
        title={editing?.id ? t("Edit address", "แก้ไขที่อยู่") : t("Add address", "เพิ่มที่อยู่")}
        size="lg"
      >
        {editing && (
          <AddressForm
            key={editing.id || "new"}
            initial={editing}
            saving={saving}
            onCancel={() => setEditing(null)}
            onSubmit={submit}
          />
        )}
      </ProfileModal>

      <ModernAlertDialog
        isOpen={!!confirmDelete}
        type="delete"
        title={t("Delete address")}
        message={t("Do you want to delete this address?")}
        onClose={() => setConfirmDelete(null)}
        onConfirm={doDelete}
      />
    </div>
  );
}

export default function AddressTab({ onGoKyc, profile }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <SectionHeader
        icon={MapPinHouse}
        title={t("Shipping addresses")}
        subtitle={t("Addresses are kept separately by each clinic")}
      />
      <ClinicPicker onGoKyc={onGoKyc}>
        {(clinic) => (
          <AddressList key={clinic.shop_id} shopId={clinic.shop_id} profile={profile} />
        )}
      </ClinicPicker>
    </div>
  );
}
