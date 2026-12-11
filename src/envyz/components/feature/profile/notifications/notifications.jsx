// notifications.jsx — รายการแจ้งเตือน (GET /notifications → {items, unread_count}) — 2026-10-12
// filter: "all" | "unread" | "read" · อ่านแล้ว: PUT /notifications/:id/read · ทั้งหมด: PUT /notifications/read-all
// กดรายการ (2026-10-13) = ทำเครื่องหมายว่าอ่านแล้ว แล้วไปหน้าตาม `link` (lib/notificationLinks) · link ที่ไม่รู้จัก = อ่านแล้วเฉย ๆ
import React, { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import NotificationCard from "./notificationCard";
import { LoadingBlock, Pager, paginateItems } from "../records/recordsShared";
import { Button, Card, EmptyState } from "@/components/ui";
import { formatDateShort } from "@/lib/format";
import { notificationHref } from "@/lib/notificationLinks";

const PER_PAGE = 11;

function Notifications({ filter = "all", onUnreadChange }) {
  const { t, i18n } = useTranslation();
  const isEn = i18n?.language?.startsWith("en");
  const locale = isEn ? "en-US" : "th-TH";
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [filter]);

  const publish = (list) =>
    onUnreadChange?.(list.filter((n) => !n.is_read).length);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.listNotifications();
      const list = data?.items || [];
      setItems(list);
      onUnreadChange?.(
        data?.unread_count ?? list.filter((n) => !n.is_read).length,
      );
    } catch (err) {
      setError(
        err?.message || t("profile2_load_failed", "โหลดข้อมูลไม่สำเร็จ"),
      );
    } finally {
      setLoading(false);
    }
  }, [t, onUnreadChange]);

  useEffect(() => {
    if (!isLoggedIn()) {
      redirectToLogin();
      return;
    }
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await api.markNotificationRead(id);
      setItems((prev) => {
        const next = prev.map((n) =>
          n.id === id ? { ...n, is_read: true } : n,
        );
        publish(next);
        return next;
      });
    } catch (err) {
      setError(err?.message || t("noti_save_failed", "อัปเดตไม่สำเร็จ"));
    }
  };

  const openItem = async (n) => {
    const href = notificationHref(n.link);
    if (!n.is_read) {
      if (href) {
        // รอให้บันทึกก่อนเปลี่ยนหน้า (ไม่งั้นคำขออาจถูกยกเลิก) · ล้มเหลวก็ไปต่อ
        try {
          await api.markNotificationRead(n.id);
        } catch {
          /* ข้าม */
        }
      } else {
        await markRead(n.id);
        return;
      }
    }
    if (href) window.location.href = href;
  };

  const markAll = async () => {
    setBusy(true);
    try {
      await api.markAllNotificationsRead();
      setItems((prev) => {
        const next = prev.map((n) => ({ ...n, is_read: true }));
        publish(next);
        return next;
      });
    } catch (err) {
      setError(err?.message || t("noti_save_failed", "อัปเดตไม่สำเร็จ"));
    } finally {
      setBusy(false);
    }
  };

  const formatDate = (s) => formatDateShort(s, locale, true, null);

  const shown = items.filter((n) =>
    filter === "unread" ? !n.is_read : filter === "read" ? n.is_read : true,
  );
  const paged = paginateItems(shown, page, PER_PAGE);
  const hasUnread = items.some((n) => !n.is_read);

  return (
    <div className="space-y-3">
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={load}>
            {t("profile2_retry", "ลองใหม่")}
          </Button>
        </div>
      )}

      {loading ? (
        <LoadingBlock />
      ) : shown.length === 0 ? (
        !error && (
          <EmptyState
            icon={Bell}
            title={
              filter === "unread"
                ? t("noti_empty_unread", "ไม่มีการแจ้งเตือนที่ยังไม่อ่าน")
                : t("noti_empty", "ยังไม่มีการแจ้งเตือน")
            }
            description={t(
              "noti_empty_desc",
              "เมื่อมีอัปเดตเรื่องคำสั่งซื้อหรือนัดหมาย เราจะแจ้งที่นี่",
            )}
          />
        )
      ) : (
        <>
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5 sm:px-5">
              <span className="text-sm text-ink-500">
                {shown.length} {t("noti_items", "รายการ")}
              </span>
              {hasUnread && (
                <button
                  type="button"
                  onClick={markAll}
                  disabled={busy}
                  className="inline-flex h-9 items-center gap-1 text-sm font-medium text-brand-600 hover:underline disabled:opacity-60"
                >
                  <CheckCheck className="h-4 w-4" aria-hidden="true" />{" "}
                  {t("noti_mark_all", "อ่านทั้งหมดแล้ว")}
                </button>
              )}
            </div>
            <ul className="divide-y divide-slate-100">
              {paged.items.map((n) => (
                <NotificationCard
                  key={n.id}
                  title={isEn ? n.title_en || n.title : n.title}
                  description={isEn ? n.body_en || n.body : n.body}
                  date={formatDate(n.created_at)}
                  refno={n.related_refno}
                  category={n.category}
                  type={n.type}
                  link={n.link}
                  clickable={!!notificationHref(n.link) || !n.is_read}
                  onOpen={() => openItem(n)}
                  isRead={n.is_read}
                  onMarkRead={() => markRead(n.id)}
                />
              ))}
            </ul>
          </Card>
          <Pager
            page={paged.page}
            total={paged.total}
            perPage={PER_PAGE}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}

export default Notifications;
