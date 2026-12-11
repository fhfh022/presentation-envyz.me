// mockArticles.js — ข้อมูลบทความ Mockup สำหรับทดสอบ UI หน้า /article และ /article/detail (branch feat/qa-mock-data-v1)
// TODO: เปลี่ยนเป็น false หรือสลับไปเรียก API เมื่อ envyz/api เปิดให้บริการ endpoint บทความจริง
export const ENABLE_MOCK_ARTICLES = true;

export const ARTICLE_CATEGORIES = [
  { id: "all", key: "article_cat_all", th: "ทั้งหมด", en: "All" },
  { id: "aesthetic", key: "article_cat_aesthetic", th: "หัตถการความงาม", en: "Aesthetics" },
  { id: "skincare", key: "article_cat_skincare", th: "ดูแลผิวพรรณ", en: "Skincare" },
  { id: "health", key: "article_cat_health", th: "สุขภาพและตรวจร่างกาย", en: "Health & Checkup" },
  { id: "wellness", key: "article_cat_wellness", th: "เวลเนสและชะลอวัย", en: "Wellness" },
];

export const MOCK_ARTICLES = [
  {
    slug: "botox-vs-hifu-face-lifting",
    category: "aesthetic",
    featured: true,
    coverImage: "/images/home-banner-04.webp",
    publishedAt: "2026-11-22",
    readMinutes: 5,
    author: "พญ. ศศิธร วัฒนากูล",
    authorEn: "Dr. Sasithorn Wattanakul",
    authorRole: "แพทย์ผิวหนังและความงาม",
    authorRoleEn: "Aesthetic Dermatologist",
    relatedServiceQuery: "Botox",
    relatedServiceLabel: "ดูบริการโบท็อกซ์และยกกระชับ",
    relatedServiceLabelEn: "Explore Botox & Lifting Services",
    title: "โบท็อกซ์ vs ยกกระชับใบหน้า ต่างกันยังไง เลือกแบบไหนให้เหมาะกับรูปหน้า",
    titleEn: "Botox vs Face Lifting: Key Differences and How to Choose for Your Face",
    excerpt:
      "เปรียบเทียบกลไกการทำงาน ระยะเวลาเห็นผล และปัญหาผิวที่เหมาะกับแต่ละหัตถการ เพื่อวางแผนดูแลรูปหน้าได้อย่างคุ้มค่าและเป็นธรรมชาติ",
    excerptEn:
      "Compare how each treatment works, expected timelines, and skin concerns so you can choose the most natural and cost-effective plan.",
    sections: [
      {
        heading: "1. กลไกการทำงานที่แตกต่างกัน",
        headingEn: "1. How Each Treatment Works",
        paragraphs: [
          "โบท็อกซ์ (Botulinum Toxin) ออกฤทธิ์คลายกล้ามเนื้อเฉพาะจุด จึงเหมาะกับปัญหาที่เกิดจากการทำงานของกล้ามเนื้อ เช่น กรามใหญ่ ริ้วรอยหางตา หน้าผาก หรือร่องขมวดคิ้ว โดยเริ่มเห็นผลภายใน 7–14 วัน",
          "ส่วนเครื่องยกกระชับอย่าง HIFU, Ultraformer หรือ Ulthera ใช้พลังงานคลื่นอัลตราซาวด์ลงลึกถึงชั้น SMAS เพื่อกระตุ้นการสร้างคอลลาเจนใหม่ ช่วยยกกรอบหน้า ลดเหนียง และแก้ปัญหาผิวหย่อนคล้อยโดยไม่ต้องผ่าตัด",
        ],
        paragraphsEn: [
          "Botox relaxes targeted muscles, making it ideal for dynamic wrinkles, jawline slimming, and frown lines, with visible results in 7–14 days.",
          "Ultrasound lifting devices (HIFU, Ultraformer, Ulthera) deliver focused energy to the SMAS layer to stimulate new collagen, tightening sagging contours without surgery.",
        ],
      },
      {
        heading: "2. เลือกแบบไหนให้เหมาะกับปัญหาของคุณ",
        headingEn: "2. Choosing Based on Your Concerns",
        paragraphs: [
          "หากกังวลเรื่องริ้วรอยเวลายิ้ม ขมวดคิ้ว หรือกรามแน่นเมื่อกัดฟัน โบท็อกซ์มักเป็นคำตอบแรกที่เห็นผลไวและงบประมาณเข้าถึงง่าย",
          "หากเริ่มรู้สึกว่าแก้มคล้อย กรอบหน้าไม่ชัด หรือผิวขาดความกระชับ การยกกระชับด้วยคลื่นเสียงจะช่วยดึงโครงสร้างผิวให้แน่นขึ้น และสามารถทำร่วมกับโบท็อกซ์ได้ภายใต้การประเมินของแพทย์",
        ],
        paragraphsEn: [
          "If expression lines or strong jaw muscles are your main concern, Botox offers quick, budget-friendly results.",
          "If facial laxity or a softer jawline is the priority, ultrasound lifting restores firmness and can be safely combined with Botox under physician guidance.",
        ],
        tip: "ควรปรึกษาแพทย์เพื่อประเมินโครงสร้างใบหน้าและเลือกจำนวนยูนิตหรือช็อตที่เหมาะสมก่อนตัดสินใจเสมอ",
        tipEn: "Always consult a qualified physician to evaluate your facial structure and determine the right dosage or shot count.",
      },
    ],
  },
  {
    slug: "pico-laser-dark-spots-guide",
    category: "skincare",
    coverImage: "/images/home-banner-03.webp",
    publishedAt: "2026-11-20",
    readMinutes: 4,
    author: "พญ. ปณิดา รุ่งเรือง",
    authorEn: "Dr. Panida Rungruang",
    authorRole: "แพทย์เฉพาะทางด้านเลเซอร์ผิวหนัง",
    authorRoleEn: "Laser Dermatology Specialist",
    relatedServiceQuery: "Pico Laser",
    relatedServiceLabel: "ดูคอร์ส Pico Laser",
    relatedServiceLabelEn: "Explore Pico Laser Courses",
    title: "Pico Laser รักษาฝ้า กระ จุดด่างดำ ต้องทำกี่ครั้งถึงเห็นผล",
    titleEn: "Pico Laser for Melasma & Dark Spots: Sessions Needed & Aftercare",
    excerpt:
      "เจาะลึกเทคโนโลยี Picosecond Laser ตั้งแต่การเตรียมผิวก่อนยิง จำนวนครั้งที่แนะนำ ไปจนถึงวิธีดูแลผิวหลังทำไม่ให้ผิวคล้ำซ้ำ",
    excerptEn:
      "Everything you need to know about Picosecond Laser—from pre-treatment prep and recommended sessions to post-laser recovery.",
    sections: [
      {
        heading: "Pico Laser ต่างจากเลเซอร์ทั่วไปอย่างไร",
        headingEn: "What Makes Pico Laser Different?",
        paragraphs: [
          "Pico Laser ส่งพลังงานแสงความเร็วระดับ 1 ในล้านล้านวินาที ทำให้เม็ดสีแตกตัวเป็นอนุภาคละเอียดมากโดยไม่สะสมความร้อนใต้ผิวนาน ลดโอกาสเกิดรอยดำหลังทำ (PIH) เมื่อเทียบกับเลเซอร์รุ่นเก่า",
        ],
        paragraphsEn: [
          "Picosecond pulses shatter pigment into ultra-fine particles with minimal heat buildup, significantly lowering the risk of post-inflammatory hyperpigmentation.",
        ],
      },
      {
        heading: "ต้องทำกี่ครั้ง และดูแลผิวหลังทำยังไง",
        headingEn: "Recommended Sessions & Recovery Care",
        paragraphs: [
          "สำหรับรอยสิวและจุดด่างดำตื้น ๆ มักเริ่มเห็นความกระจ่างใสตั้งแต่ 1–3 ครั้ง ส่วนฝ้าลึกหรือหลุมสิวแนะนำทำต่อเนื่อง 3–5 ครั้ง ห่างกันทุก 3–4 สัปดาห์",
          "หลังทำควรทามอยส์เจอร์ไรเซอร์เติมความชุ่มชื้นและกันแดด SPF 50+ PA++++ ทุกวัน หลีกเลี่ยงแดดจัดและสครับผิวอย่างน้อย 7 วัน",
        ],
        paragraphsEn: [
          "Superficial dark spots often brighten after 1–3 sessions, while deeper melasma or acne scars typically benefit from 3–5 sessions spaced 3–4 weeks apart.",
          "Moisturize generously, apply broad-spectrum SPF 50+ daily, and avoid direct sun or harsh exfoliants for at least 7 days.",
        ],
        tip: "การทากันแดดสม่ำเสมอคือกุญแจสำคัญที่สุดที่ช่วยให้ผลลัพธ์ของ Pico Laser อยู่ได้ยาวนาน",
        tipEn: "Consistent daily sunscreen is the most important factor in preserving Pico Laser results.",
      },
    ],
  },
  {
    slug: "annual-health-checkup-checklist",
    category: "health",
    coverImage: "/images/home-banner-01.webp",
    publishedAt: "2026-11-18",
    readMinutes: 6,
    author: "นพ. ธีรภัทร สุขสวัสดิ์",
    authorEn: "Dr. Teerapat Suksawat",
    authorRole: "แพทย์เวชศาสตร์ป้องกัน",
    authorRoleEn: "Preventive Medicine Physician",
    relatedServiceQuery: "ตรวจสุขภาพ",
    relatedServiceLabel: "ดูแพ็กเกจตรวจสุขภาพและแล็บ",
    relatedServiceLabelEn: "Explore Health Checkup Packages",
    title: "เช็กลิสต์ตรวจสุขภาพประจำปีตามช่วงวัย 20 / 30 / 40+ ควรตรวจอะไรบ้าง",
    titleEn: "Annual Health Checkup Checklist by Age: 20s, 30s, and 40+",
    excerpt:
      "วางแผนตรวจสุขภาพประจำปีให้ตรงจุด ไม่ต้องจ่ายเกินจำเป็น พร้อมวิธีเตรียมตัวก่อนเจาะเลือดเพื่อให้ผลแล็บแม่นยำที่สุด",
    excerptEn:
      "Choose the right annual health screening tests for your age group and learn how to prepare for accurate lab results.",
    sections: [
      {
        heading: "รายการตรวจพื้นฐานที่ทุกวัยควรทำปีละครั้ง",
        headingEn: "Essential Annual Tests for Every Adult",
        paragraphs: [
          "การตรวจความสมบูรณ์ของเม็ดเลือด (CBC), ระดับน้ำตาลในเลือด (FBS), ไขมันในเลือด (Lipid Profile), การทำงานของตับและไต รวมถึงตรวจปัสสาวะ เป็นฐานข้อมูลสำคัญที่ช่วยให้พบความเสี่ยงตั้งแต่ระยะเริ่มต้น",
        ],
        paragraphsEn: [
          "Core tests including CBC, fasting blood glucose, lipid profile, liver/kidney panels, and urinalysis help detect silent risks early.",
        ],
      },
      {
        heading: "สิ่งที่ควรเพิ่มเมื่ออายุ 30 และ 40 ปีขึ้นไป",
        headingEn: "What to Add in Your 30s and 40s+",
        paragraphs: [
          "วัย 30+ แนะนำเพิ่มการตรวจไทรอยด์ ไวรัสตับอักเสบบี/ซี และตรวจคัดกรองมะเร็งปากมดลูกสำหรับผู้หญิง ส่วนวัย 40+ ควรเพิ่มคลื่นไฟฟ้าหัวใจ (EKG), อัลตราซาวด์ช่องท้อง และน้ำตาลสะสม (HbA1c)",
        ],
        paragraphsEn: [
          "In your 30s, consider thyroid function, hepatitis B/C screening, and cervical screening. At 40+, add EKG, abdominal ultrasound, and HbA1c.",
        ],
        tip: "งดอาหารและเครื่องดื่มที่มีน้ำตาลอย่างน้อย 8–10 ชั่วโมงก่อนเจาะเลือด (จิบน้ำเปล่าได้ตามปกติ)",
        tipEn: "Fast from food and sugary drinks for 8–10 hours before your blood draw (plain water is fine).",
      },
    ],
  },
  {
    slug: "collagen-mask-skin-barrier",
    category: "skincare",
    coverImage: "/images/home-banner-02.webp",
    publishedAt: "2026-11-15",
    readMinutes: 3,
    author: "ทีมบรรณาธิการสุขภาพ envyz",
    authorEn: "envyz Health Editorial Team",
    authorRole: "คลังความรู้ด้านผิวพรรณ",
    authorRoleEn: "Skincare Knowledge Hub",
    relatedServiceQuery: "Collagen",
    relatedServiceLabel: "ดูทรีตเมนต์ดูแลผิวและมาสก์",
    relatedServiceLabelEn: "Explore Skin Treatments & Masks",
    title: "ฟื้นฟูเกราะป้องกันผิวด้วยทรีตเมนต์คอลลาเจน หลังทำเลเซอร์หรือออกแดดจัด",
    titleEn: "Restoring Your Skin Barrier with Collagen Treatments After Laser or Sun",
    excerpt:
      "รู้จักสัญญาณผิวขาดน้ำและวิธีปลอบประโลมผิวอย่างอ่อนโยนด้วยทรีตเมนต์เติมความชุ่มชื้น ให้ผิวกลับมาอิ่มฟูและแต่งหน้าติดทน",
    excerptEn:
      "Recognize signs of a compromised skin barrier and discover gentle hydrating treatments to bring back plump, calm skin.",
    sections: [
      {
        heading: "สัญญาณเตือนว่าเกราะป้องกันผิวกำลังอ่อนแอ",
        headingEn: "Signs Your Skin Barrier Needs Care",
        paragraphs: [
          "ผิวแห้งตึงหลังล้างหน้า แสบแดงง่ายเมื่อทาครีม หรือหน้ามันแต่ลอกเป็นขุย ล้วนเป็นสัญญาณว่าชั้นผิวสูญเสียความชุ่มชื้นและต้องการการปลอบประโลมแบบเร่งด่วน",
        ],
        paragraphsEn: [
          "Tightness after cleansing, stinging with everyday products, or oily yet flaky patches all signal a dehydrated, stressed skin barrier.",
        ],
      },
      {
        heading: "ทรีตเมนต์เติมคอลลาเจนช่วยผิวได้อย่างไร",
        headingEn: "How Collagen Mask Treatments Help",
        paragraphs: [
          "การมาสก์คอลลาเจนร่วมกับการผลักวิตามินสูตรอ่อนโยนช่วยลดอุณหภูมิผิว ลดอาการแดงหลังทำเลเซอร์ และกักเก็บความชุ่มชื้นให้ผิวเนียนนุ่มขึ้นทันทีโดยไม่ต้องพักฟื้น",
        ],
        paragraphsEn: [
          "Cooling collagen masks paired with gentle vitamin infusion calm post-laser redness and deeply hydrate skin with zero downtime.",
        ],
      },
    ],
  },
  {
    slug: "vitamin-drip-wellness-guide",
    category: "wellness",
    coverImage: "/images/home-banner-01.webp",
    publishedAt: "2026-11-12",
    readMinutes: 4,
    author: "พญ. ศศิธร วัฒนากูล",
    authorEn: "Dr. Sasithorn Wattanakul",
    authorRole: "แพทย์เวชศาสตร์ชะลอวัย",
    authorRoleEn: "Anti-Aging Physician",
    relatedServiceQuery: "วิตามิน",
    relatedServiceLabel: "ดูบริการเวลเนสและดูแลสุขภาพ",
    relatedServiceLabelEn: "Explore Wellness Services",
    title: "ดริปวิตามินเสริมภูมิคุ้มกันและผิวใส เหมาะกับใคร และควรเว้นระยะแค่ไหน",
    titleEn: "IV Vitamin Drip for Immunity & Glow: Who It Fits and Ideal Frequency",
    excerpt:
      "ทำความเข้าใจความต่างของสูตรวิตามินดริป ข้อควรตรวจสอบก่อนรับบริการ และวิธีเลือกคลินิกที่ได้มาตรฐานความปลอดภัย",
    excerptEn:
      "Understand different IV vitamin formulas, pre-visit safety checks, and how to pick a certified clinic.",
    sections: [
      {
        heading: "ดริปวิตามินเหมาะกับไลฟ์สไตล์แบบไหน",
        headingEn: "Who Benefits Most from Vitamin Drips?",
        paragraphs: [
          "เหมาะกับผู้ที่พักผ่อนน้อย ทำงานหนัก เดินทางบ่อย หรือรู้สึกอ่อนเพลียง่าย ต้องการเติมวิตามินซี บีรวม และสารต้านอนุมูลอิสระภายใต้การดูแลของแพทย์และพยาบาลวิชาชีพ",
        ],
        paragraphsEn: [
          "Ideal for busy schedules, frequent travelers, or anyone feeling fatigued who wants physician-supervised replenishment of vitamin C, B-complex, and antioxidants.",
        ],
      },
      {
        heading: "เช็กความปลอดภัยก่อนรับบริการทุกครั้ง",
        headingEn: "Essential Safety Checks",
        paragraphs: [
          "ควรแจ้งประวัติการแพ้ยา โรคประจำตัว โดยเฉพาะโรคไตหรือภาวะพร่องเอนไซม์ G6PD ให้แพทย์ทราบก่อนทุกครั้ง และเลือกคลินิกที่มีใบอนุญาตถูกต้อง",
        ],
        paragraphsEn: [
          "Always disclose drug allergies and underlying conditions—especially kidney disease or G6PD deficiency—before receiving any IV therapy.",
        ],
      },
    ],
  },
  {
    slug: "filler-prep-and-aftercare",
    category: "aesthetic",
    coverImage: "/images/home-banner-02.webp",
    publishedAt: "2026-11-09",
    readMinutes: 5,
    author: "พญ. ปณิดา รุ่งเรือง",
    authorEn: "Dr. Panida Rungruang",
    authorRole: "แพทย์ผิวหนังและความงาม",
    authorRoleEn: "Aesthetic Dermatologist",
    relatedServiceQuery: "ฟิลเลอร์",
    relatedServiceLabel: "ดูบริการฟิลเลอร์",
    relatedServiceLabelEn: "Explore Filler Treatments",
    title: "เตรียมตัวก่อนฉีดฟิลเลอร์ และ 5 ข้อควรเลี่ยงหลังทำเพื่อให้เข้าที่สวยนาน",
    titleEn: "Filler Prep & 5 Aftercare Rules for Long-Lasting, Natural Results",
    excerpt:
      "คู่มือเตรียมตัว 1 สัปดาห์ก่อนนัดหมาย วิธีตรวจสอบฟิลเลอร์แท้หน้ากล่อง และข้อปฏิบัติหลังฉีดเพื่อลดอาการบวมช้ำ",
    excerptEn:
      "A 1-week prep guide, how to verify authentic filler packaging, and post-injection care to minimize bruising.",
    sections: [
      {
        heading: "การเตรียมตัว 3–7 วันก่อนวันนัด",
        headingEn: "3–7 Days Before Your Appointment",
        paragraphs: [
          "งดวิตามินและอาหารเสริมที่มีผลต่อการแข็งตัวของเลือด เช่น น้ำมันปลา วิตามินอี แปะก๊วย รวมถึงงดแอลกอฮอล์อย่างน้อย 24–48 ชั่วโมงก่อนทำ เพื่อลดโอกาสเกิดรอยช้ำ",
        ],
        paragraphsEn: [
          "Pause blood-thinning supplements such as fish oil, vitamin E, and ginkgo, and avoid alcohol for 24–48 hours prior to minimize bruising.",
        ],
      },
      {
        heading: "5 ข้อควรเลี่ยงหลังฉีดฟิลเลอร์",
        headingEn: "5 Things to Avoid After Filler",
        paragraphs: [
          "หลีกเลี่ยงการกด นวด ปั้นบริเวณที่ฉีดเอง งดความร้อนสูง เช่น ซาวน่า ปิ้งย่าง หรือออกกำลังกายหนัก 48 ชั่วโมง และดื่มน้ำสะอาดให้เพียงพอช่วยให้ไฮยาลูโรนิกแอซิดอุ้มน้ำได้ดีขึ้น",
        ],
        paragraphsEn: [
          "Avoid pressing or massaging the treated area, skip saunas and intense workouts for 48 hours, and stay well hydrated so hyaluronic acid settles smoothly.",
        ],
      },
    ],
  },
  {
    slug: "office-syndrome-physical-therapy",
    category: "health",
    coverImage: "/images/home-banner-04.webp",
    publishedAt: "2026-11-05",
    readMinutes: 4,
    author: "กภ. ภัทรพล จันทร์เพ็ญ",
    authorEn: "PT Phattarapol Chanpen",
    authorRole: "นักกายภาพบำบัดวิชาชีพ",
    authorRoleEn: "Licensed Physical Therapist",
    relatedServiceQuery: "กายภาพ",
    relatedServiceLabel: "ดูบริการกายภาพบำบัด",
    relatedServiceLabelEn: "Explore Physical Therapy",
    title: "ออฟฟิศซินโดรมเรื้อรัง เมื่อไหร่ควรทำกายภาพบำบัดแทนการนวดผ่อนคลาย",
    titleEn: "Chronic Office Syndrome: When to Choose Physical Therapy Over Massage",
    excerpt:
      "แยกอาการปวดตึงธรรมดากับภาวะกล้ามเนื้ออักเสบหรือกดทับเส้นประสาท พร้อมรู้จักเครื่องมือทางกายภาพบำบัดสมัยใหม่",
    excerptEn:
      "Tell routine stiffness apart from nerve compression or chronic trigger points, and learn how modern PT machines relieve pain safely.",
    sections: [
      {
        heading: "สัญญาณที่ควรพบนักกายภาพบำบัดหรือแพทย์",
        headingEn: "Signs You Need Physical Therapy",
        paragraphs: [
          "หากมีอาการปวดคอบ่าไหล่ร้าวลงแขน ชาปลายนิ้ว ปวดหลังเรื้อรังเกิน 2 สัปดาห์ หรือนวดแล้วดีขึ้นเพียง 1–2 วันแล้วกลับมาปวดซ้ำ ควรเข้ารับการตรวจประเมินทางกายภาพบำบัดเพื่อรักษาที่ต้นเหตุ",
        ],
        paragraphsEn: [
          "Pain radiating down the arm, finger numbness, stiffness lasting over 2 weeks, or relief that fades within days are clear signs to seek clinical physical therapy.",
        ],
      },
      {
        heading: "เครื่องมือทางกายภาพบำบัดช่วยฟื้นฟูได้อย่างไร",
        headingEn: "How Clinical PT Devices Accelerate Recovery",
        paragraphs: [
          "การใช้เครื่อง Shockwave, Ultrasound หรือ PMS ร่วมกับการออกกำลังกายปรับโครงสร้างกล้ามเนื้อ ช่วยคลายจุดกดเจ็บชั้นลึก ลดการอักเสบ และป้องกันการกลับมาเป็นซ้ำได้ตรงจุดกว่า",
        ],
        paragraphsEn: [
          "Modalities such as Shockwave, therapeutic Ultrasound, and PMS combined with corrective exercises release deep trigger points and address root causes.",
        ],
      },
    ],
  },
];

export function getArticleBySlug(slug) {
  if (!slug) return null;
  return MOCK_ARTICLES.find((a) => a.slug === slug) || null;
}

export function getCategoryMeta(categoryId) {
  return ARTICLE_CATEGORIES.find((c) => c.id === categoryId) || ARTICLE_CATEGORIES[0];
}

export function formatArticleDate(iso, lang) {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang?.startsWith("en") ? "en-GB" : "th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
