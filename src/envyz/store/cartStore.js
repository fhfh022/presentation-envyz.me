// cartStore.js — ตะกร้าสินค้าฝั่ง server ของ envyz/api เท่านั้น (2026-10-12)
//
// สัญญาที่กลุ่มอื่นใช้ (ห้ามเปลี่ยนชื่อ):
//   { cart, items, count, loading, error, fetchCart(), addItem(productOnlineId, qty = 1),
//     updateQty(itemId, qty), removeItem(itemId), clear(cartId?) }
// - cart  = array ของตะกร้า 1 ใบต่อคลินิก ตามที่ GET /cart ตอบ: [{id, clinic_shop_id, items:[CartItem]}]
// - items = รายการทั้งหมดแบน ๆ (เพิ่ม clinic_shop_id ให้แต่ละแถว)
// - count = จำนวนรายการ (บรรทัด) ในตะกร้าทุกคลินิก — ใช้เป็น badge
// - shopNames = { [clinic_shop_id]: shop_name } (ตะกร้าไม่ส่งชื่อร้านมา ต้องอ่านจาก /envyz/shops)
// guest (ไม่มี token, 2026-10-12): ตะกร้าเก็บในเครื่อง (lib/guestStore) รูปทรงเดียวกับของ server
//   cart id = "g<clinic_shop_id>" · item id = "g<product_online_id>" · `guest: true` ให้หน้าเว็บรู้ว่าต้องล็อกอินก่อนชำระ
//   ล็อกอินแล้ว (event "envyz:auth") รวมเข้าตะกร้าบัญชีผ่าน POST /cart/items แล้วล้างของในเครื่อง
import { create } from "zustand";
import api from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";
import { getGuestCart, addGuestCartItem, setGuestCartQty, removeGuestCartItems, clearGuestCart } from "@/lib/guestStore";
import { touchCartActivity, ensureCartActivity, clearCartActivity } from "@/lib/cartRecovery";
import {
  applyMockCartItemFields,
  getQaMockSecondClinicCart,
  isQaMockCartItemId,
  isQaMockCartId,
  updateQaMockCartQty,
  removeQaMockCart,
  QA_MOCK_SECOND_SHOP_ID,
  QA_MOCK_SECOND_SHOP_NAME,
} from "@/lib/qaMock";

const isGuestId = (id) => typeof id === "string" && id.startsWith("g");

function enrichCartItem(it, clinicShopId) {
  const row = applyMockCartItemFields(it);
  const price = Number(row.price_snapshot ?? row.price ?? 0);
  const rawOriginal = Number(row.original_price_snapshot ?? row.original_price ?? row.regular_price ?? row.compare_at_price ?? 0);
  const originalPrice = rawOriginal > price && price > 0 ? rawOriginal : undefined;
  const rawPct = Number(row.discount_percent ?? 0);
  const discountPercent =
    rawPct > 0
      ? Math.round(rawPct)
      : originalPrice
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : undefined;
  return {
    ...row,
    clinic_shop_id: clinicShopId,
    original_price_snapshot: originalPrice,
    discount_percent: discountPercent,
    promo_label: row.promo_label || undefined,
  };
}

// ตะกร้าในเครื่อง → รูปทรงเดียวกับ GET /cart (ราคา/ชื่อจาก catalog สด · รายการที่หลุด catalog ตัดทิ้ง)
async function buildGuestCarts() {
  const rows = getGuestCart();
  if (rows.length === 0) return { carts: [], names: {} };
  const data = await api.guestLookup(rows.map((r) => r.product_online_id));
  const byPid = new Map((data?.services || []).map((s) => [Number(s.product_online_id), s]));
  const gone = rows.filter((r) => !byPid.has(r.product_online_id)).map((r) => r.product_online_id);
  if (gone.length) removeGuestCartItems(gone);
  const carts = new Map();
  const names = {};
  rows.forEach((r) => {
    const s = byPid.get(r.product_online_id);
    if (!s) return;
    const shopId = Number(s.clinic_shop_id) || 0;
    names[shopId] = s.shop_name;
    if (!carts.has(shopId)) carts.set(shopId, { id: `g${shopId}`, clinic_shop_id: shopId, guest: true, items: [] });
    carts.get(shopId).items.push({
      id: `g${r.product_online_id}`,
      product_online_id: r.product_online_id,
      name_snapshot: s.name,
      price_snapshot: Number(s.price) || 0,
      original_price_snapshot: Number(s.original_price ?? s.regular_price ?? s.compare_at_price ?? 0) || undefined,
      discount_percent: Number(s.discount_percent ?? 0) || undefined,
      promo_label: s.promo_label || undefined,
      unit_snapshot: s.unit || "",
      image_snapshot: s.image || "",
      qty: r.qty,
      pdo_type_id: s.pdo_type_id,
    });
  });
  return { carts: [...carts.values()], names };
}

