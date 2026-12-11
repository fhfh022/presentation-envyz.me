// Sandbox API Shim for Present-Envyz.me — zero external HTTP calls, 100% backed by real qaMockData.js & qaMock.js
import { pickLang } from "./format.js";
import {
  QA_MOCK_CLINICS,
  QA_MOCK_SERVICES,
  QA_MOCK_PUBLIC_REVIEWS,
  QA_MOCK_ELIGIBLE_REVIEWS,
  QA_MOCK_LAB_ITEMS,
  QA_MOCK_MED_CERTS,
} from "./qaMockData.js";
import {
  applyQaMockMembership,
  mergeQaMockClinics,
  getQaMockLabResults,
  getQaMockMedicalCerts,
  getQaMockServiceDetail,
  getQaMockShopDetail,
  createQaMockReview,
  updateQaMockReview,
  deleteQaMockReview,
  mergeQaMockServiceReviews,
  getQaMockTier,
} from "./qaMock.js";
import { applySocialOverridesToProfile, writeSocialOverride } from "./socialOverrides.js";
import { mergePaymentMethods, saveUserCard, deleteUserCard, setDefaultUserCard } from "./savedCardsOverrides.js";
import { readFamilyOverrides, writeFamilyOverride, removeFamilyOverride } from "./familyOverrides.js";

export const API_URL = "https://sandbox.envyz.me";

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
    this.code = data?.code;
  }
}

export function toQuery(params = {}) {
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "");
  if (entries.length === 0) return "";
  return "?" + entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join("&");
}

let sandboxProfile = {
  co_id: 101,
  co_prefix: "นาย",
  co_fname: "ทดสอบ",
  co_lname: "บอสดท",
  co_tel: "0935558379",
  co_email: "demo.intern@envyz.me",
  co_citizen_id: "1100800123456",
  has_password: true,
  is_kyc: true,
  social: { google: true, facebook: false, apple: false, line: true },
};

let sandboxWallet = {
  balance: 2500,
  min_topup: 100,
  max_topup: 50000,
  transactions: [
    {
      id: 901,
      txn_type: "topup",
      amount: 2000,
      balance_after: 2500,
      refno: "TOP-20261201-01",
      note: "เติมเงินผ่าน PromptPay QR",
      created_at: "2026-12-01T10:15:00Z",
    },
    {
      id: 900,
      txn_type: "payment",
      amount: -950,
      balance_after: 500,
      refno: "ORD-20261128-04",
      note: "ชำระค่าบริการวัคซีนไข้หวัดใหญ่",
      created_at: "2026-11-28T14:20:00Z",
    },
  ],
};

let sandboxCarts = [
  {
    id: "cart_999002",
    clinic_shop_id: 999002,
    items: [
      {
        id: "ci_1",
        product_online_id: 999101,
        name_snapshot: "โปรแกรมตรวจสุขภาพประจำปี 14 รายการ + วิตามินรวม",
        price_snapshot: 2990,
        original_price_snapshot: 4200,
        discount_percent: 29,
        promo_label: "Top Deal",
        unit_snapshot: "ชุด",
        image_snapshot: "/images/home-banner-01.webp",
        qty: 1,
        pdo_type_id: 1,
      },
      {
        id: "ci_2",
        product_online_id: 999103,
        name_snapshot: "คอร์ส Ultraformer III ยกกระชับกรอบหน้า 300 ช็อต",
        price_snapshot: 6900,
        original_price_snapshot: 9900,
        discount_percent: 30,
        promo_label: "Flash",
        unit_snapshot: "ครั้ง",
        image_snapshot: "/images/home-banner-02.webp",
        qty: 1,
        pdo_type_id: 2,
      },
    ],
  },
];

let sandboxFavorites = [
  ...QA_MOCK_SERVICES.slice(0, 2).map((s) => ({
    target_type: "service",
    target_id: s.product_online_id,
    service: s,
  })),
];

