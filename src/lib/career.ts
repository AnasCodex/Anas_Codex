import careerData from "@/data/career.json";
import { text, type Locale } from "./i18n";

// Approved bilingual copy, dates and role scope share one source across the site and Arabic CV.
export const career = careerData;
export const title = (l: Locale) => career.title[l];
export const bio = (l: Locale) => career.summary[l];
export const availability = (l: Locale) => career.availability[l];
export const availabilityShort = (l: Locale) => career.availabilityShort[l];
export const experienceNote = (l: Locale) => career.experienceNote[l];
export const technicalCoordination = (l: Locale) => career.coordination[l];
export const commerceExperience = (l: Locale) => career.commerce[l];
export const experiences = career.roles;
export const careerGroups = (l: Locale) => [
  {
    id: "company",
    label: text(l, "الخبرة لدى الشركات", "Company experience"),
    roles: experiences.filter((r) => r.group === "company"),
  },
  {
    id: "independent",
    label: text(l, "المشاريع المستقلة والدوام الجزئي", "Freelance & part-time projects"),
    roles: experiences.filter((r) => r.group === "independent"),
  },
];
