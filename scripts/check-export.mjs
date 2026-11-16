import { readFile, stat, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
const projects = JSON.parse(await readFile("src/data/projects.json", "utf8"));
const resumes = JSON.parse(await readFile("src/data/resume-assets.json", "utf8"));
const paths = [
  "",
  "projects",
  "about",
  "expertise",
  "resume",
  "contact",
  ...projects.map((p) => "projects/" + p.slug),
];
const root = path.resolve("out");
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://anas-codex.vercel.app").replace(
  /\/$/,
  "",
);
const issues = [];
let checkedLinks = 0,
  schemas = 0;
const exists = async (p) => {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
};
for (const l of ["ar", "en"])
  for (const p of paths) {
    const url = `${l === "en" ? "/en" : ""}/${p}${p ? "/" : ""}`;
    const file = path.join(root, url, "index.html");
    if (!(await exists(file))) {
      issues.push("Missing HTML: " + url);
      continue;
    }
    const html = await readFile(file, "utf8");
    if (!html.includes(`lang="${l}"`) || !html.includes(`dir="${l === "ar" ? "rtl" : "ltr"}"`))
      issues.push("Language/direction: " + url);
    if ((html.match(/<h1[\s>]/g) || []).length !== 1) issues.push("Expected one H1: " + url);
    if (!/<link[^>]+rel="canonical"/.test(html)) issues.push("Missing canonical: " + url);
    if (!html.includes(`rel="canonical" href="${siteUrl}${url}"`))
      issues.push("Incorrect canonical: " + url);
    for (const language of ["ar", "en", "x-default"]) {
      const target = `${siteUrl}${language === "en" ? "/en" : ""}/${p}${p ? "/" : ""}`;
      if (!html.includes(`hrefLang="${language}" href="${target}"`))
        issues.push(`Incorrect reciprocal hreflang ${language}: ${url}`);
    }
    for (const alt of ["ar", "en", "x-default"])
      if (!html.includes(`hrefLang="${alt}"`)) issues.push("Missing hreflang " + alt + ": " + url);
    if (!/<meta name="description" content="[^\"]+"/.test(html))
      issues.push("Missing description: " + url);
    const getMeta = (name) =>
      html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^\"]+)"`))?.[1];
    const ogImage = getMeta("og:image");
    const twitterImage = getMeta("twitter:image");
    if (!ogImage || !twitterImage || ogImage !== twitterImage) {
      issues.push("Missing or inconsistent share images: " + url);
    } else {
      try {
        const imageUrl = new URL(ogImage);
        const shareSlug = p.startsWith("projects/") ? p.slice("projects/".length) : "";
        const expectedPath = ["motion-lab", "kripton", "jeetroom"].includes(shareSlug)
          ? `/media/og-${shareSlug}-20261110.jpg`
          : `/og-${l}-20261105.jpg`;
        if (imageUrl.pathname !== expectedPath) issues.push("Unexpected share image: " + url);
        const imageFile = path.join(root, expectedPath);
        if (!(await exists(imageFile))) {
          issues.push("Missing share image: " + url);
        } else {
          if ((await stat(imageFile)).size >= 600000) issues.push("Share image too large: " + url);
          const image = await sharp(imageFile).metadata();
          if (image.format !== "jpeg" || getMeta("og:image:type") !== "image/jpeg")
            issues.push("Share image format mismatch: " + url);
          if (
            Number(getMeta("og:image:width")) !== image.width ||
            Number(getMeta("og:image:height")) !== image.height
          )
            issues.push("Share image dimensions mismatch: " + url);
        }
      } catch {
        issues.push("Invalid share image: " + url);
      }
    }
    for (const match of html.matchAll(/<(?:a|link|img|script)\b[^>]*?\b(?:href|src)="([^\"]+)"/g)) {
      const raw = match[1].replaceAll("&amp;", "&");
      if (!raw.startsWith("/") || raw.startsWith("//")) continue;
      const target = decodeURIComponent(raw.split(/[?#]/)[0]);
      if (!target) continue;
      const dest = path.join(root, target);
      if (!(await exists(dest)) && !(await exists(path.join(dest, "index.html"))))
        issues.push(`Broken local asset/link ${target} on ${url}`);
      checkedLinks++;
    }
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      try {
        const schema = JSON.parse(m[1]);
        if (
          schema["@type"] === "Person" &&
          (schema["@id"] !== `${siteUrl}/#anas` || schema.url !== siteUrl)
        )
          issues.push("Inconsistent Person identity: " + url);
        if (schema["@type"] === "CreativeWork") {
          const project = projects.find((project) => p === `projects/${project.slug}`);
          if (schema.creator) issues.push("Unscoped creator attribution: " + url);
          if (!project?.documented && schema.contributor)
            issues.push("Unverified project role: " + url);
          if (
            !html.includes(
              schema.description
                .replaceAll("&", "&amp;")
                .replaceAll("'", "&#x27;")
                .replaceAll('"', "&quot;"),
            )
          )
            issues.push("CreativeWork description differs from visible text: " + url);
        }
        schemas++;
      } catch {
        issues.push("Invalid JSON-LD: " + url);
      }
    }
  }
for (const [l, approved] of Object.entries(resumes)) {
  const name = path.basename(approved.path);
  const hash = async (p) =>
    createHash("sha256")
      .update(await readFile(p))
      .digest("hex");
  if (!(await exists("out/resume/" + name))) {
    issues.push("Missing CV " + l);
    continue;
  }
  if ((await hash("public/resume/" + name)) !== (await hash("out/resume/" + name)))
    issues.push("Exported CV differs from public asset " + l);
  if ((await hash("out/resume/" + name)) !== approved.sha256)
    issues.push("CV differs from approved final career package: " + approved.source);
}
for (const f of [
  "sitemap.xml",
  "robots.txt",
  "404.html",
  "og-ar-20261105.jpg",
  "og-en-20261105.jpg",
])
  if (!(await exists(path.join(root, f)))) issues.push("Missing " + f);
const xml = await readFile(path.join(root, "sitemap.xml"), "utf8");
if ((xml.match(/<loc>/g) || []).length !== paths.length * 2)
  issues.push("Sitemap route count mismatch");
const report = {
  pages: paths.length * 2,
  projects: projects.length,
  checkedLinks,
  schemas,
  issues,
};
await mkdir("qa", { recursive: true });
await writeFile("qa/export-results.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (issues.length) process.exitCode = 1;
