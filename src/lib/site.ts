export type Project = {
  slug: string;
  name: string;
  statusStyle: "live" | "complete" | "progress" | "collaborative" | "neutral";
  layout: "featured" | "standard" | "narrow" | "wide";
  featured: boolean;
  technologies?: readonly string[];
  liveUrl?: string;
  repositoryUrl?: string;
  screenshot?: {
    src: string;
    alt: string;
    width: number;
    height: number;
  };
  cmsCopy?: {
    name: string;
    platform: string;
    status: string;
    description: string;
    detail: string;
  };
};

export type SocialLink = {
  platform: "github" | "linkedin" | "email" | "phone" | "website";
  href: string;
};

export type SkillCategoryKey =
  | "frontend"
  | "backend"
  | "database"
  | "programming"
  | "integrations"
  | "mobile"
  | "design"
  | "tools"
  | "versionControl";

export const serviceCatalogKeys = [
  "web",
  "mobile",
  "management",
  "uiux",
  "graphic",
  "video",
] as const;

export type NavigationKey =
  | "home"
  | "about"
  | "projects"
  | "contact"
  | "feedback";

export type FeedbackEntry = {
  id: string;
  author: string;
  quote: string;
  rating: number | null;
};

export type FeedbackLoadStatus = "available" | "unconfigured" | "error";

const contactEmail = "julienneemma21@gmail.com";
const contactPhone = "+237681792594";

export const siteConfig = {
  siteUrl: "https://mias-services237.eu.cc",
  brand: {
    name: "Mia's Services",
    monogram: "MS",
  },
  personal: {
    name: "Gwanmesia Emma Julienne Bidmia",
    shortName: "Emma Bidmia",
    monogram: "EB",
    location: "Douala, Cameroon",
    primaryRoles: ["Software Engineer", "Full-Stack Developer"],
    additionalRoles: ["Web & Mobile Developer", "Graphic Designer"],
  },
  contact: {
    email: contactEmail,
    emailHref: `mailto:${contactEmail}`,
    phoneDisplay: "+237 681 792 594",
    phoneHref: `tel:${contactPhone}`,
    whatsappNumber: "237681792594",
  },
  navigation: [
    { key: "home", href: "/" },
    { key: "about", href: "/about" },
    { key: "projects", href: "/projects" },
    { key: "contact", href: "/contact" },
    { key: "feedback", href: "/feedback" },
  ],
  socialLinks: [
    {
      platform: "github",
      href: "https://github.com/Mia-Julienne",
    },
    {
      platform: "linkedin",
      href: "https://linkedin.com/in/gwanmesia-emma-julienne-bidmia-844542330",
    },
    {
      platform: "email",
      href: `mailto:${contactEmail}`,
    },
    {
      platform: "phone",
      href: `tel:${contactPhone}`,
    },
  ] satisfies SocialLink[],
  projects: [
    {
      slug: "kora",
      name: "KORA",
      statusStyle: "complete",
      layout: "featured",
      featured: true,
      technologies: [
        "Next.js",
        "Node.js",
        "MongoDB",
        "Gemini API",
        "Ollama",
        "MediaPipe",
        "Safe Exam Browser",
      ],
    },
    {
      slug: "daintyBloom",
      name: "Dainty Bloom",
      statusStyle: "live",
      layout: "standard",
      featured: true,
      technologies: ["Next.js", "Stripe", "APIs", "Admin back-office"],
      liveUrl: "https://daintybloome.com",
    },
    {
      slug: "techSquad",
      name: "TechSquad Cameroon",
      statusStyle: "live",
      layout: "narrow",
      featured: true,
      liveUrl: "https://techsquadcameroon.eu.cc",
    },
    {
      slug: "bankIn10Mb",
      name: "Bank in 10MB",
      statusStyle: "progress",
      layout: "wide",
      featured: true,
      technologies: ["Android"],
    },
    {
      slug: "enviroGuard",
      name: "Enviro Guard",
      statusStyle: "collaborative",
      layout: "standard",
      featured: false,
    },
    {
      slug: "internify",
      name: "Internify",
      statusStyle: "neutral",
      layout: "narrow",
      featured: false,
      technologies: ["SQL", "PostgreSQL"],
    },
    {
      slug: "dayra",
      name: "Dayra",
      statusStyle: "neutral",
      layout: "standard",
      featured: true,
      technologies: ["MongoDB", "Express.js", "React", "Node.js", "Supabase"],
    },
    {
      slug: "personalProjects",
      name: "Personal projects",
      statusStyle: "neutral",
      layout: "wide",
      featured: false,
    },
  ] satisfies Project[],
  skillCategories: [
    {
      key: "frontend",
      skills: [
        "React",
        "Next.js",
        "HTML",
        "CSS",
        "Tailwind CSS",
      ],
    },
    { key: "backend", skills: ["Node.js", "Express.js", "REST APIs"] },
    { key: "database", skills: ["MongoDB", "SQL", "PostgreSQL"] },
    {
      key: "programming",
      skills: ["JavaScript", "TypeScript", "C#"],
    },
    {
      key: "integrations",
      skills: [
        "Gemini API",
        "Ollama",
        "MediaPipe",
        "Safe Exam Browser",
        "Stripe",
      ],
    },
    { key: "mobile", skills: ["Flutter"] },
    { key: "design", skills: ["Figma", "Blender", "Canva", "CapCut"] },
    {
      key: "tools",
      skills: ["ClickUp", "Microsoft Word", "Microsoft Excel", "PowerPoint"],
    },
    { key: "versionControl", skills: ["Git", "GitHub"] },
  ],
  metadata: {
    title: "Emma Bidmia | Software Engineer & Full-Stack Developer",
    description:
      "Emma Bidmia is a software engineer and full-stack developer in Douala, Cameroon, building web and mobile apps, management systems, and AI-integrated products.",
  },
} as const;