// รวมตะกร้าในเครื่องเข้าบัญชี (ครั้งเดียวต่อการล็อกอิน) — รายการที่เพิ่มไม่ได้ (ปิดขาย/หลุด catalog) ข้ามไป
let mergePromise = null;
export function mergeGuestCart() {
  if (!mergePromise) {
    mergePromise = (async () => {
      // ลบออกจากเครื่องทีละรายการ "ก่อน" ยิงรายการถัดไป (2026-10-12) — เดิมล้างทีเดียวตอนจบ ถ้าหน้าเปลี่ยน
      // (redirect หลังล็อกอิน) กลางทาง ของที่ส่งไปแล้วยังค้างในเครื่อง → หน้าถัดไปรวมซ้ำ server บวกจำนวนเพิ่ม = จำนวนเบิ้ล
      // ลบก่อนยิง: หน้าเปลี่ยนกลางคำขอ = เสียรายการนั้นไป 1 รายการ (ดีกว่าเก็บเงินเกิน)
      const rows = getGuestCart();
      for (const r of rows) {
        removeGuestCartItems([r.product_online_id]);
        try {
          await api.addCartItem({ product_online_id: r.product_online_id, qty: r.qty });
        } catch {
          /* ปิดขาย/หลุด catalog — ข้าม */
        }
      }
    })().finally(() => {
      mergePromise = null;
    });
  }
  return mergePromise;
}

function summarize(carts) {
  const base = (Array.isArray(carts) ? carts : []).filter((c) => !isQaMockCartId(c?.id));
  const mockCart = getQaMockSecondClinicCart();
  const combined = mockCart && !base.some((c) => Number(c.clinic_shop_id) === QA_MOCK_SECOND_SHOP_ID)
    ? [...base, mockCart]
    : base;
  const list = combined.map((c) => ({
    ...c,
    items: (c.items || []).map((it) => enrichCartItem(it, c.clinic_shop_id)),
  }));
  const items = list.flatMap((c) => c.items);
  return { cart: list, items, count: items.length };
}

let shopNamesPromise = null;
let fetchCartInflight = null;
// cartSeq — ใช้เฉพาะคำตอบของคำขอล่าสุด (2026-10-12): กด +/- ติดกันหลายรายการ คำตอบเก่าที่มาช้าเคยทับยอดใหม่
let cartSeq = 0;
const nextSeq = () => ++cartSeq;
const isLatest = (seq) => seq === cartSeq;

