import { messages } from "@/i18n";
import { getSiteOrigin } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

function createPerson(origin: string | null) {
  const personId = origin ? `${origin}/#person` : undefined;

  return {
    "@type": "Person",
    ...(personId ? { "@id": personId } : {}),
    name: siteConfig.personal.name,
    jobTitle: siteConfig.personal.primaryRoles,
    description: siteConfig.metadata.description,
    knowsAbout: [
      ...siteConfig.personal.primaryRoles,
      ...siteConfig.personal.additionalRoles,
    ],
    knowsLanguage: ["English", "French"],
    homeLocation: {
      "@type": "Place",
      name: siteConfig.personal.location,
    },
    sameAs: siteConfig.socialLinks.map((link) => link.href),
    ...(origin ? { url: `${origin}/` } : {}),
  };
}

export function createSiteStructuredData(
  configuredUrl?: string | null,
) {
  const origin = getSiteOrigin(configuredUrl);
  const person = createPerson(origin);
  const websiteId = origin ? `${origin}/#website` : undefined;

  return {
    "@context": "https://schema.org",
    "@graph": [
      person,
      {
        "@type": "WebSite",
        ...(websiteId ? { "@id": websiteId, url: `${origin}/` } : {}),
        name: siteConfig.brand.name,
        inLanguage: "en",
        publisher: origin
          ? { "@id": `${origin}/#person` }
          : { "@type": "Person", name: siteConfig.personal.name },
      },
    ],
  };
}

export function createProfilePageStructuredData(
  configuredUrl?: string | null,
) {
  const origin = getSiteOrigin(configuredUrl);

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    name: `About ${siteConfig.personal.shortName} | ${siteConfig.brand.name}`,
    inLanguage: "en",
    ...(origin ? { url: `${origin}/about` } : {}),
    mainEntity: createPerson(origin),
  };
}

export function createProjectsStructuredData(
  configuredUrl?: string | null,
) {
  const origin = getSiteOrigin(configuredUrl);

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Software Projects | ${siteConfig.brand.name}`,
    description:
      "Selected software and web projects by Gwanmesia Emma Julienne Bidmia.",
    inLanguage: "en",
    ...(origin ? { url: `${origin}/projects` } : {}),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: siteConfig.projects.map((project, index) => {
        const content =
          messages.en.projects.items[
            project.slug as keyof typeof messages.en.projects.items
          ];
        return {
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "CreativeWork",
            name: content.name,
            description: content.description,
            ...(project.liveUrl ? { url: project.liveUrl } : {}),
            ...(project.technologies
              ? { keywords: project.technologies }
              : {}),
          },
        };
      }),
    },
  };
}
