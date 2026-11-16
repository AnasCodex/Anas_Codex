import type { Metadata } from "next";
import { availability, bio, career, expertise, href, profile, text, type Locale } from "./content";

export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://anas-codex.vercel.app"
).replace(/\/$/, "");
export function metadata(l: Locale, name: string, path = "", description?: string): Metadata {
  const descriptions: Record<string, [string, string]> = {
    about: [
      "أنس ناصر، مطوّر مواقع ومتاجر إلكترونية في الرياض بخبرة تزيد على ٥ سنوات. تطوير ويب وتنسيق تقني ومساعدة Claude وChatGPT في البرمجة.",
      "Anas Naser Abdulelah Salam, Web & E-Commerce Developer in Riyadh. 5+ years in web delivery, technical coordination and AI-assisted coding.",
    ],
    projects: [
      "استكشف أعمال أنس ناصر في تطوير المواقع والمتاجر والتجارب التفاعلية، مع صور وتسجيلات حقيقية وفلاتر حسب التقنية.",
      "Explore Anas Naser's websites, stores, and interactive projects through original screenshots, video walkthroughs, and technology filters.",
    ],
    expertise: [
      "تخصصات أنس ناصر: React وNext.js وWordPress، ومتاجر سلة وWooCommerce، وبيانات المنتجات والأسعار، والتنسيق التقني والتطوير بمساعدة Claude وChatGPT.",
      "React, Next.js, WordPress, Salla and WooCommerce, product information and pricing, technical delivery coordination, and Claude/ChatGPT-assisted coding.",
    ],
    resume: [
      "سيرة أنس ناصر المهنية: خبرة الشركات والمشاريع المستقلة والجزئية، ونسخ PDF للتطوير بالعربية والإنجليزية ونسخة للتجارة الإلكترونية.",
      "Anas Naser Abdulelah Salam: company roles and separate freelance/part-time projects. Download Arabic and English web development resumes and an e-commerce version.",
    ],
    contact: [
      "تواصل مع أنس ناصر لفرصة عمل أو مشروع جديد. تجد هنا البريد الإلكتروني وروابط التواصل والسيرة الذاتية.",
      "Get in touch with Anas Naser about a role, collaboration, or web project. Find his email, contact links, and resume.",
    ],
  };
  const desc =
    description ||
    descriptions[path]?.[l === "ar" ? 0 : 1] ||
    text(
      l,
      "أنس ناصر — مطوّر مواقع ومتاجر إلكترونية في الرياض. خبرة تزيد على ٥ سنوات، وتنسيق تقني وتطوير بمساعدة Claude وChatGPT. متاح للمقابلات في السعودية.",
      "Anas Naser Abdulelah Salam — Web & E-Commerce Developer in Riyadh. 5+ years, technical coordination and AI-assisted coding. Open to interviews across Saudi Arabia.",
    );
  const url = siteUrl + href(l, path);
  // Use a new URL when replacing artwork so preview caches can fetch the new image.
  const shareSlug = path.startsWith("projects/") ? path.slice("projects/".length) : "";
  const projectShare = ["motion-lab", "kripton", "jeetroom"].includes(shareSlug);
  const shareImage = projectShare ? `/media/og-${shareSlug}-20261110.jpg` : `/og-${l}-20261105.jpg`;
  return {
    title: `${name} | Anas Codex`,
    description: desc,
    metadataBase: new URL(siteUrl),
    icons: {
      icon: [
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/favicon.ico", sizes: "64x64" },
      ],
    },
    alternates: {
      canonical: url,
      languages: {
        ar: siteUrl + href("ar", path),
        en: siteUrl + href("en", path),
        "x-default": siteUrl + href("ar", path),
      },
    },
    openGraph: {
      title: `${name} | Anas Codex`,
      description: desc,
      url,
      type: "website",
      locale: l === "ar" ? "ar_SA" : "en_US",
      alternateLocale: l === "ar" ? "en_US" : "ar_SA",
      siteName: "Anas Codex",
      images: [
        {
          url: shareImage,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: projectShare
            ? name
            : text(
                l,
                "ANAS CODEX · أنس ناصر، مطوّر مواقع ومتاجر إلكترونية",
                "ANAS CODEX · Anas Naser, Web & E-Commerce Developer",
              ),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} | Anas Codex`,
      description: desc,
      images: [shareImage],
    },
    robots: { index: true, follow: true },
  };
}
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
export function PersonSchema() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Person",
        "@id": `${siteUrl}/#anas`,
        name: career.name.en,
        alternateName: [career.name.ar, "Anas Codex"],
        jobTitle: career.title.en,
        description: `${bio("en")} ${availability("en")}`,
        knowsAbout: [
          ...expertise.flatMap((area) => area.tools),
          "AI-Assisted Development",
          "Technical team coordination",
        ],
        url: siteUrl,
        email: profile.email,
        telephone: profile.phone,
        image: siteUrl + "/media/portrait.webp",
        address: { "@type": "PostalAddress", addressLocality: "Riyadh", addressCountry: "SA" },
        sameAs: [profile.linkedin, profile.github, profile.youtube, profile.instagram],
        knowsLanguage: ["Arabic", "English"],
      }}
    />
  );
}
