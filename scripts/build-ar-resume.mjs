// Generate the Arabic resume from the same approved data used by the website.
import { chromium } from "@playwright/test";
import { readFile, writeFile, mkdir } from "node:fs/promises";
const career = JSON.parse(await readFile("src/data/career.json", "utf8"));
const { saudiMobile } = JSON.parse(await readFile("src/data/contact.json", "utf8"));
const internationalPhone = `+966${saudiMobile.slice(1)}`;
const displayPhone = internationalPhone.replace(/^(\+966)(\d{2})(\d{3})(\d{4})$/, "$1 $2 $3 $4");
// Numbers need their own LTR text runs: Arabic shaping alone does not preserve
// digit order in PDF text extraction, even when the page looks correct.
const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const e = (value) =>
  escapeHtml(value)
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(
      /(?<![A-Za-z0-9])\d+\+?(?![A-Za-z0-9])/g,
      (number) => `<bdi dir="ltr" class="number">${number}</bdi>`,
    );
const font = await readFile(process.env.ARABIC_CV_FONT || "C:/Windows/Fonts/tahoma.ttf");
const bold = await readFile(process.env.ARABIC_CV_BOLD_FONT || "C:/Windows/Fonts/tahomabd.ttf");
const role = (r) => {
  // Keep the entire machine-readable interval in a single LTR text run. The
  // Arabic month names remain visible, while an unknown end month stays absent.
  const range = `${r.startMonth} - ${r.endMonth || r.endYear}`;
  const months = r.date.ar.split(" - ").map((date) => date.replace(/[٠-٩0-9]/g, "").trim());
  const monthLabel = r.endMonth ? months.join(" — ") : `${months[0]} — شهر النهاية غير مؤكد`;
  return `<article><h3><bdi dir="ltr">${e(r.company.en)}</bdi> <span>— ${e(r.role.ar)}</span></h3><div class="meta"><bdi dir="ltr" class="dates latin">${range}</bdi> · <span>${e(monthLabel)}</span> · ${e(r.mode.ar)}</div><p>${e(r.description.ar)}</p></article>`;
};
const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>أنس ناصر — السيرة المهنية لتطوير الويب والمتاجر</title><style>
@font-face{font-family:CVArabic;src:url(data:font/ttf;base64,${font.toString("base64")});font-weight:400}@font-face{font-family:CVArabic;src:url(data:font/ttf;base64,${bold.toString("base64")});font-weight:500}
.dates{display:inline-block;unicode-bidi:isolate}@page{size:A4;margin:13mm 15mm}*{box-sizing:border-box}body{font-family:CVArabic,Arial,sans-serif;color:#192439;margin:0;font-size:10.3pt;line-height:1.53}bdi[dir=ltr],.latin{font-family:Arial,sans-serif}h1,h2,h3,p{margin:0}h1{font-size:24pt;font-weight:500}h2{font-size:13pt;font-weight:500;color:#284b85;border-bottom:1px solid #c7d2e2;padding-bottom:3pt;margin:12pt 0 6pt}h3{font-size:11.1pt;font-weight:500}h3 span{font-weight:400}article{margin:0 0 8pt;break-inside:avoid}a{color:#244e85;text-decoration:none}.meta{font-size:9.2pt;color:#455167;margin:2pt 0}.role-title{color:#284b85;font-size:13pt;margin:2pt 0 5pt}.links{font:9pt/1.6 Arial,sans-serif;direction:ltr;text-align:right}.summary{margin-top:8pt}.skill{margin-bottom:4pt}.note{font-size:9.3pt;color:#455167;margin-top:7pt}.sheet{break-after:page}.sheet:last-child{break-after:auto}.page-title{font-size:10pt;color:#455167;border-bottom:1px solid #c7d2e2;padding-bottom:6pt}.examples p{margin-bottom:4pt}.availability{margin-top:8pt;border-top:1px solid #c7d2e2;padding-top:6pt;font-size:9.5pt}
</style></head><body><section class="sheet"><header><h1>أنس ناصر</h1><p class="latin" dir="ltr">${e(career.name.en)}</p><p class="role-title">${e(career.title.ar)} | <bdi dir="ltr">React · Next.js · WordPress</bdi></p><p>الرياض، السعودية · فرص في جميع مناطق المملكة</p><p class="links"><a href="tel:${internationalPhone}">${displayPhone}</a> | <a href="mailto:anas.coding404@gmail.com">anas.coding404@gmail.com</a><br><a href="https://anas-codex.vercel.app/">anas-codex.vercel.app</a> | <a href="https://github.com/AnasCodex">github.com/AnasCodex</a> | <a href="https://www.linkedin.com/in/anascodex/">linkedin.com/in/anascodex</a></p></header><p class="summary">${e(career.summary.ar)}</p><h2>المهارات الأساسية</h2><p class="skill"><bdi dir="ltr">React · Next.js · JavaScript · TypeScript · HTML · CSS · Tailwind CSS</bdi> — واجهات عربية وإنجليزية متجاوبة.</p><p class="skill"><bdi dir="ltr">WordPress · Elementor · WooCommerce · Salla · Shopify</bdi> — إدارة المحتوى وبيانات المنتجات والأسعار.</p><p class="skill">ربط <bdi dir="ltr">REST API</bdi>، و<bdi dir="ltr">Git/GitHub</bdi>، والتهيئة التقنية لمحركات البحث والصيانة ودعم الاستضافة و<bdi dir="ltr">DNS</bdi> وتنسيق التسليم التقني.</p><p class="skill"><bdi dir="ltr">Claude · ChatGPT</bdi> — مساعدة في البرمجة وتصحيح الأخطاء والنماذج الأولية و<bdi dir="ltr">Vibe Coding</bdi>.</p><h2>الخبرة لدى الشركات</h2>${career.roles
  .filter((r) => r.group === "company")
  .map(role)
  .join("")}</section>
<section class="sheet"><p class="page-title">أنس ناصر — الخبرات المستقلة والأعمال المختارة</p><h2>المشاريع المستقلة والدوام الجزئي</h2>${career.roles
  .filter((r) => r.group === "independent")
  .map(role)
  .join(
    "",
  )}<p class="note">${e(career.experienceNote.ar)}</p><h2>أمثلة من نطاق العمل</h2><div class="examples"><p><strong>المواقع التعريفية:</strong> تطوير المواقع بالكامل لـ<bdi dir="ltr">Kripton · Motion Lab · Theqa · Emad</bdi>؛ العمل في عماد هو الموقع التعريفي وليس بناء المنصة كاملة.</p><p class="links"><a href="https://kripton.sa/">kripton.sa</a> | <a href="https://motionlab.sa/">motionlab.sa</a> | <a href="https://theqa-technology.sa/">theqa-technology.sa</a> | <a href="https://emad-app.sa/">emad-app.sa</a></p><p><strong>المتاجر:</strong> ${e(career.commerce.ar)} المساهمة الموثقة في الأمثلة التالية هي بيانات المنتجات والأسعار.</p><p class="links">${career.sallaExamples.map((url) => `<a href="${escapeHtml(url)}">${e(new URL(url).hostname)}</a>`).join(" | ")}</p><p><strong>الموقع الشخصي:</strong> تطوير الموقع العربي والإنجليزي بمساعدة <bdi dir="ltr">Claude</bdi> و<bdi dir="ltr">ChatGPT</bdi> مثال عملي على توظيف الأدوات في البرمجة.</p></div><h2>التعليم واللغات</h2><p>${e(career.education.degree.ar)} — ${e(career.education.institution.ar)} — <bdi dir="ltr" class="number">2021</bdi></p><p>العربية — اللغة الأم · ${e(career.languages.ar)}</p><p class="availability">${e(career.availability.ar)}</p></section></body></html>`;
await mkdir(".audit/career-20261116", { recursive: true });
await writeFile(".audit/career-20261116/resume-ar.html", html);
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({
    path: ".audit/career-20261116/Anas_Naser_CV_AR.pdf",
    printBackground: true,
    preferCSSPageSize: true,
    tagged: true,
  });
  console.log(
    "Arabic PDF candidate generated; inspect rendered pages and extracted text before copying to public/resume.",
  );
} finally {
  await browser.close();
}
