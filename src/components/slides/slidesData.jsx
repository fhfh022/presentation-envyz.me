import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, GitBranch, Layers, ShieldAlert, Sparkles, TrendingUp } from 'lucide-react';
import { BrowserViewport, PhoneViewport, ShowcaseSlide } from '../showcase/ShowcaseFrame.jsx';
import PrtExtraModalTrigger from '../showcase/PrtExtraModalTrigger.jsx';
import QaDonutChart from '../demos/QaDonutChart.jsx';
import BlockedBars from '../demos/BlockedBars.jsx';
import Matrix58Modal from '../demos/Matrix58Modal.jsx';

export const SLIDES = [
  // ==================== SLIDE 1: COVER (LIGHT MINIMAL CLEAN) ====================
  {
    id: 'cover',
    title: 'หน้าปก: การวิเคราะห์แนวทางพัฒนาฟีเจอร์ใหม่ — envyz.me',
    notes:
      'สวัสดีอาจารย์และคณะกรรมการครับ วันนี้ขออนุญาตนำเสนอความคืบหน้าจากงานที่ได้รับมอบหมายในการฝึกงานกับแพลตฟอร์ม envyz.me โดยจะเล่าตั้งแต่การตรวจสอบคุณภาพเว็บไซต์ 607 รายการ การเปรียบเทียบจุดแข็ง-จุดอ่อนกับคู่แข่ง 58 หัวข้อ งานปรับปรุงจริงบน Branch PRT การเสนอฟีเจอร์ใหม่ ไปจนถึงหน้าจอ Component จริงที่กดทดลองใช้งานได้ครับ',
    render: () => (
      <div className="showcase-slide justify-between !p-12 relative overflow-hidden">
        {/* Decorative subtle grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-200/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -bottom-24 h-80 w-80 rounded-full bg-brand-100/40 blur-3xl"
        />

        {/* Top bar with real logo */}
        <div className="relative flex items-center justify-between">
          <div className="inline-flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-2 shadow-xs">
            <img src="/images/logo-test.png" alt="envyz.me" className="h-9 w-auto object-contain" />
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-xs font-semibold text-brand-800">
            <Sparkles className="h-3.5 w-3.5 text-brand-600" />
            รายงานความคืบหน้าการฝึกงาน
          </span>
        </div>

        {/* Hero headline */}
        <div className="relative my-auto max-w-[980px] space-y-5">
          <h1 className="text-[48px] font-bold leading-[1.16] tracking-tight text-ink-900">
            การวิเคราะห์แนวทางพัฒนาฟีเจอร์ใหม่
            <span className="block text-gradient-brand">สำหรับแพลตฟอร์ม envyz.me</span>
          </h1>
          <p className="max-w-[820px] text-[20px] leading-relaxed text-ink-600">
            การตรวจสอบคุณภาพเว็บไซต์ การปรับปรุงหน้าตาและการใช้งานจริง
            <br />
            การวิเคราะห์คู่แข่ง และการสร้างตัวอย่างฟีเจอร์ใหม่สำหรับแพลตฟอร์ม <strong className="text-ink-900">envyz.me</strong>
          </p>
        </div>

        {/* Clean minimal footer */}
        <div className="relative flex items-center justify-between border-t border-slate-200/80 pt-3 text-xs text-ink-500">
          <span>envyz.me</span>
          <span className="font-medium text-ink-700">1 / 17</span>
        </div>
      </div>
    ),
  },

  // ==================== SLIDE 2: EXECUTIVE OVERVIEW ====================
  {
    id: 'overview',
    title: '01 · ภาพรวมขอบเขตงานและความคืบหน้า',
    notes:
      'ภาพรวมงานที่ได้รับมอบหมายแบ่งเป็น 4 ด้านหลักครับ ด้านแรกคือการตรวจสอบและทดสอบการใช้งานทั้งเว็บไซต์ 607 รายการ ด้านที่สองคือการปรับปรุงหน้าตาและการใช้งานจริงบน Branch PRT โดยเฉพาะบนมือถือให้ลื่นไหลขึ้น ด้านที่สามคือการวิเคราะห์คู่แข่งเพื่อเสนอฟีเจอร์ใหม่ และด้านที่สี่คือการสร้างข้อมูลจำลองและหน้าจอตัวอย่างไว้ทดลองก่อนนำไปใช้จริงครับ',
    render: () => (
      <ShowcaseSlide
        kicker="01 · ภาพรวมงานทั้งหมด"
        title="ภาพรวมขอบเขตงานและความคืบหน้า"
        badge="4 งานหลักที่รับผิดชอบ"
        footerLeft="envyz.me — รายงานความคืบหน้าการฝึกงาน"
        footerRight="2 / 17"
      >
        <div className="grid h-full grid-cols-2 grid-rows-2 gap-4">
          <div className="flex flex-col gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ClipboardCheck className="h-5 w-5" />
                </span>
                <h3 className="text-[18px] font-bold text-ink-900">1. ตรวจสอบและทดสอบการใช้งานเว็บไซต์</h3>
              </div>
              <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-700">
                ผ่านแล้ว 94.2%
              </span>
            </div>
            <ul className="space-y-2.5 text-[15px] leading-relaxed text-ink-700">
              <li className="flex gap-2"><span className="font-bold text-brand-500">•</span><span>เขียนรายการตรวจสอบและทดสอบการใช้งานจริงครอบคลุมทั้งเว็บ <strong>607 รายการ</strong></span></li>
              <li className="flex gap-2"><span className="font-bold text-brand-500">•</span><span>ช่วยตรวจสอบและติดตามการแก้ไขปัญหาจน <strong>ไม่มีรายการที่ใช้งานไม่ได้ (0 รายการ)</strong></span></li>
              <li className="flex gap-2"><span className="font-bold text-brand-500">•</span><span>แบ่งสถานะชัดเจน (ผ่าน / รอข้อมูล / รอระบบหลังบ้าน / ไม่ผ่าน) เพื่อให้ง่ายต่อการติดตาม</span></li>
            </ul>
          </div>

          <div className="flex flex-col gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Layers className="h-5 w-5" />
                </span>
                <h3 className="text-[18px] font-bold text-ink-900">2. ปรับปรุงหน้าตาและการใช้งานจริง (<code className="font-mono text-brand-700">PRT</code>)</h3>
              </div>
              <span className="shrink-0 rounded-full border border-brand-200 bg-brand-50 px-3 py-0.5 text-xs font-semibold text-brand-700">
                พร้อมใช้งาน
              </span>
            </div>
            <ul className="space-y-2.5 text-[15px] leading-relaxed text-ink-700">
              <li className="flex gap-2"><span className="font-bold text-brand-500">•</span><span>แก้ปัญหาการแสดงผลบนมือถือ (หน้าจอล้นขอบ) แถบเมนูด้านบน และการค้นหา</span></li>
              <li className="flex gap-2"><span className="font-bold text-brand-500">•</span><span>ปรับหน้าข้อมูลส่วนตัว การจองคิว โปรโมชัน และตะกร้าสินค้าให้ใช้งานง่ายคล้ายแอปมือถือ</span></li>
              <li className="flex gap-2"><span className="font-bold text-brand-500">•</span><span>จดบันทึกข้อตกลงการเชื่อมต่อกับระบบหลังบ้านและระบบคลินิกไว้เป็นระเบียบ</span></li>
            </ul>
          </div>

          <div className="flex flex-col gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <TrendingUp className="h-5 w-5" />
                </span>
                <h3 className="text-[18px] font-bold text-ink-900">3. ศึกษาคู่แข่งและเสนอแนวทางฟีเจอร์ใหม่</h3>
              </div>
              <span className="shrink-0 rounded-full border border-orange-200 bg-orange-50 px-3 py-0.5 text-xs font-semibold text-orange-700">
                วิเคราะห์ตลาด
              </span>
            </div>
            <ul className="space-y-2.5 text-[15px] leading-relaxed text-ink-700">
              <li className="flex gap-2"><span className="font-bold text-brand-500">•</span><span>วิเคราะห์จุดแข็ง-จุดด้อยของ <strong>envyz.me</strong> เทียบกับแพลตฟอร์มคู่แข่งในตลาดครบ 58 หัวข้อ</span></li>
              <li className="flex gap-2"><span className="font-bold text-brand-500">•</span><span>รวบรวมฟีเจอร์ที่น่าสนใจและออกแบบแนวทางต่อยอดให้เหมาะกับผู้ใช้งานจริง</span></li>
            </ul>
          </div>

          <div className="flex flex-col gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <GitBranch className="h-5 w-5" />
                </span>
                <h3 className="text-[18px] font-bold text-ink-900">4. สร้างข้อมูลจำลองและหน้าจอตัวอย่าง (Prototype)</h3>
              </div>
              <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-3 py-0.5 text-xs font-semibold text-blue-700">
                พื้นที่ทดลองแยก
              </span>
            </div>
            <ul className="space-y-2.5 text-[15px] leading-relaxed text-ink-700">
              <li className="flex gap-2"><span className="font-bold text-brand-500">•</span><span>สร้างข้อมูลจำลองสำหรับทดสอบหน้าจอที่ยังไม่มีข้อมูลจริง (ช่วยตรวจเพิ่มได้ <strong>19 รายการ</strong>)</span></li>
              <li className="flex gap-2"><span className="font-bold text-brand-500">•</span><span>จัดทำหน้าจอตัวอย่างฟีเจอร์ใหม่ให้ทีมทดลองกดก่อนพัฒนาจริง โดยไม่กระทบเว็บไซต์หลัก</span></li>
            </ul>
          </div>
        </div>
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 3: QA TEST CASE SUMMARY (607 CASES) ====================
  {
    id: 'qa-summary',
    title: '02 · สรุปผลการทดสอบการใช้งาน (ทั้งหมด 607 รายการ)',
    notes:
      'ในส่วนของการตรวจสอบคุณภาพเว็บไซต์ เราได้จัดทำรายการทดสอบทั้งหมด 607 รายการ แบ่งเป็นส่วนฟีเจอร์หลักของเว็บ 538 รายการ และส่วนฟีเจอร์ใหม่กับหน้าจอมือถืออีก 69 รายการ ปัจจุบันผ่านการทดสอบแล้ว 572 รายการ หรือ 94.2% และไม่มีรายการที่ไม่ผ่านคงค้างแล้วครับ ส่วนอีก 35 รายการที่เหลือเป็นรายการที่รอข้อมูลทดสอบจริงและรอระบบหลังบ้านเชื่อมต่อครับ',
    render: () => (
      <ShowcaseSlide
        kicker="02 · การตรวจสอบคุณภาพเว็บไซต์"
        title="สรุปผลการทดสอบการใช้งาน (ทั้งหมด 607 รายการ)"
        badge="สรุปผลจากตารางทดสอบจริง"
        footerLeft="envyz.me — รายงานความคืบหน้าการฝึกงาน"
        footerRight="3 / 17"
      >
        <div className="grid h-full grid-cols-12 gap-4">
          <div className="col-span-5 h-full">
            <QaDonutChart />
          </div>

          <div className="col-span-7 flex flex-col justify-between gap-3.5">
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
              <table className="w-full border-collapse text-[13.5px]">
                <thead>
                  <tr className="bg-ink-900 text-white">
                    <th className="px-4 py-2.5 text-left font-medium">ชุดการทดสอบ</th>
                    <th className="px-3 py-2.5 text-center font-medium">ทั้งหมด</th>
                    <th className="px-3 py-2.5 text-center font-medium">ผ่าน</th>
                    <th className="px-3 py-2.5 text-center font-medium">รอข้อมูล</th>
                    <th className="px-3 py-2.5 text-center font-medium">รอหลังบ้าน</th>
                    <th className="px-3 py-2.5 text-center font-medium">ไม่ผ่าน</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-3 text-left font-semibold text-ink-900">
                      1. ฟีเจอร์หลักของเว็บไซต์
                      <div className="text-xs font-normal text-ink-500">ครอบคลุม 34+ หมวด (เข้าสู่ระบบ, ค้นหา, จองคิว, ตะกร้า, โปรไฟล์)</div>
                    </td>
                    <td className="px-3 py-3 text-center font-semibold text-ink-700">538</td>
                    <td className="px-3 py-3 text-center font-bold text-emerald-600">506</td>
                    <td className="px-3 py-3 text-center font-semibold text-blue-600">10</td>
                    <td className="px-3 py-3 text-center font-semibold text-amber-600">22</td>
                    <td className="px-3 py-3 text-center text-ink-500">0</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-left font-semibold text-ink-900">
                      2. ฟีเจอร์ใหม่และหน้าจอมือถือ
                      <div className="text-xs font-normal text-ink-500">การปรับโฉมมือถือ, แจ้งเตือน, สลับภาษา และข้อมูลจำลอง</div>
                    </td>
                    <td className="px-3 py-3 text-center font-semibold text-ink-700">69</td>
                    <td className="px-3 py-3 text-center font-bold text-emerald-600">66</td>
                    <td className="px-3 py-3 text-center font-semibold text-blue-600">0</td>
                    <td className="px-3 py-3 text-center font-semibold text-amber-600">3</td>
                    <td className="px-3 py-3 text-center text-ink-500">0</td>
                  </tr>
                  <tr className="bg-brand-50 font-bold text-brand-900">
                    <td className="px-4 py-2.5 text-left">รวมทั้งหมด</td>
                    <td className="px-3 py-2.5 text-center">607</td>
                    <td className="px-3 py-2.5 text-center">572 (94.2%)</td>
                    <td className="px-3 py-2.5 text-center">10 (1.6%)</td>
                    <td className="px-3 py-2.5 text-center">25 (4.1%)</td>
                    <td className="px-3 py-2.5 text-center">0</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl border border-brand-200/80 border-l-4 border-l-brand-500 bg-brand-50/70 p-4 text-[14px] leading-relaxed text-brand-900">
              <div className="font-bold text-brand-800">แนวทางการตรวจสอบที่ทำเพิ่มเติม:</div>
              <ul className="mt-1.5 space-y-1.5 text-[13.8px] text-ink-700">
                <li className="flex gap-2"><span className="text-brand-600 font-bold">•</span><span>กำหนดสถานะผลการทดสอบชัดเจนทุกช่อง ไม่ปล่อยว่าง เพื่อให้ทีมติดตามย้อนหลังได้ง่าย</span></li>
                <li className="flex gap-2"><span className="text-brand-600 font-bold">•</span><span>สร้าง <strong>ชุดข้อมูลจำลองสำหรับการทดสอบ</strong> ช่วยตรวจสอบหน้าจอที่ยังไม่มีข้อมูลจริงเพิ่มได้อีก <strong>19 รายการ</strong> เช่น โปรโมชันลดราคา, การเขียน/แก้ไขรีวิว, ระดับสมาชิก และผลตรวจหลายคลินิก</span></li>
                <li className="flex gap-2"><span className="text-brand-600 font-bold">•</span><span>ตรวจพบจุดที่ระบบหลังบ้านยังไม่ได้ช่วยตรวจสอบความถูกต้องของข้อมูลที่ส่งเข้าไปโดยตรง (เช่น เลขบัตรประชาชนสมาชิกครอบครัว) และได้แจ้งส่งต่อให้ทีมดูแลแล้ว</span></li>
              </ul>
            </div>
          </div>
        </div>
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 4: PENDING & BLOCKED (35 CASES) ====================
  {
    id: 'qa-blocked',
    title: '02 · สรุปรายการที่ยังรอทดสอบ — 35 รายการที่เหลือ',
    notes:
      'สำหรับ 35 รายการที่ยังไม่สามารถปิดผลเป็นผ่านได้ แบ่งเป็น 2 กลุ่มครับ กลุ่มแรก 10 รายการ คือส่วนที่หน้าเว็บพร้อมแล้วแต่ยังขาดข้อมูลทดสอบจริง เช่น ไม่มีเบอร์มือถือสำรองสำหรับลองกรอกรหัสยืนยันผิด หรือรอยอดเงินจริง ส่วนกลุ่มที่สอง 25 รายการ คือส่วนที่ต้องรอทีมหลังบ้านหรือผู้ให้บริการชำระเงินเชื่อมต่อข้อมูลให้สมบูรณ์ก่อน เช่น ระบบบันทึกบัตรเครดิต, เงื่อนไขเวลา 7 วันของผู้แนะนำบริการ และการตัดแต้มคลินิกครับ',
    render: () => (
      <ShowcaseSlide
        kicker="02 · รายการที่ยังค้างอยู่"
        title="สรุปรายการที่ยังรอทดสอบ — 35 รายการที่เหลือ"
        badge="ชุดหลัก 32 · ฟีเจอร์ใหม่ 3"
        footerLeft="envyz.me — รายงานความคืบหน้าการฝึกงาน"
        footerRight="4 / 17"
      >
        <div className="grid h-full grid-cols-12 gap-4">
          <div className="col-span-5 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <h3 className="text-[17px] font-bold text-ink-900">รอข้อมูลทดสอบจริง — 10 รายการ</h3>
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                1.6%
              </span>
            </div>
            <p className="text-[14px] text-ink-500">
              หน้าเว็บพร้อมใช้งานแล้ว แต่ยังขาดเบอร์ทดสอบหรือข้อมูลจริงในการลองกด:
            </p>

            <div className="space-y-3">
              <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3.5">
                <div className="text-[14px] font-bold text-blue-900">1. การสมัครสมาชิกและรหัสยืนยันทาง SMS (3 รายการ)</div>
                <div className="mt-1 text-[13px] leading-relaxed text-ink-600">
                  กรณีกรอกรหัสผิด, รหัสหมดอายุ และเบอร์ซ้ำ — <em>ยังไม่มีเบอร์โทรศัพท์สำรองสำหรับทดสอบ</em>
                </div>
              </div>

              <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3.5">
                <div className="text-[14px] font-bold text-blue-900">2. ผู้แนะนำบริการ / กระเป๋าเงิน / แจ้งปัญหา (7 รายการ)</div>
                <div className="mt-1 text-[13px] leading-relaxed text-ink-600">
                  ถอนค่าแนะนำขั้นต่ำ, ยอดเงินจริงในกระเป๋า และการตอบกลับเรื่องร้องเรียน — <em>รอยอดเงินจริงและแอดมินกดอนุมัติ</em>
                </div>
              </div>
            </div>

            <div className="mt-auto rounded-xl border border-slate-200/80 bg-surface px-3.5 py-2.5 text-xs text-ink-600">
              สถานะ: หน้าจอฝั่งเว็บพร้อมทดสอบทันทีเมื่อได้รับเบอร์ทดสอบและยอดทดลองจริง
            </div>
          </div>

          <div className="col-span-7 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-amber-600" />
                <h3 className="text-[17px] font-bold text-ink-900">รอระบบหลังบ้านและผู้ให้บริการภายนอก — 25 รายการ</h3>
              </div>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                4.1% (ชุดหลัก 22 · ใหม่ 3)
              </span>
            </div>
            <BlockedBars />
          </div>
        </div>
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 5: ENVYZZ STRENGTHS & WEAKNESSES ====================
  {
    id: 'strengths-gaps',
    title: '03 · จุดแข็งและจุดที่ควรพัฒนาของ envyz.me',
    notes:
      'จากการวิเคราะห์จุดยืนของ envyz.me เทียบกับตลาด จุดแข็งที่สุดที่คู่แข่งยังทำได้ไม่เท่าคือการเชื่อมต่อตรงกับระบบหลังบ้านคลินิก ทำให้ลูกค้าจองคิวและเลือกหมอได้ตามเวลาจริง และยังดูผลตรวจสุขภาพ ใบรับรองแพทย์ และคอร์สคงเหลือได้ในบัญชีเดียว ส่วนจุดที่ต้องพัฒนาเพิ่มคือตัวช่วยเปรียบเทียบแพ็กเกจ การแสดงยอดผ่อนชำระบนการ์ดบริการ โค้ดส่วนลด รูปภาพรีวิว และแผนที่คลินิกใกล้ฉันครับ',
    render: () => (
      <ShowcaseSlide
        kicker="03 · วิเคราะห์จุดยืนเทียบตลาด"
        title="จุดแข็งและจุดที่ควรพัฒนาของ envyz.me"
        badge="จุดเด่น: เชื่อมตรงระบบคลินิก"
        footerLeft="envyz.me — รายงานความคืบหน้าการฝึกงาน"
        footerRight="5 / 17"
      >
        <div className="flex h-full flex-col gap-3.5">
          <div className="flex items-center gap-3 rounded-2xl border border-brand-200 bg-gradient-to-r from-brand-50 via-white to-brand-50/70 px-5 py-3 shadow-2xs">
            <span className="shrink-0 rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white">จุดยืนที่แนะนำ</span>
            <p className="text-[14.5px] leading-snug text-ink-800">
              ไม่แข่งเป็นแค่เว็บขายดีลลดราคา แต่เป็น{' '}
              <strong className="text-brand-800">
                "แพลตฟอร์มจองคิวคลินิกตามเวลาจริง + ศูนย์ดูแลสุขภาพและความงามครบวงจร (ก่อนจอง → เข้ารับบริการ → ดูผลตรวจย้อนหลัง)"
              </strong>
            </p>
          </div>

          <div className="grid flex-1 min-h-0 grid-cols-2 gap-4">
            <div className="flex flex-col rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <h3 className="text-[18px] font-bold text-ink-900">จุดแข็งของ envyz.me</h3>
                </div>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-0.5 text-xs font-semibold text-emerald-700">
                  คู่แข่งทำไม่ได้เท่า
                </span>
              </div>
              <ul className="mt-3.5 space-y-3 text-[14.5px] leading-relaxed text-ink-700">
                <li className="flex gap-2.5"><span className="text-emerald-600 font-bold">✓</span><span><strong>จองคิวและเลือกแพทย์ได้ตามเวลาจริง:</strong> เชื่อมตรงกับตารางคลินิก ลูกค้าจองแล้วได้คิวทันที ไม่ต้องซื้อคูปองแล้วไปทักแชทนัดคิวซ้ำ</span></li>
                <li className="flex gap-2.5"><span className="text-emerald-600 font-bold">✓</span><span><strong>ดูข้อมูลสุขภาพหลังรับบริการครบวงจร:</strong> ดูผลตรวจเลือด/แล็บ, ผลเอกซเรย์, ใบรับรองแพทย์ และจำนวนคอร์สคงเหลือได้ในบัญชีเดียว</span></li>
                <li className="flex gap-2.5"><span className="text-emerald-600 font-bold">✓</span><span><strong>จองให้คนในครอบครัวได้:</strong> จัดการนัดหมายให้พ่อแม่หรือคนในครอบครัวได้ในบัญชีเดียว</span></li>
                <li className="flex gap-2.5"><span className="text-emerald-600 font-bold">✓</span><span><strong>ระบบสมาชิกและสิทธิประโยชน์ครบ:</strong> มีทั้งกระเป๋าเงิน, แต้มสะสมคลินิก, ระดับสมาชิก และระบบแนะนำเพื่อน</span></li>
              </ul>
            </div>

            <div className="flex flex-col rounded-2xl border border-rose-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-rose-600" />
                  <h3 className="text-[18px] font-bold text-ink-900">จุดอ่อน / ช่องว่างที่ควรเร่งพัฒนา</h3>
                </div>
                <span className="rounded-full bg-rose-50 border border-rose-200 px-3 py-0.5 text-xs font-semibold text-rose-700">
                  จุดที่ช่วยให้จองง่ายขึ้น
                </span>
              </div>
              <ul className="mt-3.5 space-y-3 text-[14.5px] leading-relaxed text-ink-700">
                <li className="flex gap-2.5"><span className="text-rose-500 font-bold">!</span><span><strong>ยังขาดตัวช่วยเปรียบเทียบ:</strong> ยังไม่มีตารางเทียบแพ็กเกจเคียงข้างกัน และรายละเอียดบริการยังไม่แยกหมวดให้อ่านสแกนง่าย</span></li>
                <li className="flex gap-2.5"><span className="text-rose-500 font-bold">!</span><span><strong>ตัวช่วยด้านความคุ้มค่ายังไม่เด่นชัด:</strong> รองรับการผ่อนชำระผ่าน PaySo แล้ว แต่ยังไม่ได้แสดงยอดผ่อนต่อเดือนบนการ์ดบริการ และยังไม่มีระบบโค้ดส่วนลดหรือเวลานับถอยหลัง</span></li>
                <li className="flex gap-2.5"><span className="text-rose-500 font-bold">!</span><span><strong>ข้อมูลรีวิวและคลินิกยังไม่ครบ:</strong> รีวิวยังแนบรูปไม่ได้/ยังไม่มีคลินิกตอบกลับ และหน้าคลินิกยังไม่มีแท็บแนะนำทีมแพทย์</span></li>
                <li className="flex gap-2.5"><span className="text-rose-500 font-bold">!</span><span><strong>การค้นหาและบทความ:</strong> ยังไม่มีหน้าแผนที่คลินิกใกล้ฉัน และบทความความรู้ยังไม่เชื่อมกับระบบค้นหา Google เต็มที่</span></li>
              </ul>
            </div>
          </div>
        </div>
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 6: COMPETITOR BENCHMARK ====================
  {
    id: 'competitors',
    title: '03 · เปรียบเทียบคู่แข่งหลัก 3 แพลตฟอร์ม (HDmall · UNNI · GoWabi)',
    notes:
      'เราได้ศึกษาคู่แข่งหลัก 3 เจ้า คือ HDmall, UNNI และ GoWabi ครับ HDmall เด่นเรื่องข้อมูลแพ็กเกจละเอียด ผ่อน 0% และบทความสุขภาพที่ติดอันดับ Google; UNNI เด่นเรื่องรีวิวที่มีรูปก่อน-หลังทำและการค้นหาตามจุดที่กังวล; ส่วน GoWabi เด่นเรื่องแผนที่ใกล้ฉันและดีลลดแรง แต่มีจุดอ่อนคือจองเป็นคู่ไม่ได้และหน้าจอดูรก ซึ่งเรานำข้อดีของทั้ง 3 เจ้ามาปรับใช้โดยยังคงความสะอาดตาและน่าเชื่อถือครับ',
    render: () => (
      <ShowcaseSlide
        kicker="03 · การศึกษาคู่แข่ง"
        title="เปรียบเทียบคู่แข่งหลัก 3 แพลตฟอร์ม (HDmall · UNNI · GoWabi)"
        badge="ถอดจุดเด่นมาปรับใช้"
        footerLeft="อ้างอิงดีไซน์ระดับสากลเพิ่มเติมจากแพลตฟอร์ม Fresha และ Practo"
        footerRight="6 / 17"
      >
        <div className="grid h-full grid-cols-3 gap-4">
          {/* HDmall */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="text-[20px] font-bold text-ink-900">HDmall</h3>
                <span className="rounded-full bg-sky-50 border border-sky-200 px-3 py-0.5 text-xs font-semibold text-sky-700">
                  สุขภาพ &amp; แพ็กเกจใหญ่
                </span>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-emerald-700">จุดเด่น</div>
                <ul className="mt-1 space-y-1.5 text-[13.5px] leading-relaxed text-ink-700">
                  <li>• เทียบราคาและแยก "สิ่งที่รวม / การเตรียมตัว" ชัดเจน</li>
                  <li>• <strong>ผ่อน 0% (3–10 เดือน)</strong> + มีแอดมิน LINE ช่วยแนะนำไว</li>
                  <li>• บทความสุขภาพติดหน้าแรก Google เยอะมาก</li>
                </ul>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-rose-600">จุดอ่อน</div>
                <ul className="mt-1 space-y-1.5 text-[13.5px] leading-relaxed text-ink-700">
                  <li>• ซื้อเป็นคูปองแล้วต้องทัก LINE นัดคิวต่อ ไม่จบในครั้งเดียว</li>
                  <li>• เงื่อนไขคืนเงินซับซ้อน คลินิกกระจุกตัวในเมืองใหญ่</li>
                </ul>
              </div>
            </div>
            <div className="rounded-xl border border-brand-200/80 bg-brand-50/70 p-3">
              <div className="text-[11.5px] font-bold text-brand-800">สิ่งที่นำมาปรับใช้</div>
              <div className="mt-0.5 text-[13px] text-ink-800">
                ตารางเปรียบเทียบ + จัดระเบียบข้อมูลแพ็กเกจ + แสดงยอดผ่อน PaySo บนการ์ด + ปุ่มปรึกษา LINE + บทความความรู้
              </div>
            </div>
          </div>

          {/* UNNI */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="text-[20px] font-bold text-ink-900">UNNI</h3>
                <span className="rounded-full bg-pink-50 border border-pink-200 px-3 py-0.5 text-xs font-semibold text-pink-700">
                  ความงาม &amp; รีวิว
                </span>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-emerald-700">จุดเด่น</div>
                <ul className="mt-1 space-y-1.5 text-[13.5px] leading-relaxed text-ink-700">
                  <li>• <strong>รีวิวละเอียดมาก:</strong> ยืนยันใบเสร็จ + รูปก่อน-หลัง + กรองข้อเสีย</li>
                  <li>• ค้นหาตาม <strong>จุดที่กังวล</strong> + ระบุรุ่นเครื่องและจำนวนช็อต</li>
                  <li>• แชทคุยคลินิก + มี AI ช่วยแนะนำบริการ</li>
                </ul>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-rose-600">จุดอ่อน</div>
                <ul className="mt-1 space-y-1.5 text-[13.5px] leading-relaxed text-ink-700">
                  <li>• ข้อมูลเยอะจนลายตา มือใหม่เลือกไม่ถูก</li>
                  <li>• ไม่มีระบบดูผลตรวจหรือดูแลหลังทำที่เชื่อมคลินิกจริง</li>
                </ul>
              </div>
            </div>
            <div className="rounded-xl border border-brand-200/80 bg-brand-50/70 p-3">
              <div className="text-[11.5px] font-bold text-brand-800">สิ่งที่นำมาปรับใช้</div>
              <div className="mt-0.5 text-[13px] text-ink-800">
                รีวิวแนบรูป/กรองตามดาว + ทางลัดตาม "ปัญหาที่กังวล" + แบบสอบถามแนะนำ + หน้าทีมแพทย์
              </div>
            </div>
          </div>

          {/* GoWabi */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="text-[20px] font-bold text-ink-900">GoWabi</h3>
                <span className="rounded-full bg-violet-50 border border-violet-200 px-3 py-0.5 text-xs font-semibold text-violet-700">
                  ใกล้ฉัน &amp; ดีลลดราคา
                </span>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-emerald-700">จุดเด่น</div>
                <ul className="mt-1 space-y-1.5 text-[13.5px] leading-relaxed text-ink-700">
                  <li>• <strong>แผนที่ค้นหาใกล้ฉัน</strong> ค้นหาคลินิกตามพิกัดได้เร็ว</li>
                  <li>• <strong>ดีลนับถอยหลัง</strong>, เงินคืน และช่องทางจ่ายเงินครบ</li>
                  <li>• เตือนให้เขียนรีวิวอัตโนมัติหลังใช้บริการ</li>
                </ul>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-rose-600">จุดอ่อน</div>
                <ul className="mt-1 space-y-1.5 text-[13.5px] leading-relaxed text-ink-700">
                  <li>• <strong>จองมาเป็นคู่/กลุ่มไม่ได้</strong> และกรองรีวิวตามดาวไม่ได้</li>
                  <li>• มีหน้าต่างโฆษณาเด้งเยอะ + คิวบางร้านไม่ตรงหน้าร้านจริง</li>
                </ul>
              </div>
            </div>
            <div className="rounded-xl border border-brand-200/80 bg-brand-50/70 p-3">
              <div className="text-[11.5px] font-bold text-brand-800">สิ่งที่นำมาปรับใช้</div>
              <div className="mt-0.5 text-[13px] text-ink-800">
                มุมมองแผนที่คลินิกใกล้ฉัน &amp; ไดเรกทอรี + ดีลนับถอยหลัง + <strong>จองเป็นคู่/หลายคน</strong> (คงหน้าจอสะอาดตา)
              </div>
            </div>
          </div>
        </div>
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 7: 58-FEATURE COMPARISON MATRIX ====================
  {
    id: 'matrix-58',
    title: '03 · ตารางเปรียบเทียบฟีเจอร์เชิงลึก (58 หัวข้อ · 4 แพลตฟอร์ม)',
    notes:
      'สไลด์นี้เป็นข้อมูลจากทีมที่สำรวจเทียบ 58 ฟีเจอร์ระหว่าง UNNI, envyz.me, HDmall และ GoWabi โดยจัดกลุ่มเป็น 5 หมวดใหญ่ครับ จะเห็นว่าจุดที่ envyz.me ชนะขาดคือระบบเวชระเบียนหลังใช้บริการอย่างการเช็คผลตรวจสุขภาพ เก็บใบรับรองแพทย์และผลเอ็กซเรย์ รวมถึงจองบนเว็บได้ทันที (ขณะที่ UNNI ต้องติดตั้งแอป) และขอยืนยันจากโค้ดจริงว่าปัจจุบัน envyz.me มีระบบระดับสมาชิกแล้ว สามารถกดปุ่มด้านล่างเพื่อเปิดดูตารางเต็มครบ 58 ข้อได้เลยครับ',
    render: () => (
      <ShowcaseSlide
        kicker="03 · ตารางเปรียบเทียบฟีเจอร์ (58 หัวข้อ)"
        title="ตารางเปรียบเทียบฟีเจอร์เชิงลึก (58 หัวข้อ · 4 แพลตฟอร์ม)"
        badge="ข้อมูลสำรวจจากทีม + ตรวจสอบกับเว็บจริง"
        footerLeft="แหล่งที่มา: ตารางสำรวจฟีเจอร์คู่แข่งของทีม (58 ข้อ) ตรวจสอบร่วมกับโค้ดจริงของ envyz-web"
        footerRight="7 / 17"
      >
        <div className="flex h-full flex-col justify-between gap-3">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
            <table className="w-full border-collapse text-[13.5px]">
              <thead>
                <tr className="bg-ink-900 text-white">
                  <th className="w-[24%] px-4 py-2.5 text-left font-medium">หมวดหมู่ฟีเจอร์ (รวม 58 ข้อ)</th>
                  <th className="w-[22%] bg-brand-700 px-3.5 py-2.5 text-left font-semibold">envyz.me</th>
                  <th className="w-[18%] px-3.5 py-2.5 text-left font-medium">UNNI</th>
                  <th className="w-[18%] px-3.5 py-2.5 text-left font-medium">HDmall</th>
                  <th className="w-[18%] px-3.5 py-2.5 text-left font-medium">GoWabi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-ink-900">1. ค้นหา &amp; ข้อมูลคลินิก <span className="font-normal text-ink-500">(13 ข้อ)</span></td>
                  <td className="bg-brand-50/35 px-3.5 py-2.5 text-ink-900">
                    ค้นหาชื่อ/คลินิก/พื้นที่/ช่วงราคา ✓<br />
                    <span className="text-xs text-ink-500">ขาด: ค้นหาตามปัญหาที่เกิด เช่น อาการหรือจุดที่กังวล, ย่านดัง/ท่องเที่ยว</span>
                  </td>
                  <td className="px-3.5 py-2.5 text-ink-700">ครบ + ค้นหาตามปัญหา/ย่านดัง/ท่องเที่ยวศัลยกรรม ✓</td>
                  <td className="px-3.5 py-2.5 text-ink-700">ครบ + ค้นหาตามปัญหา/ช่วงราคา ✓</td>
                  <td className="px-3.5 py-2.5 text-ink-700">ครบ + ย่านดัง/พื้นที่ใกล้ฉัน ✓</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-ink-900">2. ราคา, โปรฯ &amp; ส่วนลด <span className="font-normal text-ink-500">(7 ข้อ)</span></td>
                  <td className="bg-brand-50/35 px-3.5 py-2.5 text-ink-900">
                    ราคา/โปรฯ/ส่วนลด/สิทธิพันธมิตร ✓<br />
                    <span className="text-xs text-coral-500">ขาด: โค้ดส่วนลด &amp; Cashback</span>
                  </td>
                  <td className="px-3.5 py-2.5 text-ink-700">ราคา/โปรฯ/ส่วนลด ✓ <span className="text-xs text-ink-500">(ไม่มี Cashback)</span></td>
                  <td className="px-3.5 py-2.5 text-ink-700">ครบทั้งราคา, โค้ดส่วนลด &amp; Cashback ✓</td>
                  <td className="px-3.5 py-2.5 text-ink-700">ครบทั้ง Flash Deal, โค้ดส่วนลด &amp; Cashback ✓</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-ink-900">3. รีวิว &amp; ความน่าเชื่อถือ <span className="font-normal text-ink-500">(7 ข้อ)</span></td>
                  <td className="bg-brand-50/35 px-3.5 py-2.5 text-ink-900">
                    อ่าน/เขียน/คะแนน/จำนวนรีวิว ✓<br />
                    <span className="text-xs text-coral-500">ขาด: อัปโหลดรูปรีวิว &amp; Before/After</span>
                  </td>
                  <td className="px-3.5 py-2.5 text-ink-700">ครบทั้งหมด + รูป Before/After &amp; รางวัลรีวิว ✓</td>
                  <td className="px-3.5 py-2.5 text-ink-700">อ่านรีวิว/คะแนน/รูปรีวิว ✓</td>
                  <td className="px-3.5 py-2.5 text-ink-700">อ่าน/เขียน/คะแนน/รูปรีวิว ✓</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-ink-900">4. จอง, ปรึกษา, AI &amp; เวชระเบียน <span className="font-normal text-ink-500">(20 ข้อ)</span></td>
                  <td className="bg-brand-50 px-3.5 py-2.5 text-ink-900">
                    <strong>ผลตรวจสุขภาพ &amp; ใบรับรอง/X-Ray ✓</strong><br />
                    จองบนเว็บ + ตะกร้า + สมาชิก ✓ · ไร้ Popup
                  </td>
                  <td className="px-3.5 py-2.5 text-ink-700">
                    มี AI แชท &amp; ปรึกษาคลินิก ✓<br />
                    <span className="text-xs text-amber-600">*ต้องติดตั้งแอปเท่านั้นถึงจอง/ปรึกษาได้</span>
                  </td>
                  <td className="px-3.5 py-2.5 text-ink-700">จองบนเว็บ + ตะกร้า + บทความ SEO + บริการสุขภาพ ✓</td>
                  <td className="px-3.5 py-2.5 text-ink-700">
                    จองบนเว็บ + ตะกร้า + แจ้งเตือน ✓<br />
                    <span className="text-xs text-ink-500">(มี Popup โฆษณา, ไม่มีเวชระเบียน)</span>
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-ink-900">5. ช่องทางชำระเงิน <span className="font-normal text-ink-500">(11 ข้อ)</span></td>
                  <td className="bg-brand-50/35 px-3.5 py-2.5 text-ink-900">
                    บัตรเครดิต, PromptPay, envyz Wallet, ผ่อนชำระ (PaySo) ✓<br />
                    <span className="text-xs text-amber-600">ขาด: E-Wallet อื่น (TrueMoney / LINE Pay / ShopeePay)</span>
                  </td>
                  <td className="px-3.5 py-2.5 text-ink-700">บัตรเครดิต / โอน (ผ่อนชำระ: <em>ไม่แน่ใจ</em>)</td>
                  <td className="px-3.5 py-2.5 text-ink-700">บัตร, PromptPay, โอน, TrueMoney, ผ่อน 0% ✓</td>
                  <td className="px-3.5 py-2.5 text-ink-700">ครบสุด (ShopeePay, TrueMoney, LINE Pay, Alipay, ผ่อน) ✓</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-orange-50/90 px-4 py-2.5">
            <div className="text-[14.5px] text-orange-900">
              <strong>ช่องว่างที่ควรเร่งเสริม:</strong> โค้ดส่วนลด, การแสดงยอดผ่อน PaySo บนการ์ดบริการ, รูปรีวิว Before/After และช่องทาง E-Wallet เพิ่มเติม
            </div>
            <Matrix58Modal />
          </div>
        </div>
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 8: BRIDGE — WHAT BRANCH PRT ALREADY IMPROVED ====================
  {
    id: 'prt-bridge',
    title: '04 · หน้าคั่น: Branch PRT ปรับปรุงอะไรไปแล้วบ้าง (PRT → master)',
    notes:
      'ก่อนจะไปดูข้อเสนอฟีเจอร์ต่อยอด ขอคั่นด้วยภาพรวมสิ่งที่ทีมได้พัฒนาและปรับปรุง UI/UX เสร็จสมบูรณ์บน Branch PRT เพื่อเตรียม Merge เข้า master แล้วครับ ทั้งหมด 7 ฟีเจอร์เด่นและ 16 การยกระดับ UI ตั้งแต่ Navbar 2 ชั้น Realtime Search หน้าโปรโมชัน ไปจนถึงการใช้แต้มคลินิกลด 100% และ Mobile Responsive และใน 3 สไลด์ถัดไปจะเป็น Component จริงจากโค้ดบน Branch PRT ให้ดูเลยครับ',
    render: () => (
      <ShowcaseSlide
        kicker="04 · หน้าคั่น: งานที่ทำเสร็จแล้วก่อน Merge เข้า master"
        title="ก่อนดูข้อเสนอฟีเจอร์ใหม่: Branch PRT ปรับปรุงอะไรไปแล้วบ้าง?"
        badge="7 ฟีเจอร์เด่น · 16 UI/UX Upgrades"
        footerLeft="3 สไลด์ถัดไป (9–11) แสดง React 19 Components จริงที่รันจาก Branch PRT"
        footerRight="8 / 17"
      >
        <div className="flex h-full flex-col gap-3.5">
          {/* Clean Bridge Strip */}
          <div className="flex items-center justify-between rounded-2xl border border-brand-200 bg-white px-5 py-3 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <span className="rounded-lg bg-slate-100 px-3 py-1 font-mono text-xs font-semibold text-ink-700 border border-slate-200">
                master (เดิม)
              </span>
              <ArrowLeft className="h-4 w-4 text-brand-600" />
              <span className="rounded-lg bg-brand-600 px-3 py-1 font-mono text-xs font-semibold text-white shadow-xs">
                Branch: PRT (พร้อม Merge)
              </span>
            </div>
            <span className="text-xs font-medium text-ink-600">
              ปรับโฉมหน้าเว็บหลักให้ใช้งานลื่นไหลและสะอาดตาก่อนต่อยอดฟีเจอร์ใหม่
            </span>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700">
              <span>ชมตัวอย่าง Component จริง</span>
              <ArrowRight className="h-4 w-4" />
            </div>
          </div>

          {/* 3 Pillar Bento Grid */}
          <div className="grid flex-1 min-h-0 grid-cols-3 gap-4">
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div>
                <span className="inline-flex rounded-full bg-brand-50 px-3 py-0.5 text-xs font-semibold text-brand-700 border border-brand-200/70">
                  เสาหลักที่ 1 · หน้าแรก &amp; แถบนำทาง
                </span>
                <h3 className="mt-2.5 text-[18px] font-bold text-ink-900">Navbar 2 ชั้น, ค้นหาทันที &amp; หน้าแรก</h3>
                <ul className="mt-3 space-y-2 text-[13.8px] leading-relaxed text-ink-700">
                  <li>• <strong>Header 2 ชั้น + Scroll-Hide:</strong> โลโก้ใหม่ ช่องค้นหา Realtime กลางแถบ และซ่อนเมนูรองอัตโนมัติเวลาเลื่อน</li>
                  <li>• <strong>Homepage 1 แถว + Marquee:</strong> จัดเรียง 4 การ์ดต่อแถวไม่รกตา พร้อมแถบรีวิวหมุนวนและ Footer 4 คอลัมน์สมดุล</li>
                  <li>• <strong>Compact ProductCard:</strong> ยุบ location/rating ตัดชื่อ 1 บรรทัด และแสดงป้าย <code>ประหยัด ฿</code></li>
                  <li>• <strong>ToastHost + Progress Bar:</strong> แจ้งเตือนลอยระดับเว็บและแถบโหลดเวลาเปลี่ยนหน้า</li>
                </ul>
              </div>
              <PrtExtraModalTrigger
                tab="review"
                label="ดูตัวอย่างจริง: รีวิว Marquee & หน้า /review"
                urlLabel="https://envyz.me/review"
              />
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div>
                <span className="inline-flex rounded-full bg-sky-50 px-3 py-0.5 text-xs font-semibold text-sky-700 border border-sky-200/70">
                  เสาหลักที่ 2 · โปรโมชัน &amp; การค้นหา
                </span>
                <h3 className="mt-2.5 text-[18px] font-bold text-ink-900">หน้าโปรโมชัน, ตัวกรองราคา &amp; คลินิก</h3>
                <ul className="mt-3 space-y-2 text-[13.8px] leading-relaxed text-ink-700">
                  <li>• <strong>หน้า <code>/promotion</code> โฉมใหม่:</strong> โซน Top Deals, ชิปกรองส่วนลด 1 คลิก (<code>10%+ / 20%+ / 30%+</code>) และยอดประหยัด</li>
                  <li>• <strong>Unified Category Grid:</strong> ปรับ <code>/service</code>, <code>/health</code>, <code>/wellness</code> เป็นมาตรฐานเดียวกัน</li>
                  <li>• <strong>Price Range Slider &amp; Swipe Sheet:</strong> ลากช่วงราคา ฿0–฿50,000+ และปัดลงเพื่อปิดบนมือถือ</li>
                  <li>• <strong>หน้า /review &amp; Clinic SPA Tabs:</strong> กรองดาว แบ่งหน้า และสลับแท็บคลินิกไม่รีโหลด</li>
                </ul>
              </div>
              <PrtExtraModalTrigger
                tab="cart-booking"
                label="ดูตัวอย่างจริง: เตือนตะกร้าค้าง & นัดภายหลัง"
                urlLabel="https://envyz.me/cart (Cart Recovery & Appointment)"
              />
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div>
                <span className="inline-flex rounded-full bg-violet-50 px-3 py-0.5 text-xs font-semibold text-violet-700 border border-violet-200/70">
                  เสาหลักที่ 3 · จองคิว &amp; Mobile UX
                </span>
                <h3 className="mt-2.5 text-[18px] font-bold text-ink-900">มือถือ 390px, แต้มคลินิก &amp; โปรไฟล์</h3>
                <ul className="mt-3 space-y-2 text-[13.8px] leading-relaxed text-ink-700">
                  <li>• <strong>ใช้แต้มคลินิกลด 100% (฿0):</strong> นำแต้มจาก APSX มาลดในตะกร้าได้จริง</li>
                  <li>• <strong>ซื้อก่อน "นัดหมายภายหลัง" &amp; Cart Recovery:</strong> กรองเวลาที่ผ่านแล้วอัตโนมัติ + เตือนตะกร้าค้าง</li>
                  <li>• <strong>Mobile Bottom Sheet &amp; OTP 6 หลัก:</strong> หน้าเปลี่ยนเบอร์/OTP ปัดปิดได้เหมือนแอปมือถือ</li>
                  <li>• <strong>Thai Address 77 จังหวัด + 2 ภาษา:</strong> เติมตำบล/อำเภอ/จังหวัดอัตโนมัติ และแจ้งเตือน TH/EN</li>
                </ul>
              </div>
              <PrtExtraModalTrigger
                tab="address-otp"
                label="ดูตัวอย่างจริง: ที่อยู่ไทย 77 จังหวัด & OTP 6 หลัก"
                urlLabel="https://envyz.me/profile/account?tab=addresses"
              />
            </div>
          </div>
        </div>
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 9: PRT REAL PREVIEW (1/3) ====================
  {
    id: 'prt-navbar-home',
    title: 'Branch: PRT (1/3) — แถบเมนู 2 ชั้น, ค้นหาทันที และหน้าแรก',
    notes:
      'หน้านี้แสดงหน้าตา UI จริงจาก Branch PRT ที่พร้อม Merge เข้า master ครับ ด้านบนคือ Real 2-Tier White Header พร้อมโลโก้จริง ช่องค้นหา Realtime ตรงกลาง ธงภาษา TH/EN กระดิ่งแจ้งเตือน หัวใจ ตะกร้า และชื่อผู้ใช้ ด้านล่างคือหมวดหมู่ ServiceBlogs และการ์ด ProductCard ที่แสดงส่วนลด Coral และป้ายประหยัดครับ',
    render: () => (
      <ShowcaseSlide
        kicker="04 · Component Preview · Branch: PRT (1/3)"
        title="แถบเมนู 2 ชั้น, ค้นหาแบบทันที & การ์ดบริการโฉมใหม่"
        badge="Real React 19 UI · พร้อมขึ้นใช้งานจริง"
        footerLeft="Component จริง: Header.jsx · HeaderSearchRealtime.jsx · Items.jsx · ServiceBlogs.jsx · productCard.jsx"
        footerRight="9 / 17"
      >
        <BrowserViewport src="/preview/prt-home" urlLabel="https://envyz.me/" />
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 10: PRT REAL PREVIEW (2/3) ====================
  {
    id: 'prt-promotion-filter',
    title: 'Branch: PRT (2/3) — หน้าโปรโมชัน /promotion & ตัวกรองช่วงราคา',
    notes:
      'ส่วนที่สองของงานที่ทำเสร็จใน Branch PRT คือหน้าโปรโมชัน /promotion แบบ Deal Discovery ที่เน้น Top Deals ลดแรง ชิปส่วนลด 1 คลิก และปุ่มสลับไปดู Sidebar ตัวกรองช่วงราคา SideTabFilters.jsx ที่กดใช้งานได้จริงครับ',
    render: () => (
      <ShowcaseSlide
        kicker="04 · Component Preview · Branch: PRT (2/3)"
        title="หน้าโปรโมชัน /promotion (Top Deals) & ตัวกรองช่วงราคา"
        badge="สลับดู SideTabFilters ได้ในหน้าต่าง"
        footerLeft="Component จริง: PromotionComponent.jsx · productCard.jsx · SideTabFilters.jsx"
        footerRight="10 / 17"
      >
        <BrowserViewport src="/preview/prt-promo" urlLabel="https://envyz.me/promotion" />
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 11: PRT REAL PREVIEW (3/3) ====================
  {
    id: 'prt-mobile-ux',
    title: 'Branch: PRT (3/3) — Mobile <sm Responsive UX & Profile Sheet',
    notes:
      'หน้านี้รันภายในกรอบมือถือความกว้าง 390px จริง เพื่อให้เห็นพฤติกรรม Mobile Responsive บนหน้าจอเล็ก (<sm) ทั้ง BottomNav ด้านล่าง Header มือถือ และหน้าจัดการบัญชีที่กดปุ่มเปลี่ยนเบอร์โทรศัพท์เพื่อเปิด Bottom Sheet ขึ้นมาเหมือนแอปพลิเคชันจริงครับ',
    render: () => (
      <ShowcaseSlide
        kicker="04 · Component Preview · Branch: PRT (3/3)"
        title="Mobile <sm Responsive UX, เปลี่ยนเบอร์ Bottom Sheet & กระเป๋าเงิน"
        badge="390px Real Mobile Viewport"
        footerLeft="กดปุ่ม 'เปลี่ยน' ข้างเบอร์ 0935558379 ในกรอบมือถือซ้ายเพื่อเปิด Bottom Sheet จริงได้ทันที"
        footerRight="11 / 17"
      >
        <div className="grid h-full min-h-0 grid-cols-12 gap-5">
          <div className="col-span-5 h-full min-h-0">
            <PhoneViewport src="/preview/prt-mobile?screen=profile" label="บัญชีส่วนตัว · เปลี่ยนเบอร์ Sheet" />
          </div>
          <div className="col-span-5 h-full min-h-0">
            <PhoneViewport src="/preview/prt-mobile?screen=wallet" label="กระเป๋าเงิน envyz & แต้มคลินิก" />
          </div>
          <div className="col-span-2 flex flex-col justify-center gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="text-xs font-bold text-brand-700">1. Bottom Sheet มือถือ</div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-ink-600">
                หน้าเปลี่ยนเบอร์ / ยืนยัน OTP ลอยขึ้นจากขอบล่าง ปัดลงเพื่อปิดได้
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="text-xs font-bold text-brand-700">2. Wallet SPA &amp; แต้ม</div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-ink-600">
                สลับแท็บเติมเงินและแต้มคลินิกโดยไม่โหลดหน้าซ้ำ
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="text-xs font-bold text-brand-700">3. BottomNav + 2 ภาษา</div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-ink-600">
                เมนู 5 ช่องด้านล่าง + แจ้งเตือน TH/EN ครบในแท็บเดียว
              </p>
            </div>
          </div>
        </div>
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 12: PROPOSED FEATURES OVERVIEW ====================
  {
    id: 'proposed-features',
    title: '05 · ฟีเจอร์ที่น่าสนใจที่เสนอเพิ่มใน envyz.me',
    notes:
      'ถัดจากงานบน Branch PRT นี่คือข้อเสนอฟีเจอร์ต่อยอดบน branch feat/ui-refresh-v2-prototype ครับ แบ่งเป็น 3 ด้าน คือ ด้านที่ 1 ช่วยค้นหาและตัดสินใจง่ายขึ้น เช่น เปรียบเทียบแพ็กเกจ, แบบสอบถามแนะนำบริการ และแผนที่คลินิกใกล้ฉัน ด้านที่ 2 เพิ่มความคุ้มค่าและความน่าเชื่อถือ เช่น แสดงยอดผ่อนชำระ PaySo บนการ์ดบริการ, รีวิวแนบรูป, ทีมแพทย์ และโค้ดส่วนลด ด้านที่ 3 ดูแลลูกค้าต่อเนื่อง เช่น แจ้งเตือนนัดซ้ำ, จองเป็นคู่ และผู้ช่วย AI และ 2 สไลด์ถัดไปจะมีตัวอย่างจริงให้ลองกดดูครับ',
    render: () => (
      <ShowcaseSlide
        kicker="05 · ข้อเสนอฟีเจอร์ใหม่"
        title="ฟีเจอร์ที่น่าสนใจที่เสนอเพิ่มใน envyz.me"
        badge="สรุปแนวทางต่อยอดแพลตฟอร์ม"
        footerLeft="หมายเหตุ: คัดเลือกจากจุดเด่นคู่แข่งและต่อยอดจากจุดแข็งของระบบ envyz.me (ชมตัวอย่างจริงในสไลด์ 13–14)"
        footerRight="12 / 17"
      >
        <div className="grid h-full grid-cols-3 gap-4">
          {/* Group 1 */}
          <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="rounded-xl bg-brand-50 px-3.5 py-2.5 border border-brand-200/70">
              <div className="text-[11.5px] font-bold uppercase tracking-wider text-brand-700">ด้านที่ 1</div>
              <div className="text-[17.5px] font-bold text-brand-900">ช่วยค้นหาและตัดสินใจง่ายขึ้น</div>
            </div>
            <ul className="mt-3.5 space-y-2.5 text-[14px] leading-relaxed text-ink-700">
              <li className="flex gap-2"><span className="text-brand-500 font-bold">•</span><span><strong>เปรียบเทียบแพ็กเกจเคียงข้างกัน:</strong> เลือกเทียบราคา ส่วนลด และคลินิกได้สูงสุด 4 รายการ</span></li>
              <li className="flex gap-2"><span className="text-brand-500 font-bold">•</span><span><strong>ปุ่มปรึกษาก่อนจองผ่าน LINE:</strong> ทักสอบถามข้อมูลบริการเบื้องต้นพร้อมส่งชื่อบริการอัตโนมัติ</span></li>
              <li className="flex gap-2"><span className="text-brand-500 font-bold">•</span><span><strong>ค้นหาตามปัญหาที่กังวล + แบบสอบถาม:</strong> ตอบคำถามสั้นๆ เพื่อแนะนำบริการที่ตรงกับปัญหาผิวหรือสุขภาพ</span></li>
              <li className="flex gap-2"><span className="text-brand-500 font-bold">•</span><span><strong>แผนที่คลินิกใกล้ฉัน &amp; ไดเรกทอรีคลินิก (/clinics):</strong> สลับดูแผนที่ปักหมุดคลินิกและกรองจังหวัด/ใกล้ฉัน</span></li>
              <li className="flex gap-2"><span className="text-brand-500 font-bold">•</span><span><strong>สรุปรายละเอียดแพ็กเกจแบบอ่านง่าย:</strong> แยกสิ่งที่รวม การเตรียมตัว และเงื่อนไขชัดเจน</span></li>
            </ul>
          </div>

          {/* Group 2 */}
          <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="rounded-xl bg-blue-50 px-3.5 py-2.5 border border-blue-200/70">
              <div className="text-[11.5px] font-bold uppercase tracking-wider text-blue-700">ด้านที่ 2</div>
              <div className="text-[17.5px] font-bold text-blue-950">เพิ่มความคุ้มค่าและความน่าเชื่อถือ</div>
            </div>
            <ul className="mt-3.5 space-y-2.5 text-[14px] leading-relaxed text-ink-700">
              <li className="flex gap-2"><span className="text-blue-500 font-bold">•</span><span><strong>แสดงยอดผ่อนชำระ (PaySo) บนการ์ดบริการ:</strong> ต่อยอดระบบผ่อนชำระผ่าน PaySo ที่มีอยู่แล้ว โดยคำนวณและแสดงยอดผ่อนต่อเดือนบนการ์ดบริการและหน้าเปรียบเทียบให้เห็นชัดเจนตั้งแต่ก่อนชำระเงิน</span></li>
              <li className="flex gap-2"><span className="text-blue-500 font-bold">•</span><span><strong>รีวิวแนบรูป &amp; คลินิกตอบกลับ:</strong> ดูรูปประกอบจริง (ก่อน-หลังทำ) กรองตามดาว และมีแท็กความประทับใจ</span></li>
              <li className="flex gap-2"><span className="text-blue-500 font-bold">•</span><span><strong>แท็บทีมแพทย์ &amp; รีวิวคลินิก:</strong> แสดงข้อมูลแพทย์ ใบประกอบวิชาชีพ และเลขใบอนุญาตคลินิก</span></li>
              <li className="flex gap-2"><span className="text-blue-500 font-bold">•</span><span><strong>โค้ดส่วนลด &amp; ดีลนับถอยหลัง:</strong> กรอกโค้ดลดราคาในตะกร้าและกระตุ้นการตัดสินใจด้วยเวลานับถอยหลัง</span></li>
              <li className="flex gap-2"><span className="text-blue-500 font-bold">•</span><span><strong>บทความให้ความรู้สุขภาพและความงาม:</strong> เชื่อมบทความเข้ากับบริการที่จองได้ทันที</span></li>
            </ul>
          </div>

          {/* Group 3 */}
          <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="rounded-xl bg-violet-50 px-3.5 py-2.5 border border-violet-200/70">
              <div className="text-[11.5px] font-bold uppercase tracking-wider text-violet-700">ด้านที่ 3</div>
              <div className="text-[17.5px] font-bold text-violet-950">ดูแลลูกค้าต่อเนื่อง</div>
            </div>
            <ul className="mt-3.5 space-y-2.5 text-[14px] leading-relaxed text-ink-700">
              <li className="flex gap-2"><span className="text-violet-500 font-bold">•</span><span><strong>แจ้งเตือนนัดซ้ำอัตโนมัติ:</strong> เตือนลูกค้าเมื่อถึงเวลานัดครั้งถัดไปจากคอร์สคงเหลือที่มีอยู่</span></li>
              <li className="flex gap-2"><span className="text-violet-500 font-bold">•</span><span><strong>จองเป็นคู่ / หลายคนในครั้งเดียว:</strong> ชวนคนในครอบครัวหรือเพื่อนเข้ารับบริการพร้อมกันได้</span></li>
              <li className="flex gap-2"><span className="text-violet-500 font-bold">•</span><span><strong>ผู้ช่วย AI แนะนำบริการ:</strong> ตอบคำถามเบื้องต้น เปรียบเทียบหัตถการ และแนะนำแพ็กเกจตรงงบ</span></li>
              <li className="flex gap-2"><span className="text-violet-500 font-bold">•</span><span><strong>บัตรของขวัญ (Gift Voucher):</strong> ซื้อแพ็กเกจสุขภาพหรือความงามส่งเป็นของขวัญให้คนสำคัญได้ทันที</span></li>
            </ul>
          </div>
        </div>
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 13: V2 DISCOVERY REAL PREVIEW ====================
  {
    id: 'v2-discovery',
    title: '05 · Component Preview ฟีเจอร์ต่อยอด (1/2) — Discovery & แผนที่คลินิก',
    notes:
      'หน้านี้แสดงต้นแบบจริงด้านการค้นหาและตัดสินใจบน branch feat/ui-refresh-v2-prototype ครับ ด้านบนสามารถคลิกสลับดูได้ทั้ง Split Hero โฉมใหม่ แบบสอบถามปัญหาที่กังวล 3 ขั้นตอน และแผนที่คลินิกใกล้ฉันกับไดเรกทอรี /clinics ครับ',
    render: () => (
      <ShowcaseSlide
        kicker="05 · Component Preview · ข้อเสนอฟีเจอร์ใหม่ (1/2)"
        title="ช่วยค้นหาและตัดสินใจ: Split Hero, Quiz ปัญหาที่กังวล & แผนที่คลินิก"
        badge="feat/ui-refresh-v2-prototype"
        footerLeft="Component จริง: Herobar.jsx · ConcernQuizSection.jsx · ClinicsDirectory.jsx · InteractiveClinicMap.jsx"
        footerRight="13 / 17"
      >
        <BrowserViewport src="/preview/v2-discovery" urlLabel="https://envyz.me/ (v2 Discovery Prototype)" />
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 14: V2 CONVERSION & CARE REAL PREVIEW ====================
  {
    id: 'v2-conversion-care',
    title: '05 · Component Preview ฟีเจอร์ต่อยอด (2/2) — Compare, ทีมแพทย์, นัดซ้ำ & AI',
    notes:
      'ด้านที่สองของต้นแบบฟีเจอร์ต่อยอดครับ กดสลับดูหน้า Compare เทียบแพ็กเกจเคียงข้างกันพร้อมคำนวณผ่อน 0%, แท็บทีมแพทย์กับรีวิวคลินิก, แบนเนอร์เตือนนัดซ้ำจากคอร์สคงเหลือ และปุ่มเปิดผู้ช่วย envyz AI Concierge ครับ',
    render: () => (
      <ShowcaseSlide
        kicker="05 · Component Preview · ข้อเสนอฟีเจอร์ใหม่ (2/2)"
        title="ความคุ้มค่า, น่าเชื่อถือ & ดูแลต่อเนื่อง: Compare, ทีมแพทย์, นัดซ้ำ & AI"
        badge="กดทดลอง Compare & AI Concierge ได้จริง"
        footerLeft="Component จริง: ComparePage.jsx · ClinicDoctorsTab.jsx · ClinicReviewsTab.jsx · SmartRebookBanner.jsx · AiConciergeDrawer.jsx"
        footerRight="14 / 17"
      >
        <BrowserViewport src="/preview/v2-conversion" urlLabel="https://envyz.me/compare (v2 Conversion Prototype)" />
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 15: EXPERIMENTAL BRANCHES (1/2) — QA MOCK ====================
  {
    id: 'exp-qamock',
    title: '06 · พื้นที่ทดลองไอเดีย (1/2) — feat/qa-mock-data-v1 (จำลองข้อมูล & ระดับสมาชิก)',
    notes:
      'นอกเหนือจากงานหลัก เรายังมีการแตก Branch ทดลองออกมาต่างหากเพื่อทดสอบและสร้างหน้าจอตัวอย่างโดยไม่กระทบเว็บไซต์จริงครับ ฝั่งนี้คือ branch feat/qa-mock-data-v1 ที่จำลองข้อมูลสมาชิก รีวิว และผลตรวจหลายคลินิกจนช่วยทดสอบเพิ่มได้อีก 19 รายการ สามารถกดสลับระดับสมาชิก Silver ถึง Diamond เพื่อดูบัตรสมาชิกจริงเปลี่ยนทันทีครับ',
    render: () => (
      <ShowcaseSlide
        kicker="06 · พื้นที่ทดลองไอเดียและหน้าจอตัวอย่าง (1/2)"
        title="การแตก Branch ทดลองไอเดีย: ระบบจำลองข้อมูล & ระดับสมาชิก (feat/qa-mock-data-v1)"
        badge="แยกพื้นที่ชัดเจน ไม่กระทบผู้ใช้จริง"
        footerLeft="Component จริง: ENVYZMember (envyzmember.jsx) · QaMockBar.jsx"
        footerRight="15 / 17"
      >
        <div className="flex h-full min-h-0 flex-col gap-2.5">
          <div className="flex shrink-0 items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="rounded bg-slate-100 px-2.5 py-0.5 font-mono font-semibold text-ink-700 border border-slate-200">master</span>
              <span className="text-ink-500">←</span>
              <span className="rounded bg-brand-600 px-2.5 py-0.5 font-mono font-semibold text-white">PRT (พร้อมใช้งาน)</span>
              <span className="text-ink-500 px-1">→ แตกสาขาทดลอง:</span>
              <span className="rounded bg-blue-50 px-2.5 py-0.5 font-mono font-semibold text-blue-700 border border-blue-200">feat/qa-mock-data-v1</span>
              <span className="rounded bg-orange-50 px-2.5 py-0.5 font-mono font-semibold text-orange-700 border border-orange-200">feat/ui-refresh-v2-prototype</span>
            </div>
            <span className="text-ink-500">ช่วยตรวจ UI ที่ยังไม่มีข้อมูลจริงเพิ่ม 19 รายการ</span>
          </div>

          <BrowserViewport
            src="/preview/exp-qamock"
            urlLabel="https://envyz.me/profile/envyzmember?qa_mock=1"
          />
        </div>
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 16: EXPERIMENTAL BRANCHES (2/2) — V2 CART ====================
  {
    id: 'exp-v2-cart',
    title: '06 · พื้นที่ทดลองไอเดีย (2/2) — feat/ui-refresh-v2-prototype (ตะกร้า & โค้ดส่วนลด)',
    notes:
      'อีกหนึ่งหน้าจอตัวอย่างจาก branch feat/ui-refresh-v2-prototype คือหน้าตะกร้าสินค้า shoppingCart.jsx ครับ รวมความสามารถทั้งช่องกรอก Promo Code (ENVYZ200 / WELCOME10 / BEAUTY300), การใช้แต้มสะสมคลินิกลด 100%, ตัวเลือกนัดหมายภายหลัง และหน้าต่างเลือกวันเวลานัดหมายครับ',
    render: () => (
      <ShowcaseSlide
        kicker="06 · พื้นที่ทดลองไอเดียและหน้าจอตัวอย่าง (2/2) · feat/ui-refresh-v2-prototype"
        title="ตัวอย่างหน้าตะกร้า & Checkout: โค้ดส่วนลด, ใช้แต้มคลินิก & นัดหมายภายหลัง"
        badge="Real shoppingCart.jsx"
        footerLeft="Component จริง: shoppingCart.jsx (Promo Code · ClinicPointsRedeemBox · Book Later · CartAppointmentModal)"
        footerRight="16 / 17"
      >
        <BrowserViewport src="/preview/exp-cart" urlLabel="https://envyz.me/cart" />
      </ShowcaseSlide>
    ),
  },

  // ==================== SLIDE 17: SUMMARY ====================
  {
    id: 'summary',
    title: '07 · สรุปผลการดำเนินงาน',
    notes:
      'โดยสรุปภาพรวมตลอดการฝึกงานที่ผ่านมา เราได้ช่วยตรวจสอบและทดสอบระบบเว็บ envyz.me อย่างเป็นระบบจนใช้งานได้เสถียร ปรับปรุงหน้าตาและการใช้งานบนมือถือให้สะดวกขึ้น ประสานงานเชื่อมต่อข้อมูลข้ามทีมอย่างชัดเจน รวมถึงศึกษาเปรียบเทียบกับคู่แข่งและสร้างตัวอย่างฟีเจอร์ใหม่ๆ ให้ทีมเห็นภาพจริงครับ',
    render: () => (
      <ShowcaseSlide
        kicker="07 · บทสรุป"
        title="สรุปผลการดำเนินงาน"
        footerLeft="envyz.me — รายงานความคืบหน้าการฝึกงาน"
        footerRight="17 / 17"
      >
        <div className="grid h-full grid-cols-2 grid-rows-2 gap-4">
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 font-bold text-emerald-700">01</span>
                <h3 className="text-[20px] font-bold text-ink-900">ตรวจสอบคุณภาพระบบอย่างละเอียด</h3>
              </div>
              <p className="mt-3 text-[16px] leading-relaxed text-ink-600">
                วางแผนและทดสอบการใช้งานทั้งเว็บครอบคลุม <strong>607 รายการ</strong> จนผ่านกว่า 94% และช่วยติดตามแก้ไขปัญหาเดิมจนใช้งานได้ราบรื่นไม่มีรายการไม่ผ่านคงค้าง
              </p>
            </div>
            <div className="text-xs font-medium text-emerald-700">ผลลัพธ์: 572 ผ่าน · 0 ไม่ผ่าน</div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 font-bold text-sky-700">02</span>
                <h3 className="text-[20px] font-bold text-ink-900">ยกระดับประสบการณ์ใช้งานบนมือถือ</h3>
              </div>
              <p className="mt-3 text-[16px] leading-relaxed text-ink-600">
                ปรับปรุงหน้าเว็บไซต์ การค้นหา ตะกร้าสินค้า การจองคิว โปรโมชัน และการจัดการข้อมูลส่วนตัวบน Branch <code className="font-mono text-sky-700">PRT</code> ให้ใช้งานง่าย สบายตา และคล่องตัวมากขึ้น
              </p>
            </div>
            <div className="text-xs font-medium text-sky-700">ผลลัพธ์: 7 ฟีเจอร์เด่น · พร้อม Merge เข้า master</div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 font-bold text-violet-700">03</span>
                <h3 className="text-[20px] font-bold text-ink-900">ประสานงานระหว่างทีมอย่างเป็นระบบ</h3>
              </div>
              <p className="mt-3 text-[16px] leading-relaxed text-ink-600">
                จดบันทึกข้อกำหนดและจุดเชื่อมต่อกับระบบหลังบ้านและระบบคลินิกไว้อย่างชัดเจน ช่วยลดความคลาดเคลื่อนในการทำงานร่วมกันข้ามทีม
              </p>
            </div>
            <div className="text-xs font-medium text-violet-700">ผลลัพธ์: บันทึกข้อตกลงการซิงก์ครบถ้วน</div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 font-bold text-orange-700">04</span>
                <h3 className="text-[20px] font-bold text-ink-900">วิเคราะห์ตลาดและสร้างตัวอย่างฟีเจอร์ใหม่</h3>
              </div>
              <p className="mt-3 text-[16px] leading-relaxed text-ink-600">
                ศึกษาจุดเด่น-จุดด้อยของคู่แข่งในตลาดครบ 58 หัวข้อ พร้อมจัดทำหน้าจอตัวอย่างที่กดทดลองได้จริงเพื่อใช้ประกอบการตัดสินใจพัฒนาต่อของทีม
              </p>
            </div>
            <div className="text-xs font-medium text-orange-700">ผลลัพธ์: วิเคราะห์ 3 คู่แข่ง + ต้นแบบใช้งานจริง</div>
          </div>
        </div>
      </ShowcaseSlide>
    ),
  },
];
