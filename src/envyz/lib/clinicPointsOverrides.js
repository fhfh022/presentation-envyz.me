// clinicPointsOverrides.js — บันทึกการใช้แต้มสะสมของคลินิกแทนเงินสดฝั่ง client
// เพื่อให้อัปเดตยอดแต้มคงเหลือและประวัติการใช้แต้มของคลินิกนั้นได้ทันทีหลังชำระเงินสำเร็จ
import { getToken } from "./auth";

export const CLINIC_POINTS_USED_KEY = "envyz_clinic_points_used";
export const POINTS_EVENT = "envyz:points-updated";

function currentUserKey() {
  try {
    const token = getToken();
    if (!token) return "anon";
    const parts = token.split(".");
    if (parts.length >= 2) {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
      return String(payload.sub || payload.user_id || payload.id || payload.co_id || token.slice(-16));
    }
    return token.slice(-16);
  } catch {
    return "default";
  }
}

function readAll() {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(CLINIC_POINTS_USED_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

function writeAll(all) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CLINIC_POINTS_USED_KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

export function getShopUsedPointsRecords(shopId) {
  if (!shopId || typeof window === "undefined") return [];
  const all = readAll();
  const uKey = currentUserKey();
  return all?.[uKey]?.[String(shopId)] || [];
}

export function getShopUsedPointsTotal(shopId) {
  return getShopUsedPointsRecords(shopId).reduce((sum, r) => sum + (Number(r.points) || 0), 0);
}

export function getAllShopsUsedPointsTotal() {
  if (typeof window === "undefined") return 0;
  const all = readAll();
  const byShop = all?.[currentUserKey()] || {};
  return Object.values(byShop).reduce(
    (acc, list) => acc + (Array.isArray(list) ? list.reduce((s, r) => s + (Number(r.points) || 0), 0) : 0),
    0
  );
}

export function recordClinicPointsUsage({ shopId, points, discount, refno, comment, orderMeta }) {
  const pts = Math.floor(Number(points) || 0);
  if (!shopId || pts <= 0 || typeof window === "undefined") return null;
  const all = readAll();
  const uKey = currentUserKey();
  const sKey = String(shopId);
  if (!all[uKey]) all[uKey] = {};
  const list = Array.isArray(all[uKey][sKey]) ? [...all[uKey][sKey]] : [];
  if (refno && list.some((r) => r.refno === refno)) {
    const idx = list.findIndex((r) => r.refno === refno);
    if (orderMeta && idx >= 0) {
      list[idx] = { ...list[idx], orderMeta: { ...(list[idx].orderMeta || {}), ...orderMeta } };
      all[uKey][sKey] = list;
      writeAll(all);
    }
    return list[idx];
  }
  const entry = {
    id: `local-pt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    shop_id: Number(shopId),
    points: pts,
    discount: Number(discount) || 0,
    refno: refno || "",
    comment: comment || "ใช้แต้มเป็นส่วนลด",
    created_at: new Date().toISOString(),
    ...(orderMeta ? { orderMeta } : {}),
  };
  list.unshift(entry);
  all[uKey][sKey] = list;
  writeAll(all);
  window.dispatchEvent(new CustomEvent(POINTS_EVENT, { detail: { shopId: Number(shopId), entry } }));
  return entry;
}

function getAllUserPointsRecords() {
  if (typeof window === "undefined") return [];
  const all = readAll();
  const byShop = all?.[currentUserKey()] || {};
  const records = [];
  for (const [shopId, list] of Object.entries(byShop)) {
    if (!Array.isArray(list)) continue;
    for (const r of list) {
      records.push({ ...r, shop_id: Number(r.shop_id || shopId) });
    }
  }
  return records.sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
}

function extractServiceNameFromComment(comment) {
  const m = String(comment || "").match(/\(([^()]+)\)\s*$/);
  return m ? m[1].trim() : "";
}

function buildBookingFromPointsRecord(r, shopNameFallback = "") {
  const meta = r.orderMeta || {};
  const discount = Number(meta.points_discount ?? r.discount) || 0;
  const pointsUsed = Number(meta.points_used ?? r.points) || 0;
  const origAmount = Number(meta.original_amount ?? discount) || discount;
  const netAmount = meta.amount != null ? Number(meta.amount) : Math.max(0, origAmount - discount);
  const orderType = meta.order_type || "booking";
  const isCart = orderType === "cart";
  const datetime = meta.datetime || r.created_at || new Date().toISOString();
  const serviceName =
    meta.service_name ||
    extractServiceNameFromComment(r.comment) ||
    "บริการคลินิก";

  return {
    refno: r.refno || meta.refno || r.id,
    order_type: orderType,
    shop_id: Number(meta.shop_id || r.shop_id) || 0,
    shop_name: meta.shop_name || shopNameFallback || "คลินิก",
    service_id: meta.service_id || undefined,
    product_online_id: meta.product_online_id || 0,
    service_name: serviceName,
    items: meta.items || undefined,
    datetime,
    created_at: meta.created_at || r.created_at || datetime,
    doctor_name: meta.doctor_name || "",
    amount: netAmount,
    original_amount: origAmount,
    points_used: pointsUsed,
    points_discount: discount,
    order_status: "paid",
    status: "paid",
    payment_method: meta.payment_method || (netAmount <= 0 ? "points" : "wallet"),
    appointment_id: isCart ? meta.appointment_id ?? null : meta.appointment_id ?? (r.refno || r.id),
    ap_status_id: isCart ? meta.ap_status_id ?? 0 : meta.ap_status_id ?? 2,
    ap_confirm: meta.ap_confirm ?? 0,
  };
}

export function applyPointsOverridesToBookings(rows) {
  const baseRows = Array.isArray(rows) ? [...rows] : [];
  const records = getAllUserPointsRecords();
  if (records.length === 0) return baseRows;

  const shopNameMap = {};
  for (const b of baseRows) {
    if (b?.shop_id && b?.shop_name && !shopNameMap[b.shop_id]) {
      shopNameMap[b.shop_id] = b.shop_name;
    }
  }

  const byRefno = new Map();
  for (const r of records) {
    if (r.refno) byRefno.set(r.refno, r);
  }

  const matchedRefnos = new Set();
  const updatedRows = baseRows.map((b) => {
    const r = b?.refno ? byRefno.get(b.refno) : null;
    if (!r) return b;
    matchedRefnos.add(b.refno);
    const meta = r.orderMeta || {};
    const discount = Number(meta.points_discount ?? r.discount) || 0;
    const pointsUsed = Number(meta.points_used ?? r.points) || 0;
    const origAmount = Number(meta.original_amount ?? b.amount ?? discount) || 0;
    const netAmount = meta.amount != null ? Number(meta.amount) : Math.max(0, origAmount - discount);
    const paidByPoints = netAmount <= 0 || meta.order_status === "paid" || meta.status === "paid";

    return {
      ...b,
      ...(meta.service_name && !b.service_name ? { service_name: meta.service_name } : {}),
      ...(meta.datetime && !b.datetime ? { datetime: meta.datetime } : {}),
      ...(meta.doctor_name && !b.doctor_name ? { doctor_name: meta.doctor_name } : {}),
      amount: netAmount,
      original_amount: origAmount,
      points_used: pointsUsed,
      points_discount: discount,
      ...(paidByPoints
        ? {
            order_status: "paid",
            status: "paid",
            payment_method: meta.payment_method || (netAmount <= 0 ? "points" : b.payment_method),
            appointment_id:
              (meta.order_type || b.order_type) === "cart"
                ? b.appointment_id
                : b.appointment_id || meta.appointment_id || b.refno,
            ap_status_id: b.ap_status_id || meta.ap_status_id || 2,
          }
        : {}),
    };
  });

  const syntheticRows = [];
  for (const r of records) {
    const ref = r.refno || r.id;
    if (matchedRefnos.has(ref)) continue;
    if (String(ref).startsWith("PT-") || r.orderMeta) {
      syntheticRows.push(buildBookingFromPointsRecord(r, shopNameMap[r.shop_id] || ""));
      matchedRefnos.add(ref);
    }
  }

  return [...syntheticRows, ...updatedRows];
}

export async function applyPointsOverridesToOrderStatus(refno, fetchOrderFn) {
  const records = getAllUserPointsRecords();
  const r = records.find((item) => (item.refno || item.id) === refno);

  if (r && String(refno).startsWith("PT-")) {
    const synth = buildBookingFromPointsRecord(r);
    return {
      ...synth,
      clinic_shop_id: synth.shop_id,
      status: "paid",
      order_status: "paid",
    };
  }

  try {
    const order = await fetchOrderFn();
    if (!r || !order) return order;
    const synth = buildBookingFromPointsRecord(r, order.shop_name || "");
    const paidByPoints = synth.amount <= 0 || r.orderMeta?.status === "paid";
    return {
      ...order,
      amount: synth.amount,
      original_amount: synth.original_amount,
      points_used: synth.points_used,
      points_discount: synth.points_discount,
      ...(synth.items && !order.items ? { items: synth.items } : {}),
      ...(synth.service_name && !order.service_name ? { service_name: synth.service_name } : {}),
      ...(paidByPoints
        ? {
            status: "paid",
            order_status: "paid",
            payment_method: synth.payment_method,
            failure_reason: null,
            booking_failed: false,
            appointment_id: order.appointment_id ?? synth.appointment_id,
          }
        : {}),
    };
  } catch (err) {
    if (r) {
      const synth = buildBookingFromPointsRecord(r);
      return {
        ...synth,
        clinic_shop_id: synth.shop_id,
        status: "paid",
        order_status: "paid",
      };
    }
    throw err;
  }
}

export function applyPointsOverridesToPointsData(shopId, data) {
  if (!data) return data;
  const records = getShopUsedPointsRecords(shopId);
  const serverHistory = Array.isArray(data.history) ? data.history : [];
  const pendingRecords = records.filter(
    (r) => !r.refno || !serverHistory.some((h) => h.rec_code === r.refno && Number(h.amount) < 0)
  );
  const usedTotal = pendingRecords.reduce((s, r) => s + (Number(r.points) || 0), 0);
  const rawBalance = Number(data.point_balance) || 0;
  const pointBalance = Math.max(0, rawBalance - usedTotal);

  let running = rawBalance;
  const localHistory = [...pendingRecords]
    .reverse()
    .map((r) => {
      running = Math.max(0, running - (Number(r.points) || 0));
      return {
        id: r.id,
        amount: -(Number(r.points) || 0),
        total: running,
        comment: r.comment || "ใช้แต้มเป็นส่วนลด",
        rec_code: r.refno || "",
        created_at: r.created_at,
      };
    })
    .reverse();

  const useRate = Number(data.use_rate) > 0 ? Number(data.use_rate) : rawBalance > 0 ? 1 : 0;

  return {
    ...data,
    point_balance: pointBalance,
    use_rate: useRate,
    history: [...localHistory, ...serverHistory],
  };
}

export function applyPointsOverridesToClinics(list) {
  if (!Array.isArray(list)) return list;
  return list.map((c) => {
    const used = getShopUsedPointsTotal(c.shop_id);
    if (!used) return c;
    return {
      ...c,
      point: Math.max(0, (Number(c.point) || 0) - used),
    };
  });
}

export function applyPointsOverridesToMembership(m) {
  if (!m) return m;
  const used = getAllShopsUsedPointsTotal();
  if (!used) return m;
  const next = { ...m };
  if (next.total_points != null) next.total_points = Math.max(0, (Number(next.total_points) || 0) - used);
  if (next.points != null) next.points = Math.max(0, (Number(next.points) || 0) - used);
  return next;
}
