export { aiWorkflow } from "./workflows";
import type brandIcons from "@/data/brand-icons.json";
import projectData from "@/data/projects.json";
import type { Locale } from "./i18n";
export { text, href, profile, categoryLabel, type Locale } from "./i18n";
export type ProjectVideo = {
  src: string;
  poster: string;
  width: number;
  height: number;
  duration: number;
  previewSrc?: string;
};
export type Project = (typeof projectData)[number] & {
  repository?: string;
  videos?: ProjectVideo[];
};
export const projects: Project[] = projectData;
export const featured = projects.filter((p) => p.featured);
export {
  career,
  title,
  bio,
  availability,
  availabilityShort,
  experienceNote,
  experiences,
  careerGroups,
  technicalCoordination,
  commerceExperience,
} from "./career";

export type BrandedSkill = keyof typeof brandIcons;

export const expertise = [
  {
    n: "01",
    name: { ar: "تطوير الواجهات", en: "Front-end development" },
    tools: [
      "HTML",
      "CSS",
      "JavaScript",
      "TypeScript",
      "React",
      "Next.js",
      "Redux",
      "Tailwind CSS",
      "Bootstrap 5",
      "Sass",
      "Material UI",
      "jQuery",
      "Three.js",
      "GSAP",
    ],
  },
  {
    n: "02",
    name: { ar: "المتاجر وإدارة المحتوى", en: "E-commerce & CMS" },
    tools: ["WordPress", "Salla", "Zid", "WooCommerce", "Elementor", "Shopify", "Yoast SEO"],
  },
  {
    n: "03",
    name: { ar: "الخوادم والبيانات", en: "Back end & data" },
    tools: ["Node.js", "Express", "MongoDB", "MySQL", "phpMyAdmin", "Firebase", "JSON"],
  },
  {
    n: "04",
    name: { ar: "أدوات التطوير", en: "Developer tools" },
    tools: [
      "Git",
      "GitHub",
      "npm",
      "Visual Studio Code",
      "Chrome DevTools",
      "Postman",
      "Vercel",
      "ESLint",
      "Prettier",
      "Vite",
      "cPanel",
      "Cloudflare",
      "Hostinger",
      "GoDaddy",
    ],
  },
  {
    n: "05",
    name: { ar: "التطوير بمساعدة الذكاء الاصطناعي", en: "AI-assisted development" },
    tools: ["Claude", "ChatGPT"],
  },
] satisfies { n: string; name: Record<Locale, string>; tools: BrandedSkill[] }[];

export { projectSummary } from "./project-copy";
