// thaiAddress.js — โหลดและทำดัชนีข้อมูลจังหวัด/อำเภอ/ตำบล/รหัสไปรษณีย์ไทยแบบ lazy + cache (O(1) lookup)
// แหล่งข้อมูล: /data/thai-address.json (77 จังหวัด · 928 อำเภอ/เขต · 7,436 ตำบล/แขวง)

let cachedPromise = null;

function stripPrefix(value, re) {
  return String(value || "").trim().replace(re, "").trim();
}

export function normalizeProvinceName(v) {
  const s = stripPrefix(v, /^(จังหวัด|จ\.)\s*/);
  if (/^(กทม\.?|กรุงเทพฯ?)$/.test(s)) return "กรุงเทพมหานคร";
  return s;
}

export function normalizeAmphoeName(v) {
  return stripPrefix(v, /^(อำเภอ|อ\.|เขต)\s*/);
}

export function normalizeDistrictName(v) {
  return stripPrefix(v, /^(ตำบล|ต\.|แขวง)\s*/);
}

function buildIndex(raw) {
  const provinces = [];
  const provinceSet = new Set();
  const amphoesByProvince = new Map();
  const tambonsByKey = new Map();
  const byZipcode = new Map();
  const allAmphoes = [];
  const allTambons = [];

  if (!Array.isArray(raw)) {
    return { provinces, provinceSet, amphoesByProvince, tambonsByKey, byZipcode, allAmphoes, allTambons };
  }

  for (const [province, amphoeRows] of raw) {
    if (!province || !Array.isArray(amphoeRows)) continue;
    provinces.push(province);
    provinceSet.add(province);
    const amphoes = [];
    for (const [amphoe, tambonRows] of amphoeRows) {
      if (!amphoe || !Array.isArray(tambonRows)) continue;
      amphoes.push(amphoe);
      allAmphoes.push({ amphoe, province });
      const tambons = [];
      for (const [district, zipcode] of tambonRows) {
        if (!district) continue;
        const zip = String(zipcode || "");
        const item = { district, amphoe, province, zipcode: zip };
        tambons.push({ district, zipcode: zip });
        allTambons.push(item);
        if (zip) {
          let list = byZipcode.get(zip);
          if (!list) {
            list = [];
            byZipcode.set(zip, list);
          }
          list.push(item);
        }
      }
      tambonsByKey.set(`${province}|${amphoe}`, tambons);
    }
    amphoesByProvince.set(province, amphoes);
  }

  return { provinces, provinceSet, amphoesByProvince, tambonsByKey, byZipcode, allAmphoes, allTambons };
}

/** โหลดข้อมูลที่อยู่ไทยครั้งเดียวแล้ว cache ตลอด session */
export function loadThaiAddressData() {
  if (!cachedPromise) {
    cachedPromise = fetch("/data/thai-address.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(buildIndex)
      .catch((err) => {
        cachedPromise = null;
        throw err;
      });
  }
  return cachedPromise;
}

/** จับคู่ค่าที่อยู่เดิม (เช่น "อ.เมืองขอนแก่น" / "กทม.") ให้ตรงกับชื่อมาตรฐานในชุดข้อมูล */
export function resolveThaiAddressMatch(index, { province = "", amphoe = "", district = "" }) {
  if (!index) return { province, amphoe, district };
  const pNorm = normalizeProvinceName(province);
  const pMatch = index.provinceSet.has(province) ? province : index.provinceSet.has(pNorm) ? pNorm : province;

  const amphoes = index.amphoesByProvince.get(pMatch) || [];
  const aNorm = normalizeAmphoeName(amphoe);
  const aMatch = amphoes.includes(amphoe) ? amphoe : amphoes.includes(aNorm) ? aNorm : amphoe;

  const tambons = index.tambonsByKey.get(`${pMatch}|${aMatch}`) || [];
  const dNorm = normalizeDistrictName(district);
  const dMatch = tambons.some((x) => x.district === district)
    ? district
    : tambons.some((x) => x.district === dNorm)
      ? dNorm
      : district;

  return { province: pMatch, amphoe: aMatch, district: dMatch };
}

/** ค้นหารายการแบบเรียงคำขึ้นต้นก่อน (prefix-first) และจำกัดจำนวนผลลัพธ์ให้ลื่นเสมอ */
export function searchThaiItems(items, query, getText, limit = 40) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const q = String(query || "").trim().toLowerCase();
  if (!q) return items.slice(0, limit);
  const starts = [];
  const contains = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const txt = String(getText(it) || "").toLowerCase();
    if (txt.startsWith(q)) {
      starts.push(it);
      if (starts.length >= limit) break;
    } else if (contains.length < limit && txt.includes(q)) {
      contains.push(it);
    }
  }
  return starts.concat(contains).slice(0, limit);
}
