// ประวัติกระเป๋าเงิน envyz — หน้า /profile/envyzpay/topup/history (2026-10-12)
// แท็บ 1: รายการกระเป๋า (GET /wallet?before_id= · keyset ทีละ 20 รายการ "โหลดเพิ่ม")
// แท็บ 2: ประวัติแต้มสะสมของคลินิกที่เลือก (GET /profile/points?shop_id= → history[]) — ของเดิม
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { History, ArrowUpRight, ArrowDownLeft, Wallet, Gift, Plus } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { useSelectedClinic, ClinicSelect, LoadingBlock, ErrorBlock, formatDate, Pager, paginateItems } from "../records/recordsShared";
import usePoints from "./usePoints";
import { txnTypeLabel, bahtFull, WALLET_EVENT } from "./walletShared";
import { PillTabs, useUrlTab } from "../profileShared";
import { Button, Card, EmptyState, cx } from "@/components/ui";

// แถวรายการเงินเข้า (+ เขียว) / ออก (− แดง)
function TxnRow({ plus, title, sub, note, amountText, after }) {
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl", plus ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500")}>
          {plus ? <ArrowDownLeft className="h-5 w-5" aria-hidden="true" /> : <ArrowUpRight className="h-5 w-5" aria-hidden="true" />}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink-900">{title}</p>
          <p className="truncate text-xs text-ink-500">{sub}</p>
          {note ? <p className="truncate text-xs text-ink-300">{note}</p> : null}
        </div>
      </div>
      <div className="shrink-0 text-right">
        <p className={cx("text-base font-semibold tabular-nums", plus ? "text-emerald-600" : "text-red-500")}>{amountText}</p>
        {after ? <p className="text-xs text-ink-500">{after}</p> : null}
      </div>
    </li>
  );
}

const PAGE_SIZE = 20;
const DISPLAY_PER_PAGE = 10;

const FILTERS = {
  all: () => true,
  // เงินเข้า: เติมเงิน + แปลงค่าคอมนักแนะนำเข้ากระเป๋า (2026-10-13)
  topup: (r) => r.txn_type === "topup" || r.txn_type === "affiliate_convert",
  spend: (r) => r.txn_type === "payment",
  refund: (r) => r.txn_type === "refund" || r.txn_type === "overpaid",
};

