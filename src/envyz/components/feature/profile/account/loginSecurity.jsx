// loginSecurity.jsx — หน้า "ความปลอดภัย": passkey · อุปกรณ์ที่เข้าสู่ระบบ · ประวัติการเข้าสู่ระบบ (2026-10-12)
// API: /profile/passkeys* · /profile/sessions* (envyz/api migration #031)
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import {
  Fingerprint,
  MonitorSmartphone,
  History,
  Trash2,
  Pencil,
  LogOut,
  Plus,
  Smartphone,
  Monitor,
  Check,
  X,
} from "lucide-react";
import api from "@/lib/api";
import {
  passkeySupported,
  createPasskey,
  isPasskeyCancel,
} from "@/lib/webauthn";
import confirmDialog from "@/components/common/Ui/confirmDialog";
import { formatDateShort } from "@/lib/format";
import { cx, fieldClass } from "@/components/ui";
import {
  SectionHeader,
  primaryBtn,
  secondaryBtn,
  Spinner,
  LoadingBlock,
} from "./accountUi";
import { Pager, paginateItems } from "../records/recordsShared";

const DEVICES_PER_PAGE = 10;
const HISTORY_PER_PAGE = 10;

const METHOD_LABEL = {
  password: ["login_method_password", "รหัสผ่าน"],
  otp: ["login_method_otp", "สมัครด้วย OTP"],
  google: ["login_method_google", "Google"],
  facebook: ["login_method_facebook", "Facebook"],
  apple: ["login_method_apple", "Apple"],
  line: ["login_method_line", "LINE"],
  passkey: ["login_method_passkey", "Passkey"],
};

function useLocale() {
  const { i18n } = useTranslation();
  return (i18n.language || "th").startsWith("en") ? "en-GB" : "th-TH";
}

const isMobileUA = (label = "") => /iPhone|iPad|Android|แอป/.test(label);

