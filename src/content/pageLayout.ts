import type { ContentLink, ContentPage, PageItem } from "./types";
import { CONTENT_SECTIONS } from "./registry";

/**
 * The dashboard's page-by-page view of the website: every public page, with every section on it
 * listed in the order the page shows them. Section ids refer to src/content/sections/*. A `link`
 * stands for a section whose content has its own manager (services, areas, articles, page banners),
 * so a page's list is complete even when part of it is edited elsewhere.
 *
 * Keep this in step with the page components when a section is added, moved or removed. A registered
 * section missing from every page here is still shown, under "Other sections", so nothing is ever
 * hidden from the dashboard.
 */

type Entry = string | ContentLink;

const link = (id: string, title: string, href: string, linkLabel: string, description?: string): ContentLink => ({
  id,
  title,
  href,
  linkLabel,
  description,
});

const SERVICES_PAGE_EDITOR = "/admin/services/page-settings";
const AREAS_PAGE_EDITOR = "/admin/pages/service-areas-page";

const LAYOUT: { id: string; name: string; preview?: string; entries: Entry[] }[] = [
  {
    id: "header",
    name: "Header (every page)",
    preview: "/",
    entries: [
      "nav-logo",
      link("nav-menu", "Header – menu links", "/admin/menus", "Edit in Menus", "The links in the top menu and the mobile menu."),
      "nav-contact",
    ],
  },
  {
    id: "homepage",
    name: "Homepage",
    preview: "/",
    entries: [
      "home-hero",
      "home-hero-facts",
      "home-booking-header",
      "home-booking-step1",
      "home-booking-step2",
      "home-booking-step3",
      "home-booking-step4",
      "home-booking-messages",
      "home-marquee",
      "home-statement",
      "home_fleet",
      "home_fleet_economy",
      "home_fleet_luxury",
      "home_fleet_family",
      "home-services-gallery",
      "home-services-cards",
      "home-airports",
      "home-airports-list",
      "home_reviews",
      "home-steps",
      "home_faq",
      "home_contact_intro",
      "home_contact_form",
      "home-closing-cta",
      "home-whatsapp",
      "home-static",
      link(
        "home-seo",
        "Homepage – search & social sharing (SEO)",
        "/admin/pages/homepage",
        "Edit in Pages → Homepage",
        "Title and description shown in Google, and the image and texts used when the homepage is shared."
      ),
    ],
  },
  {
    id: "services",
    name: "Services page",
    preview: "/services",
    entries: [
      link("services-hero", "Top banner – label, headline, intro, button and photo", SERVICES_PAGE_EDITOR, "Edit in Services → Page settings"),
      link("services-catalog", "Services list – label, heading and intro", SERVICES_PAGE_EDITOR, "Edit in Services → Page settings"),
      "services_index_cards",
      link(
        "services-items",
        "The services themselves – title, photo, short text and price",
        "/admin/services",
        "Edit in Services",
        "Add, remove, reorder and edit each service shown in the list."
      ),
      link("services-steps", "How it works – heading and steps", SERVICES_PAGE_EDITOR, "Edit in Services → Page settings"),
      link("services-why", "Why choose us – heading, photo and reasons", SERVICES_PAGE_EDITOR, "Edit in Services → Page settings"),
      link("services-faq", "Frequently asked questions", SERVICES_PAGE_EDITOR, "Edit in Services → Page settings"),
    ],
  },
  {
    id: "service-detail",
    name: "Single service page",
    preview: "/services",
    entries: [
      "service_detail_hero",
      "service_detail_highlights",
      link(
        "service-detail-article",
        "The article – text, photo and the service's own highlights, reasons, steps and FAQs",
        "/admin/services",
        "Edit in Services → edit a service",
        "Each service has its own article. The sections below are used when a service has none of its own."
      ),
      "service_detail_guarantee",
      "service_detail_sidebar",
      "service_detail_why_choose",
      "service_detail_how_it_works",
      "service_detail_faq",
      "service_detail_not_found",
    ],
  },
  {
    id: "service-areas",
    name: "Service Areas page",
    preview: "/service-areas",
    entries: [
      link("areas-hero-main", "Top banner – label, headline, intro, button and photo", AREAS_PAGE_EDITOR, "Edit in Pages → Service Areas page"),
      "areas-index-hero",
      "areas-index-directory",
      link(
        "areas-items",
        "The areas themselves – name, photo and short description",
        "/admin/service-areas",
        "Edit in Service Areas",
        "Add, remove, reorder and edit each area shown in the list."
      ),
      "areas-index-statement",
      "areas-index-coverage",
      "areas-index-marquee",
      "areas-index-faq",
      "area-detail-cta",
    ],
  },
  {
    id: "area-detail",
    name: "Single area page",
    preview: "/service-areas",
    entries: [
      "area-detail-breadcrumb",
      link(
        "area-detail-own",
        "The area's own headline, intro, photo and article",
        "/admin/service-areas",
        "Edit in Service Areas → edit an area"
      ),
      "area-detail-hero",
      "area-detail-booking",
      "area-detail-statement",
      "area-detail-others",
      "area-detail-faq",
      "area-detail-cta",
      "area-detail-not-found",
    ],
  },
  {
    id: "blog",
    name: "Blog page",
    preview: "/blog",
    entries: [
      "blog_index_header",
      "blog_index_list",
      link("blog-posts", "The articles themselves", "/admin/posts", "Edit in Posts"),
      "blog_index_seo",
    ],
  },
  {
    id: "blog-post",
    name: "Article page",
    preview: "/blog",
    entries: ["blog_post_labels", "blog_default_faqs"],
  },
  {
    id: "other-pages",
    name: "Other pages (About us, Terms, Privacy…)",
    preview: "/about-us",
    entries: [
      link("pages-items", "Each page's own title and text", "/admin/pages", "Edit in Pages"),
      "page-shared",
      "page-not-found",
    ],
  },
  {
    id: "footer",
    name: "Footer (every page)",
    preview: "/",
    // The Renax highlight bar sits at the very top of the footer (only shown with the Renax theme).
    entries: ["footer-renax-highlights", "footer-brand", "footer-columns", "footer-driver-banner", "footer-bottom"],
  },
  {
    id: "site-wide",
    name: "Site-wide SEO & business details",
    preview: "/",
    entries: ["site-seo-business"],
  },
  {
    id: "renax",
    name: "Alternative homepage theme (Renax)",
    preview: "/",
    entries: ["renax-booking", "renax-about", "renax-fleet", "renax-steps", "renax-reviews", "renax-routes", "renax-faq", "renax-contact"],
  },
];

const byId = new Map(CONTENT_SECTIONS.map((s) => [s.id, s]));
const placed = new Set<string>();
const isDev = process.env.NODE_ENV !== "production";

export const CONTENT_PAGES: ContentPage[] = LAYOUT.map((page) => {
  const items: PageItem[] = [];
  for (const entry of page.entries) {
    if (typeof entry !== "string") {
      items.push({ kind: "link", link: entry });
      continue;
    }
    const section = byId.get(entry);
    if (!section) {
      if (isDev) console.warn(`[content] page "${page.id}" lists unknown section "${entry}".`);
      continue;
    }
    placed.add(entry);
    items.push({ kind: "section", section });
  }
  return { id: page.id, name: page.name, preview: page.preview, items };
});

const orphans = CONTENT_SECTIONS.filter((s) => !placed.has(s.id));
if (orphans.length) {
  if (isDev) console.warn(`[content] sections not placed on any page: ${orphans.map((s) => s.id).join(", ")}`);
  CONTENT_PAGES.push({
    id: "other-sections",
    name: "Other sections",
    items: orphans.map((section) => ({ kind: "section", section })),
  });
}