function WalletHistory({ onGoTopup }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [filter]);

  const loadFirst = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const d = await api.getWallet();
      const list = d?.transactions || [];
      setRows(list);
      setHasMore(list.length >= PAGE_SIZE);
    } catch (err) {
      setError(err?.message || "");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFirst();
    window.addEventListener(WALLET_EVENT, loadFirst);
    return () => window.removeEventListener(WALLET_EVENT, loadFirst);
  }, [loadFirst]);

  const loadMore = async () => {
    const last = rows[rows.length - 1];
    if (!last) return;
    setLoadingMore(true);
    setError("");
    try {
      const d = await api.getWallet(last.id);
      const list = d?.transactions || [];
      setRows((prev) => [...prev, ...list.filter((r) => !prev.some((p) => p.id === r.id))]);
      setHasMore(list.length >= PAGE_SIZE);
    } catch (err) {
      setError(err?.message || "");
    } finally {
      setLoadingMore(false);
    }
  };

  const shown = useMemo(() => rows.filter(FILTERS[filter]), [rows, filter]);
  const paged = useMemo(() => paginateItems(shown, page, DISPLAY_PER_PAGE), [shown, page]);

  const filters = [
    { id: "all", label: t("profile2_all", "ทั้งหมด") },
    { id: "topup", label: t("wallet_filter_income", "เงินเข้า") },
    { id: "spend", label: t("wallet_filter_spend", "ใช้จ่าย") },
    { id: "refund", label: t("wallet_filter_refund", "คืนเงิน") },
  ];

  return (
    <div className="space-y-4">
      <PillTabs items={filters} value={filter} onChange={setFilter} ariaLabel={t("wallet_filter", "ประเภทรายการ")} />

      {loading ? (
        <LoadingBlock />
      ) : error && rows.length === 0 ? (
        <ErrorBlock message={error} onRetry={loadFirst} />
      ) : shown.length === 0 && !hasMore ? (
        <EmptyState
          icon={History}
          title={t("wallet_history_empty", "ยังไม่มีรายการในกระเป๋าเงิน")}
          description={t("wallet_history_empty_desc", "เติมเงินเข้ากระเป๋าเพื่อใช้จ่ายค่าจองและสินค้าบน envyz")}
          action={
            <Button href={onGoTopup ? undefined : "/profile/envyzpay/topup"} onClick={onGoTopup}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t("wallet_topup_action", "เติมเงิน")}
            </Button>
          }
        />
      ) : (
        <>
          {shown.length > 0 ? (
            <Card className="overflow-hidden">
              <ul className="divide-y divide-slate-100">
                {paged.items.map((r) => {
                  const amt = Number(r.amount) || 0;
                  const plus = amt >= 0;
                  return (
                    <TxnRow
                      key={r.id}
                      plus={plus}
                      title={txnTypeLabel(t, r.txn_type)}
                      sub={`${formatDate(r.created_at, lang, true)}${r.refno ? ` · ${r.refno}` : ""}`}
                      note={r.note}
                      amountText={`${plus ? "+" : "−"}${bahtFull(Math.abs(amt))}`}
                      after={`${t("wallet_balance_after", "คงเหลือ")} ${bahtFull(r.balance_after)}`}
                    />
                  );
                })}
              </ul>
            </Card>
          ) : (
            <p className="py-6 text-center text-sm text-ink-500">{t("wallet_filter_none_loaded", "ยังไม่พบรายการประเภทนี้ในช่วงที่โหลด — กดโหลดเพิ่ม")}</p>
          )}
          {error ? <p className="text-center text-sm text-red-600">{error}</p> : null}
          <Pager page={paged.page} total={paged.total} perPage={DISPLAY_PER_PAGE} onChange={setPage} />
          {hasMore && (paged.page >= paged.totalPages || shown.length === 0) ? (
            <div className="text-center">
              <Button variant="outline" onClick={loadMore} loading={loadingMore}>
                {t("wallet_load_more", "โหลดเพิ่ม")}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function PointsHistory() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const clinic = useSelectedClinic();
  const { shopId, selectClinic, isLoading, clinicItems } = clinic;
  const { data, loading, error, reload } = usePoints(shopId);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [shopId, filter]);

  const rows = useMemo(() => {
    const list = data?.history || [];
    return list.filter(
      (h) => filter === "all" || (filter === "earn" && h.amount > 0) || (filter === "use" && h.amount < 0)
    );
  }, [data, filter]);

  const paged = useMemo(() => paginateItems(rows, page, DISPLAY_PER_PAGE), [rows, page]);

  if (isLoading) return <LoadingBlock />;
  if (clinicItems.length === 0)
    return (
      <EmptyState
        icon={Gift}
        title={t("wallet_no_clinic", "ยังไม่มีคลินิกที่เป็นสมาชิก")}
        description={t("wallet_no_clinic_desc", "ยืนยันตัวตนด้วยเลขบัตรประชาชน เพื่อดูแต้มสะสมและวงเงินคลินิกของคุณ")}
        action={<Button href="/profile/account?tab=kyc">{t("profile2_verify_citizen", "ยืนยันตัวตนด้วยเลขบัตรประชาชน")}</Button>}
      />
    );

  const filters = [
    { id: "all", label: t("profile2_all", "ทั้งหมด") },
    { id: "earn", label: t("profile2_points_earned", "ได้รับ") },
    { id: "use", label: t("profile2_points_used", "ใช้ไป") },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PillTabs items={filters} value={filter} onChange={setFilter} ariaLabel={t("profile2_points_history", "ประวัติแต้มสะสม")} />
        <ClinicSelect clinic={clinic} />
      </div>

      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error} onRetry={reload} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={History}
          title={t("profile2_points_history_empty", "ยังไม่มีประวัติแต้ม")}
          description={t("profile2_points_history_empty_desc", "แต้มจะได้รับอัตโนมัติเมื่อชำระค่าบริการที่คลินิก")}
        />
      ) : (
        <>
          <Card className="overflow-hidden">
            <p className="border-b border-slate-100 px-4 py-3 text-sm font-medium text-ink-700 sm:px-5">
              {t("profile2_points_history", "ประวัติแต้มสะสม")} · <span className="text-brand-700">{selectClinic?.shop_name}</span>
            </p>
            <ul className="divide-y divide-slate-100">
              {paged.items.map((h) => {
                const earn = h.amount >= 0;
                return (
                  <TxnRow
                    key={h.id}
                    plus={earn}
                    title={h.comment || (earn ? t("profile2_points_earned", "ได้รับ") : t("profile2_points_used", "ใช้ไป"))}
                    sub={`${formatDate(h.created_at, lang, true)}${h.rec_code ? ` · ${h.rec_code}` : ""}`}
                    amountText={`${earn ? "+" : ""}${(Number(h.amount) || 0).toLocaleString()} ${t("profile2_point_unit", "แต้ม")}`}
                    after={`${t("profile2_points_balance", "แต้มคงเหลือ")} ${(Number(h.total) || 0).toLocaleString()}`}
                  />
                );
              })}
            </ul>
          </Card>
          <Pager page={paged.page} total={paged.total} perPage={DISPLAY_PER_PAGE} onChange={setPage} />
        </>
      )}
    </div>
  );
}

const TopupHistorySystem = ({ onGoTopup } = {}) => {
  const { t } = useTranslation();
  const [tab, setTab] = useUrlTab("wallet", ["wallet", "points"]);
  const tabs = [
    { id: "wallet", icon: Wallet, label: t("wallet_history_tab", "กระเป๋าเงิน envyz") },
    { id: "points", icon: Gift, label: t("wallet_points_history_tab2", "แต้มสะสมของคลินิก") },
  ];

  return (
    <div className="space-y-4">
      <div className="border-b border-slate-200">
        <div className="-mb-px flex gap-4">
          {tabs.map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setTab(tb.id)}
              aria-pressed={tab === tb.id}
              className={cx(
                "inline-flex h-11 items-center gap-2 border-b-2 text-sm font-medium transition-colors",
                tab === tb.id ? "border-brand-500 text-brand-700" : "border-transparent text-ink-500 hover:text-ink-900"
              )}
            >
              <tb.icon className="h-4 w-4" aria-hidden="true" />
              {tb.label}
            </button>
          ))}
        </div>
      </div>
      {tab === "wallet" ? <WalletHistory onGoTopup={onGoTopup} /> : <PointsHistory />}
    </div>
  );
};

export default TopupHistorySystem;
