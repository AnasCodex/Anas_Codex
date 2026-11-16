import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const url = process.env.QA_URL || "http://127.0.0.1:3010";
const folder = "qa/career-20261116";
await mkdir(folder, { recursive: true });
const manifests = JSON.parse(await readFile("src/data/resume-assets.json", "utf8"));
const data = JSON.parse(await readFile("src/data/career.json", "utf8"));
// Expected chronology deliberately independent of the rendering helper.
const company = [
  ["ATEQANIA", "Mar 2024 - Jun 2026", "مارس ٢٠٢٤ - يونيو ٢٠٢٦", "Part-time"],
  ["NQ7GROUP", "Oct 2022 - Feb 2024", "أكتوبر ٢٠٢٢ - فبراير ٢٠٢٤", "Full-time"],
  ["Meem Graphics", "Jun 2022 - Oct 2022", "يونيو ٢٠٢٢ - أكتوبر ٢٠٢٢", "Full-time"],
  ["BlackGem Tech", "Nov 2021 - 2022", "نوفمبر ٢٠٢١ - ٢٠٢٢", "Full-time"],
];
const independent = [
  [
    "Trust & Build for Information Technology",
    "Aug 2024 - Oct 2026",
    "أغسطس ٢٠٢٤ - أكتوبر ٢٠٢٦",
    "Freelance",
  ],
  ["Rising Point", "May 2025 - Aug 2026", "مايو ٢٠٢٥ - أغسطس ٢٠٢٦", "Freelance"],
  ["Jeetroom", "Apr 2024 - Oct 2024", "أبريل ٢٠٢٤ - أكتوبر ٢٠٢٤", "Part-time"],
  [
    "NERDO for IT and Multimedia Services",
    "May 2021 - Jun 2023",
    "مايو ٢٠٢١ - يونيو ٢٠٢٣",
    "Freelance",
  ],
];
expect(data.roles.find((r) => r.company.en === "BlackGem Tech").endMonth).toBeNull();
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ reducedMotion: "reduce" });
const page = await context.newPage();
let checks = 1;
const errors = [],
  accessibility = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
try {
  for (const locale of ["ar", "en"])
    for (const theme of ["dark", "light"])
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
        const prefix = locale === "ar" ? "/" : "/en/";
        await page.goto(url + prefix);
        if ((await page.locator("html").getAttribute("data-theme")) !== theme)
          await page.locator(".theme-toggle").click();
        for (const route of [
          "",
          "about/",
          "resume/",
          "expertise/",
          "contact/",
          "projects/luxury-care/",
          "projects/emad/",
          "projects/bawsala/",
        ]) {
          if (route) await page.goto(url + prefix + route);
          await page.evaluate(() => document.fonts.ready);
          expect(await page.locator("html").getAttribute("dir")).toBe(
            locale === "ar" ? "rtl" : "ltr",
          );
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          ).toBe(true);
          const body = await page.locator("body").innerText();
          expect(body).not.toMatch(
            /available immediately|متاح للعمل فور|7\+ years|٧\+|Graphic design|التصميم الجرافيكي|UI\/UX Designer|Sep 2022|سبتمبر ٢٠٢٢/i,
          );
          const person = await page
            .locator('script[type="application/ld+json"]')
            .evaluateAll((es) =>
              es.map((e) => JSON.parse(e.textContent)).find((x) => x["@type"] === "Person"),
            );
          expect(person.name).toBe("Anas Naser Abdulelah Salam");
          expect(person.jobTitle).toBe("Web & E-Commerce Developer");
          expect(person.description).toContain("employer-sponsored work authorization");
          expect(person).not.toHaveProperty("worksFor");
          expect(person.knowsAbout).not.toContain("Figma");
          checks += 8;
          if (["", "about/", "resume/"].includes(route)) {
            const groups = page.locator(".career-group");
            await expect(groups).toHaveCount(2);
            for (const [g, rows] of [company, independent].entries()) {
              const items = groups.nth(g).locator(".journey-item");
              await expect(items).toHaveCount(4);
              for (const [i, [name, enDate, arDate, type]] of rows.entries()) {
                await expect(items.nth(i).locator("h3")).toHaveText(name);
                await expect(items.nth(i).locator(".journey-date p")).toHaveText(
                  locale === "ar" ? arDate : enDate,
                );
                if (locale === "en")
                  await expect(items.nth(i).locator(".journey-mode")).toContainText(type);
                checks += 3;
              }
            }
            await expect(page.locator(".journey-note")).toContainText(
              locale === "ar" ? "شهر المغادرة غير مؤكد" : "departure month is unconfirmed",
            );
            checks++;
          }
          if (route === "resume/") {
            for (const item of Object.values(manifests))
              await expect(page.locator(`a[href="${item.path}"]`).first()).toBeVisible();
            checks += 3;
          }
          if (route === "expertise/") {
            await page.locator(".capability-row button").last().click();
            await expect(page.locator(".capability-body:not([hidden])")).toContainText("Figma");
            await page.locator(".capability-row button").nth(2).click();
            await expect(page.locator(".capability-body:not([hidden])")).toContainText("Shopify");
            checks += 2;
          }
          if (route === "projects/luxury-care/") {
            await expect(page.locator(".project-lead")).toContainText(
              locale === "ar" ? "بيانات المنتجات والأسعار" : "product information and pricing",
            );
            checks++;
          }
          if (route === "projects/emad/") {
            await expect(page.locator(".project-lead")).toContainText(
              locale === "ar" ? "التعريفي" : "informational",
            );
            checks++;
          }
          if (width === 1440 || (width === 390 && route === "resume/")) {
            const results = await new AxeBuilder({ page })
              .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
              .analyze();
            accessibility.push(
              ...results.violations.map((v) => ({
                locale,
                theme,
                route,
                width,
                id: v.id,
                nodes: v.nodes.map((n) => n.target),
              })),
            );
          }
          if (["about/", "resume/", "expertise/", "contact/"].includes(route))
            await page.screenshot({
              path: `${folder}/${locale}-${theme}-${width}-${route.replace("/", "")}.png`,
              fullPage: true,
            });
        }
      }
  for (const item of Object.values(manifests)) {
    const r = await context.request.get(url + item.path);
    expect(r.status()).toBe(200);
    expect(r.headers()["content-type"]).toContain("application/pdf");
    expect(
      createHash("sha256")
        .update(await r.body())
        .digest("hex"),
    ).toBe(item.sha256);
    checks += 3;
  }
  expect(errors).toEqual([]);
  expect(accessibility).toEqual([]);
  await writeFile(
    folder + "/results.json",
    JSON.stringify({ checks, errors, accessibility, status: "passed" }, null, 2),
  );
  console.log(JSON.stringify({ checks, errors, accessibility, status: "passed" }));
} finally {
  await browser.close();
}
