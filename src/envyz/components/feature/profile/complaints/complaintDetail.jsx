// complaintDetail.jsx — หน้า /profile/complaints/<id> บทสนทนาของเรื่องที่แจ้ง (2026-10-13)
// - GET  /complaints/:id → {complaint, messages:[{id, sender(customer|admin), body, created_at, files:[{id,mime}]}]}
// - POST /complaints/:id/messages {body, images?} — ตอบกลับไม่ได้เมื่อ closed/rejected (เรื่อง resolved ตอบแล้วกลับเป็น open)
// - POST /complaints/:id/close — ผู้แจ้งปิดเรื่องเอง
// ลิงก์แจ้งเตือน /complaints/{id} แปลงมาที่หน้านี้ (lib/notificationLinks.js)
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, Send, Headset, UserRound, ShoppingBag, CheckCircle2, ExternalLink } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { isLoggedIn, redirectToLogin } from "@/lib/auth";
import { formatDateShort } from "@/lib/format";
import confirmDialog from "@/components/common/Ui/confirmDialog";
import { Badge, Button, Card, EmptyState, Skeleton, cx } from "@/components/ui";
import { ProfilePage, ProfileModal, Field, getInputCls } from "../profileShared";
import {
  BODY_MAX,
  FINAL_STATUSES,
  ImagePicker,
  ComplaintFileThumb,
  categoryLabel,
  statusLabel,
  statusTone,
  complaintErrorMessage,
} from "./complaintsShared";