let sandboxNotifications = [
  {
    id: 501,
    is_read: false,
    category: "appointment",
    title: "ยืนยันนัดหมายสำเร็จ · #ENV-9042",
    title_en: "Appointment Confirmed · #ENV-9042",
    body: "Envyz Wellness Clinic ได้รับนัดหมายตรวจสุขภาพของคุณแล้ว กรุณามาถึงก่อนเวลา 15 นาที",
    body_en: "Envyz Wellness Clinic confirmed your checkup booking. Please arrive 15 mins early.",
    link: "/profile/appointment",
    created_at: "2026-12-10T09:30:00Z",
  },
  {
    id: 502,
    is_read: false,
    category: "order",
    title: "คุณได้รับแต้มสะสมคลินิก +150 แต้ม",
    title_en: "You earned +150 clinic points",
    body: "สะสมแต้มเพิ่มจากรายการ #ORD-20261201 สามารถใช้เป็นส่วนลดครั้งถัดไปได้",
    body_en: "Earned from order #ORD-20261201. Redeemable on your next booking.",
    link: "/profile/envyzmember",
    created_at: "2026-12-09T14:10:00Z",
  },
];

const SANDBOX_GROUPS = [
  { id: 1, name: "ตรวจสุขภาพ / วัคซีน", name_en: "Health checkup & vaccines", count: 6 },
  { id: 4, name: "ตรวจแล็บ / ภูมิแพ้ / วิตามิน", name_en: "Lab, allergy & vitamins", count: 4 },
  { id: 5, name: "ปรับรูปหน้า / ฟิลเลอร์", name_en: "Facial contouring & fillers", count: 5 },
  { id: 6, name: "โบท็อกซ์ / ยกกระชับ HIFU", name_en: "Botox & HIFU lifting", count: 5 },
  { id: 8, name: "เลเซอร์ผิวใส / รักษาสิว", name_en: "Skin laser & acne care", count: 6 },
  { id: 14, name: "กายภาพบำบัด / ออฟฟิศซินโดรม", name_en: "Physio & office syndrome", count: 4 },
  { id: 16, name: "ดริปวิตามิน / เวลเนส", name_en: "Vitamin drip & wellness", count: 4 },
  { id: 17, name: "ทันตกรรม / ฟอกสีฟัน", name_en: "Dental & whitening", count: 4 },
];

const SANDBOX_CATEGORIES = [
  { id: 101, name: "ตรวจสุขภาพประจำปี", name_en: "Annual Health Checkup", group_id: 1 },
  { id: 102, name: "ยกกระชับและปรับรูปหน้า", name_en: "Lifting & Contouring", group_id: 6 },
  { id: 103, name: "เลเซอร์ผิวพรรณ", name_en: "Skin Laser", group_id: 8 },
  { id: 104, name: "ทันตกรรมความงาม", name_en: "Cosmetic Dental", group_id: 17 },
];

const SANDBOX_PROVINCES = [
  { province: "กรุงเทพมหานคร", count: 6 },
  { province: "ขอนแก่น", count: 1 },
  { province: "เชียงใหม่", count: 1 },
  { province: "นนทบุรี", count: 1 },
  { province: "ภูเก็ต", count: 1 },
  { province: "ชลบุรี", count: 1 },
];

function filterServices(params = {}) {
  let list = [...QA_MOCK_SERVICES];
  const q = String(params.search || params.q || "").trim().toLowerCase();
  if (q) {
    list = list.filter((s) =>
      `${s.name} ${s.name_en} ${s.shop_name} ${s.group_name}`.toLowerCase().includes(q)
    );
  }
  if (params.shop_id) list = list.filter((s) => Number(s.clinic_shop_id) === Number(params.shop_id));
  if (params.group_id) list = list.filter((s) => Number(s.group_id) === Number(params.group_id));
  if (params.pdo_type_id) list = list.filter((s) => Number(s.pdo_type_id) === Number(params.pdo_type_id));
  if (params.province) list = list.filter((s) => s.shop_province === params.province);
  if (params.price_min != null && params.price_min !== "") list = list.filter((s) => Number(s.price) >= Number(params.price_min));
  if (params.price_max != null && params.price_max !== "") list = list.filter((s) => Number(s.price) <= Number(params.price_max));
  if (params.discount_min != null && Number(params.discount_min) > 0) {
    list = list.filter((s) => Number(s.discount_percent || 0) >= Number(params.discount_min));
  }
  if (params.sort === "price_asc") list.sort((a, b) => a.price - b.price);
  if (params.sort === "price_desc") list.sort((a, b) => b.price - a.price);
  if (params.sort === "rating") list.sort((a, b) => b.avg_rating - a.avg_rating);
  const perPage = Math.max(1, Number(params.per_page) || 16);
  const page = Math.max(0, Number(params.active_page) || 0);
  const slice = list.slice(page * perPage, (page + 1) * perPage);
  return {
    result_data: slice,
    count_of_page: Math.ceil(list.length / perPage),
    count_all: list.length,
  };
}