// ---------- Passkey ----------
export function PasskeySettings() {
  const { t } = useTranslation();
  const locale = useLocale();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState({ id: 0, name: "" });
  const [supported, setSupported] = useState(true);

  const load = useCallback(() => {
    api
      .listPasskeys()
      .then((d) => setRows(d || []))
      .catch((e) => {
        setRows([]);
        setError(e?.message || "");
      });
  }, []);
  useEffect(() => {
    setSupported(passkeySupported());
    load();
  }, [load]);

  const add = async () => {
    setError("");
    setNotice("");
    setAdding(true);
    try {
      const options = await api.passkeyRegisterBegin();
      const credential = await createPasskey(options);
      await api.passkeyRegisterFinish(credential);
      setNotice(
        t(
          "passkey_added",
          "เพิ่ม passkey เรียบร้อย — ครั้งหน้าเข้าสู่ระบบด้วย passkey ได้เลย",
        ),
      );
      load();
    } catch (e) {
      if (!isPasskeyCancel(e))
        setError(
          e?.message || t("passkey_add_failed", "เพิ่ม passkey ไม่สำเร็จ"),
        );
    } finally {
      setAdding(false);
    }
  };

  const remove = async (row) => {
    const ok = await confirmDialog({
      type: "delete",
      message: t("passkey_delete_confirm", {
        defaultValue:
          "ลบ passkey “{{name}}” ใช่หรือไม่ — อุปกรณ์นี้จะใช้เข้าสู่ระบบด้วย passkey ไม่ได้อีก",
        name: row.device_name,
      }),
    });
    if (!ok) return;
    try {
      await api.deletePasskey(row.id);
      load();
    } catch (e) {
      setError(e?.message || "");
    }
  };

  const saveName = async () => {
    const name = editing.name.trim();
    if (!name) return;
    try {
      await api.renamePasskey(editing.id, name);
      setEditing({ id: 0, name: "" });
      load();
    } catch (e) {
      setError(e?.message || "");
    }
  };

  return (
    <div className="p-1 min-w-0">
      <SectionHeader
        icon={Fingerprint}
        title={t("passkey_title", "Passkey")}
        subtitle={t(
          "passkey_subtitle",
          "เข้าสู่ระบบด้วยลายนิ้วมือ ใบหน้า หรือรหัสปลดล็อกเครื่อง ไม่ต้องจำรหัสผ่าน",
        )}
        right={
          supported ? (
            <button
              type="button"
              onClick={add}
              disabled={adding}
              className={cx(primaryBtn, "w-full sm:w-auto shrink-0")}
            >
              {adding ? (
                <Spinner />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              {t("passkey_add", "เพิ่ม passkey")}
            </button>
          ) : null
        }
      />
      {!supported && (
        <p className="mb-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("passkey_unsupported", "เบราว์เซอร์นี้ยังไม่รองรับ passkey")}
        </p>
      )}
      {error && (
        <p className="mb-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p className="mb-3 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800">
          {notice}
        </p>
      )}
      {rows === null ? (
        <LoadingBlock />
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-ink-500">
          {t(
            "passkey_empty",
            "ยังไม่มี passkey — เพิ่มเพื่อเข้าสู่ระบบได้เร็วและปลอดภัยกว่ารหัสผ่าน",
          )}
        </p>
      ) : (
        <ul className="space-y-2 min-w-0">
          {rows.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 ring-1 ring-slate-200">
                  <Fingerprint className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  {editing.id === r.id ? (
                    <div className="flex min-w-0 items-center gap-1">
                      <input
                        autoFocus
                        value={editing.name}
                        maxLength={100}
                        onChange={(e) =>
                          setEditing({ id: r.id, name: e.target.value })
                        }
                        onKeyDown={(e) => e.key === "Enter" && saveName()}
                        className={cx(fieldClass({ size: "sm" }), "min-w-0 max-w-xs flex-1")}
                        aria-label={t("passkey_name", "ชื่ออุปกรณ์")}
                      />
                      <button
                        type="button"
                        onClick={saveName}
                        className="shrink-0 rounded-lg p-1.5 text-brand-700 hover:bg-white"
                        aria-label={t("save", "บันทึก")}
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing({ id: 0, name: "" })}
                        className="shrink-0 rounded-lg p-1.5 text-ink-500 hover:bg-white"
                        aria-label={t("cancel", "ยกเลิก")}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <p className="truncate text-sm font-medium text-ink-900">
                      {r.device_name}
                    </p>
                  )}
                  <p className="text-xs text-ink-500 wrap-break-word">
                    {t("passkey_added_on", "เพิ่มเมื่อ")}{" "}
                    {formatDateShort(r.created_at, locale)}
                    {r.last_used_at
                      ? ` · ${t("passkey_last_used", "ใช้ล่าสุด")} ${formatDateShort(r.last_used_at, locale, true)}`
                      : ""}
                  </p>
                </div>
              </div>
              {editing.id !== r.id && (
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({ id: r.id, name: r.device_name })
                    }
                    className="rounded-lg p-2 text-ink-500 hover:bg-white hover:text-ink-900"
                    aria-label={t("passkey_rename", "เปลี่ยนชื่อ")}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(r)}
                    className="rounded-lg p-2 text-ink-500 hover:bg-white hover:text-red-600"
                    aria-label={t("passkey_delete", "ลบ passkey")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------- อุปกรณ์ + ประวัติ ----------
function SessionRow({ s, locale, t, onRevoke }) {
  const Icon = isMobileUA(s.device_label) ? Smartphone : Monitor;
  const [key, th] = METHOD_LABEL[s.login_method] || ["", s.login_method || "-"];
  return (
    <li className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span
          className={cx(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1",
            s.current
              ? "bg-brand-500 text-white ring-brand-500"
              : "bg-white text-ink-700 ring-slate-200",
          )}
        >
          <Icon className="h-4.5 w-4.5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-ink-900">
            <span className="truncate max-w-full">
              {s.device_label ||
                t("session_unknown_device", "อุปกรณ์ไม่ทราบชื่อ")}
            </span>
            {s.current && (
              <span className="shrink-0 rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-medium text-brand-800">
                {t("session_this_device", "เครื่องนี้")}
              </span>
            )}
          </p>
          <p className="text-xs text-ink-500 wrap-break-word">
            {key ? t(key, th) : th} ·{" "}
            {formatDateShort(s.created_at, locale, true)}
            {s.ip_address ? ` · IP ${s.ip_address}` : ""}
          </p>
        </div>
      </div>
      {onRevoke && !s.current && (
        <button
          type="button"
          onClick={() => onRevoke(s)}
          className="shrink-0 rounded-full px-3 py-1.5 text-xs font-medium text-red-600 ring-1 ring-inset ring-red-200 hover:bg-red-50"
        >
          {t("session_revoke", "ออกจากระบบ")}
        </button>
      )}
    </li>
  );
}

export function LoginSessions() {
  const { t } = useTranslation();
  const locale = useLocale();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [activePage, setActivePage] = useState(1);
  const [historyFilter, setHistoryFilter] = useState("all");
  const [historyPage, setHistoryPage] = useState(1);

  useEffect(() => {
    setHistoryPage(1);
  }, [historyFilter]);

  const load = useCallback(() => {
    api
      .listSessions()
      .then((d) => setData(d?.sessions || []))
      .catch((e) => {
        setData([]);
        setError(e?.message || "");
      });
  }, []);
  useEffect(() => load(), [load]);

  const revoke = async (s) => {
    const ok = await confirmDialog({
      type: "logout",
      message: t("session_revoke_confirm", {
        defaultValue: "ออกจากระบบ “{{device}}” ใช่หรือไม่",
        device: s.device_label || "-",
      }),
    });
    if (!ok) return;
    try {
      await api.revokeSession(s.id);
      load();
    } catch (e) {
      setError(e?.message || "");
    }
  };

  const revokeOthers = async () => {
    const ok = await confirmDialog({
      type: "logout",
      message: t(
        "session_revoke_others_confirm",
        "ออกจากระบบอุปกรณ์อื่นทั้งหมด ยกเว้นเครื่องนี้ใช่หรือไม่",
      ),
    });
    if (!ok) return;
    setBusy(true);
    try {
      await api.revokeOtherSessions();
      load();
    } catch (e) {
      setError(e?.message || "");
    } finally {
      setBusy(false);
    }
  };

  const active = useMemo(() => (data || []).filter((s) => s.active), [data]);
  const history = useMemo(() => (data || []).slice(0, 20), [data]);
  const filteredHistory = useMemo(() => {
    if (historyFilter === "active") return history.filter((s) => s.active);
    if (historyFilter === "ended") return history.filter((s) => !s.active);
    return history;
  }, [history, historyFilter]);
  const pagedActive = useMemo(
    () => paginateItems(active, activePage, DEVICES_PER_PAGE),
    [active, activePage],
  );
  const pagedHistory = useMemo(
    () => paginateItems(filteredHistory, historyPage, HISTORY_PER_PAGE),
    [filteredHistory, historyPage],
  );
  const hasOthers = active.some((s) => !s.current);

  const historyFilters = [
    { id: "all", label: t("profile2_all", "ทั้งหมด") },
    { id: "active", label: t("session_status_active", "ใช้งานอยู่") },
    { id: "ended", label: t("session_status_signed_out", "ออกจากระบบแล้ว") },
  ];

  return (
    <div className="space-y-6">
      <div className="p-1 min-w-0">
        <SectionHeader
          icon={MonitorSmartphone}
          title={t("session_devices_title", "อุปกรณ์ที่เข้าสู่ระบบ")}
          subtitle={t(
            "session_devices_subtitle",
            "อุปกรณ์ที่กำลังใช้บัญชีนี้อยู่ — ไม่รู้จักเครื่องไหน กดออกจากระบบได้ทันที",
          )}
          right={
            hasOthers ? (
              <button
                type="button"
                onClick={revokeOthers}
                disabled={busy}
                className={cx(secondaryBtn, "w-full sm:w-auto shrink-0")}
              >
                {busy ? (
                  <Spinner className="h-4 w-4 border-ink-500" />
                ) : (
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                )}
                {t("session_revoke_others", "ออกจากระบบเครื่องอื่นทั้งหมด")}
              </button>
            ) : null
          }
        />
        {error && (
          <p className="mb-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {data === null ? (
          <LoadingBlock />
        ) : active.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-ink-500">
            {t(
              "session_devices_empty",
              "ยังไม่มีข้อมูลอุปกรณ์ (จะแสดงตั้งแต่การเข้าสู่ระบบครั้งถัดไป)",
            )}
          </p>
        ) : (
          <>
            <ul className="space-y-2 min-w-0">
              {pagedActive.items.map((s) => (
                <SessionRow
                  key={s.id}
                  s={s}
                  locale={locale}
                  t={t}
                  onRevoke={revoke}
                />
              ))}
            </ul>
            <Pager
              page={pagedActive.page}
              total={pagedActive.total}
              perPage={DEVICES_PER_PAGE}
              onChange={setActivePage}
              scrollTop={false}
            />
          </>
        )}
      </div>

      <div className="border-t border-slate-100 pt-6 p-1 min-w-0">
        <SectionHeader
          icon={History}
          title={t("session_history_title", "ประวัติการเข้าสู่ระบบ")}
          subtitle={t(
            "session_history_subtitle",
            "การเข้าสู่ระบบ 20 ครั้งล่าสุด",
          )}
          right={
            history.length > 0 ? (
              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label={t("session_history_title", "ประวัติการเข้าสู่ระบบ")}
              >
                {historyFilters.map((f) => {
                  const on = historyFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setHistoryFilter(f.id)}
                      aria-pressed={on}
                      className={cx(
                        "h-8 rounded-full px-3 text-xs font-medium transition-colors",
                        on
                          ? "bg-brand-500 text-white shadow-xs"
                          : "border border-slate-200 bg-white text-ink-700 hover:border-brand-300",
                      )}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            ) : null
          }
        />
        {data === null ? (
          <LoadingBlock />
        ) : filteredHistory.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-ink-500">
            {history.length === 0
              ? t("session_history_empty", "ยังไม่มีประวัติ")
              : t("profile2_no_match", "ไม่พบรายการที่ตรงกับเงื่อนไข")}
          </p>
        ) : (
          <>
            <ul className="space-y-2 min-w-0">
              {pagedHistory.items.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-ink-900">
                      {s.device_label ||
                        t("session_unknown_device", "อุปกรณ์ไม่ทราบชื่อ")}
                      <span className="text-ink-500">
                        {" "}
                        ·{" "}
                        {(() => {
                          const [k, th] = METHOD_LABEL[s.login_method] || [
                            "",
                            s.login_method || "-",
                          ];
                          return k ? t(k, th) : th;
                        })()}
                      </span>
                    </p>
                    <p className="text-xs text-ink-500 wrap-break-word">
                      {formatDateShort(s.created_at, locale, true)}
                      {s.ip_address ? ` · IP ${s.ip_address}` : ""}
                    </p>
                  </div>
                  <span
                    className={cx(
                      "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                      s.current
                        ? "bg-brand-100 text-brand-800"
                        : s.active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-200 text-ink-700",
                    )}
                  >
                    {s.current
                      ? t("session_this_device", "เครื่องนี้")
                      : s.active
                        ? t("session_status_active", "ใช้งานอยู่")
                        : s.revoked_at
                          ? t("session_status_signed_out", "ออกจากระบบแล้ว")
                          : t("session_status_expired", "หมดอายุ")}
                  </span>
                </li>
              ))}
            </ul>
            <Pager
              page={pagedHistory.page}
              total={pagedHistory.total}
              perPage={HISTORY_PER_PAGE}
              onChange={setHistoryPage}
              scrollTop={false}
            />
          </>
        )}
      </div>
    </div>
  );
}