function Message({ msg, locale }) {
  const { t } = useTranslation();
  const mine = msg.sender === "customer";
  return (
    <div className={cx("flex gap-3", mine && "flex-row-reverse")}>
      <span
        className={cx(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
          mine ? "bg-brand-100 text-brand-700" : "bg-slate-100 text-ink-700"
        )}
        aria-hidden="true"
      >
        {mine ? <UserRound className="h-4 w-4" /> : <Headset className="h-4 w-4" />}
      </span>
      <div className={cx("min-w-0 max-w-[85%] sm:max-w-[75%]", mine && "text-right")}>
        <p className="mb-1 text-xs text-ink-500">
          {mine ? t("cmp_sender_you", "คุณ") : t("cmp_sender_admin", "ทีมงาน envyz")} · {formatDateShort(msg.created_at, locale, true)}
        </p>
        <div
          className={cx(
            "inline-block whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-left text-sm",
            mine ? "bg-brand-500 text-white" : "bg-white text-ink-900 ring-1 ring-slate-200"
          )}
        >
          {msg.body}
        </div>
        {msg.files?.length > 0 && (
          <div className={cx("mt-2 flex flex-wrap gap-2", mine && "justify-end")}>
            {msg.files.map((f) => (
              <ComplaintFileThumb key={f.id} file={f} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function useComplaintDetailData({ id = "", enabled = true, onUpdated } = {}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith("en") ? "en-GB" : "th-TH";
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(enabled && id));
  const [error, setError] = useState("");
  const [body, setBody] = useState("");
  const [images, setImages] = useState([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [closing, setClosing] = useState(false);
  const endRef = useRef(null);

  const load = useCallback(async () => {
    if (!enabled) return;
    if (!id || !/^\d+$/.test(String(id))) {
      setError("notfound");
      setLoading(false);
      return;
    }
    setError("");
    try {
      setData(await api.getComplaint(id));
    } catch (err) {
      setError(err?.message || "notfound");
    } finally {
      setLoading(false);
    }
  }, [id, enabled]);

  useEffect(() => {
    if (!enabled) return;
    setData(null);
    setBody("");
    setImages([]);
    setSendError("");
    setError("");
    setLoading(Boolean(id));
    if (!isLoggedIn()) {
      redirectToLogin();
      return;
    }
    load();
  }, [id, enabled, load]);

  const complaint = data?.complaint;
  const messages = data?.messages || [];
  const isFinal = FINAL_STATUSES.includes(complaint?.status);

  const send = async () => {
    const text = body.trim();
    if (!text || sending || isFinal) return;
    setSending(true);
    setSendError("");
    try {
      await api.addComplaintMessage(id, text.slice(0, BODY_MAX), images);
      setBody("");
      setImages([]);
      await load();
      onUpdated?.();
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 50);
    } catch (err) {
      setSendError(complaintErrorMessage(err, t));
    } finally {
      setSending(false);
    }
  };

  const close = async () => {
    const ok = await confirmDialog({
      type: "warning",
      title: t("cmp_close_title", "ปิดเรื่องนี้?"),
      message: t("cmp_close_message", "เมื่อปิดเรื่องแล้วจะตอบกลับในเรื่องนี้ไม่ได้อีก หากยังมีปัญหาให้แจ้งเรื่องใหม่"),
    });
    if (!ok) return;
    setClosing(true);
    try {
      await api.closeComplaint(id);
      await load();
      onUpdated?.();
    } catch (err) {
      setSendError(complaintErrorMessage(err, t));
    } finally {
      setClosing(false);
    }
  };

  return {
    locale,
    complaint,
    messages,
    isFinal,
    loading,
    error,
    body,
    setBody,
    images,
    setImages,
    sending,
    sendError,
    send,
    closing,
    close,
    endRef,
  };
}

function ComplaintDetailBody({
  complaint,
  messages,
  locale,
  isFinal,
  body,
  setBody,
  images,
  setImages,
  sending,
  sendError,
  send,
  closing,
  close,
  endRef,
  isModal = false,
  onCreateNew,
}) {
  const { t } = useTranslation();

  return (
    <>
      {isModal ? (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {!isFinal && (
            <Button variant="outline" size="sm" onClick={close} loading={closing} className="h-8 px-3 text-xs sm:h-9 sm:px-3.5 sm:text-sm">
              <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              {t("cmp_close_btn", "ปิดเรื่อง")}
            </Button>
          )}
          <a
            href={`/profile/complaints/${complaint.id}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700 sm:h-9 sm:px-3.5 sm:text-sm"
          >
            <ExternalLink className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            {t("order_detail_open_full", "เปิดหน้าเต็ม")}
          </a>
        </div>
      ) : null}

      <Card className="grid gap-2 p-4 text-sm sm:grid-cols-3 sm:p-5">
        <div>
          <p className="text-xs text-ink-500">{t("cmp_category", "หมวดของปัญหา")}</p>
          <p className="font-medium text-ink-900">{categoryLabel(t, complaint.category)}</p>
        </div>
        <div>
          <p className="text-xs text-ink-500">{t("cmp_created", "วันที่แจ้ง")}</p>
          <p className="font-medium text-ink-900">{formatDateShort(complaint.created_at, locale, true)}</p>
        </div>
        {complaint.order_refno ? (
          <div className="min-w-0">
            <p className="text-xs text-ink-500">{t("cmp_order", "คำสั่งซื้อ")}</p>
            <a
              href={`/profile/orders/${encodeURIComponent(complaint.order_refno)}`}
              className="inline-flex max-w-full items-start gap-1 font-medium text-brand-700 hover:underline"
            >
              <ShoppingBag className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="break-all font-mono text-xs sm:text-sm">{complaint.order_refno}</span>
            </a>
          </div>
        ) : null}
      </Card>

      {complaint.status === "waiting_customer" && (
        <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
          {t("cmp_waiting_hint", "ทีมงานรอข้อมูลเพิ่มเติมจากคุณ ตอบกลับด้านล่างเพื่อดำเนินการต่อ")}
        </p>
      )}

      <Card className="space-y-5 bg-slate-50/60 p-4 sm:p-5">
        {messages.length === 0 ? (
          <p className="text-center text-sm text-ink-500">{t("cmp_no_messages", "ยังไม่มีข้อความ")}</p>
        ) : (
          messages.map((m) => <Message key={m.id} msg={m} locale={locale} />)
        )}
        <div ref={endRef} />
      </Card>

      {isFinal ? (
        <p className="rounded-2xl bg-slate-100 px-4 py-3 text-center text-sm text-ink-500">
          {t("cmp_final_hint", "เรื่องนี้ปิดแล้ว หากยังมีปัญหา กรุณาแจ้งเรื่องใหม่")}{" "}
          {onCreateNew ? (
            <button type="button" onClick={onCreateNew} className="font-medium text-brand-700 hover:underline">
              {t("cmp_new_btn", "แจ้งเรื่องใหม่")}
            </button>
          ) : (
            <a href="/profile/complaints?new=1" className="font-medium text-brand-700 hover:underline">
              {t("cmp_new_btn", "แจ้งเรื่องใหม่")}
            </a>
          )}
        </p>
      ) : (
        <Card className="space-y-3 p-4 sm:p-5">
          {sendError && (
            <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {sendError}
            </p>
          )}
          <Field
            label={t("cmp_reply_label", "ตอบกลับ")}
            htmlFor="cmp-reply"
            counter={`${body.length}/${BODY_MAX}`}
            helper={
              complaint.status === "resolved"
                ? t("cmp_resolved_hint", "เรื่องนี้แก้ไขแล้ว หากตอบกลับ เรื่องจะเปิดใหม่ให้ทีมงานตรวจสอบอีกครั้ง")
                : null
            }
          >
            <textarea
              id="cmp-reply"
              rows={4}
              maxLength={BODY_MAX}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={t("cmp_reply_placeholder", "พิมพ์ข้อความถึงทีมงาน")}
              className={getInputCls(false, { multiline: true })}
            />
          </Field>
          <ImagePicker value={images} onChange={setImages} disabled={sending} />
          <div className="flex justify-end">
            <Button onClick={send} loading={sending} disabled={!body.trim()}>
              <Send className="h-4 w-4" aria-hidden="true" />
              {t("cmp_send", "ส่งข้อความ")}
            </Button>
          </div>
        </Card>
      )}
    </>
  );
}

export default function ComplaintDetail({ id = "" }) {
  const { t } = useTranslation();
  const {
    locale,
    complaint,
    messages,
    isFinal,
    loading,
    error,
    body,
    setBody,
    images,
    setImages,
    sending,
    sendError,
    send,
    closing,
    close,
    endRef,
  } = useComplaintDetailData({ id, enabled: true });

  const backLink = (
    <a href="/profile/complaints" className="inline-flex h-9 items-center gap-1 text-sm font-medium text-ink-500 hover:text-brand-700">
      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      {t("cmp_back", "กลับไปรายการเรื่องที่แจ้ง")}
    </a>
  );

  if (loading) {
    return (
      <ProfilePage title={t("cmp_detail_title", "รายละเอียดเรื่องที่แจ้ง")}>
        <Skeleton className="h-28 w-full rounded-card" />
        <Skeleton className="h-48 w-full rounded-card" />
      </ProfilePage>
    );
  }

  if (error || !complaint) {
    return (
      <ProfilePage title={t("cmp_detail_title", "รายละเอียดเรื่องที่แจ้ง")}>
        {backLink}
        <EmptyState
          title={t("cmp_notfound", "ไม่พบเรื่องนี้")}
          description={error && error !== "notfound" ? error : t("cmp_notfound_desc", "เรื่องนี้อาจถูกลบหรือไม่ใช่ของบัญชีนี้")}
          action={<Button href="/profile/complaints">{t("cmp_back", "กลับไปรายการเรื่องที่แจ้ง")}</Button>}
        />
      </ProfilePage>
    );
  }

  return (
    <ProfilePage
      title={complaint.subject}
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          <span>{complaint.code}</span>
          <Badge tone={statusTone(complaint.status)}>{statusLabel(t, complaint.status)}</Badge>
        </span>
      }
      action={
        !isFinal && (
          <Button variant="outline" onClick={close} loading={closing} block className="sm:w-auto">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {t("cmp_close_btn", "ปิดเรื่อง")}
          </Button>
        )
      }
    >
      {backLink}
      <ComplaintDetailBody
        complaint={complaint}
        messages={messages}
        locale={locale}
        isFinal={isFinal}
        body={body}
        setBody={setBody}
        images={images}
        setImages={setImages}
        sending={sending}
        sendError={sendError}
        send={send}
        closing={closing}
        close={close}
        endRef={endRef}
      />
    </ProfilePage>
  );
}

export function ComplaintDetailModal({ complaint: initialComplaint, onClose, onUpdated, onCreateNew }) {
  const { t } = useTranslation();
  const open = Boolean(initialComplaint);
  const lastComplaintRef = useRef(null);
  if (initialComplaint) lastComplaintRef.current = initialComplaint;
  const active = initialComplaint || lastComplaintRef.current;

  const {
    locale,
    complaint,
    messages,
    isFinal,
    loading,
    error,
    body,
    setBody,
    images,
    setImages,
    sending,
    sendError,
    send,
    closing,
    close,
    endRef,
  } = useComplaintDetailData({ id: active?.id, enabled: open, onUpdated });

  const displaySubject = complaint?.subject || active?.subject || t("cmp_detail_title", "รายละเอียดเรื่องที่แจ้ง");
  const displayCode = complaint?.code || active?.code || "";
  const displayStatus = complaint?.status || active?.status || "";

  return (
    <ProfileModal
      open={open}
      onClose={onClose}
      size="lg"
      title={displaySubject}
      subtitle={
        displayCode || displayStatus ? (
          <span className="mt-0.5 flex flex-wrap items-center gap-2">
            {displayCode ? <span className="font-mono text-xs text-ink-500">{displayCode}</span> : null}
            {displayStatus ? <Badge tone={statusTone(displayStatus)}>{statusLabel(t, displayStatus)}</Badge> : null}
          </span>
        ) : null
      }
    >
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-card" />
          <Skeleton className="h-44 w-full rounded-card" />
        </div>
      ) : error || !complaint ? (
        <EmptyState
          title={t("cmp_notfound", "ไม่พบเรื่องนี้")}
          description={error && error !== "notfound" ? error : t("cmp_notfound_desc", "เรื่องนี้อาจถูกลบหรือไม่ใช่ของบัญชีนี้")}
        />
      ) : (
        <div className="space-y-4">
          <ComplaintDetailBody
            complaint={complaint}
            messages={messages}
            locale={locale}
            isFinal={isFinal}
            body={body}
            setBody={setBody}
            images={images}
            setImages={setImages}
            sending={sending}
            sendError={sendError}
            send={send}
            closing={closing}
            close={close}
            endRef={endRef}
            isModal
            onCreateNew={onCreateNew}
          />
        </div>
      )}
    </ProfileModal>
  );
}
