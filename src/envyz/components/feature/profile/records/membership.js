// ระดับสมาชิก ENVYZ — คำนวณจากยอดซื้อที่ชำระสำเร็จผ่าน ENVYZ (GET /profile/membership)
export const LEVEL_KEY = { silver: "Silver", gold: "Gold", platinum: "Platinum", diamond: "Diamond" };

export const levelName = (level) => LEVEL_KEY[level] || "Silver";

// % ความคืบหน้าจากขั้นปัจจุบันไปขั้นถัดไป (ระดับสูงสุด = 100)
export function levelProgress(m) {
  if (!m) return 0;
  if (!m.next_level || !m.next_level_at) return 100;
  const current = (m.levels || []).find((l) => l.level === m.level)?.min_paid || 0;
  const span = m.next_level_at - current;
  if (span <= 0) return 100;
  return Math.max(0, Math.min(100, ((m.paid_total - current) / span) * 100));
}