export const api = {
  // ---------- Auth ----------
  registerEnvyz: async () => ({ access_token: "sandbox_token" }),
  otponline: async () => ({ sent: true, expires_in: 300 }),
  loginEnvyz: async () => ({ access_token: "sandbox_token" }),
  loginGoogle: async () => ({ access_token: "sandbox_token" }),
  loginFacebook: async () => ({ access_token: "sandbox_token" }),
  loginApple: async () => ({ access_token: "sandbox_token" }),
  loginLine: async () => ({ access_token: "sandbox_token" }),
  passkeyLoginBegin: async () => ({ challenge_id: "ch_1", options: {} }),
  passkeyLoginFinish: async () => ({ access_token: "sandbox_token" }),
  forgotPassword: async () => ({ sent: true }),
  resetPassword: async () => ({ reset: true }),
  onlineSyncEnvy: async () => ({ synced: true }),
  onlineUnsyncEnvy: async () => ({ unsynced: true }),

  // ---------- Catalog ----------
  browseServices: async (params = {}) => filterServices(params),
  searchServices: async (search, params = {}) => filterServices({ search, ...params }),
  getServiceDetail: async (id) => getQaMockServiceDetail(id) || QA_MOCK_SERVICES[0],
  guestLookup: async (pids = []) => ({
    services: QA_MOCK_SERVICES.filter((s) => pids.includes(Number(s.product_online_id))),
    shops: QA_MOCK_CLINICS,
  }),
  browseShops: async (params = {}) => {
    let shops = [...QA_MOCK_CLINICS];
    if (params.province) shops = shops.filter((s) => s.shop_province === params.province);
    return { result_data: shops, count_of_page: 1, count_all: shops.length };
  },
  getShopDetail: async (shopId) => getQaMockShopDetail(shopId) || QA_MOCK_CLINICS[0],
  getShopServices: async (shopId, params = {}) => filterServices({ shop_id: shopId, ...params }),
  listCategories: async () => SANDBOX_CATEGORIES,
  listGroups: async () => SANDBOX_GROUPS,
  listProvinces: async () => SANDBOX_PROVINCES,
  getTierThresholds: async () => ({ bronze: 0, silver: 10000, gold: 50000 }),
  listLatestReviews: async () => ({
    reviews: QA_MOCK_PUBLIC_REVIEWS,
    total: QA_MOCK_PUBLIC_REVIEWS.length,
  }),
  listReviews: async (productOnlineId, params = {}) =>
    mergeQaMockServiceReviews(productOnlineId, { reviews: [], total: 0, avg_rating: 4.8, review_count: 12 }, params),
  getBookingAvailability: async (shopId, date) => {
    const d = date || new Date().toISOString().slice(0, 10);
    return {
      date: d,
      is_holiday: false,
      slots: [
        { datetime: `${d} 09:30:00` },
        { datetime: `${d} 10:30:00` },
        { datetime: `${d} 13:30:00` },
        { datetime: `${d} 15:00:00` },
        { datetime: `${d} 17:30:00` },
      ],
      doctors: [
        { user_id: 1, user_fullname: "นพ. ธีรภัทร วงศ์สุวรรณ", user_fullname_en: "Dr. Teerapat Wongsuwan" },
        { user_id: 2, user_fullname: "พญ. พิมพ์ชนก อรุณรุ่ง", user_fullname_en: "Dr. Pimchanok Arunrung" },
      ],
      no_doctor: false,
    };
  },

  // ---------- Cart / Order / Payment ----------
  getCart: async () => sandboxCarts,
  addCartItem: async (payload) => {
    const svc = QA_MOCK_SERVICES.find((s) => Number(s.product_online_id) === Number(payload?.product_online_id)) || QA_MOCK_SERVICES[0];
    const row = {
      id: `ci_${Date.now()}`,
      product_online_id: svc.product_online_id,
      name_snapshot: svc.name,
      price_snapshot: svc.price,
      original_price_snapshot: svc.original_price,
      discount_percent: svc.discount_percent,
      unit_snapshot: svc.unit || "ครั้ง",
      image_snapshot: svc.image,
      qty: payload?.qty || 1,
      pdo_type_id: svc.pdo_type_id || 2,
    };
    sandboxCarts[0].items.push(row);
    return row;
  },
  updateCartItem: async (itemId, payload) => {
    sandboxCarts = sandboxCarts.map((c) => ({
      ...c,
      items: c.items.map((it) => (String(it.id) === String(itemId) ? { ...it, qty: payload?.qty || it.qty } : it)),
    }));
    return { updated: true };
  },
  deleteCartItem: async (itemId) => {
    sandboxCarts = sandboxCarts
      .map((c) => ({ ...c, items: c.items.filter((it) => String(it.id) !== String(itemId)) }))
      .filter((c) => c.items.length > 0);
    return { deleted: true };
  },
  clearCart: async (cartId) => {
    sandboxCarts = sandboxCarts.filter((c) => String(c.id) !== String(cartId));
    return { cleared: true };
  },
  checkoutCart: async () => ({
    refno: `ORD-${Date.now()}`,
    status: "paid",
    payment_method: "points",
    message: "จำลองชำระเงินสำเร็จใน Slide Preview",
  }),
  confirmBooking: async () => ({ booking_id: 8801, status: "confirmed" }),
  createOrder: async () => ({ refno: `ORD-${Date.now()}`, status: "pending_payment" }),
  getOrderStatus: async (refno) => ({ refno, status: "paid" }),
  cancelOrder: async () => ({ status: "cancelled" }),
  checkoutPageUrl: (refno) => `#sandbox-checkout-${refno}`,

  // ---------- Wallet ----------
  getWallet: async () => sandboxWallet,
  walletTopup: async (amount) => ({
    refno: `TOP-${Date.now()}`,
    amount: Number(amount) || 500,
    qr_image_url: "/images/apsx_logo.png",
    status: "pending_payment",
    expires_at: new Date(Date.now() + 15 * 60000).toISOString(),
  }),
  payOrderWithWallet: async (refno) => ({ refno, status: "paid", wallet_balance: sandboxWallet.balance }),

  // ---------- Recommendations ----------
  getRecommendations: async (params = {}) => {
    const { result_data } = filterServices(params);
    return {
      items: result_data.map((s) => ({ ...s, reason_type: "popular", reason_label: "ยอดนิยม", reason_label_en: "Popular" })),
      personalized: true,
      location_source: "gps",
      province: "กรุงเทพมหานคร",
    };
  },
  getMyRecommendations: async (params = {}) => api.getRecommendations(params),
  trackInterest: async () => ({ tracked: true }),
  clearMyInterests: async () => ({ cleared: true }),

  // ---------- Affiliate ----------
  applyAffiliate: async () => ({ applied: true }),
  getMyAffiliate: async () => ({ affiliate: null, rate: 0.05, tiers: [], cap: 2000, confirm_days: 7 }),
  listAffiliateCommissions: async () => ({ items: [] }),
  withdrawAffiliate: async () => ({ withdrawn: true }),
  listAffiliateWithdrawals: async () => ({ items: [] }),
  convertAffiliate: async () => ({ balance: 0, wallet_balance: sandboxWallet.balance }),
  listAffiliateLedger: async () => ({ items: [] }),

  // ---------- Payment Methods ----------
  listPaymentMethods: async () => mergePaymentMethods([]),
  savePaymentMethod: async (cardInput) => saveUserCard(cardInput),
  setDefaultPaymentMethod: async (cardId) => setDefaultUserCard(cardId),
  deletePaymentMethod: async (cardId) => {
    deleteUserCard(cardId);
    return { deleted: true, id: cardId };
  },

  // ---------- Profile ----------
  getMyProfile: async () => applySocialOverridesToProfile(sandboxProfile),
  updateMyProfile: async (payload) => {
    sandboxProfile = { ...sandboxProfile, ...payload };
    return sandboxProfile;
  },
  logout: async () => ({ ok: true }),
  registerPushToken: async () => ({ ok: true }),
  unregisterPushToken: async () => ({ ok: true }),
  listSessions: async () => ({ current_sid: "sess_1", sessions: [{ id: "sess_1", device: "Chrome · Windows", current: true }] }),
  revokeSession: async () => ({ revoked: true }),
  revokeOtherSessions: async () => ({ revoked: true }),
  listPasskeys: async () => [],
  passkeyRegisterBegin: async () => ({ options: {} }),
  passkeyRegisterFinish: async () => ({ ok: true }),
  renamePasskey: async () => ({ ok: true }),
  deletePasskey: async () => ({ ok: true }),
  linkSocial: async (body) => {
    if (body?.provider) writeSocialOverride(body.provider, true);
    return { linked: true };
  },
  unlinkSocial: async (provider) => {
    writeSocialOverride(provider, false);
    return { unlinked: true };
  },
  changePassword: async () => ({ updated: true }),
  requestTelChangeOtp: async () => ({ sent: true, expires_in: 300 }),
  verifyTelChange: async (newTel) => {
    sandboxProfile = { ...sandboxProfile, co_tel: newTel };
    return sandboxProfile;
  },
  requestEmailChangeOtp: async () => ({ sent: true, expires_in: 300 }),
  verifyEmailChange: async (newEmail) => {
    sandboxProfile = { ...sandboxProfile, co_email: newEmail };
    return sandboxProfile;
  },
  getMyMembership: async () => {
    const tier = getQaMockTier();
    const base = {
      level: tier,
      total_spend: 20000,
      point: 2450,
      next_level: "platinum",
      next_spend: 50000,
      clinics: QA_MOCK_CLINICS.slice(0, 3),
    };
    return applyQaMockMembership(base);
  },
  getMyClinics: async () => mergeQaMockClinics(QA_MOCK_CLINICS.slice(0, 3)),
  getMyPoints: async (shopId) => {
    const clinic = QA_MOCK_CLINICS.find((c) => Number(c.shop_id) === Number(shopId)) || QA_MOCK_CLINICS[0];
    return {
      shop_id: clinic.shop_id,
      shop_name: clinic.shop_name,
      point: clinic.point ?? 1500,
      coin: clinic.coin ?? 2500,
      history: [],
    };
  },
  getMyCourses: async () => [
    { id: 1, name: "Ultraformer III ยกกระชับกรอบหน้า", remaining: 2, total: 3, unit: "ครั้ง" },
  ],
  getMyBookings: async () => [],
  getMyHealthInfo: async () => ({ weight: 64, height: 172, blood_type: "O", congenital_disease: "ไม่มี", drug_allergy: "ไม่มี" }),
  updateMyHealthInfo: async (p) => p,
  listMyAddresses: async () => [
    { id: 1, label: "บ้าน", recipient_name: "ทดสอบ บอสดท", tel: "0935558379", address: "99/1 สุขุมวิท 55", district: "วัฒนา", subdistrict: "คลองตันเหนือ", province: "กรุงเทพมหานคร", postcode: "10110", is_default: true },
  ],
  createMyAddress: async (p) => ({ id: Date.now(), ...p }),
  updateMyAddress: async (id, p) => ({ id, ...p }),
  deleteMyAddress: async () => ({ deleted: true }),
  setDefaultMyAddress: async () => ({ ok: true }),
  getMyLabResults: async (shopId) => getQaMockLabResults(shopId) || { items: QA_MOCK_LAB_ITEMS, total: QA_MOCK_LAB_ITEMS.length, page: 1, per_page: 20 },
  getMyXrayResults: async () => ({ items: [], total: 0, page: 1, per_page: 20 }),
  getMyMedicalCerts: async (shopId) => getQaMockMedicalCerts(shopId) || { items: QA_MOCK_MED_CERTS, total: QA_MOCK_MED_CERTS.length, page: 1, per_page: 20 },
  getMyReceipts: async () => ({ items: [], total: 0, page: 1, per_page: 20 }),
  getMyReceiptDetail: async () => ({}),
  getMyInvoices: async () => ({ items: [], total: 0, page: 1, per_page: 20 }),
  getMyServiceUsage: async () => ({ items: [], total: 0, page: 1, per_page: 20 }),

  // ---------- Family / Favorites / Notifications / Reviews ----------
  listFamilyMembers: async () => {
    const overrides = readFamilyOverrides();
    return [{ id: 1, member_name: "คุณแม่สมศรี บอสดท", relationship: "มารดา", verified: true, ...(overrides["1"] || {}) }];
  },
  addFamilyMember: async (p) => {
    writeFamilyOverride(2, p);
    return { id: 2, ...p };
  },
  updateFamilyMember: async (id, p) => {
    writeFamilyOverride(id, p);
    return { id, ...p };
  },
  deleteFamilyMember: async (id) => {
    removeFamilyOverride(id);
    return { deleted: true };
  },
  verifyFamilyMemberOtp: async () => ({ verified: true }),
  resendFamilyMemberOtp: async () => ({ sent: true }),
  listFavorites: async () => ({
    services: sandboxFavorites.filter((f) => f.target_type === "service").map((f) => f.service),
    shops: [],
  }),
  addFavorite: async (targetType, targetId) => {
    const svc = QA_MOCK_SERVICES.find((s) => Number(s.product_online_id) === Number(targetId)) || QA_MOCK_SERVICES[0];
    if (!sandboxFavorites.some((f) => Number(f.target_id) === Number(targetId))) {
      sandboxFavorites.push({ target_type: targetType, target_id: targetId, service: svc });
    }
    return { added: true };
  },
  removeFavorite: async (targetType, targetId) => {
    sandboxFavorites = sandboxFavorites.filter((f) => Number(f.target_id) !== Number(targetId));
    return { removed: true };
  },
  listNotifications: async () => ({
    notifications: sandboxNotifications,
    unread_count: sandboxNotifications.filter((n) => !n.is_read).length,
  }),
  markNotificationRead: async (id) => {
    sandboxNotifications = sandboxNotifications.map((n) => (Number(n.id) === Number(id) ? { ...n, is_read: true } : n));
    return { ok: true };
  },
  markAllNotificationsRead: async () => {
    sandboxNotifications = sandboxNotifications.map((n) => ({ ...n, is_read: true }));
    return { ok: true };
  },
  getNotificationPrefs: async () => ({
    order: true,
    appointment: true,
    wallet: true,
    affiliate: true,
    security: true,
    marketing: false,
    interest_reco: true,
  }),
  updateNotificationPrefs: async (changes) => ({
    order: true,
    appointment: true,
    wallet: true,
    affiliate: true,
    security: true,
    marketing: false,
    interest_reco: true,
    ...changes,
  }),
  getEligibleReviews: async () => QA_MOCK_ELIGIBLE_REVIEWS,
  getMyReviews: async () => QA_MOCK_PUBLIC_REVIEWS.slice(0, 2),
  createReview: async (p) => createQaMockReview(p),
  updateReview: async (id, p) => updateQaMockReview(id, p),
  deleteReview: async (id) => deleteQaMockReview(id),
  reportReview: async () => ({ reported: true }),
  getAccountDeletion: async () => ({ status: "none", can_delete: true, has_password: true, blockers: [] }),
  requestAccountDeletion: async () => ({ status: "scheduled" }),
  restoreAccount: async () => ({ restored: true }),
  createComplaint: async () => ({ id: 1, code: "CMP-1001" }),
  listComplaints: async () => ({ items: [] }),
  getComplaint: async () => ({ complaint: {}, messages: [] }),
  addComplaintMessage: async () => ({ ok: true }),
  closeComplaint: async () => ({ ok: true }),
  getComplaintFile: async () => ({ mime: "image/png", data: "" }),
};

export default api;
