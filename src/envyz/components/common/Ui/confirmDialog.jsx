// confirmDialog — กล่องยืนยันแบบ await ได้ ใช้แทน window.confirm (2026-10-12)
// if (!(await confirmDialog({ message, title, type: "warning" }))) return;
// เรนเดอร์ลง root ของตัวเองที่ <body> → เรียกได้จากทุก component ไม่ต้องวาง JSX เพิ่ม
import React from "react";
import { createRoot } from "react-dom/client";
import i18n from "i18next";
import "@/i18n/config";
import ModernAlertDialog from "./modernAlertDialog";

let current = null; // { root, el, resolve } — เปิดได้ทีละกล่อง

export default function confirmDialog({ message = "", title, type = "warning", confirmText, cancelText } = {}) {
  if (typeof document === "undefined") return Promise.resolve(false);
  if (current) close(false); // มีกล่องค้าง = ยกเลิกคำถามเดิม
  return new Promise((resolve) => {
    const el = document.createElement("div");
    document.body.appendChild(el);
    const root = createRoot(el);
    current = { root, el, resolve };
    root.render(
      <ModernAlertDialog
        isOpen
        type={type}
        title={title || i18n.t("confirm_title", "ยืนยันการทำรายการ")}
        message={message}
        confirmText={confirmText}
        cancelText={cancelText}
        typeButton="confirm"
        onClose={() => close(false)}
        onConfirm={() => close(true)}
      />
    );
  });
}

function close(value) {
  if (!current) return;
  const { root, el, resolve } = current;
  current = null;
  resolve(value);
  // ถอดหลังรอบ render ปัจจุบัน (กัน unmount ระหว่าง event handler ของตัวเอง)
  setTimeout(() => {
    root.unmount();
    el.remove();
  }, 0);
}