const useCartStore = create((set, get) => ({
  cart: [],
  items: [],
  count: 0,
  shopNames: { [QA_MOCK_SECOND_SHOP_ID]: QA_MOCK_SECOND_SHOP_NAME },
  loading: false,
  error: null,

  // โหลดชื่อร้านครั้งเดียวต่อหน้า (ไม่ critical — ล้มก็แสดง "คลินิก #id")
  loadShopNames: () => {
    if (!shopNamesPromise) {
      shopNamesPromise = api
        .browseShops({ per_page: 100 })
        .then((data) => {
          const map = { [QA_MOCK_SECOND_SHOP_ID]: QA_MOCK_SECOND_SHOP_NAME };
          (data?.result_data || []).forEach((s) => {
            map[s.clinic_shop_id] = s.shop_name;
          });
          set((st) => ({ shopNames: { ...st.shopNames, ...map } }));
          return map;
        })
        .catch(() => {
          shopNamesPromise = null;
          return {};
        });
    }
    return shopNamesPromise;
  },

  // single-flight (2026-10-12): CartDropdown + BottomNav เรียกพร้อมกันทุกหน้า → ใช้คำขอเดียวร่วมกัน
  fetchCart: () => {
    if (!fetchCartInflight) {
      fetchCartInflight = get()
        ._fetchCart()
        .finally(() => {
          fetchCartInflight = null;
        });
    }
    return fetchCartInflight;
  },

  _fetchCart: async () => {
    if (!isLoggedIn()) {
      const seq = nextSeq();
      try {
        const { carts, names } = await buildGuestCarts();
        const summary = summarize(carts);
        if (summary.count > 0) ensureCartActivity();
        else clearCartActivity();
        if (isLatest(seq)) set((st) => ({ ...summary, shopNames: { ...st.shopNames, ...names }, loading: false, error: null }));
        return carts;
      } catch (err) {
        set({ ...summarize([]), loading: false, error: err.message });
        return [];
      }
    }
    set({ loading: true, error: null });
    get().loadShopNames();
    try {
      if (getGuestCart().length) await mergeGuestCart();
      const seq = nextSeq();
      const carts = await api.getCart();
      const summary = summarize(carts);
      if (summary.count > 0) ensureCartActivity();
      else clearCartActivity();
      if (isLatest(seq)) set({ ...summary, loading: false });
      else set({ loading: false });
      return carts || [];
    } catch (err) {
      set({ loading: false, error: err.message });
      return get().cart;
    }
  },

  addItem: async (productOnlineId, qty = 1) => {
    if (!isLoggedIn()) {
      addGuestCartItem(productOnlineId, qty);
      touchCartActivity();
      return get()._fetchCart(); // หลังแก้ของในเครื่อง ต้องอ่านใหม่ ไม่ใช้คำขอที่ค้างอยู่
    }
    const seq = nextSeq();
    const carts = await api.addCartItem({ product_online_id: Number(productOnlineId), qty: Number(qty) || 1 });
    touchCartActivity();
    if (isLatest(seq)) set({ ...summarize(carts), error: null });
    return carts;
  },

  updateQty: async (itemId, qty) => {
    if (qty <= 0) return get().removeItem(itemId);
    if (isQaMockCartItemId(itemId)) {
      updateQaMockCartQty(qty);
      touchCartActivity();
      set({ ...summarize(get().cart), error: null });
      return get().cart;
    }
    if (isGuestId(itemId)) {
      setGuestCartQty(itemId.slice(1), qty);
      touchCartActivity();
      return get()._fetchCart(); // หลังแก้ของในเครื่อง ต้องอ่านใหม่ ไม่ใช้คำขอที่ค้างอยู่
    }
    try {
      const seq = nextSeq();
      const carts = await api.updateCartItem(itemId, { qty });
      touchCartActivity();
      if (isLatest(seq)) set({ ...summarize(carts), error: null });
      return carts;
    } catch (err) {
      set({ error: err.message });
      throw err;
    }
  },

  removeItem: async (itemId) => {
    if (isQaMockCartItemId(itemId)) {
      removeQaMockCart();
      const summary = summarize(get().cart);
      if (summary.count > 0) touchCartActivity();
      else clearCartActivity();
      set({ ...summary, error: null });
      return get().cart;
    }
    if (isGuestId(itemId)) {
      removeGuestCartItems([itemId.slice(1)]);
      return get()._fetchCart(); // หลังแก้ของในเครื่อง ต้องอ่านใหม่ ไม่ใช้คำขอที่ค้างอยู่
    }
    try {
      const seq = nextSeq();
      const carts = await api.deleteCartItem(itemId);
      const summary = summarize(carts);
      if (summary.count > 0) touchCartActivity();
      else clearCartActivity();
      if (isLatest(seq)) set({ ...summary, error: null });
      return carts;
    } catch (err) {
      set({ error: err.message });
      throw err;
    }
  },

  // clear(cartId) = ล้างตะกร้าของคลินิกนั้น · clear() = ล้างทุกตะกร้า
  clear: async (cartId) => {
    if (cartId && isQaMockCartId(cartId)) {
      removeQaMockCart();
      const summary = summarize(get().cart);
      if (summary.count > 0) touchCartActivity();
      else clearCartActivity();
      set({ ...summary, error: null });
      return get().cart;
    }
    if (!cartId) removeQaMockCart();
    if (!isLoggedIn()) {
      const drop = get()
        .cart.filter((c) => !isQaMockCartId(c.id) && (!cartId || c.id === cartId))
        .flatMap((c) => c.items.map((it) => it.product_online_id));
      removeGuestCartItems(drop);
      return get()._fetchCart(); // หลังแก้ของในเครื่อง ต้องอ่านใหม่ ไม่ใช้คำขอที่ค้างอยู่
    }
    const ids = (cartId ? [cartId] : get().cart.map((c) => c.id)).filter((id) => !isQaMockCartId(id));
    const seq = nextSeq();
    try {
      let carts = get().cart;
      for (const id of ids) {
        carts = await api.clearCart(id);
      }
      const summary = summarize(carts);
      if (summary.count > 0) touchCartActivity();
      else clearCartActivity();
      if (isLatest(seq)) set({ ...summary, error: null });
      return carts;
    } catch (err) {
      set({ error: err.message });
      throw err;
    }
  },
}));

export default useCartStore;
